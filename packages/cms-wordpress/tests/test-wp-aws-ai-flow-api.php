<?php
/**
 * Class TestWPAwsAiFlowAPI
 *
 * @package WpAgenticAICMS
 */

/**
 * API test case.
 */
class TestWPAwsAiFlowAPI extends PHPUnit\Framework\TestCase {

	/**
	 * API instance.
	 *
	 * @var AGENTIC_AI_CMS_API
	 */
	private $api;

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

		// Create admin instance
		$this->admin = new AGENTIC_AI_CMS_Admin();

		// Create API instance
		$this->api = new AGENTIC_AI_CMS_API( '1.0.0', $this->admin );
	}

	/**
	 * Test for check_admin_permission method exists.
	 */
	public function test_check_admin_permission_method_exists() {
		$this->assertTrue( method_exists( $this->admin, 'check_admin_permission' ) );
	}

	/**
	 * Test API initialization.
	 */
	public function test_api_initialization() {
		$this->assertInstanceOf( 'AGENTIC_AI_CMS_API', $this->api );
	}

	/**
	 * Test REST API initialization hook.
	 */
	public function test_rest_api_init_hook() {
		// Check if the hook is registered
		$this->assertEquals( 10, has_action( 'rest_api_init', array( $this->api, 'init_rest_api' ) ) );
	}

	/**
	 * Test version property.
	 */
	public function test_version_property() {
		$reflection = new ReflectionClass( $this->api );
		$version_property = $reflection->getProperty( 'version' );
		$version_property->setAccessible( true );

		$this->assertEquals( '1.0.0', $version_property->getValue( $this->api ) );
	}

	/**
	 * Test admin property.
	 */
	public function test_admin_property() {
		$reflection = new ReflectionClass( $this->api );
		$admin_property = $reflection->getProperty( 'admin' );
		$admin_property->setAccessible( true );

		$this->assertInstanceOf( 'AGENTIC_AI_CMS_Admin', $admin_property->getValue( $this->api ) );
	}

	/**
	 * Test init_rest_api method exists.
	 */
	public function test_init_rest_api_method_exists() {
		$this->assertTrue( method_exists( $this->api, 'init_rest_api' ) );
	}

	/**
	 * Test API constructor parameters.
	 */
	public function test_api_constructor_parameters() {
		// Test that API was constructed with correct parameters
		$reflection = new ReflectionClass( $this->api );

		$version_property = $reflection->getProperty( 'version' );
		$version_property->setAccessible( true );
		$this->assertEquals( '1.0.0', $version_property->getValue( $this->api ) );

		$admin_property = $reflection->getProperty( 'admin' );
		$admin_property->setAccessible( true );
		$this->assertSame( $this->admin, $admin_property->getValue( $this->api ) );
	}

	/**
	 * Test WordPress REST API functions are available.
	 */
	public function test_wordpress_rest_api_functions_available() {
		// Test that WordPress REST API functions are available
		$this->assertTrue( function_exists( 'register_rest_route' ) );
		$this->assertTrue( function_exists( 'rest_url' ) );
		$this->assertTrue( function_exists( 'wp_create_nonce' ) );
		$this->assertTrue( class_exists( 'WP_REST_Request' ) );
		$this->assertTrue( class_exists( 'WP_REST_Response' ) );
	}

	/**
	 * Test WordPress permission functions are available.
	 */
	public function test_wordpress_permission_functions_available() {
		// Test that WordPress permission functions are available
		$this->assertTrue( function_exists( 'current_user_can' ) );
		$this->assertTrue( function_exists( 'is_user_logged_in' ) );
		$this->assertTrue( function_exists( 'wp_get_current_user' ) );
	}
}
