<?php
/**
 * REST API関連クラス
 *
 * @package WpAgenticAICMS
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class AGENTIC_AI_CMS_API
 */
class AGENTIC_AI_CMS_API {
	/**
	 * プラグインのバージョン
	 *
	 * @var string
	 */
	private $version;

	/**
	 * 管理画面インスタンス
	 *
	 * @var AGENTIC_AI_CMS_Admin
	 */
	private $admin;

	/**
	 * コンストラクタ
	 *
	 * @param string                $version プラグインのバージョン
	 * @param AGENTIC_AI_CMS_Admin $admin   管理画面インスタンス
	 */
	public function __construct( $version, $admin ) {
		$this->version = $version;
		$this->admin   = $admin;
		
		// デバッグ情報
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'Agentic AI CMS API class initialized' );
		}
		
		$this->init_hooks();
	}

	/**
	 * フックの初期化
	 */
	private function init_hooks() {
		add_action( 'rest_api_init', array( $this, 'init_rest_api' ) );
		add_action( 'wp', array( $this, 'handle_locale_request' ) );
		
		// デバッグ情報
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'Agentic AI CMS: Hooks registered' );
		}
	}

	/**
	 * REST APIの初期化
	 */
	public function init_rest_api() {
		// デバッグ情報を出力
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'Initializing REST API for agentic-ai-cms' );
		}

		// ロケールエンドポイントを登録
		register_rest_route( 'agentic-ai-cms/v1', '/locales/(?P<ns>[a-zA-Z0-9_-]+)/(?P<lang>[a-zA-Z0-9_-]+)', array(
			'methods' => 'GET',
			'callback' => array( $this, 'serve_locale_file_rest' ),
			'permission_callback' => '__return_true',
		) );

		// REST APIルートを登録
		if ( method_exists( $this->admin, 'register_rest_routes' ) ) {
			$this->admin->register_rest_routes();

			// デバッグ情報を出力
			if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
				global $wp_rest_server;
				if ( isset( $wp_rest_server ) ) {
					$routes = $wp_rest_server->get_routes();
					$registered_routes = array();
					foreach ( $routes as $route => $handlers ) {
						if ( strpos( $route, 'agentic-ai-cms' ) !== false ) {
							$registered_routes[] = $route;
						}
					}
					error_log( 'Registered REST routes for agentic-ai-cms: ' . print_r( $registered_routes, true ) );
				}
			}
		} else {
			error_log( 'register_rest_routes method not found in admin class' );
		}
	}

	/**
	 * REST API経由でロケールファイルを配信
	 *
	 * @param WP_REST_Request $request リクエスト.
	 * @return WP_REST_Response
	 */
	public function serve_locale_file_rest( $request ) {
		$ns = sanitize_file_name( $request->get_param( 'ns' ) );
		$lang = sanitize_file_name( $request->get_param( 'lang' ) );

		// 許可されたネームスペースと言語をチェック
		$allowed_ns = array( 'translation', 'prompts' );
		$allowed_langs = array( 'en', 'ja' );

		if ( ! in_array( $ns, $allowed_ns, true ) || ! in_array( $lang, $allowed_langs, true ) ) {
			return new WP_Error( 'invalid_params', 'Invalid namespace or language', array( 'status' => 404 ) );
		}

		// ファイルパスを構築
		$file_path = WP_AGENTIC_AI_CMS_PLUGIN_DIR . "build/locales/{$ns}/{$lang}.yaml";

		if ( ! file_exists( $file_path ) ) {
			return new WP_Error( 'file_not_found', 'Locale file not found', array( 'status' => 404 ) );
		}

		// ファイル内容を読み込み
		$content = file_get_contents( $file_path );

		// レスポンスを作成
		$response = new WP_REST_Response( $content );
		$response->set_headers( array(
			'Content-Type' => 'application/x-yaml; charset=utf-8',
			'Cache-Control' => 'public, max-age=3600',
		) );

		return $response;
	}

	/**
	 * ロケールリクエストを処理
	 */
	public function handle_locale_request() {
		// デバッグ情報
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( "Agentic AI CMS: handle_locale_request called" );
			error_log( "Agentic AI CMS: GET params: " . print_r( $_GET, true ) );
		}

		if ( isset( $_GET['agentic_locale_ns'] ) && isset( $_GET['agentic_locale_lang'] ) ) {
			if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
				error_log( "Agentic AI CMS: Serving locale file" );
			}
			$this->serve_locale_file( $_GET['agentic_locale_ns'], $_GET['agentic_locale_lang'] );
		}
	}

	/**
	 * ロケールファイルを配信
	 *
	 * @param string $ns   ネームスペース.
	 * @param string $lang 言語.
	 */
	private function serve_locale_file( $ns, $lang ) {
		// サニタイズ
		$ns = sanitize_file_name( $ns );
		$lang = sanitize_file_name( $lang );

		// 許可されたネームスペースと言語をチェック
		$allowed_ns = array( 'translation', 'prompts' );
		$allowed_langs = array( 'en', 'ja' );

		if ( ! in_array( $ns, $allowed_ns, true ) || ! in_array( $lang, $allowed_langs, true ) ) {
			status_header( 404 );
			exit;
		}

		// ファイルパスを構築 (build配下を使用)
		$file_path = WP_AGENTIC_AI_CMS_PLUGIN_DIR . "build/locales/{$ns}/{$lang}.yaml";

		// デバッグ情報
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( "Agentic AI CMS: Looking for locale file at: {$file_path}" );
			error_log( "Agentic AI CMS: Plugin dir: " . WP_AGENTIC_AI_CMS_PLUGIN_DIR );
			error_log( "Agentic AI CMS: File exists: " . ( file_exists( $file_path ) ? 'yes' : 'no' ) );
		}

		if ( ! file_exists( $file_path ) ) {
			status_header( 404 );
			exit;
		}

		// ヘッダーを設定
		header( 'Content-Type: application/x-yaml; charset=utf-8' );
		header( 'Cache-Control: public, max-age=3600' );

		// ファイルを出力
		readfile( $file_path );
		exit;
	}
}
