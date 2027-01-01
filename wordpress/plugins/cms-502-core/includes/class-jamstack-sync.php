<?php
/**
 * Jamstack Publishing Bridge, Link Normalizer & Draft Preview Router
 *
 * Connects WordPress to the Jamstack frontend:
 * - Settings -> Jamstack 502 configuration screen
 * - Shutdown-dispatched automatic GitHub repository_dispatch trigger (covers block & `_cms502_*`
 *   meta updates without relying on passive `WP-Cron` traffic on a headless server)
 * - 1-click "Publish to Jamstack" button in the top WordPress Admin Bar
 * - Smart Draft Preview URL rewrite pointing to Jamstack's `/preview` function
 * - Internal Gutenberg permalink rewriting to relative Jamstack routes during GraphQL queries
 * - Scoped `/graphql` CORS headers for the Jamstack frontend
 *
 * @package CMS_502_Core
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class CMS_502_Jamstack_Sync {

	public const OPTION_KEY       = 'cms_502_settings';
	public const CRON_HOOK        = 'cms_502_execute_debounced_deploy';
	public const COOLDOWN_KEY     = 'cms_502_deploy_cooldown_lock';
	public const PENDING_FLAG_KEY = 'cms_502_deploy_pending_after_cooldown';

	/**
	 * Whether the current PHP request mutated published content or `_cms502_*` meta.
	 *
	 * @var bool
	 */
	private static bool $deploy_queued_for_shutdown = false;

	/**
	 * Wire hooks.
	 */
	public static function init(): void {
		add_action( 'admin_menu', array( __CLASS__, 'register_settings_page' ) );
		add_action( 'admin_init', array( __CLASS__, 'register_settings_fields' ) );

		// 1. Track both post status changes AND `_cms502_*` custom meta edits on published entities.
		add_action( 'transition_post_status', array( __CLASS__, 'handle_post_status_transition' ), 10, 3 );
		add_action( 'added_post_meta', array( __CLASS__, 'handle_published_meta_mutation' ), 10, 4 );
		add_action( 'updated_post_meta', array( __CLASS__, 'handle_published_meta_mutation' ), 10, 4 );
		add_action( 'edited_category', array( __CLASS__, 'handle_category_mutation' ) );

		// 2. Dispatch webhook on PHP `shutdown` (after all DB writes complete) + fallback cron check.
		add_action( 'shutdown', array( __CLASS__, 'dispatch_deploy_on_shutdown' ) );
		add_action( self::CRON_HOOK, array( __CLASS__, 'fire_github_dispatch' ) );

		// 3. Top Admin Bar 1-click "Publish to Jamstack" button + handler.
		add_action( 'admin_bar_menu', array( __CLASS__, 'add_admin_bar_publish_button' ), 90 );
		add_action( 'admin_post_cms502_trigger_deploy', array( __CLASS__, 'handle_manual_deploy_action' ) );
		add_action( 'admin_notices', array( __CLASS__, 'render_deploy_feedback_notice' ) );

		// 4. Rewrite native WP "Preview" link to point to the Jamstack `/preview` route.
		add_filter( 'preview_post_link', array( __CLASS__, 'rewrite_preview_link' ), 10, 2 );

		// 5. Normalize internal Gutenberg `<a href>` links during GraphQL resolution (preserving `/wp-content/uploads/`).
		add_filter( 'the_content', array( __CLASS__, 'normalize_internal_links_for_graphql' ), 99 );

		// 6. Add scoped CORS headers on GraphQL requests for local dev & Jamstack frontend.
		add_filter( 'graphql_response_headers_to_send', array( __CLASS__, 'filter_graphql_cors_headers' ) );
	}

	/**
	 * Fetch merged plugin options with safe defaults.
	 *
	 * @return array<string, mixed>
	 */
	public static function get_settings(): array {
		$defaults = array(
			'frontend_url'             => 'http://localhost:4321',
			'github_dispatch_url'      => '',
			'preview_secret'           => '',
			'auto_deploy_on_publish'   => 1,
			'deploy_debounce_seconds'  => 15,
			'redirect_public_frontend' => 0,
		);
		$saved    = get_option( self::OPTION_KEY, array() );
		return wp_parse_args( is_array( $saved ) ? $saved : array(), $defaults );
	}

	/**
	 * Allow only GitHub repository_dispatch endpoints and the local BE-03 test receiver.
	 */
	private static function is_allowed_dispatch_url( string $url ): bool {
		return (bool) preg_match(
			'#^(?:https://api\.github\.com/repos/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/dispatches|http://host\.docker\.internal:\d+/build_hooks/[A-Za-z0-9_-]+)$#D',
			$url
		);
	}

	/**
	 * Register Settings -> Jamstack 502 submenu.
	 */
	public static function register_settings_page(): void {
		add_options_page(
			__( 'Jamstack 502 Settings', 'cms-502-core' ),
			__( 'Jamstack 502', 'cms-502-core' ),
			'manage_options',
			'cms-502-jamstack',
			array( __CLASS__, 'render_settings_page' )
		);
	}

	/**
	 * Register sanitized option storage.
	 */
	public static function register_settings_fields(): void {
		register_setting(
			'cms_502_settings_group',
			self::OPTION_KEY,
			array(
				'sanitize_callback' => array( __CLASS__, 'sanitize_settings' ),
			)
		);
	}

	/**
	 * Sanitize Jamstack 502 configuration inputs.
	 *
	 * @param mixed $input Raw form payload.
	 * @return array<string, mixed>
	 */
	public static function sanitize_settings( $input ): array {
		$input    = is_array( $input ) ? $input : array();
		$existing = self::get_settings();

		$frontend_url = isset( $input['frontend_url'] ) ? untrailingslashit( esc_url_raw( trim( (string) $input['frontend_url'] ) ) ) : '';
		$dispatch_url = isset( $input['github_dispatch_url'] ) ? esc_url_raw( trim( (string) $input['github_dispatch_url'] ) ) : '';
		if ( '' !== $dispatch_url && ! self::is_allowed_dispatch_url( $dispatch_url ) ) {
			add_settings_error(
				self::OPTION_KEY,
				'invalid_github_dispatch_url',
				__( 'Use a GitHub repository_dispatch API URL or the local BE-03 test receiver URL.', 'cms-502-core' )
			);
			$dispatch_url = '';
		}
		$secret       = isset( $input['preview_secret'] ) ? sanitize_text_field( trim( (string) $input['preview_secret'] ) ) : '';

		if ( '' === $secret ) {
			$secret = ! empty( $existing['preview_secret'] ) ? (string) $existing['preview_secret'] : wp_generate_password( 32, false );
		}

		$debounce = isset( $input['deploy_debounce_seconds'] ) ? absint( $input['deploy_debounce_seconds'] ) : 15;
		$debounce = min( 600, max( 0, $debounce ) );

		return array(
			'frontend_url'             => $frontend_url,
			'github_dispatch_url'      => $dispatch_url,
			'preview_secret'           => $secret,
			'auto_deploy_on_publish'   => ! empty( $input['auto_deploy_on_publish'] ) ? 1 : 0,
			'deploy_debounce_seconds'  => $debounce,
			'redirect_public_frontend' => ! empty( $input['redirect_public_frontend'] ) ? 1 : 0,
		);
	}

	/**
	 * Render Settings -> Jamstack 502 admin screen.
	 */
	public static function render_settings_page(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$opts        = self::get_settings();
		$last_deploy = get_option( 'cms_502_last_deploy_status', array() );
		$trigger_url = wp_nonce_url( admin_url( 'admin-post.php?action=cms502_trigger_deploy' ), 'cms502_manual_deploy' );
		?>
		<div class="wrap">
			<h1><?php esc_html_e( 'Jamstack 502 Settings', 'cms-502-core' ); ?></h1>
			<p><?php esc_html_e( 'Connect this headless WordPress writing studio to your Jamstack frontend for automatic static builds and passwordless draft previews.', 'cms-502-core' ); ?></p>

			<form method="post" action="options.php">
				<?php settings_fields( 'cms_502_settings_group' ); ?>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row">
							<label for="cms502_frontend_url"><?php esc_html_e( 'Jamstack Frontend URL', 'cms-502-core' ); ?></label>
						</th>
						<td>
							<input
								type="url"
								id="cms502_frontend_url"
								name="<?php echo esc_attr( self::OPTION_KEY ); ?>[frontend_url]"
								value="<?php echo esc_attr( (string) $opts['frontend_url'] ); ?>"
								class="regular-text"
								placeholder="https://olon502.com"
							/>
							<p class="description"><?php esc_html_e( 'Used for Draft Preview links, GraphQL CORS, and optional public visitor redirects.', 'cms-502-core' ); ?></p>
						</td>
					</tr>

					<tr>
						<th scope="row">
							<label for="cms502_dispatch_url"><?php esc_html_e( 'GitHub Dispatch URL', 'cms-502-core' ); ?></label>
						</th>
						<td>
							<input
								type="url"
								id="cms502_dispatch_url"
								name="<?php echo esc_attr( self::OPTION_KEY ); ?>[github_dispatch_url]"
								value="<?php echo esc_attr( (string) $opts['github_dispatch_url'] ); ?>"
								class="large-text"
								placeholder="https://api.github.com/repos/OWNER/REPO/dispatches"
							/>
							<p class="description"><?php esc_html_e( 'Use the GitHub repository_dispatch API URL for this repository. A local host.docker.internal test URL is also accepted by the BE-03 verifier.', 'cms-502-core' ); ?></p>
						</td>
					</tr>

					<tr>
						<th scope="row">
							<label for="cms502_preview_secret"><?php esc_html_e( 'Draft Preview Secret Token', 'cms-502-core' ); ?></label>
						</th>
						<td>
							<input
								type="text"
								id="cms502_preview_secret"
								name="<?php echo esc_attr( self::OPTION_KEY ); ?>[preview_secret]"
								value="<?php echo esc_attr( (string) $opts['preview_secret'] ); ?>"
								class="regular-text code"
							/>
							<p class="description"><?php esc_html_e( 'Set this exact value as CMS_502_PREVIEW_SECRET in the frontend build environment (enables passwordless draft previews via cms502DraftPreview).', 'cms-502-core' ); ?></p>
						</td>
					</tr>

					<tr>
						<th scope="row"><?php esc_html_e( 'Automatic Site Rebuilds', 'cms-502-core' ); ?></th>
						<td>
							<label>
								<input
									type="checkbox"
									name="<?php echo esc_attr( self::OPTION_KEY ); ?>[auto_deploy_on_publish]"
									value="1"
									<?php checked( ! empty( $opts['auto_deploy_on_publish'] ) ); ?>
								/>
								<?php esc_html_e( 'Automatically dispatch a GitHub build at request shutdown when a Post, Poem, Page, or its custom fields change', 'cms-502-core' ); ?>
							</label>
						</td>
					</tr>

					<tr>
						<th scope="row">
							<label for="cms502_debounce"><?php esc_html_e( 'Cooldown Guard Window (Seconds)', 'cms-502-core' ); ?></label>
						</th>
						<td>
							<input
								type="number"
								id="cms502_debounce"
								min="0"
								max="600"
								name="<?php echo esc_attr( self::OPTION_KEY ); ?>[deploy_debounce_seconds]"
								value="<?php echo esc_attr( (string) $opts['deploy_debounce_seconds'] ); ?>"
								class="small-text"
							/>
							<p class="description"><?php esc_html_e( 'Fires the first publish immediately at PHP shutdown and suppresses duplicate hooks within this window (recommended: 15s for Gutenberg two-step saves).', 'cms-502-core' ); ?></p>
						</td>
					</tr>

					<tr>
						<th scope="row"><?php esc_html_e( 'Headless Public Redirect', 'cms-502-core' ); ?></th>
						<td>
							<label>
								<input
									type="checkbox"
									name="<?php echo esc_attr( self::OPTION_KEY ); ?>[redirect_public_frontend]"
									value="1"
									<?php checked( ! empty( $opts['redirect_public_frontend'] ) ); ?>
								/>
								<?php esc_html_e( 'Redirect logged-out public visitors from this WordPress domain to the Jamstack Frontend URL', 'cms-502-core' ); ?>
							</label>
						</td>
					</tr>
				</table>

				<?php submit_button( __( 'Save Jamstack Settings', 'cms-502-core' ) ); ?>
			</form>

			<hr />
			<h2><?php esc_html_e( 'Manual Deploy & Diagnostics', 'cms-502-core' ); ?></h2>
			<p>
				<a class="button button-secondary" href="<?php echo esc_url( $trigger_url ); ?>">
					<?php esc_html_e( 'Dispatch GitHub Build Now', 'cms-502-core' ); ?>
				</a>
			</p>
			<?php if ( ! empty( $last_deploy['time'] ) ) : ?>
				<p class="description">
					<?php
					printf(
						/* translators: 1: timestamp, 2: status message */
						esc_html__( 'Last build trigger: %1$s — %2$s', 'cms-502-core' ),
						esc_html( (string) $last_deploy['time'] ),
						esc_html( (string) ( $last_deploy['result'] ?? '' ) )
					);
					?>
				</p>
			<?php endif; ?>
		</div>
		<?php
	}

	/**
	 * Queue a shutdown Jamstack deploy when tracked entities publish, update, or unpublish.
	 *
	 * @param string  $new_status New post status.
	 * @param string  $old_status Previous post status.
	 * @param WP_Post $post       Post object.
	 */
	public static function handle_post_status_transition( string $new_status, string $old_status, WP_Post $post ): void {
		if ( wp_is_post_revision( $post->ID ) || wp_is_post_autosave( $post->ID ) ) {
			return;
		}

		$tracked_types = apply_filters( 'cms_502_deploy_post_types', array( 'post', 'poem', 'page' ) );
		if ( ! in_array( $post->post_type, $tracked_types, true ) ) {
			return;
		}

		if ( 'publish' !== $new_status && 'publish' !== $old_status ) {
			return;
		}

		self::$deploy_queued_for_shutdown = true;
	}

	/**
	 * Queue a shutdown Jamstack deploy when `_cms502_*` custom meta changes on a published item
	 * (handles Gutenberg's second `meta-box-loader=1` request cleanly).
	 *
	 * @param int    $meta_id    Meta row ID.
	 * @param int    $object_id  Post ID.
	 * @param string $meta_key   Meta key.
	 * @param mixed  $meta_value New meta value.
	 */
	public static function handle_published_meta_mutation( $meta_id, $object_id, $meta_key, $meta_value ): void {
		if ( ! is_string( $meta_key ) || 0 !== strpos( $meta_key, '_cms502_' ) ) {
			return;
		}

		$post = get_post( (int) $object_id );
		if ( ! $post instanceof WP_Post || 'publish' !== $post->post_status ) {
			return;
		}

		$tracked_types = apply_filters( 'cms_502_deploy_post_types', array( 'post', 'poem', 'page' ) );
		if ( in_array( $post->post_type, $tracked_types, true ) ) {
			self::$deploy_queued_for_shutdown = true;
		}
	}

	/**
	 * Queue a shutdown Jamstack deploy when a shared Category name/slug/accent changes.
	 */
	public static function handle_category_mutation(): void {
		self::$deploy_queued_for_shutdown = true;
	}

	/**
	 * Dispatch the queued GitHub build event during PHP `shutdown` so headless servers
	 * with zero public visitor traffic never get stuck waiting on passive `WP-Cron`.
	 */
	public static function dispatch_deploy_on_shutdown(): void {
		$opts = self::get_settings();

		// Flush any previously deferred edit whose cooldown has now expired.
		if ( ! self::$deploy_queued_for_shutdown && get_transient( self::PENDING_FLAG_KEY ) && ! get_transient( self::COOLDOWN_KEY ) ) {
			delete_transient( self::PENDING_FLAG_KEY );
			self::fire_github_dispatch( false );
			return;
		}

		if ( ! self::$deploy_queued_for_shutdown ) {
			return;
		}

		if ( empty( $opts['auto_deploy_on_publish'] ) || empty( $opts['github_dispatch_url'] ) ) {
			return;
		}

		$cooldown = (int) $opts['deploy_debounce_seconds'];

		if ( $cooldown > 0 && get_transient( self::COOLDOWN_KEY ) ) {
			// A deploy already fired moments ago (e.g. Gutenberg Step 1 REST save).
			// Mark pending + schedule fallback cron in case an edit landed after the build started.
			set_transient( self::PENDING_FLAG_KEY, 1, HOUR_IN_SECONDS );
			if ( ! wp_next_scheduled( self::CRON_HOOK ) ) {
				wp_schedule_single_event( time() + $cooldown, self::CRON_HOOK );
			}
			return;
		}

		if ( $cooldown > 0 ) {
			set_transient( self::COOLDOWN_KEY, 1, $cooldown );
		}
		delete_transient( self::PENDING_FLAG_KEY );

		self::fire_github_dispatch( false );
	}

	/**
	 * Send a GitHub repository_dispatch request or the local verifier request.
	 *
	 * @param bool $blocking Whether to wait for the remote or local receiver (true for manual button, false on auto-shutdown).
	 * @return bool True when dispatched or HTTP 2xx received.
	 */
	public static function fire_github_dispatch( bool $blocking = true ): bool {
		$opts = self::get_settings();
		$dispatch_url = ! empty( $opts['github_dispatch_url'] ) ? (string) $opts['github_dispatch_url'] : '';

		if ( '' === $dispatch_url || ! self::is_allowed_dispatch_url( $dispatch_url ) ) {
			return false;
		}

		delete_transient( self::PENDING_FLAG_KEY );

		$is_github_dispatch = str_starts_with( $dispatch_url, 'https://api.github.com/repos/' );
		$headers            = array(
			'Content-Type' => 'application/json',
		);
		$payload            = array(
			'trigger_title' => 'CMS 502 WordPress Publish',
		);

		if ( $is_github_dispatch ) {
			// Minimal secret-free GitHub repository_dispatch payload for Cloudflare Workers CI deploy.
			$payload = array(
				'event_type' => 'wordpress-content-updated',
			);
			$headers['Accept'] = 'application/vnd.github+json';
			$token             = '';
			if ( defined( 'CMS_502_GITHUB_DISPATCH_TOKEN' ) && is_string( CMS_502_GITHUB_DISPATCH_TOKEN ) ) {
				$token = trim( CMS_502_GITHUB_DISPATCH_TOKEN );
			} elseif ( ! empty( $opts['github_dispatch_token'] ) ) {
				$token = trim( (string) $opts['github_dispatch_token'] );
			}
			if ( '' !== $token ) {
				$headers['Authorization'] = 'Bearer ' . $token;
			}
		}

		$response = wp_remote_post(
			$dispatch_url,
			array(
				'timeout'  => $blocking ? 10 : 3,
				'blocking' => $blocking,
				'body'     => wp_json_encode( $payload ),
				'headers'  => $headers,
			)
		);

		if ( is_wp_error( $response ) ) {
			update_option(
				'cms_502_last_deploy_status',
				array(
					'time'   => current_time( 'mysql' ),
					'result' => 'Error: ' . $response->get_error_message(),
				)
			);
			return false;
		}

		if ( ! $blocking ) {
			update_option(
				'cms_502_last_deploy_status',
				array(
					'time'   => current_time( 'mysql' ),
					'result' => 'Dispatched (non-blocking shutdown hook)',
				)
			);
			return true;
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		update_option(
			'cms_502_last_deploy_status',
			array(
				'time'   => current_time( 'mysql' ),
				'result' => 'HTTP ' . $code,
			)
		);

		return $code >= 200 && $code < 300;
	}

	/**
	 * Add 1-click "Publish to Jamstack" button in the top WordPress Admin Bar.
	 *
	 * @param WP_Admin_Bar $wp_admin_bar Admin bar object.
	 */
	public static function add_admin_bar_publish_button( WP_Admin_Bar $wp_admin_bar ): void {
		if ( ! current_user_can( 'publish_posts' ) ) {
			return;
		}

		$opts = self::get_settings();
		$href = ! empty( $opts['github_dispatch_url'] )
			? wp_nonce_url( admin_url( 'admin-post.php?action=cms502_trigger_deploy' ), 'cms502_manual_deploy' )
			: admin_url( 'options-general.php?page=cms-502-jamstack' );

		$label = ! empty( $opts['github_dispatch_url'] )
			? __( '&#9889; Publish Site', 'cms-502-core' )
			: __( 'Configure GitHub Dispatch', 'cms-502-core' );

		$wp_admin_bar->add_node(
			array(
				'id'    => 'cms502-publish-site',
				'title' => $label,
				'href'  => $href,
				'meta'  => array(
					'title' => __( 'Dispatch a fresh static site build through GitHub Actions', 'cms-502-core' ),
				),
			)
		);
	}

	/**
	 * Handle manual "Publish Site" click from Admin Bar or Settings page.
	 */
	public static function handle_manual_deploy_action(): void {
		if ( ! current_user_can( 'publish_posts' ) ) {
			wp_die( esc_html__( 'Insufficient permissions.', 'cms-502-core' ) );
		}
		check_admin_referer( 'cms502_manual_deploy' );

		wp_clear_scheduled_hook( self::CRON_HOOK );
		delete_transient( self::COOLDOWN_KEY );
		$ok = self::fire_github_dispatch( true );

		$redirect = wp_get_referer() ?: admin_url( 'options-general.php?page=cms-502-jamstack' );
		$redirect = add_query_arg( 'cms502_deploy', $ok ? 'triggered' : 'failed', $redirect );
		wp_safe_redirect( $redirect );
		exit;
	}

	/**
	 * Show admin confirmation banner after manual GitHub dispatch.
	 */
	public static function render_deploy_feedback_notice(): void {
		if ( empty( $_GET['cms502_deploy'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			return;
		}
		$state = sanitize_key( wp_unslash( $_GET['cms502_deploy'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		if ( 'triggered' === $state ) {
			echo '<div class="notice notice-success is-dismissible"><p><strong>Jamstack 502:</strong> ' . esc_html__( 'GitHub build dispatch accepted. Your site will update after the workflow completes.', 'cms-502-core' ) . '</p></div>';
		} elseif ( 'failed' === $state ) {
			echo '<div class="notice notice-error is-dismissible"><p><strong>Jamstack 502:</strong> ' . esc_html__( 'Could not dispatch the build. Check the GitHub Dispatch URL and token in Settings -> Jamstack 502.', 'cms-502-core' ) . '</p></div>';
		}
	}

	/**
	 * Rewrite WordPress "Preview" button URLs to open the Jamstack `/preview` serverless function.
	 *
	 * @param string  $preview_link Original WP preview URL.
	 * @param WP_Post $post         Post being previewed.
	 * @return string
	 */
	public static function rewrite_preview_link( string $preview_link, WP_Post $post ): string {
		$opts         = self::get_settings();
		$frontend_url = ! empty( $opts['frontend_url'] ) ? untrailingslashit( (string) $opts['frontend_url'] ) : '';
		$secret       = ! empty( $opts['preview_secret'] ) ? (string) $opts['preview_secret'] : '';

		if ( '' === $frontend_url || '' === $secret ) {
			return $preview_link;
		}

		if ( ! in_array( $post->post_type, array( 'post', 'poem', 'page' ), true ) ) {
			return $preview_link;
		}

		return add_query_arg(
			array(
				'id'    => (int) $post->ID,
				'type'  => $post->post_type,
				'slug'  => $post->post_name,
				'token' => rawurlencode( $secret ),
			),
			$frontend_url . '/preview'
		);
	}

	/**
	 * Rewrite internal WordPress `<a href="...">` links inside rendered Gutenberg HTML
	 * to clean relative Jamstack paths (`/posts/<slug>`, `/poems/<slug>`, `/about`, `/`, `/categories/<slug>`),
	 * while strictly preserving `/wp-content/uploads/` media links for build-time asset mirroring.
	 *
	 * @param string $html Rendered post content HTML.
	 * @return string
	 */
	public static function normalize_internal_links_for_graphql( string $html ): string {
		if ( '' === $html || ! function_exists( 'is_graphql_request' ) || ! is_graphql_request() ) {
			return $html;
		}

		return self::rewrite_html_internal_anchors( $html );
	}

	/**
	 * Standalone helper to rewrite internal WordPress anchor `href` attributes to Jamstack routes.
	 *
	 * @param string $html Input HTML.
	 * @return string
	 */
	public static function rewrite_html_internal_anchors( string $html ): string {
		$home = untrailingslashit( home_url() );
		if ( '' === $home || false === strpos( $html, $home ) ) {
			return $html;
		}

		$pattern = '#(<a\b[^>]*?\bhref=["\'])(' . preg_quote( $home, '#' ) . '(/[^"\']*?))(["\'])#i';

		return (string) preg_replace_callback(
			$pattern,
			static function ( array $matches ): string {
				$prefix   = $matches[1];
				$full_url = $matches[2];
				$rel_path = $matches[3];
				$suffix   = $matches[4];

				// Never rewrite direct links to uploaded media files (`/wp-content/uploads/...`).
				if ( 0 === strpos( $rel_path, '/wp-content/' ) || 0 === strpos( $rel_path, '/wp-includes/' ) ) {
					return $matches[0];
				}

				// Separate optional hash/query fragment.
				$parsed   = wp_parse_url( $full_url );
				$fragment = ! empty( $parsed['fragment'] ) ? '#' . $parsed['fragment'] : '';
				$path     = isset( $parsed['path'] ) ? trim( $parsed['path'], '/' ) : '';

				if ( '' === $path || 'home' === $path ) {
					return $prefix . '/' . $fragment . $suffix;
				}

				// Category links (`/category/<slug>`).
				if ( 0 === strpos( $path, 'category/' ) ) {
					$cat_slug = trim( substr( $path, strlen( 'category/' ) ), '/' );
					return $prefix . '/categories/' . $cat_slug . $fragment . $suffix;
				}

				// Resolve exact entity (`post`, `poem`, `page`) via WordPress routing table.
				$target_id = url_to_postid( $full_url );
				if ( $target_id > 0 ) {
					$target = get_post( $target_id );
					if ( $target instanceof WP_Post ) {
						if ( 'post' === $target->post_type ) {
							return $prefix . '/posts/' . $target->post_name . $fragment . $suffix;
						}
						if ( 'poem' === $target->post_type ) {
							return $prefix . '/poems/' . $target->post_name . $fragment . $suffix;
						}
						if ( 'page' === $target->post_type ) {
							$page_route = CMS_502_Content_Meta::is_home_page( $target ) ? '/' : '/' . $target->post_name;
							return $prefix . $page_route . $fragment . $suffix;
						}
					}
				}

				// Fallback: clean relative path without trailing slash.
				return $prefix . '/' . $path . $fragment . $suffix;
			},
			$html
		);
	}

	/**
	 * Scope CORS headers on `/graphql` responses to the configured Jamstack frontend & local dev.
	 *
	 * @param array<string, string> $headers Existing GraphQL headers.
	 * @return array<string, string>
	 */
	public static function filter_graphql_cors_headers( array $headers ): array {
		$opts         = self::get_settings();
		$frontend_url = ! empty( $opts['frontend_url'] ) ? untrailingslashit( (string) $opts['frontend_url'] ) : '';
		$wp_origin    = untrailingslashit( home_url() );
		$origin       = isset( $_SERVER['HTTP_ORIGIN'] ) ? untrailingslashit( esc_url_raw( wp_unslash( $_SERVER['HTTP_ORIGIN'] ) ) ) : '';

		$allowed = array_filter(
			array(
				$frontend_url,
				$wp_origin,
				'http://localhost:4321',
				'http://127.0.0.1:4321',
			)
		);

		$headers['Vary'] = 'Origin';

		if ( $origin && in_array( $origin, $allowed, true ) ) {
			$headers['Access-Control-Allow-Origin']      = $origin;
			$headers['Access-Control-Allow-Credentials'] = 'true';
		} elseif ( '' !== $origin ) {
			unset( $headers['Access-Control-Allow-Origin'], $headers['Access-Control-Allow-Credentials'] );
		}

		return $headers;
	}
}
