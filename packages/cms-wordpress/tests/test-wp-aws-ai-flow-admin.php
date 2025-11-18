<?php
/**
 * Class TestWPAwsAiFlowAdmin
 *
 * @package WpAgenticAICMS
 */

/**
 * Admin test case.
 */
class TestWPAwsAiFlowAdmin extends PHPUnit\Framework\TestCase {

	/**
	 * Admin instance.
	 *
	 * @var AGENTIC_AI_CMS_Admin
	 */
	private $admin;

	/**
	 * Set up.
	 */
	public function setUp(): void {
		parent::setUp();
		$this->admin = new AGENTIC_AI_CMS_Admin();
	}

	/**
	 * Test admin initialization.
	 */
	public function test_admin_initialization() {
		$this->assertInstanceOf( 'AGENTIC_AI_CMS_Admin', $this->admin );
	}

	/**
	 * Test admin hooks registration.
	 */
	public function test_admin_hooks() {
		// Check if admin_menu hook is registered
		$this->assertGreaterThan( 0, has_action( 'admin_menu', array( $this->admin, 'add_admin_menu' ) ) );

		// Check if admin_init hook is registered
		$this->assertGreaterThan( 0, has_action( 'admin_init', array( $this->admin, 'register_settings' ) ) );

		// Check if admin_enqueue_scripts hook is registered
		$this->assertGreaterThan( 0, has_action( 'admin_enqueue_scripts', array( $this->admin, 'enqueue_admin_assets' ) ) );
	}

	/**
	 * Test check_admin_permission method.
	 */
	public function test_check_admin_permission_method_exists() {
		$this->assertTrue( method_exists( $this->admin, 'check_admin_permission' ) );
	}

	/**
	 * Test register_rest_routes method.
	 */
	public function test_register_rest_routes_method_exists() {
		$this->assertTrue( method_exists( $this->admin, 'register_rest_routes' ) );
	}

	/**
	 * Test render_dashboard_page method.
	 */
	public function test_render_dashboard_page_method_exists() {
		$this->assertTrue( method_exists( $this->admin, 'render_dashboard_page' ) );
	}

	/**
	 * Test render_settings_page method.
	 */
	public function test_render_settings_page_method_exists() {
		$this->assertTrue( method_exists( $this->admin, 'render_settings_page' ) );
	}

	/**
	 * Test dashboard page rendering.
	 */
	public function test_dashboard_page_rendering() {
		// Start output buffering
		ob_start();

		// Call dashboard page method
		$this->admin->render_dashboard_page();

		$output = ob_get_clean();

		// Check if output contains expected elements
		$this->assertNotEmpty( $output );
		$this->assertStringContainsString( 'agentic-ai-cms-dashboard', $output );
	}

	/**
	 * Test settings page rendering.
	 */
	public function test_settings_page_rendering() {
		// Start output buffering
		ob_start();

		// Call settings page method
		$this->admin->render_settings_page();

		$output = ob_get_clean();

		// Check if output contains expected elements
		$this->assertNotEmpty( $output );
		$this->assertStringContainsString( 'agentic-ai-cms-settings', $output );
	}

	/**
	 * Test settings sanitization.
	 */
	public function test_settings_sanitization() {
		$test_settings = array(
			'providers' => array(
				'aws' => array(
					'access_key' => 'test_key',
					'secret_key' => 'test_secret',
				),
			),
			'ai' => array(
				'model' => 'claude-3-sonnet',
				'temperature' => '0.7',
			),
		);

		$sanitized = $this->admin->sanitize_settings( $test_settings );

		$this->assertIsArray( $sanitized );
		$this->assertArrayHasKey( 'providers', $sanitized );
		$this->assertArrayHasKey( 'ai', $sanitized );
	}

	/**
	 * Test WordPress admin functions are available.
	 */
	public function test_wordpress_admin_functions_available() {
		// Test that WordPress admin functions are available
		$this->assertTrue( function_exists( 'add_menu_page' ) );
		$this->assertTrue( function_exists( 'register_setting' ) );
		$this->assertTrue( function_exists( 'wp_enqueue_script' ) );
		$this->assertTrue( function_exists( 'wp_enqueue_style' ) );
	}
}
