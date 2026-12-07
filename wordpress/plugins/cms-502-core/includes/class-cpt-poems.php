<?php
/**
 * Custom Post Type Registration — Poems (& Extensible Sibling Entities)
 *
 * Separates Poetry (`poem`) from Prose (`post`) while sharing thematic
 * Categories (`category`) and exposing first-class WPGraphQL types.
 *
 * @package CMS_502_Core
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class CMS_502_CPT_Poems {

	/**
	 * Wire hooks.
	 */
	public static function init(): void {
		add_action( 'init', array( __CLASS__, 'register_post_types' ) );
		add_action( 'pre_get_posts', array( __CLASS__, 'include_poems_in_category_queries' ) );
	}

	/**
	 * Register `poem` CPT (and any future declarative sibling entities).
	 */
	public static function register_post_types(): void {
		$poem_labels = array(
			'name'                  => _x( 'Poems', 'Post type general name', 'cms-502-core' ),
			'singular_name'         => _x( 'Poem', 'Post type singular name', 'cms-502-core' ),
			'menu_name'             => _x( 'Poems', 'Admin Menu text', 'cms-502-core' ),
			'name_admin_bar'        => _x( 'Poem', 'Add New on Toolbar', 'cms-502-core' ),
			'add_new'               => __( 'Add New Poem', 'cms-502-core' ),
			'add_new_item'          => __( 'Compose New Poem', 'cms-502-core' ),
			'new_item'              => __( 'New Poem', 'cms-502-core' ),
			'edit_item'             => __( 'Edit Poem', 'cms-502-core' ),
			'view_item'             => __( 'View Poem', 'cms-502-core' ),
			'all_items'             => __( 'All Poems', 'cms-502-core' ),
			'search_items'          => __( 'Search Poems', 'cms-502-core' ),
			'not_found'             => __( 'No poems found.', 'cms-502-core' ),
			'not_found_in_trash'    => __( 'No poems found in Trash.', 'cms-502-core' ),
			'featured_image'        => __( 'Poem Artwork / Companion Image', 'cms-502-core' ),
			'set_featured_image'    => __( 'Set companion artwork', 'cms-502-core' ),
			'remove_featured_image' => __( 'Remove companion artwork', 'cms-502-core' ),
		);

		$poem_args = array(
			'labels'              => $poem_labels,
			'description'         => __( 'Poetry entries with stanza and line-break preservation.', 'cms-502-core' ),
			'public'              => true,
			'publicly_queryable'  => true,
			'show_ui'             => true,
			'show_in_menu'        => true,
			'query_var'           => true,
			'rewrite'             => array(
				'slug'       => 'poems',
				'with_front' => false,
			),
			'capability_type'     => 'post',
			'has_archive'         => true,
			'hierarchical'        => false,
			'menu_position'       => 6, // Directly beneath Posts (5).
			'menu_icon'           => 'dashicons-book-alt',
			'supports'            => array(
				'title',
				'editor',
				'thumbnail',
				'excerpt',
				'author',
				'revisions',
				'custom-fields',
			),
			'taxonomies'          => array( 'category' ),
			'show_in_rest'        => true,
			'rest_base'           => 'poems',
			// Default Gutenberg canvas starts directly with a stanza-friendly Verse block.
			'template'            => array(
				array(
					'core/verse',
					array(
						'placeholder' => "Write your stanzas here…\nPress Enter for a line break, double Enter for a new stanza.",
					),
				),
			),
			// Native WPGraphQL registration.
			'show_in_graphql'     => true,
			'graphql_single_name' => 'poem',
			'graphql_plural_name' => 'poems',
		);

		register_post_type( 'poem', $poem_args );

		/**
		 * Extensible registry: allows adding future simplistic entities (e.g. `fragment`, `story`)
		 * via a simple associative array without touching core architecture.
		 */
		$extra_entities = apply_filters( 'cms_502_extra_entities', array() );
		if ( is_array( $extra_entities ) ) {
			foreach ( $extra_entities as $slug => $config ) {
				if ( is_string( $slug ) && is_array( $config ) && ! post_type_exists( $slug ) ) {
					register_post_type( sanitize_key( $slug ), $config );
				}
			}
		}
	}

	/**
	 * Ensure shared Category queries include both `post` and `poem`.
	 *
	 * @param WP_Query $query Current query instance.
	 */
	public static function include_poems_in_category_queries( WP_Query $query ): void {
		if ( is_admin() || ! $query->is_category() ) {
			return;
		}

		$post_type = $query->get( 'post_type' );
		if ( empty( $post_type ) ) {
			$query->set( 'post_type', array( 'post', 'poem' ) );
		}
	}
}
