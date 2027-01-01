<?php
/**
 * Plugin Name:       CMS 502 — Headless Blog & Poetry Core
 * Plugin URI:        https://example.com/cms-502
 * Description:       Minimalist headless CMS architecture for wp-jamstack-cms-502. Registers the Poems entity, structured Home (Origin Story) & About fields, WPGraphQL schema extensions, a distraction-free writing studio, and GitHub-dispatched builds with draft previews.
 * Version:           1.0.0
 * Requires at least: 6.4
 * Requires PHP:      8.1
 * Author:            502 Editorial
 * Text Domain:       cms-502-core
 *
 * @package CMS_502_Core
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'CMS_502_VERSION', '1.0.0' );
define( 'CMS_502_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'CMS_502_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

require_once CMS_502_PLUGIN_DIR . 'includes/class-cpt-poems.php';
require_once CMS_502_PLUGIN_DIR . 'includes/class-content-meta.php';
require_once CMS_502_PLUGIN_DIR . 'includes/class-graphql-api.php';
require_once CMS_502_PLUGIN_DIR . 'includes/class-studio-ux.php';
require_once CMS_502_PLUGIN_DIR . 'includes/class-jamstack-sync.php';

/**
 * Boot all CMS 502 modules.
 */
function cms_502_boot_plugin(): void {
	CMS_502_CPT_Poems::init();
	CMS_502_Content_Meta::init();
	CMS_502_GraphQL_API::init();
	CMS_502_Studio_UX::init();
	CMS_502_Jamstack_Sync::init();
}
add_action( 'plugins_loaded', 'cms_502_boot_plugin' );

/**
 * Flush rewrite rules and seed safe defaults on plugin activation.
 */
function cms_502_activate_plugin(): void {
	CMS_502_CPT_Poems::register_post_types();

	$settings = get_option( 'cms_502_settings', array() );
	if ( empty( $settings['preview_secret'] ) ) {
		$settings['preview_secret'] = wp_generate_password( 32, false );
	}
	if ( ! isset( $settings['frontend_url'] ) ) {
		$settings['frontend_url'] = 'http://localhost:4321';
	}
	if ( ! isset( $settings['auto_deploy_on_publish'] ) ) {
		$settings['auto_deploy_on_publish'] = 1;
	}
	if ( ! isset( $settings['deploy_debounce_seconds'] ) ) {
		$settings['deploy_debounce_seconds'] = 60;
	}
	update_option( 'cms_502_settings', $settings );

	flush_rewrite_rules();
}
register_activation_hook( __FILE__, 'cms_502_activate_plugin' );

/**
 * Flush rewrite rules on plugin deactivation.
 */
function cms_502_deactivate_plugin(): void {
	flush_rewrite_rules();
}
register_deactivation_hook( __FILE__, 'cms_502_deactivate_plugin' );

/**
 * Display a gentle admin prompt if WPGraphQL is not yet active.
 */
function cms_502_check_wpgraphql_dependency(): void {
	if ( class_exists( 'WPGraphQL' ) || ! current_user_can( 'install_plugins' ) ) {
		return;
	}

	$install_url = admin_url( 'plugin-install.php?s=wp-graphql&tab=search&type=term' );
	?>
	<div class="notice notice-warning">
		<p>
			<strong>CMS 502 Headless Core:</strong>
			Please install and activate the free <strong>WPGraphQL</strong> plugin so your Jamstack frontend can fetch Posts, Poems, Home, and About content.
			<a href="<?php echo esc_url( $install_url ); ?>">Install WPGraphQL &rarr;</a>
		</p>
	</div>
	<?php
}
add_action( 'admin_notices', 'cms_502_check_wpgraphql_dependency' );
