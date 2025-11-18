<?php
/**
 * Main plugin class.
 *
 * @package WpAgenticAICMS
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class AGENTIC_AI_CMS
 */
class AGENTIC_AI_CMS {
	/**
	 * インスタンス
	 *
	 * @var AGENTIC_AI_CMS
	 */
	private static $instance = null;

	/**
	 * 管理画面インスタンス
	 *
	 * @var AGENTIC_AI_CMS_Admin
	 */
	public $admin = null;

	/**
	 * UIインスタンス
	 *
	 * @var AGENTIC_AI_CMS_UI
	 */
	public $ui = null;

	/**
	 * メディア処理インスタンス
	 *
	 * @var AGENTIC_AI_CMS_Media
	 */
	public $media = null;

	/**
	 * フック管理インスタンス
	 *
	 * @var AGENTIC_AI_CMS_Hooks
	 */
	public $hooks = null;

	/**
	 * API管理インスタンス
	 *
	 * @var AGENTIC_AI_CMS_API
	 */
	public $api = null;

	/**
	 * プラグインのバージョン
	 *
	 * @since    1.0.0
	 * @access   protected
	 * @var      string    $version    プラグインのバージョン
	 */
	protected $version;

	/**
	 * シングルトンインスタンスを取得
	 *
	 * @return AGENTIC_AI_CMS
	 */
	public static function get_instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * コンストラクタ
	 */
	private function __construct() {
		$this->version = '1.0.0';
		$this->define_constants();
		$this->load_dependencies();
		$this->initialize_components();
	}

	/**
	 * 定数の定義
	 */
	private function define_constants() {
		if ( ! defined( 'WP_AGENTIC_AI_CMS_VERSION' ) ) {
			define( 'WP_AGENTIC_AI_CMS_VERSION', '1.0.0' );
		}
		if ( ! defined( 'WP_AGENTIC_AI_CMS_PLUGIN_DIR' ) ) {
			define( 'WP_AGENTIC_AI_CMS_PLUGIN_DIR', plugin_dir_path( dirname( __FILE__ ) ) );
		}
		if ( ! defined( 'WP_AGENTIC_AI_CMS_PLUGIN_URL' ) ) {
			define( 'WP_AGENTIC_AI_CMS_PLUGIN_URL', plugin_dir_url( dirname( __FILE__ ) ) );
		}
		if ( ! defined( 'WP_AGENTIC_AI_CMS_DEBUG' ) ) {
			define( 'WP_AGENTIC_AI_CMS_DEBUG', defined( 'WP_DEBUG' ) && WP_DEBUG );
		}
	}

	/**
	 * 依存関係を読み込む
	 */
	private function load_dependencies() {
		// コアモジュール
		require_once WP_AGENTIC_AI_CMS_PLUGIN_DIR . 'includes/core/class-agentic-ai-cms-hooks.php';

		// 管理画面
		require_once WP_AGENTIC_AI_CMS_PLUGIN_DIR . 'includes/admin/class-agentic-ai-cms-admin.php';

		// フロントエンド
		require_once WP_AGENTIC_AI_CMS_PLUGIN_DIR . 'includes/frontend/class-agentic-ai-cms-ui.php';

		// メディア
		require_once WP_AGENTIC_AI_CMS_PLUGIN_DIR . 'includes/media/class-agentic-ai-cms-media.php';

		// API
		require_once WP_AGENTIC_AI_CMS_PLUGIN_DIR . 'includes/api/class-agentic-ai-cms-api.php';
	}

	/**
	 * コンポーネントの初期化
	 */
	private function initialize_components() {
		// フック管理
		$this->hooks = new AGENTIC_AI_CMS_Hooks( $this->version );

		// 管理画面
		$this->admin = new AGENTIC_AI_CMS_Admin();

		// フロントエンド
		$this->ui = new AGENTIC_AI_CMS_UI();

		// メディア処理
		$this->media = new AGENTIC_AI_CMS_Media( $this->version );

		// API管理
		$this->api = new AGENTIC_AI_CMS_API( $this->version, $this->admin );
	}
}
