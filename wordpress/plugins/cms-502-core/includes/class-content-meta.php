<?php
/**
 * Content Meta Fields — Posts, Poems, Home (Origin Story), About, & Categories
 *
 * Registers native WordPress REST-exposed meta fields and clean editorial meta
 * boxes so the backend requires zero paid custom-field plugins.
 *
 * @package CMS_502_Core
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class CMS_502_Content_Meta {

	/**
	 * Allowed semantic accent tokens for Categories.
	 */
	public const ACCENT_TOKENS = array(
		'neutral'    => 'Neutral Paper & Ink',
		'terracotta' => 'Warm Terracotta',
		'sage'       => 'Quiet Sage',
		'slate'      => 'Evening Slate',
		'ink'        => 'Deep Ink',
	);

	/**
	 * Wire hooks.
	 */
	public static function init(): void {
		add_action( 'init', array( __CLASS__, 'register_meta_definitions' ) );
		add_action( 'add_meta_boxes', array( __CLASS__, 'register_meta_boxes' ), 10, 2 );
		add_action( 'save_post', array( __CLASS__, 'save_post_meta_fields' ), 10, 2 );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue_media_picker_script' ) );

		// Category term meta UI (Add & Edit Category screens).
		add_action( 'category_add_form_fields', array( __CLASS__, 'render_category_add_accent_field' ) );
		add_action( 'category_edit_form_fields', array( __CLASS__, 'render_category_edit_accent_field' ) );
		add_action( 'created_category', array( __CLASS__, 'save_category_accent_field' ) );
		add_action( 'edited_category', array( __CLASS__, 'save_category_accent_field' ) );
	}

	/**
	 * Register post & term meta keys for REST API compatibility.
	 */
	public static function register_meta_definitions(): void {
		$auth_cb = static function (): bool {
			return current_user_can( 'edit_posts' );
		};

		// Post meta.
		register_post_meta(
			'post',
			'_cms502_reading_time_mins',
			array(
				'type'              => 'integer',
				'single'            => true,
				'default'           => 1,
				'show_in_rest'      => true,
				'sanitize_callback' => 'absint',
				'auth_callback'     => $auth_cb,
			)
		);

		register_post_meta(
			'post',
			'_cms502_is_featured',
			array(
				'type'              => 'boolean',
				'single'            => true,
				'default'           => false,
				'show_in_rest'      => true,
				'sanitize_callback' => 'rest_sanitize_boolean',
				'auth_callback'     => $auth_cb,
			)
		);

		// Poem meta.
		$poem_string_keys = array(
			'_cms502_epigraph'         => 'sanitize_text_field',
			'_cms502_composition_note' => 'sanitize_text_field',
			'_cms502_audio_url'        => 'esc_url_raw',
		);

		foreach ( $poem_string_keys as $key => $sanitizer ) {
			register_post_meta(
				'poem',
				$key,
				array(
					'type'              => 'string',
					'single'            => true,
					'default'           => '',
					'show_in_rest'      => true,
					'sanitize_callback' => $sanitizer,
					'auth_callback'     => $auth_cb,
				)
			);
		}

		register_post_meta(
			'poem',
			'_cms502_preserve_whitespace',
			array(
				'type'              => 'boolean',
				'single'            => true,
				'default'           => true,
				'show_in_rest'      => true,
				'sanitize_callback' => 'rest_sanitize_boolean',
				'auth_callback'     => $auth_cb,
			)
		);

		register_post_meta(
			'poem',
			'_cms502_is_featured',
			array(
				'type'              => 'boolean',
				'single'            => true,
				'default'           => false,
				'show_in_rest'      => true,
				'sanitize_callback' => 'rest_sanitize_boolean',
				'auth_callback'     => $auth_cb,
			)
		);

		// Page meta (Home & About structured slots).
		$page_meta_keys = array(
			'_cms502_hero_headline'     => 'sanitize_text_field',
			'_cms502_hero_subheadline'  => 'sanitize_text_field',
			'_cms502_what_this_is'      => 'wp_kses_post',
			'_cms502_how_it_started'    => 'wp_kses_post',
			'_cms502_primary_cta_label' => 'sanitize_text_field',
			'_cms502_primary_cta_path'  => 'sanitize_text_field',
			'_cms502_lead_statement'    => 'sanitize_text_field',
			'_cms502_colophon_note'     => 'sanitize_text_field',
		);

		foreach ( $page_meta_keys as $key => $sanitizer ) {
			register_post_meta(
				'page',
				$key,
				array(
					'type'              => 'string',
					'single'            => true,
					'default'           => '',
					'show_in_rest'      => true,
					'sanitize_callback' => $sanitizer,
					'auth_callback'     => $auth_cb,
				)
			);
		}

		// Category accent token.
		register_term_meta(
			'category',
			'_cms502_accent_token',
			array(
				'type'              => 'string',
				'single'            => true,
				'default'           => 'neutral',
				'show_in_rest'      => true,
				'sanitize_callback' => array( __CLASS__, 'sanitize_accent_token' ),
			)
		);
	}

	/**
	 * Sanitize category accent token against allowed design tokens.
	 *
	 * @param mixed $value Raw token value.
	 * @return string
	 */
	public static function sanitize_accent_token( $value ): string {
		$key = sanitize_key( (string) $value );
		return array_key_exists( $key, self::ACCENT_TOKENS ) ? $key : 'neutral';
	}

	/**
	 * Determine whether a given WP_Post is the Home landing page.
	 *
	 * @param WP_Post $post Post object.
	 * @return bool
	 */
	public static function is_home_page( WP_Post $post ): bool {
		if ( 'page' !== $post->post_type ) {
			return false;
		}
		$front_page_id = (int) get_option( 'page_on_front' );
		return ( $front_page_id > 0 && (int) $post->ID === $front_page_id ) || 'home' === $post->post_name;
	}

	/**
	 * Determine whether a given WP_Post is the About page.
	 *
	 * @param WP_Post $post Post object.
	 * @return bool
	 */
	public static function is_about_page( WP_Post $post ): bool {
		return 'page' === $post->post_type && 'about' === $post->post_name;
	}

	/**
	 * Register clean editorial meta boxes tailored to each entity.
	 *
	 * @param string  $post_type Current post type.
	 * @param WP_Post $post      Current post object.
	 */
	public static function register_meta_boxes( string $post_type, $post ): void {
		if ( 'post' === $post_type ) {
			add_meta_box(
				'cms502_post_details',
				__( '502 Post Details', 'cms-502-core' ),
				array( __CLASS__, 'render_post_meta_box' ),
				'post',
				'side',
				'high'
			);
		}

		if ( 'poem' === $post_type ) {
			add_meta_box(
				'cms502_poem_details',
				__( '502 Poem Framing & Audio', 'cms-502-core' ),
				array( __CLASS__, 'render_poem_meta_box' ),
				'poem',
				'normal',
				'high'
			);
		}

		if ( 'page' === $post_type && $post instanceof WP_Post ) {
			if ( self::is_home_page( $post ) ) {
				add_meta_box(
					'cms502_home_story_slots',
					__( '502 Home Landing Page — What This Is & How It Started', 'cms-502-core' ),
					array( __CLASS__, 'render_home_page_meta_box' ),
					'page',
					'normal',
					'high'
				);
			} elseif ( self::is_about_page( $post ) ) {
				add_meta_box(
					'cms502_about_page_slots',
					__( '502 About Page — Structured Slots (Future Design Ready)', 'cms-502-core' ),
					array( __CLASS__, 'render_about_page_meta_box' ),
					'page',
					'normal',
					'high'
				);
			}
		}
	}

	/**
	 * Enqueue WP Media Library script on Poem edit screens for 1-click audio picking.
	 *
	 * @param string $hook_suffix Admin page hook.
	 */
	public static function enqueue_media_picker_script( string $hook_suffix ): void {
		if ( ! in_array( $hook_suffix, array( 'post.php', 'post-new.php' ), true ) ) {
			return;
		}
		$screen = get_current_screen();
		if ( $screen && 'poem' === $screen->post_type ) {
			wp_enqueue_media();
		}
	}

	/**
	 * Render Prose Post sidebar meta box.
	 *
	 * @param WP_Post $post Current post.
	 */
	public static function render_post_meta_box( WP_Post $post ): void {
		wp_nonce_field( 'cms502_save_meta', 'cms502_meta_nonce' );
		$reading_mins = (int) get_post_meta( $post->ID, '_cms502_reading_time_mins', true );
		$is_featured  = (bool) get_post_meta( $post->ID, '_cms502_is_featured', true );
		if ( $reading_mins < 1 ) {
			$reading_mins = self::calculate_reading_time( $post->post_content );
		}
		?>
		<p>
			<label>
				<input type="checkbox" name="cms502_is_featured" value="1" <?php checked( $is_featured ); ?> />
				<strong><?php esc_html_e( 'Feature on Home page', 'cms-502-core' ); ?></strong>
			</label>
		</p>
		<p style="color:#5c5852;font-size:12px;margin-top:8px;">
			<?php
			printf(
				/* translators: %d: estimated reading minutes */
				esc_html__( 'Estimated reading time: %d min (updated automatically when you save).', 'cms-502-core' ),
				(int) $reading_mins
			);
			?>
		</p>
		<?php
	}

	/**
	 * Render Poem framing & audio meta box.
	 *
	 * @param WP_Post $post Current poem.
	 */
	public static function render_poem_meta_box( WP_Post $post ): void {
		wp_nonce_field( 'cms502_save_meta', 'cms502_meta_nonce' );

		$epigraph            = (string) get_post_meta( $post->ID, '_cms502_epigraph', true );
		$composition_note    = (string) get_post_meta( $post->ID, '_cms502_composition_note', true );
		$audio_url           = (string) get_post_meta( $post->ID, '_cms502_audio_url', true );
		$raw_preserve        = get_post_meta( $post->ID, '_cms502_preserve_whitespace', true );
		$preserve_whitespace = ( '' === $raw_preserve ) ? true : (bool) $raw_preserve;
		$is_featured         = (bool) get_post_meta( $post->ID, '_cms502_is_featured', true );
		?>
		<style>
			.cms502-grid { display: grid; gap: 14px; padding-top: 6px; }
			.cms502-field label { display: block; font-weight: 600; margin-bottom: 4px; }
			.cms502-field input[type="text"],
			.cms502-field input[type="url"] { width: 100%; max-width: 640px; }
			.cms502-hint { color: #66625b; font-size: 12px; margin: 4px 0 0; }
			.cms502-audio-row { display: flex; gap: 8px; align-items: center; max-width: 640px; }
			.cms502-audio-row input { flex: 1; }
		</style>
		<div class="cms502-grid">
			<div class="cms502-field">
				<label for="cms502_epigraph"><?php esc_html_e( 'Epigraph or Dedication (Optional)', 'cms-502-core' ); ?></label>
				<input
					type="text"
					id="cms502_epigraph"
					name="cms502_epigraph"
					value="<?php echo esc_attr( $epigraph ); ?>"
					placeholder="<?php esc_attr_e( 'e.g. For the quiet hour before midnight', 'cms-502-core' ); ?>"
				/>
				<p class="cms502-hint"><?php esc_html_e( 'Displayed quietly in italics above the opening stanza.', 'cms-502-core' ); ?></p>
			</div>

			<div class="cms502-field">
				<label for="cms502_composition_note"><?php esc_html_e( 'Composition Note — Place / Date (Optional)', 'cms-502-core' ); ?></label>
				<input
					type="text"
					id="cms502_composition_note"
					name="cms502_composition_note"
					value="<?php echo esc_attr( $composition_note ); ?>"
					placeholder="<?php esc_attr_e( 'e.g. Athens, Winter 2026', 'cms-502-core' ); ?>"
				/>
				<p class="cms502-hint"><?php esc_html_e( 'Shown as a subtle colophon beneath the final stanza.', 'cms-502-core' ); ?></p>
			</div>

			<div class="cms502-field">
				<label for="cms502_audio_url"><?php esc_html_e( 'Spoken-Word Audio Reading (Optional)', 'cms-502-core' ); ?></label>
				<div class="cms502-audio-row">
					<input
						type="url"
						id="cms502_audio_url"
						name="cms502_audio_url"
						value="<?php echo esc_url( $audio_url ); ?>"
						placeholder="https://..."
					/>
					<button type="button" class="button" id="cms502_pick_audio_btn">
						<?php esc_html_e( 'Choose Audio', 'cms-502-core' ); ?>
					</button>
				</div>
				<p class="cms502-hint"><?php esc_html_e( 'Attach an MP3/M4A voice reading from the Media Library.', 'cms-502-core' ); ?></p>
			</div>

			<div class="cms502-field" style="display:flex;gap:24px;flex-wrap:wrap;padding-top:4px;">
				<label style="font-weight:500;">
					<input type="checkbox" name="cms502_preserve_whitespace" value="1" <?php checked( $preserve_whitespace ); ?> />
					<?php esc_html_e( 'Strictly preserve stanza line breaks & indentation', 'cms-502-core' ); ?>
				</label>

				<label style="font-weight:500;">
					<input type="checkbox" name="cms502_is_featured" value="1" <?php checked( $is_featured ); ?> />
					<?php esc_html_e( 'Feature on Home landing page', 'cms-502-core' ); ?>
				</label>
			</div>
		</div>
		<script>
			document.addEventListener('DOMContentLoaded', function () {
				var btn = document.getElementById('cms502_pick_audio_btn');
				var input = document.getElementById('cms502_audio_url');
				if (!btn || !input || typeof wp === 'undefined' || !wp.media) return;
				var frame;
				btn.addEventListener('click', function (e) {
					e.preventDefault();
					if (frame) { frame.open(); return; }
					frame = wp.media({
						title: 'Select Spoken-Word Audio Reading',
						library: { type: 'audio' },
						button: { text: 'Use Audio Recording' },
						multiple: false
					});
					frame.on('select', function () {
						var attachment = frame.state().get('selection').first().toJSON();
						if (attachment && attachment.url) {
							input.value = attachment.url;
						}
					});
					frame.open();
				});
			});
		</script>
		<?php
	}

	/**
	 * Render Home Landing Page structured origin-story slots.
	 *
	 * @param WP_Post $post Home page post object.
	 */
	public static function render_home_page_meta_box( WP_Post $post ): void {
		wp_nonce_field( 'cms502_save_meta', 'cms502_meta_nonce' );

		$hero_headline    = (string) get_post_meta( $post->ID, '_cms502_hero_headline', true );
		$hero_subheadline = (string) get_post_meta( $post->ID, '_cms502_hero_subheadline', true );
		$what_this_is     = (string) get_post_meta( $post->ID, '_cms502_what_this_is', true );
		$how_it_started   = (string) get_post_meta( $post->ID, '_cms502_how_it_started', true );
		$cta_label        = (string) get_post_meta( $post->ID, '_cms502_primary_cta_label', true );
		$cta_path         = (string) get_post_meta( $post->ID, '_cms502_primary_cta_path', true );
		$curated_ids      = get_post_meta( $post->ID, '_cms502_curated_entry_ids', true );
		if ( ! is_array( $curated_ids ) ) {
			$curated_ids = array();
		}
		$curated_ids = array_map( 'absint', $curated_ids );

		$recent_entries = get_posts(
			array(
				'post_type'      => array( 'post', 'poem' ),
				'post_status'    => 'publish',
				'posts_per_page' => 30,
				'orderby'        => 'date',
				'order'          => 'DESC',
			)
		);
		?>
		<style>
			.cms502-home-grid { display: grid; gap: 16px; padding-top: 8px; }
			.cms502-home-grid label { display: block; font-weight: 600; margin-bottom: 4px; }
			.cms502-home-grid input[type="text"],
			.cms502-home-grid textarea { width: 100%; }
			.cms502-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
			.cms502-curated-list {
				max-height: 180px;
				overflow-y: auto;
				border: 1px solid #dcdcde;
				border-radius: 4px;
				padding: 10px 12px;
				background: #fafafa;
			}
			.cms502-curated-item { display: block; font-weight: 400 !important; margin-bottom: 6px; }
			.cms502-badge {
				display: inline-block;
				font-size: 11px;
				text-transform: uppercase;
				padding: 1px 6px;
				border-radius: 3px;
				background: #eae6df;
				color: #3d3a35;
				margin-right: 6px;
			}
		</style>
		<p style="color:#5c5852;margin-top:4px;">
			<?php esc_html_e( 'These semantic fields hold the landing page narrative ("what this is" and "how it started") independent of visual layout, so we can freely design the homepage UI later without rewriting content.', 'cms-502-core' ); ?>
		</p>
		<div class="cms502-home-grid">
			<div>
				<label for="cms502_hero_headline"><?php esc_html_e( 'Hero Headline', 'cms-502-core' ); ?></label>
				<input type="text" id="cms502_hero_headline" name="cms502_hero_headline" value="<?php echo esc_attr( $hero_headline ); ?>" placeholder="<?php esc_attr_e( 'e.g. 502 — Words kept quiet until they are ready.', 'cms-502-core' ); ?>" />
			</div>

			<div>
				<label for="cms502_hero_subheadline"><?php esc_html_e( 'Hero Subheadline / Tagline', 'cms-502-core' ); ?></label>
				<input type="text" id="cms502_hero_subheadline" name="cms502_hero_subheadline" value="<?php echo esc_attr( $hero_subheadline ); ?>" placeholder="<?php esc_attr_e( 'Short introductory line below the headline', 'cms-502-core' ); ?>" />
			</div>

			<div>
				<label for="cms502_what_this_is"><?php esc_html_e( 'What This Thing Is', 'cms-502-core' ); ?></label>
				<textarea id="cms502_what_this_is" name="cms502_what_this_is" rows="4" placeholder="<?php esc_attr_e( 'Describe what this space is about...', 'cms-502-core' ); ?>"><?php echo esc_textarea( $what_this_is ); ?></textarea>
			</div>

			<div>
				<label for="cms502_how_it_started"><?php esc_html_e( 'How It Started (Origin Story)', 'cms-502-core' ); ?></label>
				<textarea id="cms502_how_it_started" name="cms502_how_it_started" rows="5" placeholder="<?php esc_attr_e( 'Tell the story of how 502 began...', 'cms-502-core' ); ?>"><?php echo esc_textarea( $how_it_started ); ?></textarea>
			</div>

			<div class="cms502-two-col">
				<div>
					<label for="cms502_primary_cta_label"><?php esc_html_e( 'Primary Call-to-Action Label (Optional)', 'cms-502-core' ); ?></label>
					<input type="text" id="cms502_primary_cta_label" name="cms502_primary_cta_label" value="<?php echo esc_attr( $cta_label ); ?>" placeholder="<?php esc_attr_e( 'e.g. Read the Poems', 'cms-502-core' ); ?>" />
				</div>
				<div>
					<label for="cms502_primary_cta_path"><?php esc_html_e( 'Primary Call-to-Action Path (Optional)', 'cms-502-core' ); ?></label>
					<input type="text" id="cms502_primary_cta_path" name="cms502_primary_cta_path" value="<?php echo esc_attr( $cta_path ); ?>" placeholder="/poems" />
				</div>
			</div>

			<div>
				<label><?php esc_html_e( 'Curated Posts & Poems for Landing Page (Optional)', 'cms-502-core' ); ?></label>
				<div class="cms502-curated-list">
					<?php if ( empty( $recent_entries ) ) : ?>
						<em><?php esc_html_e( 'No published posts or poems yet. Latest entries will be used automatically.', 'cms-502-core' ); ?></em>
					<?php else : ?>
						<?php foreach ( $recent_entries as $entry ) : ?>
							<label class="cms502-curated-item">
								<input
									type="checkbox"
									name="cms502_curated_entry_ids[]"
									value="<?php echo esc_attr( (string) $entry->ID ); ?>"
									<?php checked( in_array( (int) $entry->ID, $curated_ids, true ) ); ?>
								/>
								<span class="cms502-badge"><?php echo esc_html( $entry->post_type ); ?></span>
								<?php echo esc_html( $entry->post_title ?: __( '(Untitled)', 'cms-502-core' ) ); ?>
							</label>
						<?php endforeach; ?>
					<?php endif; ?>
				</div>
				<p style="color:#66625b;font-size:12px;margin:4px 0 0;">
					<?php esc_html_e( 'If none are checked, the homepage automatically highlights Featured or most recent Posts & Poems.', 'cms-502-core' ); ?>
				</p>
			</div>
		</div>
		<?php
	}

	/**
	 * Render About Page structured slots (ready for future design).
	 *
	 * @param WP_Post $post About page post object.
	 */
	public static function render_about_page_meta_box( WP_Post $post ): void {
		wp_nonce_field( 'cms502_save_meta', 'cms502_meta_nonce' );

		$lead_statement = (string) get_post_meta( $post->ID, '_cms502_lead_statement', true );
		$colophon_note  = (string) get_post_meta( $post->ID, '_cms502_colophon_note', true );
		?>
		<div style="display:grid;gap:14px;padding-top:6px;">
			<p style="color:#5c5852;margin:0;">
				<?php esc_html_e( 'Write the main About narrative in the Gutenberg block editor above. These optional slots provide a clean lead statement and colophon for when we design the About page.', 'cms-502-core' ); ?>
			</p>
			<div>
				<label for="cms502_lead_statement" style="display:block;font-weight:600;margin-bottom:4px;">
					<?php esc_html_e( 'Opening Lead Statement (Optional)', 'cms-502-core' ); ?>
				</label>
				<input
					type="text"
					id="cms502_lead_statement"
					name="cms502_lead_statement"
					style="width:100%;"
					value="<?php echo esc_attr( $lead_statement ); ?>"
					placeholder="<?php esc_attr_e( 'A concise opening line introducing the voice behind 502...', 'cms-502-core' ); ?>"
				/>
			</div>
			<div>
				<label for="cms502_colophon_note" style="display:block;font-weight:600;margin-bottom:4px;">
					<?php esc_html_e( 'Colophon / Credits Note (Optional)', 'cms-502-core' ); ?>
				</label>
				<input
					type="text"
					id="cms502_colophon_note"
					name="cms502_colophon_note"
					style="width:100%;"
					value="<?php echo esc_attr( $colophon_note ); ?>"
					placeholder="<?php esc_attr_e( 'Typography, acknowledgments, or contact note...', 'cms-502-core' ); ?>"
				/>
			</div>
		</div>
		<?php
	}

	/**
	 * Persist meta box fields and compute automatic reading time on save.
	 *
	 * @param int     $post_id Post ID.
	 * @param WP_Post $post    Post object.
	 */
	public static function save_post_meta_fields( int $post_id, WP_Post $post ): void {
		if ( wp_is_post_autosave( $post_id ) || wp_is_post_revision( $post_id ) ) {
			return;
		}

		// Always keep prose reading time up to date on `post`, even for programmatic/REST saves.
		if ( 'post' === $post->post_type ) {
			$mins = self::calculate_reading_time( $post->post_content );
			update_post_meta( $post_id, '_cms502_reading_time_mins', $mins );
		}

		if (
			! isset( $_POST['cms502_meta_nonce'] ) ||
			! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['cms502_meta_nonce'] ) ), 'cms502_save_meta' )
		) {
			return;
		}

		if ( ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}

		if ( 'post' === $post->post_type ) {
			$featured = isset( $_POST['cms502_is_featured'] ) ? '1' : '0';
			update_post_meta( $post_id, '_cms502_is_featured', $featured );
		}

		if ( 'poem' === $post->post_type ) {
			if ( isset( $_POST['cms502_epigraph'] ) ) {
				update_post_meta( $post_id, '_cms502_epigraph', sanitize_text_field( wp_unslash( $_POST['cms502_epigraph'] ) ) );
			}
			if ( isset( $_POST['cms502_composition_note'] ) ) {
				update_post_meta( $post_id, '_cms502_composition_note', sanitize_text_field( wp_unslash( $_POST['cms502_composition_note'] ) ) );
			}
			if ( isset( $_POST['cms502_audio_url'] ) ) {
				update_post_meta( $post_id, '_cms502_audio_url', esc_url_raw( wp_unslash( $_POST['cms502_audio_url'] ) ) );
			}
			update_post_meta( $post_id, '_cms502_preserve_whitespace', isset( $_POST['cms502_preserve_whitespace'] ) ? '1' : '0' );
			update_post_meta( $post_id, '_cms502_is_featured', isset( $_POST['cms502_is_featured'] ) ? '1' : '0' );
		}

		if ( 'page' === $post->post_type ) {
			if ( self::is_home_page( $post ) ) {
				$text_map = array(
					'cms502_hero_headline'     => '_cms502_hero_headline',
					'cms502_hero_subheadline'  => '_cms502_hero_subheadline',
					'cms502_primary_cta_label' => '_cms502_primary_cta_label',
					'cms502_primary_cta_path'  => '_cms502_primary_cta_path',
				);
				foreach ( $text_map as $input_key => $meta_key ) {
					if ( isset( $_POST[ $input_key ] ) ) {
						update_post_meta( $post_id, $meta_key, sanitize_text_field( wp_unslash( $_POST[ $input_key ] ) ) );
					}
				}

				if ( isset( $_POST['cms502_what_this_is'] ) ) {
					update_post_meta( $post_id, '_cms502_what_this_is', wp_kses_post( wp_unslash( $_POST['cms502_what_this_is'] ) ) );
				}
				if ( isset( $_POST['cms502_how_it_started'] ) ) {
					update_post_meta( $post_id, '_cms502_how_it_started', wp_kses_post( wp_unslash( $_POST['cms502_how_it_started'] ) ) );
				}

				$raw_curated = isset( $_POST['cms502_curated_entry_ids'] ) && is_array( $_POST['cms502_curated_entry_ids'] )
					? array_map( 'absint', wp_unslash( $_POST['cms502_curated_entry_ids'] ) )
					: array();
				update_post_meta( $post_id, '_cms502_curated_entry_ids', array_values( array_filter( $raw_curated ) ) );
			} elseif ( self::is_about_page( $post ) ) {
				if ( isset( $_POST['cms502_lead_statement'] ) ) {
					update_post_meta( $post_id, '_cms502_lead_statement', sanitize_text_field( wp_unslash( $_POST['cms502_lead_statement'] ) ) );
				}
				if ( isset( $_POST['cms502_colophon_note'] ) ) {
					update_post_meta( $post_id, '_cms502_colophon_note', sanitize_text_field( wp_unslash( $_POST['cms502_colophon_note'] ) ) );
				}
			}
		}
	}

	/**
	 * Estimate prose reading time in minutes (minimum 1 minute, ~200 wpm).
	 *
	 * @param string $html_content Raw post HTML/blocks.
	 * @return int
	 */
	public static function calculate_reading_time( string $html_content ): int {
		$plain = trim( wp_strip_all_tags( $html_content ) );
		if ( '' === $plain ) {
			return 1;
		}
		$words = preg_split( '/\s+/u', $plain, -1, PREG_SPLIT_NO_EMPTY );
		$count = is_array( $words ) ? count( $words ) : 0;
		return max( 1, (int) ceil( $count / 200 ) );
	}

	/**
	 * Render Accent Token dropdown on the "Add New Category" form.
	 */
	public static function render_category_add_accent_field(): void {
		wp_nonce_field( 'cms502_cat_accent', 'cms502_cat_accent_nonce' );
		?>
		<div class="form-field">
			<label for="cms502_accent_token"><?php esc_html_e( 'Editorial Accent Token', 'cms-502-core' ); ?></label>
			<select name="cms502_accent_token" id="cms502_accent_token">
				<?php foreach ( self::ACCENT_TOKENS as $token => $label ) : ?>
					<option value="<?php echo esc_attr( $token ); ?>"><?php echo esc_html( $label ); ?></option>
				<?php endforeach; ?>
			</select>
			<p><?php esc_html_e( 'Subtle semantic color token used by the Jamstack frontend for category pills.', 'cms-502-core' ); ?></p>
		</div>
		<?php
	}

	/**
	 * Render Accent Token dropdown on the "Edit Category" form.
	 *
	 * @param WP_Term $term Category term.
	 */
	public static function render_category_edit_accent_field( WP_Term $term ): void {
		wp_nonce_field( 'cms502_cat_accent', 'cms502_cat_accent_nonce' );
		$current = (string) get_term_meta( $term->term_id, '_cms502_accent_token', true );
		$current = self::sanitize_accent_token( $current );
		?>
		<tr class="form-field">
			<th scope="row">
				<label for="cms502_accent_token"><?php esc_html_e( 'Editorial Accent Token', 'cms-502-core' ); ?></label>
			</th>
			<td>
				<select name="cms502_accent_token" id="cms502_accent_token">
					<?php foreach ( self::ACCENT_TOKENS as $token => $label ) : ?>
						<option value="<?php echo esc_attr( $token ); ?>" <?php selected( $current, $token ); ?>>
							<?php echo esc_html( $label ); ?>
						</option>
					<?php endforeach; ?>
				</select>
				<p class="description"><?php esc_html_e( 'Subtle semantic color token used by the Jamstack frontend.', 'cms-502-core' ); ?></p>
			</td>
		</tr>
		<?php
	}

	/**
	 * Save Category accent token.
	 *
	 * @param int $term_id Category term ID.
	 */
	public static function save_category_accent_field( int $term_id ): void {
		if (
			! isset( $_POST['cms502_cat_accent_nonce'] ) ||
			! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['cms502_cat_accent_nonce'] ) ), 'cms502_cat_accent' )
		) {
			return;
		}
		if ( ! current_user_can( 'manage_categories' ) ) {
			return;
		}
		if ( isset( $_POST['cms502_accent_token'] ) ) {
			$clean = self::sanitize_accent_token( wp_unslash( $_POST['cms502_accent_token'] ) );
			update_term_meta( $term_id, '_cms502_accent_token', $clean );
		}
	}
}
