<?php
/**
 * UI class for WP Agentic AI CMS
 *
 * @package AGENTIC_AI_CMS
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class AGENTIC_AI_CMS_UI
 */
class AGENTIC_AI_CMS_UI {
	/**
	 * Constructor
	 */
	public function __construct() {
		// フロントエンドのアセット登録
		add_action( 'init', array( $this, 'register_frontend_assets' ) );

		// フロントエンドのアセット読み込み
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_frontend_assets' ) );
	}

	/**
	 * フロントエンドのアセット登録
	 */
	public function register_frontend_assets() {
		// フロントエンドスクリプトの登録
		wp_register_script(
			'agentic-ai-cms-frontend',
			WP_AGENTIC_AI_CMS_PLUGIN_URL . 'build/frontend/frontend.js',
			array( 'jquery' ),
			WP_AGENTIC_AI_CMS_VERSION,
			true
		);

		// Tailwind CSSのスタイルを登録
		wp_register_style(
			'agentic-ai-cms-tailwind',
			WP_AGENTIC_AI_CMS_PLUGIN_URL . 'build/styles/tailwind.css',
			array(),
			WP_AGENTIC_AI_CMS_VERSION
		);

		// スクリプトのローカライズ
		wp_localize_script(
			'agentic-ai-cms-frontend',
			'wpAwsAiFlow',
			array(
				'apiNonce' => wp_create_nonce( 'wp_rest' ),
				'apiUrl'   => rest_url( 'agentic-ai-cms/v1/settings' ),
				'ajaxUrl'  => admin_url( 'admin-ajax.php' ),
				'ajaxNonce' => wp_create_nonce( 'wp_agentic_ai_cms_ajax' ),
				'strings'  => array(
					'saveSuccess' => __( '設定が保存されました。', 'agentic-ai-cms' ),
					'saveError'   => __( '設定の保存に失敗しました。', 'agentic-ai-cms' ),
					'testSuccess' => __( '接続テストが成功しました。', 'agentic-ai-cms' ),
					'testError'   => __( '接続テストが失敗しました。', 'agentic-ai-cms' ),
					'confirmReset' => __( '設定をリセットしますか？', 'agentic-ai-cms' ),
					'confirmDelete' => __( '削除しますか？', 'agentic-ai-cms' ),
					'loadError'   => __( '設定の読み込みに失敗しました。', 'agentic-ai-cms' ),
				),
				'debug'    => WP_AGENTIC_AI_CMS_DEBUG,
			)
		);
	}

	/**
	 * フロントエンドのアセット読み込み
	 */
	public function enqueue_frontend_assets() {
		// フロントエンドスクリプトの読み込み
		wp_enqueue_script( 'agentic-ai-cms-frontend' );

		// フロントエンドスタイルの読み込み
		wp_enqueue_style( 'agentic-ai-cms-tailwind' );
	}
}
