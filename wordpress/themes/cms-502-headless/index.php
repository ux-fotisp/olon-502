<?php
/**
 * CMS 502 Headless Theme — Public Fallback & Headless Redirect Router
 *
 * When `redirect_public_frontend` is enabled in Settings -> Jamstack 502,
 * stray visitors to the WordPress URL are redirected cleanly to the Jamstack site.
 * During local setup (or when viewing backend status), displays a calm API status card.
 *
 * @package CMS_502_Headless
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$cms_502_opts = get_option( 'cms_502_settings', array() );
$frontend_url = ! empty( $cms_502_opts['frontend_url'] ) ? untrailingslashit( $cms_502_opts['frontend_url'] ) : '';
$should_lock  = ! empty( $cms_502_opts['redirect_public_frontend'] );

if ( $should_lock && $frontend_url && ! is_user_logged_in() ) {
	$request_uri = isset( $_SERVER['REQUEST_URI'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '/';
	wp_redirect( esc_url_raw( $frontend_url . $request_uri ), 302 );
	exit;
}

$graphql_active = class_exists( 'WPGraphQL' );
$graphql_url    = home_url( '/graphql' );
$admin_url      = admin_url();
?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<meta name="robots" content="noindex, nofollow">
	<title><?php echo esc_html( get_bloginfo( 'name' ) ); ?> — Headless CMS</title>
	<style>
		body {
			margin: 0;
			min-height: 100vh;
			display: grid;
			place-items: center;
			background: #faf8f5;
			color: #1c1b19;
			font-family: Georgia, "Iowan Old Style", serif;
			padding: 1.5rem;
		}
		.card {
			max-width: 520px;
			width: 100%;
			background: #ffffff;
			border: 1px solid #e3ded5;
			border-radius: 12px;
			padding: 2.25rem;
			box-shadow: 0 8px 30px rgba(28, 27, 25, 0.04);
		}
		.eyebrow {
			font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
			font-size: 0.75rem;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			color: #a65a3e;
			margin: 0 0 0.5rem;
			font-weight: 600;
		}
		h1 {
			font-weight: 400;
			font-size: 1.75rem;
			margin: 0 0 0.75rem;
		}
		p {
			color: #5c5852;
			font-size: 1rem;
			line-height: 1.6;
			margin: 0 0 1.5rem;
		}
		.status {
			font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
			font-size: 0.85rem;
			background: #f5f2ec;
			border-radius: 8px;
			padding: 0.85rem 1rem;
			margin-bottom: 1.5rem;
		}
		.actions {
			display: flex;
			flex-wrap: wrap;
			gap: 0.75rem;
			font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
		}
		.btn {
			display: inline-block;
			text-decoration: none;
			font-size: 0.875rem;
			font-weight: 500;
			padding: 0.6rem 1.1rem;
			border-radius: 6px;
			border: 1px solid #1c1b19;
			background: #1c1b19;
			color: #faf8f5;
		}
		.btn-secondary {
			background: transparent;
			color: #1c1b19;
			border-color: #d4cec3;
		}
	</style>
</head>
<body>
	<main class="card">
		<p class="eyebrow">Headless WordPress Backend</p>
		<h1><?php echo esc_html( get_bloginfo( 'name' ) ); ?></h1>
		<p>This WordPress instance runs exclusively as the private writing studio and GraphQL content API for Posts, Poems, Home, and About.</p>
		<div class="status">
			<strong>WPGraphQL Endpoint:</strong>
			<?php if ( $graphql_active ) : ?>
				Active at <code><?php echo esc_html( $graphql_url ); ?></code>
			<?php else : ?>
				<em>Inactive — activate WPGraphQL in Plugins</em>
			<?php endif; ?>
		</div>
		<div class="actions">
			<a class="btn" href="<?php echo esc_url( $admin_url ); ?>">Open Writing Studio</a>
			<?php if ( $frontend_url ) : ?>
				<a class="btn btn-secondary" href="<?php echo esc_url( $frontend_url ); ?>">View Jamstack Site</a>
			<?php endif; ?>
		</div>
	</main>
</body>
</html>
