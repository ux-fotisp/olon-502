<?php
/**
 * Calm Writing Studio UX & Hardening — `wp-admin`
 *
 * Strips out Comments, XML-RPC, and noisy WordPress dashboard promos, replacing
 * them with a minimalist "502 Writing Studio" overview and editorial columns.
 *
 * @package CMS_502_Core
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class CMS_502_Studio_UX {

	/**
	 * Wire hooks.
	 */
	public static function init(): void {
		// 1. Disable Comments, Trackbacks, XML-RPC, and WP version leaks.
		add_action( 'init', array( __CLASS__, 'block_xmlrpc_requests' ), 1 );
		add_action( 'init', array( __CLASS__, 'disable_comments_and_bloat' ), 20 );
		add_filter( 'comments_open', '__return_false', 20, 2 );
		add_filter( 'pings_open', '__return_false', 20, 2 );
		add_filter( 'comments_array', '__return_empty_array', 10, 2 );
		add_filter( 'xmlrpc_enabled', '__return_false' );
		add_filter( 'xmlrpc_methods', '__return_empty_array' );
		add_filter( 'the_generator', '__return_empty_string' );

		// 2. Clean up Admin Menus, Admin Bar, and Dashboard Widgets.
		add_action( 'admin_menu', array( __CLASS__, 'cleanup_admin_menus' ), 99 );
		add_action( 'admin_init', array( __CLASS__, 'block_comments_admin_pages' ) );
		add_action( 'wp_before_admin_bar_render', array( __CLASS__, 'cleanup_admin_bar' ) );
		add_action( 'wp_dashboard_setup', array( __CLASS__, 'setup_calm_studio_dashboard' ), 99 );

		// 3. Helpful editorial columns for Posts, Poems, and Categories.
		add_filter( 'manage_post_posts_columns', array( __CLASS__, 'add_post_columns' ) );
		add_action( 'manage_post_posts_custom_column', array( __CLASS__, 'render_post_columns' ), 10, 2 );
		add_filter( 'manage_poem_posts_columns', array( __CLASS__, 'add_poem_columns' ) );
		add_action( 'manage_poem_posts_custom_column', array( __CLASS__, 'render_poem_columns' ), 10, 2 );
		add_filter( 'manage_edit-category_columns', array( __CLASS__, 'add_category_columns' ) );
		add_filter( 'manage_category_custom_column', array( __CLASS__, 'render_category_columns' ), 10, 3 );
	}

	/**
	 * Block direct XML-RPC requests cleanly with HTTP 403.
	 */
	public static function block_xmlrpc_requests(): void {
		if ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST ) {
			status_header( 403 );
			header( 'Content-Type: text/plain; charset=utf-8' );
			echo 'XML-RPC services are disabled on this site.';
			exit;
		}
	}

	/**
	 * Strip comment & trackback support from all post types.
	 */
	public static function disable_comments_and_bloat(): void {
		foreach ( get_post_types() as $post_type ) {
			if ( post_type_supports( $post_type, 'comments' ) ) {
				remove_post_type_support( $post_type, 'comments' );
				remove_post_type_support( $post_type, 'trackbacks' );
			}
		}
		remove_action( 'wp_head', 'wp_generator' );
		remove_action( 'wp_head', 'wlwmanifest_link' );
		remove_action( 'wp_head', 'rsd_link' );
	}

	/**
	 * Remove Comments from the wp-admin sidebar.
	 */
	public static function cleanup_admin_menus(): void {
		remove_menu_page( 'edit-comments.php' );
		remove_submenu_page( 'options-general.php', 'options-discussion.php' );
	}

	/**
	 * Redirect direct visits to edit-comments.php back to the dashboard.
	 */
	public static function block_comments_admin_pages(): void {
		global $pagenow;
		if ( 'edit-comments.php' === $pagenow ) {
			wp_safe_redirect( admin_url() );
			exit;
		}
	}

	/**
	 * Remove Comments icon from the top WordPress Admin Bar.
	 */
	public static function cleanup_admin_bar(): void {
		global $wp_admin_bar;
		if ( $wp_admin_bar ) {
			$wp_admin_bar->remove_menu( 'comments' );
		}
	}

	/**
	 * Replace noisy WordPress dashboard boxes with the calm 502 Writing Studio panel.
	 */
	public static function setup_calm_studio_dashboard(): void {
		remove_action( 'welcome_panel', 'wp_welcome_panel' );
		remove_meta_box( 'dashboard_primary', 'dashboard', 'side' );       // WP Events & News.
		remove_meta_box( 'dashboard_quick_press', 'dashboard', 'side' );   // Quick Draft.
		remove_meta_box( 'dashboard_right_now', 'dashboard', 'normal' );   // At a Glance.
		remove_meta_box( 'dashboard_activity', 'dashboard', 'normal' );    // Activity.

		wp_add_dashboard_widget(
			'cms502_writing_studio_widget',
			__( '502 Writing Studio', 'cms-502-core' ),
			array( __CLASS__, 'render_writing_studio_widget' )
		);
	}

	/**
	 * Render the minimalist 502 Writing Studio dashboard home widget.
	 */
	public static function render_writing_studio_widget(): void {
		$post_counts = wp_count_posts( 'post' );
		$poem_counts = wp_count_posts( 'poem' );
		$cat_count   = wp_count_terms( array( 'taxonomy' => 'category', 'hide_empty' => false ) );

		$front_id   = (int) get_option( 'page_on_front' );
		$home_page  = $front_id > 0 ? get_post( $front_id ) : get_page_by_path( 'home' );
		$about_page = get_page_by_path( 'about' );

		$opts        = get_option( 'cms_502_settings', array() );
		$has_hook    = ! empty( $opts['github_dispatch_url'] );
		$has_graphql = class_exists( 'WPGraphQL' );
		?>
		<style>
			.cms502-studio { padding: 4px 0; }
			.cms502-stats {
				display: grid;
				grid-template-columns: repeat(3, 1fr);
				gap: 10px;
				margin-bottom: 16px;
			}
			.cms502-stat-box {
				background: #faf8f5;
				border: 1px solid #e3ded5;
				border-radius: 6px;
				padding: 12px;
				text-align: center;
			}
			.cms502-stat-num { font-size: 22px; font-weight: 600; color: #1c1b19; display: block; }
			.cms502-stat-lbl { font-size: 12px; color: #66625b; }
			.cms502-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
			.cms502-health {
				font-size: 12px;
				color: #5c5852;
				border-top: 1px solid #eee;
				padding-top: 10px;
				display: flex;
				justify-content: space-between;
				flex-wrap: wrap;
				gap: 8px;
			}
		</style>
		<div class="cms502-studio">
			<div class="cms502-stats">
				<div class="cms502-stat-box">
					<span class="cms502-stat-num"><?php echo esc_html( (string) ( $post_counts->publish ?? 0 ) ); ?></span>
					<span class="cms502-stat-lbl"><?php esc_html_e( 'Published Posts', 'cms-502-core' ); ?></span>
				</div>
				<div class="cms502-stat-box">
					<span class="cms502-stat-num"><?php echo esc_html( (string) ( $poem_counts->publish ?? 0 ) ); ?></span>
					<span class="cms502-stat-lbl"><?php esc_html_e( 'Published Poems', 'cms-502-core' ); ?></span>
				</div>
				<div class="cms502-stat-box">
					<span class="cms502-stat-num"><?php echo esc_html( is_wp_error( $cat_count ) ? '0' : (string) $cat_count ); ?></span>
					<span class="cms502-stat-lbl"><?php esc_html_e( 'Categories', 'cms-502-core' ); ?></span>
				</div>
			</div>

			<div class="cms502-actions">
				<a class="button button-primary" href="<?php echo esc_url( admin_url( 'post-new.php' ) ); ?>">
					<?php esc_html_e( '+ Write a Post', 'cms-502-core' ); ?>
				</a>
				<a class="button button-primary" href="<?php echo esc_url( admin_url( 'post-new.php?post_type=poem' ) ); ?>">
					<?php esc_html_e( '+ Compose a Poem', 'cms-502-core' ); ?>
				</a>
				<?php if ( $home_page ) : ?>
					<a class="button" href="<?php echo esc_url( get_edit_post_link( $home_page->ID, 'raw' ) ); ?>">
						<?php esc_html_e( 'Edit Home (Origin Story)', 'cms-502-core' ); ?>
					</a>
				<?php endif; ?>
				<?php if ( $about_page ) : ?>
					<a class="button" href="<?php echo esc_url( get_edit_post_link( $about_page->ID, 'raw' ) ); ?>">
						<?php esc_html_e( 'Edit About Page', 'cms-502-core' ); ?>
					</a>
				<?php endif; ?>
			</div>

			<div class="cms502-health">
				<span>
					<strong>WPGraphQL:</strong>
					<?php echo $has_graphql ? '&#9989; Active' : '&#9888; Install WPGraphQL'; ?>
				</span>
				<span>
					<strong>GitHub Dispatch Webhook:</strong>
					<?php if ( $has_hook ) : ?>
						&#9989; Connected
					<?php else : ?>
						<a href="<?php echo esc_url( admin_url( 'options-general.php?page=cms-502-jamstack' ) ); ?>">
							<?php esc_html_e( 'Configure Build Hook &rarr;', 'cms-502-core' ); ?>
						</a>
					<?php endif; ?>
				</span>
			</div>
		</div>
		<?php
	}

	/**
	 * Add Reading Time & Featured columns to Posts admin list.
	 *
	 * @param array<string, string> $columns Existing columns.
	 * @return array<string, string>
	 */
	public static function add_post_columns( array $columns ): array {
		$columns['cms502_reading_time'] = __( 'Read Time', 'cms-502-core' );
		$columns['cms502_featured']     = __( 'Home', 'cms-502-core' );
		return $columns;
	}

	/**
	 * Render custom columns for Posts.
	 *
	 * @param string $column  Column key.
	 * @param int    $post_id Post ID.
	 */
	public static function render_post_columns( string $column, int $post_id ): void {
		if ( 'cms502_reading_time' === $column ) {
			$mins = max( 1, (int) get_post_meta( $post_id, '_cms502_reading_time_mins', true ) );
			echo esc_html( $mins . ' min' );
		} elseif ( 'cms502_featured' === $column ) {
			echo get_post_meta( $post_id, '_cms502_is_featured', true ) ? '&#9733;' : '&mdash;';
		}
	}

	/**
	 * Add Epigraph/Note, Audio, & Featured columns to Poems admin list.
	 *
	 * @param array<string, string> $columns Existing columns.
	 * @return array<string, string>
	 */
	public static function add_poem_columns( array $columns ): array {
		$columns['cms502_poem_framing'] = __( 'Epigraph / Note', 'cms-502-core' );
		$columns['cms502_poem_audio']   = __( 'Audio', 'cms-502-core' );
		$columns['cms502_featured']     = __( 'Home', 'cms-502-core' );
		return $columns;
	}

	/**
	 * Render custom columns for Poems.
	 *
	 * @param string $column  Column key.
	 * @param int    $post_id Poem ID.
	 */
	public static function render_poem_columns( string $column, int $post_id ): void {
		if ( 'cms502_poem_framing' === $column ) {
			$epigraph = (string) get_post_meta( $post_id, '_cms502_epigraph', true );
			$note     = (string) get_post_meta( $post_id, '_cms502_composition_note', true );
			$parts    = array_filter( array( $epigraph, $note ) );
			echo ! empty( $parts ) ? esc_html( implode( ' · ', $parts ) ) : '&mdash;';
		} elseif ( 'cms502_poem_audio' === $column ) {
			echo get_post_meta( $post_id, '_cms502_audio_url', true ) ? '&#127911;' : '&mdash;';
		} elseif ( 'cms502_featured' === $column ) {
			echo get_post_meta( $post_id, '_cms502_is_featured', true ) ? '&#9733;' : '&mdash;';
		}
	}

	/**
	 * Add Accent Token column to Categories table.
	 *
	 * @param array<string, string> $columns Existing columns.
	 * @return array<string, string>
	 */
	public static function add_category_columns( array $columns ): array {
		$columns['cms502_accent'] = __( 'Accent Token', 'cms-502-core' );
		return $columns;
	}

	/**
	 * Render Accent Token badge in Categories table.
	 *
	 * @param string $content     Current column output.
	 * @param string $column_name Column key.
	 * @param int    $term_id     Term ID.
	 * @return string
	 */
	public static function render_category_columns( string $content, string $column_name, int $term_id ): string {
		if ( 'cms502_accent' !== $column_name ) {
			return $content;
		}
		$token = CMS_502_Content_Meta::sanitize_accent_token( get_term_meta( $term_id, '_cms502_accent_token', true ) );
		return '<code>' . esc_html( $token ) . '</code>';
	}
}
