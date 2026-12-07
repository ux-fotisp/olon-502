<?php
/**
 * CMS 502 Headless Studio — Theme Functions
 *
 * Configures Gutenberg editor ergonomics, featured images, and WPGraphQL-ready
 * navigation menu locations while keeping the frontend strictly headless.
 *
 * @package CMS_502_Headless
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Register headless theme supports and editorial menus.
 */
function cms_502_theme_setup(): void {
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails', array( 'post', 'poem', 'page' ) );
	add_theme_support( 'editor-styles' );
	add_editor_style( 'editor-style.css' );

	add_theme_support(
		'html5',
		array(
			'gallery',
			'caption',
			'style',
			'script',
		)
	);

	// Exposed automatically in WPGraphQL as MenuLocationEnum: PRIMARY and FOOTER.
	register_nav_menus(
		array(
			'primary' => __( 'Primary Navigation (Header)', 'cms-502-headless' ),
			'footer'  => __( 'Footer Navigation', 'cms-502-headless' ),
		)
	);
}
add_action( 'after_setup_theme', 'cms_502_theme_setup' );

/**
 * Curate allowed Gutenberg blocks so authors get a calm, focused writing canvas
 * tailored to Poems vs. Prose Posts & Pages (removing 60+ legacy widget blocks).
 *
 * @param bool|string[]           $allowed_block_types Array of block type slugs, or boolean.
 * @param WP_Block_Editor_Context $editor_context      The current block editor context.
 * @return bool|string[]
 */
function cms_502_curate_allowed_blocks( $allowed_block_types, $editor_context ) {
	if ( empty( $editor_context->post ) ) {
		return $allowed_block_types;
	}

	$post_type = $editor_context->post->post_type;

	// Poetry canvas: strictly stanza, verse, image, audio, and quiet dividers.
	if ( 'poem' === $post_type ) {
		return apply_filters(
			'cms_502_poem_allowed_blocks',
			array(
				'core/verse',
				'core/paragraph',
				'core/quote',
				'core/separator',
				'core/spacer',
				'core/image',
				'core/audio',
				'core/heading',
			)
		);
	}

	// Prose Posts & Singleton Pages (Home / About): clean editorial blocks without legacy clutter.
	if ( in_array( $post_type, array( 'post', 'page' ), true ) ) {
		return apply_filters(
			'cms_502_editorial_allowed_blocks',
			array(
				'core/paragraph',
				'core/heading',
				'core/list',
				'core/list-item',
				'core/quote',
				'core/pullquote',
				'core/verse',
				'core/image',
				'core/gallery',
				'core/audio',
				'core/separator',
				'core/spacer',
				'core/code',
				'core/preformatted',
				'core/buttons',
				'core/button',
				'core/columns',
				'core/column',
				'core/group',
				'core/embed',
			)
		);
	}

	return $allowed_block_types;
}
add_filter( 'allowed_block_types_all', 'cms_502_curate_allowed_blocks', 10, 2 );
