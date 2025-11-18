<?php
/**
 * フック管理クラス
 *
 * @package WpAgenticAICMS
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class AGENTIC_AI_CMS_Hooks
 */
class AGENTIC_AI_CMS_Hooks {
	/**
	 * プラグインのバージョン
	 *
	 * @var string
	 */
	private $version;

	/**
	 * コンストラクタ
	 *
	 * @param string $version プラグインのバージョン
	 */
	public function __construct( $version ) {
		$this->version = $version;
		$this->init_hooks();
	}

	/**
	 * フックの初期化
	 */
	private function init_hooks() {
		add_action( 'plugins_loaded', array( $this, 'load_textdomain' ) );
	}

	/**
	 * テキストドメインの読み込み
	 */
	public function load_textdomain() {
		load_plugin_textdomain(
			'agentic-ai-cms',
			false,
			dirname( plugin_basename( WP_AGENTIC_AI_CMS_PLUGIN_DIR ) ) . '/languages/'
		);
	}
}
