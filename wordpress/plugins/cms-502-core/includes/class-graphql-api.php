<?php
/**
 * WPGraphQL Schema Integration — CMS 502
 *
 * Exposes clean, strongly-typed GraphQL fields and convenience root queries
 * for Posts, Poems, Categories, Home (What This Is / How It Started), About,
 * Unified Chronological Streams (`cms502Entries`), and Passwordless Token-Verified
 * Draft Previews (`cms502DraftPreview`).
 *
 * @package CMS_502_Core
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class CMS_502_GraphQL_API {

	/**
	 * Wire hooks.
	 */
	public static function init(): void {
		add_action( 'graphql_register_types', array( __CLASS__, 'register_graphql_schema' ) );
	}

	/**
	 * Register all CMS 502 GraphQL object types, entity fields, and root queries.
	 */
	public static function register_graphql_schema(): void {
		if ( ! function_exists( 'register_graphql_object_type' ) || ! function_exists( 'register_graphql_field' ) ) {
			return;
		}

		// 1. Shared summary types for curated & unified entry lists.
		register_graphql_object_type(
			'Cms502CategorySummary',
			array(
				'description' => __( 'Compact category pill metadata with semantic accent token.', 'cms-502-core' ),
				'fields'      => array(
					'name'        => array( 'type' => 'String' ),
					'slug'        => array( 'type' => 'String' ),
					'accentToken' => array( 'type' => 'String' ),
				),
			)
		);

		register_graphql_object_type(
			'Cms502EntrySummary',
			array(
				'description' => __( 'Unified summary card for either a Post or a Poem.', 'cms-502-core' ),
				'fields'      => array(
					'databaseId'       => array( 'type' => array( 'non_null' => 'Int' ) ),
					'slug'             => array( 'type' => array( 'non_null' => 'String' ) ),
					'title'            => array( 'type' => 'String' ),
					'uri'              => array( 'type' => 'String' ),
					'entityType'       => array(
						'type'        => array( 'non_null' => 'String' ),
						'description' => __( 'Either "post" or "poem".', 'cms-502-core' ),
					),
					'date'             => array( 'type' => 'String' ),
					'summary'          => array( 'type' => 'String' ),
					'epigraph'         => array( 'type' => 'String' ),
					'compositionNote'  => array( 'type' => 'String' ),
					'audioUrl'         => array( 'type' => 'String' ),
					'readingTimeMins'  => array( 'type' => 'Int' ),
					'isFeatured'       => array( 'type' => 'Boolean' ),
					'featuredImageUrl' => array( 'type' => 'String' ),
					'featuredImageAlt' => array( 'type' => 'String' ),
					'categories'       => array(
						'type' => array( 'list_of' => 'Cms502CategorySummary' ),
					),
				),
			)
		);

		// 2. Post (`post`) custom fields.
		register_graphql_object_type(
			'Cms502PostFields',
			array(
				'description' => __( 'Editorial metadata for prose Posts.', 'cms-502-core' ),
				'fields'      => array(
					'readingTimeMins' => array(
						'type'        => array( 'non_null' => 'Int' ),
						'description' => __( 'Automatically estimated reading time in minutes.', 'cms-502-core' ),
					),
					'isFeatured'      => array(
						'type'        => array( 'non_null' => 'Boolean' ),
						'description' => __( 'Whether highlighted on the Home landing page.', 'cms-502-core' ),
					),
				),
			)
		);

		register_graphql_field(
			'Post',
			'postFields',
			array(
				'type'        => 'Cms502PostFields',
				'description' => __( 'CMS 502 prose post metadata.', 'cms-502-core' ),
				'resolve'     => static function ( $source ): array {
					$post_id = self::extract_post_id( $source );
					$mins    = (int) get_post_meta( $post_id, '_cms502_reading_time_mins', true );
					if ( $mins < 1 ) {
						$raw_post = get_post( $post_id );
						$mins     = $raw_post ? CMS_502_Content_Meta::calculate_reading_time( $raw_post->post_content ) : 1;
					}
					return array(
						'readingTimeMins' => $mins,
						'isFeatured'      => (bool) get_post_meta( $post_id, '_cms502_is_featured', true ),
					);
				},
			)
		);

		// 3. Poem (`poem`) custom fields.
		register_graphql_object_type(
			'Cms502PoemFields',
			array(
				'description' => __( 'Framing, stanza preservation, and spoken-word audio fields for Poems.', 'cms-502-core' ),
				'fields'      => array(
					'epigraph'           => array(
						'type'        => 'String',
						'description' => __( 'Optional italic dedication or epigraph above the opening stanza.', 'cms-502-core' ),
					),
					'compositionNote'    => array(
						'type'        => 'String',
						'description' => __( 'Optional place/date note shown beneath the final stanza.', 'cms-502-core' ),
					),
					'audioUrl'           => array(
						'type'        => 'String',
						'description' => __( 'Optional URL to a spoken-word audio recording.', 'cms-502-core' ),
					),
					'preserveWhitespace' => array(
						'type'        => array( 'non_null' => 'Boolean' ),
						'description' => __( 'Whether stanza spacing and indentation must be strictly preserved.', 'cms-502-core' ),
					),
					'isFeatured'         => array(
						'type'        => array( 'non_null' => 'Boolean' ),
						'description' => __( 'Whether highlighted on the Home landing page.', 'cms-502-core' ),
					),
				),
			)
		);

		register_graphql_field(
			'Poem',
			'poemFields',
			array(
				'type'        => 'Cms502PoemFields',
				'description' => __( 'CMS 502 poetry framing and audio metadata.', 'cms-502-core' ),
				'resolve'     => static function ( $source ): array {
					$post_id      = self::extract_post_id( $source );
					$epigraph     = (string) get_post_meta( $post_id, '_cms502_epigraph', true );
					$note         = (string) get_post_meta( $post_id, '_cms502_composition_note', true );
					$audio        = (string) get_post_meta( $post_id, '_cms502_audio_url', true );
					$raw_preserve = get_post_meta( $post_id, '_cms502_preserve_whitespace', true );
					return array(
						'epigraph'           => '' !== $epigraph ? $epigraph : null,
						'compositionNote'    => '' !== $note ? $note : null,
						'audioUrl'           => '' !== $audio ? $audio : null,
						'preserveWhitespace' => ( '' === $raw_preserve ) ? true : (bool) $raw_preserve,
						'isFeatured'         => (bool) get_post_meta( $post_id, '_cms502_is_featured', true ),
					);
				},
			)
		);

		// 4. Category (`category`) custom fields.
		register_graphql_object_type(
			'Cms502CategoryFields',
			array(
				'description' => __( 'Design token & cross-entity count for shared Categories.', 'cms-502-core' ),
				'fields'      => array(
					'accentToken'       => array(
						'type'        => array( 'non_null' => 'String' ),
						'description' => __( 'Semantic design token: neutral, terracotta, sage, slate, or ink.', 'cms-502-core' ),
					),
					'totalEntriesCount' => array(
						'type'        => array( 'non_null' => 'Int' ),
						'description' => __( 'Combined published count across both Posts and Poems.', 'cms-502-core' ),
					),
				),
			)
		);

		register_graphql_field(
			'Category',
			'categoryFields',
			array(
				'type'        => 'Cms502CategoryFields',
				'description' => __( 'CMS 502 category design token and combined entry count.', 'cms-502-core' ),
				'resolve'     => static function ( $source ): array {
					$term_id = isset( $source->term_id ) ? (int) $source->term_id : (int) ( $source->databaseId ?? 0 );
					$accent  = CMS_502_Content_Meta::sanitize_accent_token( get_term_meta( $term_id, '_cms502_accent_token', true ) );

					$count_query = new WP_Query(
						array(
							'post_type'      => array( 'post', 'poem' ),
							'post_status'    => 'publish',
							'cat'            => $term_id,
							'posts_per_page' => 1,
							'fields'         => 'ids',
							'no_found_rows'  => false,
						)
					);

					return array(
						'accentToken'       => $accent,
						'totalEntriesCount' => (int) $count_query->found_posts,
					);
				},
			)
		);

		// 5. Unified Chronological Stream (`RootQuery.cms502Entries`) across Posts + Poems.
		register_graphql_field(
			'RootQuery',
			'cms502Entries',
			array(
				'type'        => array( 'list_of' => 'Cms502EntrySummary' ),
				'description' => __( 'Interleaved chronological river of published Posts and Poems, optionally filtered by entityType, categorySlug, or featured status.', 'cms-502-core' ),
				'args'        => array(
					'first'        => array(
						'type'         => 'Int',
						'defaultValue' => 30,
						'description'  => __( 'Maximum entries to return (1–100).', 'cms-502-core' ),
					),
					'entityType'   => array(
						'type'        => 'String',
						'description' => __( 'Filter by "post", "poem", or omit/"all" for both.', 'cms-502-core' ),
					),
					'categorySlug' => array(
						'type'        => 'String',
						'description' => __( 'Optional shared Category slug filter.', 'cms-502-core' ),
					),
					'onlyFeatured' => array(
						'type'        => 'Boolean',
						'description' => __( 'When true, returns only entries flagged for the Home page.', 'cms-502-core' ),
					),
				),
				'resolve'     => static function ( $root, array $args ): array {
					$limit = isset( $args['first'] ) ? min( 100, max( 1, (int) $args['first'] ) ) : 30;
					$type  = isset( $args['entityType'] ) ? sanitize_key( (string) $args['entityType'] ) : 'all';

					$post_types = in_array( $type, array( 'post', 'poem' ), true )
						? array( $type )
						: array( 'post', 'poem' );

					$query_args = array(
						'post_type'      => $post_types,
						'post_status'    => 'publish',
						'posts_per_page' => $limit,
						'orderby'        => 'date',
						'order'          => 'DESC',
					);

					if ( ! empty( $args['categorySlug'] ) ) {
						$query_args['category_name'] = sanitize_title( (string) $args['categorySlug'] );
					}

					if ( ! empty( $args['onlyFeatured'] ) ) {
						$query_args['meta_key']   = '_cms502_is_featured';
						$query_args['meta_value'] = '1';
					}

					$found = get_posts( $query_args );
					return array_map( array( __CLASS__, 'format_entry_summary' ), $found );
				},
			)
		);

		// 6. Home Page (`Page.homeLandingFields` + `RootQuery.cms502HomePage`).
		$home_fields_shape = array(
			'pageId'          => array( 'type' => 'Int' ),
			'title'           => array( 'type' => 'String' ),
			'heroHeadline'    => array( 'type' => 'String' ),
			'heroSubheadline' => array( 'type' => 'String' ),
			'whatThisIs'      => array(
				'type'        => 'String',
				'description' => __( 'HTML paragraphs explaining what this publication is.', 'cms-502-core' ),
			),
			'howItStarted'    => array(
				'type'        => 'String',
				'description' => __( 'HTML paragraphs telling the origin story of how it started.', 'cms-502-core' ),
			),
			'primaryCtaLabel' => array( 'type' => 'String' ),
			'primaryCtaPath'  => array( 'type' => 'String' ),
			'extraContent'    => array(
				'type'        => 'String',
				'description' => __( 'Rendered Gutenberg block content from the Home page editor.', 'cms-502-core' ),
			),
			'curatedEntries'  => array(
				'type'        => array( 'list_of' => 'Cms502EntrySummary' ),
				'description' => __( 'Hand-picked Posts & Poems (or automatic featured/recent fallback).', 'cms-502-core' ),
			),
		);

		register_graphql_object_type(
			'Cms502HomeLandingFields',
			array(
				'description' => __( 'Design-agnostic semantic fields for the Home landing page.', 'cms-502-core' ),
				'fields'      => $home_fields_shape,
			)
		);

		register_graphql_field(
			'Page',
			'homeLandingFields',
			array(
				'type'        => 'Cms502HomeLandingFields',
				'description' => __( 'Structured landing & origin-story fields when this page is Home.', 'cms-502-core' ),
				'resolve'     => static function ( $source ): ?array {
					$post_id = self::extract_post_id( $source );
					$page    = get_post( $post_id );
					if ( ! $page instanceof WP_Post || ! CMS_502_Content_Meta::is_home_page( $page ) ) {
						return null;
					}
					return self::build_home_payload( $page );
				},
			)
		);

		register_graphql_field(
			'RootQuery',
			'cms502HomePage',
			array(
				'type'        => 'Cms502HomeLandingFields',
				'description' => __( 'Direct convenience resolver for the Home landing & origin-story page.', 'cms-502-core' ),
				'resolve'     => static function (): ?array {
					$front_id = (int) get_option( 'page_on_front' );
					$page     = $front_id > 0 ? get_post( $front_id ) : get_page_by_path( 'home' );
					if ( ! $page instanceof WP_Post || 'publish' !== $page->post_status ) {
						$page = get_page_by_path( 'home' );
					}
					return ( $page instanceof WP_Post ) ? self::build_home_payload( $page ) : null;
				},
			)
		);

		// 7. About Page (`Page.aboutFields` + `RootQuery.cms502AboutPage`).
		register_graphql_object_type(
			'Cms502AboutFields',
			array(
				'description' => __( 'Structured fields for the About page (ready for future design).', 'cms-502-core' ),
				'fields'      => array(
					'pageId'           => array( 'type' => 'Int' ),
					'title'            => array( 'type' => 'String' ),
					'leadStatement'    => array( 'type' => 'String' ),
					'content'          => array( 'type' => 'String' ),
					'colophonNote'     => array( 'type' => 'String' ),
					'featuredImageUrl' => array( 'type' => 'String' ),
					'featuredImageAlt' => array( 'type' => 'String' ),
				),
			)
		);

		register_graphql_field(
			'Page',
			'aboutFields',
			array(
				'type'        => 'Cms502AboutFields',
				'description' => __( 'Structured fields when this page is the About page.', 'cms-502-core' ),
				'resolve'     => static function ( $source ): ?array {
					$post_id = self::extract_post_id( $source );
					$page    = get_post( $post_id );
					if ( ! $page instanceof WP_Post || ! CMS_502_Content_Meta::is_about_page( $page ) ) {
						return null;
					}
					return self::build_about_payload( $page );
				},
			)
		);

		register_graphql_field(
			'RootQuery',
			'cms502AboutPage',
			array(
				'type'        => 'Cms502AboutFields',
				'description' => __( 'Direct convenience resolver for the About page.', 'cms-502-core' ),
				'resolve'     => static function (): ?array {
					$page = get_page_by_path( 'about' );
					return ( $page instanceof WP_Post && 'publish' === $page->post_status )
						? self::build_about_payload( $page )
						: null;
				},
			)
		);

		// 8. Site Overview convenience query (`RootQuery.cms502SiteOverview`).
		register_graphql_object_type(
			'Cms502SiteOverview',
			array(
				'description' => __( 'Global site identity and published entity counts for 502.', 'cms-502-core' ),
				'fields'      => array(
					'siteTitle'           => array( 'type' => 'String' ),
					'siteTagline'         => array( 'type' => 'String' ),
					'frontendUrl'         => array( 'type' => 'String' ),
					'publishedPostsCount' => array( 'type' => array( 'non_null' => 'Int' ) ),
					'publishedPoemsCount' => array( 'type' => array( 'non_null' => 'Int' ) ),
				),
			)
		);

		register_graphql_field(
			'RootQuery',
			'cms502SiteOverview',
			array(
				'type'        => 'Cms502SiteOverview',
				'description' => __( 'Global 502 site identity and published counts.', 'cms-502-core' ),
				'resolve'     => static function (): array {
					$post_counts = wp_count_posts( 'post' );
					$poem_counts = wp_count_posts( 'poem' );
					$opts        = get_option( 'cms_502_settings', array() );

					return array(
						'siteTitle'           => get_bloginfo( 'name' ),
						'siteTagline'         => get_bloginfo( 'description' ),
						'frontendUrl'         => ! empty( $opts['frontend_url'] ) ? $opts['frontend_url'] : null,
						'publishedPostsCount' => isset( $post_counts->publish ) ? (int) $post_counts->publish : 0,
						'publishedPoemsCount' => isset( $poem_counts->publish ) ? (int) $poem_counts->publish : 0,
					);
				},
			)
		);

		// 9. Passwordless Token-Verified Draft Preview (`RootQuery.cms502DraftPreview`).
		register_graphql_object_type(
			'Cms502DraftPreviewPayload',
			array(
				'description' => __( 'Token-verified live draft or autosave snapshot for Jamstack `/preview`.', 'cms-502-core' ),
				'fields'      => array(
					'databaseId'         => array( 'type' => array( 'non_null' => 'Int' ) ),
					'entityType'         => array(
						'type'        => array( 'non_null' => 'String' ),
						'description' => __( '"post", "poem", "home", "about", or "page".', 'cms-502-core' ),
					),
					'status'             => array( 'type' => array( 'non_null' => 'String' ) ),
					'hasAutosaveOverlay' => array( 'type' => array( 'non_null' => 'Boolean' ) ),
					'slug'               => array( 'type' => 'String' ),
					'title'              => array( 'type' => 'String' ),
					'date'               => array( 'type' => 'String' ),
					'modified'           => array( 'type' => 'String' ),
					'excerpt'            => array( 'type' => 'String' ),
					'content'            => array( 'type' => 'String' ),
					'featuredImageUrl'   => array( 'type' => 'String' ),
					'featuredImageAlt'   => array( 'type' => 'String' ),
					'readingTimeMins'    => array( 'type' => 'Int' ),
					'epigraph'           => array( 'type' => 'String' ),
					'compositionNote'    => array( 'type' => 'String' ),
					'audioUrl'           => array( 'type' => 'String' ),
					'preserveWhitespace' => array( 'type' => 'Boolean' ),
					'heroHeadline'       => array( 'type' => 'String' ),
					'heroSubheadline'    => array( 'type' => 'String' ),
					'whatThisIs'         => array( 'type' => 'String' ),
					'howItStarted'       => array( 'type' => 'String' ),
					'primaryCtaLabel'    => array( 'type' => 'String' ),
					'primaryCtaPath'     => array( 'type' => 'String' ),
					'leadStatement'      => array( 'type' => 'String' ),
					'colophonNote'       => array( 'type' => 'String' ),
					'categories'         => array(
						'type' => array( 'list_of' => 'Cms502CategorySummary' ),
					),
				),
			)
		);

		register_graphql_field(
			'RootQuery',
			'cms502DraftPreview',
			array(
				'type'        => 'Cms502DraftPreviewPayload',
				'description' => __( 'Fetches unpublished drafts or newer autosave revisions when validated against CMS_502_PREVIEW_SECRET.', 'cms-502-core' ),
				'args'        => array(
					'id'    => array(
						'type'        => array( 'non_null' => 'Int' ),
						'description' => __( 'WordPress post database ID.', 'cms-502-core' ),
					),
					'token' => array(
						'type'        => array( 'non_null' => 'String' ),
						'description' => __( 'Shared preview secret token (`CMS_502_PREVIEW_SECRET`).', 'cms-502-core' ),
					),
				),
				'resolve'     => static function ( $root, array $args ): ?array {
					$opts     = CMS_502_Jamstack_Sync::get_settings();
					$expected = ! empty( $opts['preview_secret'] ) ? (string) $opts['preview_secret'] : '';
					$provided = isset( $args['token'] ) ? (string) $args['token'] : '';

					if ( '' === $expected || '' === $provided || ! hash_equals( $expected, $provided ) ) {
						throw new \GraphQL\Error\UserError( __( 'Invalid or missing CMS 502 preview token.', 'cms-502-core' ) );
					}

					$post_id = absint( $args['id'] ?? 0 );
					$post    = $post_id > 0 ? get_post( $post_id ) : null;
					if ( ! $post instanceof WP_Post || ! in_array( $post->post_type, array( 'post', 'poem', 'page' ), true ) ) {
						return null;
					}

					// Overlay newer Gutenberg autosave revision when previewing unsaved edits on a published entry.
					$title            = $post->post_title;
					$raw_content      = $post->post_content;
					$raw_excerpt      = $post->post_excerpt;
					$modified_iso     = get_post_modified_time( 'c', true, $post );
					$has_autosave_rev = false;

					$autosave = wp_get_post_autosave( $post->ID );
					if ( $autosave instanceof WP_Post && strtotime( $autosave->post_modified_gmt ) > strtotime( $post->post_modified_gmt ) ) {
						$title            = $autosave->post_title;
						$raw_content      = $autosave->post_content;
						$raw_excerpt      = $autosave->post_excerpt;
						$modified_iso     = get_post_modified_time( 'c', true, $autosave );
						$has_autosave_rev = true;
					}

					$entity_type = $post->post_type;
					if ( 'page' === $post->post_type ) {
						if ( CMS_502_Content_Meta::is_home_page( $post ) ) {
							$entity_type = 'home';
						} elseif ( CMS_502_Content_Meta::is_about_page( $post ) ) {
							$entity_type = 'about';
						}
					}

					$thumb_id  = get_post_thumbnail_id( $post->ID );
					$thumb_url = $thumb_id ? wp_get_attachment_image_url( $thumb_id, 'large' ) : null;
					$thumb_alt = $thumb_id ? (string) get_post_meta( $thumb_id, '_wp_attachment_image_alt', true ) : null;

					$rendered_content = CMS_502_Jamstack_Sync::rewrite_html_internal_anchors(
						apply_filters( 'the_content', $raw_content )
					);

					$raw_preserve = get_post_meta( $post->ID, '_cms502_preserve_whitespace', true );
					$what_raw     = (string) get_post_meta( $post->ID, '_cms502_what_this_is', true );
					$how_raw      = (string) get_post_meta( $post->ID, '_cms502_how_it_started', true );

					return array(
						'databaseId'         => (int) $post->ID,
						'entityType'         => $entity_type,
						'status'             => $post->post_status,
						'hasAutosaveOverlay' => $has_autosave_rev,
						'slug'               => $post->post_name ?: 'draft-' . $post->ID,
						'title'              => $title,
						'date'               => get_the_date( 'c', $post ),
						'modified'           => $modified_iso ?: null,
						'excerpt'            => '' !== trim( $raw_excerpt ) ? $raw_excerpt : null,
						'content'            => $rendered_content,
						'featuredImageUrl'   => $thumb_url ?: null,
						'featuredImageAlt'   => $thumb_alt ?: null,
						'readingTimeMins'    => 'post' === $post->post_type ? CMS_502_Content_Meta::calculate_reading_time( $raw_content ) : null,
						'epigraph'           => 'poem' === $post->post_type ? ( (string) get_post_meta( $post->ID, '_cms502_epigraph', true ) ?: null ) : null,
						'compositionNote'    => 'poem' === $post->post_type ? ( (string) get_post_meta( $post->ID, '_cms502_composition_note', true ) ?: null ) : null,
						'audioUrl'           => 'poem' === $post->post_type ? ( (string) get_post_meta( $post->ID, '_cms502_audio_url', true ) ?: null ) : null,
						'preserveWhitespace' => 'poem' === $post->post_type ? ( ( '' === $raw_preserve ) ? true : (bool) $raw_preserve ) : null,
						'heroHeadline'       => 'home' === $entity_type ? ( (string) get_post_meta( $post->ID, '_cms502_hero_headline', true ) ?: null ) : null,
						'heroSubheadline'    => 'home' === $entity_type ? ( (string) get_post_meta( $post->ID, '_cms502_hero_subheadline', true ) ?: null ) : null,
						'whatThisIs'         => ( 'home' === $entity_type && '' !== trim( $what_raw ) ) ? CMS_502_Jamstack_Sync::rewrite_html_internal_anchors( wpautop( $what_raw ) ) : null,
						'howItStarted'       => ( 'home' === $entity_type && '' !== trim( $how_raw ) ) ? CMS_502_Jamstack_Sync::rewrite_html_internal_anchors( wpautop( $how_raw ) ) : null,
						'primaryCtaLabel'    => 'home' === $entity_type ? ( (string) get_post_meta( $post->ID, '_cms502_primary_cta_label', true ) ?: null ) : null,
						'primaryCtaPath'     => 'home' === $entity_type ? ( (string) get_post_meta( $post->ID, '_cms502_primary_cta_path', true ) ?: null ) : null,
						'leadStatement'      => 'about' === $entity_type ? ( (string) get_post_meta( $post->ID, '_cms502_lead_statement', true ) ?: null ) : null,
						'colophonNote'       => 'about' === $entity_type ? ( (string) get_post_meta( $post->ID, '_cms502_colophon_note', true ) ?: null ) : null,
						'categories'         => self::extract_category_summaries( $post->ID ),
					);
				},
			)
		);
	}

	/**
	 * Safely extract a WordPress post database ID from a WPGraphQL Post model.
	 *
	 * @param mixed $source WPGraphQL model source.
	 * @return int
	 */
	private static function extract_post_id( $source ): int {
		if ( isset( $source->databaseId ) ) {
			return (int) $source->databaseId;
		}
		if ( isset( $source->ID ) ) {
			return (int) $source->ID;
		}
		return 0;
	}

	/**
	 * Build compact category summaries with semantic accent tokens for a post ID.
	 *
	 * @param int $post_id Post or Poem ID.
	 * @return array<int, array<string, string>>
	 */
	private static function extract_category_summaries( int $post_id ): array {
		$terms = get_the_terms( $post_id, 'category' );
		$cats  = array();
		if ( is_array( $terms ) ) {
			foreach ( $terms as $term ) {
				$cats[] = array(
					'name'        => $term->name,
					'slug'        => $term->slug,
					'accentToken' => CMS_502_Content_Meta::sanitize_accent_token( get_term_meta( $term->term_id, '_cms502_accent_token', true ) ),
				);
			}
		}
		return $cats;
	}

	/**
	 * Assemble Home landing page GraphQL payload with curated/fallback entries.
	 *
	 * @param WP_Post $page Home WP_Post object.
	 * @return array<string, mixed>
	 */
	private static function build_home_payload( WP_Post $page ): array {
		$what_raw = (string) get_post_meta( $page->ID, '_cms502_what_this_is', true );
		$how_raw  = (string) get_post_meta( $page->ID, '_cms502_how_it_started', true );

		$curated_ids = get_post_meta( $page->ID, '_cms502_curated_entry_ids', true );
		$entries     = array();

		if ( is_array( $curated_ids ) && ! empty( $curated_ids ) ) {
			$entries = get_posts(
				array(
					'post_type'      => array( 'post', 'poem' ),
					'post_status'    => 'publish',
					'post__in'       => array_map( 'absint', $curated_ids ),
					'orderby'        => 'post__in',
					'posts_per_page' => 12,
				)
			);
		}

		// Fallback 1: entries flagged `is_featured`.
		if ( empty( $entries ) ) {
			$entries = get_posts(
				array(
					'post_type'      => array( 'post', 'poem' ),
					'post_status'    => 'publish',
					'meta_key'       => '_cms502_is_featured',
					'meta_value'     => '1',
					'posts_per_page' => 6,
					'orderby'        => 'date',
					'order'          => 'DESC',
				)
			);
		}

		// Fallback 2: latest published Posts & Poems.
		if ( empty( $entries ) ) {
			$entries = get_posts(
				array(
					'post_type'      => array( 'post', 'poem' ),
					'post_status'    => 'publish',
					'posts_per_page' => 6,
					'orderby'        => 'date',
					'order'          => 'DESC',
				)
			);
		}

		$summaries = array_map( array( __CLASS__, 'format_entry_summary' ), $entries );

		return array(
			'pageId'          => (int) $page->ID,
			'title'           => get_the_title( $page ),
			'heroHeadline'    => (string) get_post_meta( $page->ID, '_cms502_hero_headline', true ) ?: get_bloginfo( 'name' ),
			'heroSubheadline' => (string) get_post_meta( $page->ID, '_cms502_hero_subheadline', true ) ?: get_bloginfo( 'description' ),
			'whatThisIs'      => '' !== trim( $what_raw ) ? CMS_502_Jamstack_Sync::rewrite_html_internal_anchors( wpautop( $what_raw ) ) : null,
			'howItStarted'    => '' !== trim( $how_raw ) ? CMS_502_Jamstack_Sync::rewrite_html_internal_anchors( wpautop( $how_raw ) ) : null,
			'primaryCtaLabel' => (string) get_post_meta( $page->ID, '_cms502_primary_cta_label', true ) ?: null,
			'primaryCtaPath'  => (string) get_post_meta( $page->ID, '_cms502_primary_cta_path', true ) ?: null,
			'extraContent'    => CMS_502_Jamstack_Sync::rewrite_html_internal_anchors( apply_filters( 'the_content', $page->post_content ) ),
			'curatedEntries'  => $summaries,
		);
	}

	/**
	 * Assemble About page GraphQL payload.
	 *
	 * @param WP_Post $page About WP_Post object.
	 * @return array<string, mixed>
	 */
	private static function build_about_payload( WP_Post $page ): array {
		$thumb_id  = get_post_thumbnail_id( $page->ID );
		$thumb_url = $thumb_id ? wp_get_attachment_image_url( $thumb_id, 'large' ) : null;
		$thumb_alt = $thumb_id ? (string) get_post_meta( $thumb_id, '_wp_attachment_image_alt', true ) : null;

		$lead     = (string) get_post_meta( $page->ID, '_cms502_lead_statement', true );
		$colophon = (string) get_post_meta( $page->ID, '_cms502_colophon_note', true );

		return array(
			'pageId'           => (int) $page->ID,
			'title'            => get_the_title( $page ),
			'leadStatement'    => '' !== $lead ? $lead : null,
			'content'          => CMS_502_Jamstack_Sync::rewrite_html_internal_anchors( apply_filters( 'the_content', $page->post_content ) ),
			'colophonNote'     => '' !== $colophon ? $colophon : null,
			'featuredImageUrl' => $thumb_url ?: null,
			'featuredImageAlt' => $thumb_alt ?: null,
		);
	}

	/**
	 * Format a `post` or `poem` WP_Post into `Cms502EntrySummary`.
	 *
	 * @param WP_Post $entry Post or Poem object.
	 * @return array<string, mixed>
	 */
	public static function format_entry_summary( WP_Post $entry ): array {
		$is_poem   = ( 'poem' === $entry->post_type );
		$thumb_id  = get_post_thumbnail_id( $entry->ID );
		$thumb_url = $thumb_id ? wp_get_attachment_image_url( $thumb_id, 'large' ) : null;
		$thumb_alt = $thumb_id ? (string) get_post_meta( $thumb_id, '_wp_attachment_image_alt', true ) : null;

		$uri_prefix = $is_poem ? '/poems/' : '/posts/';
		$summary    = has_excerpt( $entry )
			? get_the_excerpt( $entry )
			: wp_trim_words( wp_strip_all_tags( $entry->post_content ), $is_poem ? 22 : 30 );

		return array(
			'databaseId'       => (int) $entry->ID,
			'slug'             => $entry->post_name,
			'title'            => get_the_title( $entry ),
			'uri'              => $uri_prefix . $entry->post_name,
			'entityType'       => $entry->post_type,
			'date'             => get_the_date( 'c', $entry ),
			'summary'          => $summary,
			'epigraph'         => $is_poem ? ( (string) get_post_meta( $entry->ID, '_cms502_epigraph', true ) ?: null ) : null,
			'compositionNote'  => $is_poem ? ( (string) get_post_meta( $entry->ID, '_cms502_composition_note', true ) ?: null ) : null,
			'audioUrl'         => $is_poem ? ( (string) get_post_meta( $entry->ID, '_cms502_audio_url', true ) ?: null ) : null,
			'readingTimeMins'  => ! $is_poem ? max( 1, (int) get_post_meta( $entry->ID, '_cms502_reading_time_mins', true ) ) : null,
			'isFeatured'       => (bool) get_post_meta( $entry->ID, '_cms502_is_featured', true ),
			'featuredImageUrl' => $thumb_url ?: null,
			'featuredImageAlt' => $thumb_alt ?: null,
			'categories'       => self::extract_category_summaries( $entry->ID ),
		);
	}
}
