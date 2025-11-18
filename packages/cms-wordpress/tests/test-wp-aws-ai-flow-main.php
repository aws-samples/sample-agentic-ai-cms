<?php
/**
 * Class TestWPAwsAiFlowMain
 *
 * @package WpAgenticAICMS
 */

/**
 * Main plugin test case.
 */
class TestWPAwsAiFlowMain extends PHPUnit\Framework\TestCase {

	/**
	 * Main plugin instance.
	 *
	 * @var AGENTIC_AI_CMS
	 */
	private $plugin;

	/**
	 * Set up.
	 */
	public function setUp(): void {
		parent::setUp();
		$this->plugin = AGENTIC_AI_CMS::get_instance();
	}

	/**
	 * Test plugin initialization.
	 */
	public function test_plugin_initialization() {
		$this->assertInstanceOf( 'AGENTIC_AI_CMS', $this->plugin );
	}

	/**
	 * Test plugin version property.
	 */
	public function test_plugin_version_property() {
		$reflection = new ReflectionClass( $this->plugin );
		$version_property = $reflection->getProperty( 'version' );
		$version_property->setAccessible( true );

		$this->assertEquals( '1.0.0', $version_property->getValue( $this->plugin ) );
	}

	/**
	 * Test plugin singleton pattern.
	 */
	public function test_plugin_singleton() {
		$instance1 = AGENTIC_AI_CMS::get_instance();
		$instance2 = AGENTIC_AI_CMS::get_instance();

		$this->assertSame( $instance1, $instance2 );
	}

	/**
	 * Test plugin constants.
	 */
	public function test_plugin_constants() {
		// Check if plugin constants are defined
		$this->assertTrue( defined( 'WP_AGENTIC_AI_CMS_VERSION' ) );
		$this->assertTrue( defined( 'WP_AGENTIC_AI_CMS_PLUGIN_DIR' ) );
		$this->assertTrue( defined( 'WP_AGENTIC_AI_CMS_PLUGIN_URL' ) );
		$this->assertTrue( defined( 'WP_AGENTIC_AI_CMS_DEBUG' ) );
	}

	/**
	 * Test plugin file paths.
	 */
	public function test_plugin_file_paths() {
		// Check if main plugin file exists
		$plugin_file = WP_AGENTIC_AI_CMS_PLUGIN_DIR . 'agentic-ai-cms.php';
		$this->assertTrue( file_exists( $plugin_file ) );

		// Check if includes directory exists
		$includes_dir = WP_AGENTIC_AI_CMS_PLUGIN_DIR . 'includes/';
		$this->assertTrue( is_dir( $includes_dir ) );
	}

	/**
	 * Test plugin dependencies.
	 */
	public function test_plugin_dependencies() {
		// Check if required classes exist
		$this->assertTrue( class_exists( 'AGENTIC_AI_CMS_Admin' ) );
		$this->assertTrue( class_exists( 'AGENTIC_AI_CMS_API' ) );
		$this->assertTrue( class_exists( 'AGENTIC_AI_CMS_UI' ) );
		$this->assertTrue( class_exists( 'AGENTIC_AI_CMS_Media' ) );
		$this->assertTrue( class_exists( 'AGENTIC_AI_CMS_Hooks' ) );
	}

	/**
	 * Test plugin component initialization.
	 */
	public function test_plugin_components() {
		// Check if components are properly initialized
		$this->assertInstanceOf( 'AGENTIC_AI_CMS_Admin', $this->plugin->admin );
		$this->assertInstanceOf( 'AGENTIC_AI_CMS_UI', $this->plugin->ui );
		$this->assertInstanceOf( 'AGENTIC_AI_CMS_Media', $this->plugin->media );
		$this->assertInstanceOf( 'AGENTIC_AI_CMS_Hooks', $this->plugin->hooks );
		$this->assertInstanceOf( 'AGENTIC_AI_CMS_API', $this->plugin->api );
	}

	/**
	 * Test plugin version constant.
	 */
	public function test_plugin_version_constant() {
		$this->assertEquals( '1.0.0', WP_AGENTIC_AI_CMS_VERSION );
	}

	/**
	 * Test WordPress functions are available.
	 */
	public function test_wordpress_functions_available() {
		// Test that WordPress core functions are available
		$this->assertTrue( function_exists( 'wp_insert_post' ) );
		$this->assertTrue( function_exists( 'get_option' ) );
		$this->assertTrue( function_exists( 'add_action' ) );
		$this->assertTrue( function_exists( 'wp_create_nonce' ) );
	}

	/**
	 * Test WordPress constants are defined.
	 */
	public function test_wordpress_constants() {
		// Test that WordPress core constants are defined
		$this->assertTrue( defined( 'ABSPATH' ) );
		$this->assertTrue( defined( 'WP_DEBUG' ) );
	}
}
