<?php
/**
 * PHPUnit bootstrap file for agentic-ai-cms plugin
 *
 * This bootstrap file provides WordPress function mocks for testing
 * without requiring a full WordPress installation.
 *
 * @package WpAgenticAICMS
 */

// Load Composer autoloader
require_once dirname( __DIR__ ) . '/vendor/autoload.php';

// Define WordPress constants if not already defined
if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', dirname( __DIR__ ) . '/' );
}

if ( ! defined( 'WP_DEBUG' ) ) {
	define( 'WP_DEBUG', true );
}

if ( ! defined( 'WP_CONTENT_DIR' ) ) {
	define( 'WP_CONTENT_DIR', ABSPATH . 'wp-content' );
}

if ( ! defined( 'WP_PLUGIN_DIR' ) ) {
	define( 'WP_PLUGIN_DIR', WP_CONTENT_DIR . '/plugins' );
}

if ( ! defined( 'WP_TESTS_DOMAIN' ) ) {
	define( 'WP_TESTS_DOMAIN', 'example.org' );
}

if ( ! defined( 'WP_TESTS_EMAIL' ) ) {
	define( 'WP_TESTS_EMAIL', 'admin@example.org' );
}

if ( ! defined( 'WP_TESTS_TITLE' ) ) {
	define( 'WP_TESTS_TITLE', 'Test Blog' );
}

// Prevent constant redefinition errors
if ( ! defined( 'WP_AGENTIC_AI_CMS_VERSION' ) ) {
	define( 'WP_AGENTIC_AI_CMS_VERSION', '1.0.0' );
}

if ( ! defined( 'WP_AGENTIC_AI_CMS_PLUGIN_DIR' ) ) {
	define( 'WP_AGENTIC_AI_CMS_PLUGIN_DIR', dirname( __DIR__ ) . '/' );
}

if ( ! defined( 'WP_AGENTIC_AI_CMS_PLUGIN_URL' ) ) {
	define( 'WP_AGENTIC_AI_CMS_PLUGIN_URL', 'https://example.org/wp-content/plugins/agentic-ai-cms/' );
}

if ( ! defined( 'WP_AGENTIC_AI_CMS_DEBUG' ) ) {
	define( 'WP_AGENTIC_AI_CMS_DEBUG', true );
}

// Mock WordPress functions for testing
if ( ! function_exists( 'add_action' ) ) {
	function add_action( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'add_filter' ) ) {
	function add_filter( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'has_action' ) ) {
	function has_action( $hook, $callback = false ) {
		// Mock implementation - return priority if action exists
		return 10;
	}
}

if ( ! function_exists( 'has_filter' ) ) {
	function has_filter( $hook, $callback = false ) {
		// Mock implementation - return priority if filter exists
		return 10;
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	function apply_filters( $hook, $value, ...$args ) {
		// Mock implementation - just return the value
		return $value;
	}
}

if ( ! function_exists( 'do_action' ) ) {
	function do_action( $hook, ...$args ) {
		// Mock implementation
		return null;
	}
}

if ( ! function_exists( 'register_activation_hook' ) ) {
	function register_activation_hook( $file, $function ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'register_deactivation_hook' ) ) {
	function register_deactivation_hook( $file, $function ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( '__' ) ) {
	function __( $text, $domain = 'default' ) {
		// Mock implementation - just return the text
		return $text;
	}
}

if ( ! function_exists( '_e' ) ) {
	function _e( $text, $domain = 'default' ) {
		// Mock implementation - echo the text
		echo $text;
	}
}

if ( ! function_exists( 'esc_html' ) ) {
	function esc_html( $text ) {
		// Mock implementation
		return htmlspecialchars( $text, ENT_QUOTES, 'UTF-8' );
	}
}

if ( ! function_exists( 'esc_attr' ) ) {
	function esc_attr( $text ) {
		// Mock implementation
		return htmlspecialchars( $text, ENT_QUOTES, 'UTF-8' );
	}
}

if ( ! function_exists( 'esc_url' ) ) {
	function esc_url( $url, $protocols = null, $_context = 'display' ) {
		// Mock implementation
		return filter_var( $url, FILTER_SANITIZE_URL );
	}
}

if ( ! function_exists( 'wp_insert_post' ) ) {
	function wp_insert_post( $postarr, $wp_error = false ) {
		// Mock implementation - return a fake post ID
		return 123;
	}
}

if ( ! function_exists( 'get_option' ) ) {
	function get_option( $option, $default = false ) {
		// Mock implementation
		return $default;
	}
}

if ( ! function_exists( 'update_option' ) ) {
	function update_option( $option, $value, $autoload = null ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'wp_create_nonce' ) ) {
	function wp_create_nonce( $action = -1 ) {
		// Mock implementation
		return 'mock_nonce_' . md5( $action );
	}
}

if ( ! function_exists( 'register_rest_route' ) ) {
	function register_rest_route( $namespace, $route, $args = array(), $override = false ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'rest_url' ) ) {
	function rest_url( $path = '', $scheme = 'rest' ) {
		// Mock implementation
		return 'https://example.org/wp-json/' . ltrim( $path, '/' );
	}
}

if ( ! function_exists( 'current_user_can' ) ) {
	function current_user_can( $capability, ...$args ) {
		// Mock implementation - return true for testing
		return true;
	}
}

if ( ! function_exists( 'is_user_logged_in' ) ) {
	function is_user_logged_in() {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'wp_get_current_user' ) ) {
	function wp_get_current_user() {
		// Mock implementation
		return (object) array(
			'ID' => 1,
			'user_login' => 'admin',
			'user_email' => 'admin@example.org',
		);
	}
}

if ( ! function_exists( 'add_menu_page' ) ) {
	function add_menu_page( $page_title, $menu_title, $capability, $menu_slug, $function = '', $icon_url = '', $position = null ) {
		// Mock implementation
		return $menu_slug;
	}
}

if ( ! function_exists( 'add_submenu_page' ) ) {
	function add_submenu_page( $parent_slug, $page_title, $menu_title, $capability, $menu_slug, $function = '' ) {
		// Mock implementation
		return $menu_slug;
	}
}

if ( ! function_exists( 'register_setting' ) ) {
	function register_setting( $option_group, $option_name, $args = array() ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'wp_enqueue_script' ) ) {
	function wp_enqueue_script( $handle, $src = '', $deps = array(), $ver = false, $in_footer = false ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'wp_register_script' ) ) {
	function wp_register_script( $handle, $src, $deps = array(), $ver = false, $in_footer = false ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'wp_enqueue_style' ) ) {
	function wp_enqueue_style( $handle, $src = '', $deps = array(), $ver = false, $media = 'all' ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'wp_register_style' ) ) {
	function wp_register_style( $handle, $src, $deps = array(), $ver = false, $media = 'all' ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'wp_localize_script' ) ) {
	function wp_localize_script( $handle, $object_name, $l10n ) {
		// Mock implementation
		return true;
	}
}

if ( ! function_exists( 'sanitize_text_field' ) ) {
	function sanitize_text_field( $str ) {
		// Mock implementation
		return trim( strip_tags( $str ) );
	}
}

if ( ! function_exists( 'plugin_basename' ) ) {
	function plugin_basename( $file ) {
		// Mock implementation
		return basename( dirname( $file ) ) . '/' . basename( $file );
	}
}

if ( ! function_exists( 'is_plugin_active' ) ) {
	function is_plugin_active( $plugin ) {
		// Mock implementation - assume plugin is active for testing
		return true;
	}
}

if ( ! function_exists( 'plugin_dir_path' ) ) {
	function plugin_dir_path( $file ) {
		// Mock implementation
		return dirname( $file ) . '/';
	}
}

if ( ! function_exists( 'plugin_dir_url' ) ) {
	function plugin_dir_url( $file ) {
		// Mock implementation
		return 'https://example.org/wp-content/plugins/' . basename( dirname( $file ) ) . '/';
	}
}

if ( ! function_exists( 'get_admin_page_title' ) ) {
	function get_admin_page_title() {
		// Mock implementation
		return 'Test Admin Page';
	}
}

if ( ! function_exists( 'admin_url' ) ) {
	function admin_url( $path = '', $scheme = 'admin' ) {
		// Mock implementation
		return 'https://example.org/wp-admin/' . ltrim( $path, '/' );
	}
}

if ( ! function_exists( 'error_log' ) ) {
	function error_log( $message, $message_type = 0, $destination = null, $extra_headers = null ) {
		// Mock implementation - just echo for testing
		echo "ERROR_LOG: $message" . PHP_EOL;
	}
}

// Mock WordPress classes
if ( ! class_exists( 'WP_REST_Request' ) ) {
	class WP_REST_Request {
		public function __construct( $method = '', $route = '', $attributes = array() ) {
			// Mock implementation
		}
	}
}

if ( ! class_exists( 'WP_REST_Response' ) ) {
	class WP_REST_Response {
		public function __construct( $data = null, $status = 200, $headers = array() ) {
			// Mock implementation
		}
	}
}

// Load the plugin classes manually to avoid dependency issues
$includes_dir = dirname( __DIR__ ) . '/includes/';

// Load core classes first
if ( file_exists( $includes_dir . 'core/class-agentic-ai-cms-hooks.php' ) ) {
	require_once $includes_dir . 'core/class-agentic-ai-cms-hooks.php';
}

if ( file_exists( $includes_dir . 'admin/class-agentic-ai-cms-admin.php' ) ) {
	require_once $includes_dir . 'admin/class-agentic-ai-cms-admin.php';
}

if ( file_exists( $includes_dir . 'frontend/class-agentic-ai-cms-ui.php' ) ) {
	require_once $includes_dir . 'frontend/class-agentic-ai-cms-ui.php';
}

if ( file_exists( $includes_dir . 'media/class-agentic-ai-cms-media.php' ) ) {
	require_once $includes_dir . 'media/class-agentic-ai-cms-media.php';
}

if ( file_exists( $includes_dir . 'api/class-agentic-ai-cms-api.php' ) ) {
	require_once $includes_dir . 'api/class-agentic-ai-cms-api.php';
}

if ( file_exists( $includes_dir . 'class-agentic-ai-cms.php' ) ) {
	require_once $includes_dir . 'class-agentic-ai-cms.php';
}

echo "Plugin classes loaded with mocked WordPress functions" . PHP_EOL;
