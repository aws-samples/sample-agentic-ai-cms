<?php
/**
 * Admin class for WP Agentic AI CMS
 *
 * @package AGENTIC_AI_CMS
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class AGENTIC_AI_CMS_Admin
 */
class AGENTIC_AI_CMS_Admin {
	/**
	 * Constructor
	 */
	public function __construct() {
		add_action( 'admin_menu', array( $this, 'add_admin_menu' ) );
		add_action( 'admin_init', array( $this, 'register_settings' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
		add_action( 'enqueue_block_editor_assets', array( $this, 'enqueue_editor_assets' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_styles' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_scripts' ) );
	}

	/**
	 * Add admin menu
	 */
	public function add_admin_menu() {
		// SVGアイコンをbase64エンコードして使用
		$icon_svg = '<svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 256 256" height="20" width="20" xmlns="http://www.w3.org/2000/svg"><path d="M48,64a8,8,0,0,1,8-8H72V40a8,8,0,0,1,16,0V56h16a8,8,0,0,1,0,16H88V88a8,8,0,0,1-16,0V72H56A8,8,0,0,1,48,64ZM184,192h-8v-8a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0v-8h8a8,8,0,0,0,0-16Zm56-48H224V128a8,8,0,0,0-16,0v16H192a8,8,0,0,0,0,16h16v16a8,8,0,0,0,16,0V160h16a8,8,0,0,0,0-16ZM219.31,80,80,219.31a16,16,0,0,1-22.62,0L36.68,198.63a16,16,0,0,1,0-22.63L176,36.69a16,16,0,0,1,22.63,0l20.68,20.68A16,16,0,0,1,219.31,80Zm-54.63,32L144,91.31l-96,96L68.68,208ZM208,68.69,187.31,48l-32,32L176,100.69Z"></path></svg>';
		$icon_base64 = 'data:image/svg+xml;base64,' . base64_encode( $icon_svg );

		add_menu_page(
			__( 'Agentic AI CMS', 'agentic-ai-cms' ),
			__( 'Agentic AI CMS', 'agentic-ai-cms' ),
			'manage_options',
			'agentic-ai-cms',
			array( $this, 'render_dashboard_page' ),
			$icon_base64,
			30
		);

		add_submenu_page(
			'agentic-ai-cms',
			__( 'Admin Settings', 'agentic-ai-cms' ),
			__( 'Admin Settings', 'agentic-ai-cms' ),
			'manage_options',
			'agentic-ai-cms-admin-settings',
			array( $this, 'render_admin_settings_page' )
		);

		add_submenu_page(
			'agentic-ai-cms',
			__( 'User Authentication', 'agentic-ai-cms' ),
			__( 'User Authentication', 'agentic-ai-cms' ),
			'edit_posts',
			'agentic-ai-cms-settings',
			array( $this, 'render_settings_page' )
		);
	}

	/**
	 * ダッシュボードページのレンダリング
	 */
	public function render_dashboard_page() {
		?>
		<div class="wrap">
			<h1><?php echo esc_html( get_admin_page_title() ); ?></h1>
			<div id="agentic-ai-cms-dashboard"></div>
		</div>
		<?php
	}

	/**
	 * 管理者設定ページのレンダリング
	 */
	public function render_admin_settings_page() {
		?>
		<div class="wrap">
			<h1><?php echo esc_html( get_admin_page_title() ); ?></h1>
			<div id="agentic-ai-cms-admin-settings"></div>
		</div>
		<?php
	}

	/**
	 * 設定ページのレンダリング
	 */
	public function render_settings_page() {
		?>
		<div class="wrap">
			<h1><?php echo esc_html( get_admin_page_title() ); ?></h1>
			<?php if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) : ?>
			<div class="notice notice-info is-dismissible">
				<p>デバッグモードが有効です。APIエンドポイント: <?php echo esc_html( rest_url( 'agentic-ai-cms/v1/settings' ) ); ?></p>
			</div>
			<?php endif; ?>
			<div id="agentic-ai-cms-settings"></div>
		</div>
		<?php
	}

	/**
	 * 設定の登録
	 */
	public function register_settings() {
		register_setting(
			'wp_agentic_ai_cms_settings',
			'wp_agentic_ai_cms_settings',
			array(
				'type'              => 'array',
				'sanitize_callback' => array( $this, 'sanitize_settings' ),
				'default'           => array(),
			)
		);
	}

	/**
	 * 設定のサニタイズ
	 *
	 * @param array $settings 設定配列
	 * @return array サニタイズされた設定配列
	 */
	public function sanitize_settings( $settings ) {
		if ( ! is_array( $settings ) ) {
			return array();
		}

		$sanitized = array();

		// プロバイダー設定のサニタイズ
		if ( isset( $settings['providers'] ) && is_array( $settings['providers'] ) ) {
			$sanitized['providers'] = array();

			foreach ( $settings['providers'] as $provider => $credentials ) {
				if ( ! is_array( $credentials ) ) {
					continue;
				}

				$sanitized['providers'][ $provider ] = array();

				foreach ( $credentials as $key => $value ) {
					$sanitized['providers'][ $provider ][ $key ] = sanitize_text_field( $value );
				}
			}
		}

		// AI設定のサニタイズ
		if ( isset( $settings['ai'] ) && is_array( $settings['ai'] ) ) {
			$sanitized['ai'] = array();

			foreach ( $settings['ai'] as $key => $value ) {
				if ( is_array( $value ) ) {
					$sanitized['ai'][ $key ] = array();

					foreach ( $value as $sub_key => $sub_value ) {
						$sanitized['ai'][ $key ][ $sub_key ] = sanitize_text_field( $sub_value );
					}
				} else {
					$sanitized['ai'][ $key ] = sanitize_text_field( $value );
				}
			}
		}

		return $sanitized;
	}

	/**
	 * 管理画面アセットの登録と読み込み
	 *
	 * @param string $hook_suffix 現在の管理画面のフックサフィックス
	 */
	public function enqueue_admin_assets( $hook_suffix ) {
		// プラグインの管理画面でのみアセットを読み込む
		if ( strpos( $hook_suffix, 'agentic-ai-cms' ) === false ) {
			return;
		}

		// Tailwind CSSのスタイルを登録
		wp_register_style(
			'agentic-ai-cms-tailwind',
			WP_AGENTIC_AI_CMS_PLUGIN_URL . 'build/styles/tailwind.css',
			array(),
			WP_AGENTIC_AI_CMS_VERSION
		);

		// Amplify UI CSSのスタイルを登録
		wp_register_style(
			'aws-amplify-ui-react',
			'https://unpkg.com/@aws-amplify/ui-react@6.0.0/dist/styles.css',
			array(),
			'6.0.0'
		);

		// ダッシュボード用のスクリプトを登録
		wp_register_script(
			'agentic-ai-cms-admin-dashboard',
			WP_AGENTIC_AI_CMS_PLUGIN_URL . 'build/admin/dashboard.js',
			array( 'wp-element', 'wp-components', 'wp-i18n', 'wp-api-fetch' ),
			WP_AGENTIC_AI_CMS_VERSION,
			true
		);

		// 管理者設定ページ用のスクリプトを登録
		wp_register_script(
			'agentic-ai-cms-admin-admin-settings',
			WP_AGENTIC_AI_CMS_PLUGIN_URL . 'build/admin/admin-settings.js',
			array( 'wp-element', 'wp-components', 'wp-i18n', 'wp-api-fetch' ),
			WP_AGENTIC_AI_CMS_VERSION,
			true
		);

		// 設定ページ用のスクリプトを登録
		wp_register_script(
			'agentic-ai-cms-admin-settings',
			WP_AGENTIC_AI_CMS_PLUGIN_URL . 'build/admin/settings.js',
			array( 'wp-element', 'wp-components', 'wp-i18n', 'wp-api-fetch' ),
			WP_AGENTIC_AI_CMS_VERSION,
			true
		);

		// スクリプトのローカライズ
		wp_localize_script(
			'agentic-ai-cms-admin-dashboard',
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

		wp_localize_script(
			'agentic-ai-cms-admin-admin-settings',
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

		wp_localize_script(
			'agentic-ai-cms-admin-settings',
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

		// 共通のスタイルを読み込み
		wp_enqueue_style( 'agentic-ai-cms-tailwind' );
		wp_enqueue_style( 'aws-amplify-ui-react' );

		// ダッシュボードページの場合
		if ( $hook_suffix === 'toplevel_page_agentic-ai-cms' ) {
			wp_enqueue_script( 'agentic-ai-cms-admin-dashboard' );
		}

		// 管理者設定ページの場合
		if ( $hook_suffix === 'agentic-ai-cms_page_agentic-ai-cms-admin-settings' ) {
			wp_enqueue_script( 'agentic-ai-cms-admin-admin-settings' );
		}

		// ユーザー認証設定ページの場合
		if ( $hook_suffix === 'agentic-ai-cms_page_agentic-ai-cms-settings' ) {
			wp_enqueue_script( 'agentic-ai-cms-admin-settings' );
		}
	}

	/**
	 * エディタアセットの登録と読み込み
	 */
	public function enqueue_editor_assets() {
		// エディタ用のTailwind CSSスタイルを登録
		wp_register_style(
			'agentic-ai-cms-editor-tailwind',
			WP_AGENTIC_AI_CMS_PLUGIN_URL . 'build/styles/tailwind.css',
			array(),
			WP_AGENTIC_AI_CMS_VERSION
		);

		// エディタ用のスクリプトを登録
		wp_register_script(
			'agentic-ai-cms-editor',
			WP_AGENTIC_AI_CMS_PLUGIN_URL . 'build/frontend/editor.js',
			array( 'wp-blocks', 'wp-element', 'wp-editor', 'wp-components', 'wp-i18n' ),
			WP_AGENTIC_AI_CMS_VERSION,
			true
		);

		// スクリプトのローカライズ
		wp_localize_script(
			'agentic-ai-cms-editor',
			'wpAwsAiFlow',
			array(
				'apiNonce' => wp_create_nonce( 'wp_rest' ),
				'apiUrl'   => rest_url( 'agentic-ai-cms/v1' ),
				'debug'    => WP_AGENTIC_AI_CMS_DEBUG,
			)
		);

		// エディタ用のスタイルとスクリプトを読み込み
		wp_enqueue_style( 'agentic-ai-cms-editor-tailwind' );
		wp_enqueue_script( 'agentic-ai-cms-editor' );
	}

	/**
	 * REST APIルートを登録
	 */
	public function register_rest_routes() {
		// デバッグ情報を出力
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'Registering REST API routes for agentic-ai-cms' );
		}

		// 名前空間を登録
		$namespace = 'agentic-ai-cms/v1';

		// 設定エンドポイントを登録
		register_rest_route(
			$namespace,
			'/settings',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( $this, 'get_plugin_settings' ),
					'permission_callback' => array( $this, 'check_admin_permission' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'update_settings' ),
					'permission_callback' => array( $this, 'check_admin_permission' ),
				),
			)
		);

		// 接続テスト用のエンドポイントを追加
		register_rest_route(
			$namespace,
			'/test-connection',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'test_connection' ),
				'permission_callback' => array( $this, 'check_admin_permission' ),
			)
		);

		// 登録されたルートを確認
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
				error_log( 'Available REST routes for agentic-ai-cms: ' . print_r( $registered_routes, true ) );
			}
		}
	}

	/**
	 * 管理者権限をチェック
	 */
	public function check_admin_permission() {
		// メディアページからもアクセスできるよう、編集権限があればOKにする
		$has_permission = current_user_can( 'edit_posts' );
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'Checking permission: ' . ( $has_permission ? 'true' : 'false' ) );
		}
		return $has_permission;
	}

	/**
	 * プラグイン設定を取得
	 */
	public function get_plugin_settings( $request ) {
		// デバッグ情報を出力
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'Getting plugin settings from REST API endpoint' );
			error_log( 'Request: ' . print_r( $request, true ) );
		}

		$settings = get_option( 'wp_agentic_ai_cms_settings', array() );

		// デフォルト設定を準備
		$default_settings = array(
			'apiKey' => '',
			'apiUrl' => '',
			'authType' => 'cognito',
			'cognitoSettings' => array(
				'userPoolId' => '',
				'userPoolClientId' => '',
				'identityPoolId' => '',
				'region' => '',
			),
			'agentCoreRuntimeArn' => '',
		);

		// 保存された設定とデフォルト設定をマージ
		$merged_settings = array_merge( $default_settings, $settings );
		
		// cognitoSettingsを個別にマージ
		if ( isset($settings['cognitoSettings']) && is_array($settings['cognitoSettings']) ) {
			$merged_settings['cognitoSettings'] = array_merge(
				$default_settings['cognitoSettings'],
				$settings['cognitoSettings']
			);
		}

		// デバッグ情報を出力
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'Raw settings from DB: ' . print_r( $settings, true ) );
			error_log( 'Default settings: ' . print_r( $default_settings, true ) );
			error_log( 'Merged settings: ' . print_r( $merged_settings, true ) );
		}

		// REST API応答オブジェクトを作成
		$response = new WP_REST_Response( $merged_settings );
		$response->set_status( 200 );

		return $response;
	}

	/**
	 * 設定を更新
	 */
	public function update_settings( $request ) {
		// デバッグ情報を出力
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'Updating settings from REST API endpoint' );
			error_log( 'Request: ' . print_r( $request, true ) );
		}

		// JSONパラメータを取得
		$settings = $request->get_json_params();

		// デバッグ情報を出力
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'JSON params: ' . print_r( $settings, true ) );
		}

		// 基本設定のバリデーション
		if ( !isset($settings['apiUrl']) || !isset($settings['authType']) ) {
			if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
				error_log( 'Error: Required settings not found in request' );
			}
			return new WP_Error( 'invalid_settings', '必要な設定情報が不足しています', array( 'status' => 400 ) );
		}

		// 認証タイプ別のバリデーション
		if ( $settings['authType'] === 'apikey' && (!isset($settings['apiKey']) || empty($settings['apiKey'])) ) {
			return new WP_Error( 'invalid_settings', 'APIキーが必要です', array( 'status' => 400 ) );
		}

		// 既存の設定を取得
		$existing_settings = get_option( 'wp_agentic_ai_cms_settings', array() );

		// 設定を準備（既存設定をベースに更新）
		$update_settings = array_merge( $existing_settings, array(
			'apiUrl' => esc_url_raw($settings['apiUrl']),
			'authType' => sanitize_text_field($settings['authType']),
			'agentCoreRuntimeArn' => sanitize_text_field($settings['agentCoreRuntimeArn'] ?? ''),
		));

		// 認証タイプ別の設定を追加
		if ( $settings['authType'] === 'apikey' ) {
			$update_settings['apiKey'] = sanitize_text_field($settings['apiKey']);
		}

		if ( $settings['authType'] === 'cognito' ) {
			// Cognito設定が存在する場合のみ保存
			if ( isset($settings['cognitoSettings']) && is_array($settings['cognitoSettings']) ) {
				$update_settings['cognitoSettings'] = array(
					'userPoolId' => sanitize_text_field($settings['cognitoSettings']['userPoolId'] ?? ''),
					'userPoolClientId' => sanitize_text_field($settings['cognitoSettings']['userPoolClientId'] ?? ''),
					'identityPoolId' => sanitize_text_field($settings['cognitoSettings']['identityPoolId'] ?? ''),
					'region' => sanitize_text_field($settings['cognitoSettings']['region'] ?? ''),
				);
			} else {
				// Cognito設定が未設定の場合はデフォルト値を設定
				$update_settings['cognitoSettings'] = array(
					'userPoolId' => '',
					'userPoolClientId' => '',
					'identityPoolId' => '',
					'region' => '',
				);
			}
		}

		// 設定を保存
		$result = update_option( 'wp_agentic_ai_cms_settings', $update_settings );

		// デバッグ情報を出力
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'Update result: ' . ( $result ? 'success' : 'failed' ) );
			error_log( 'Updated settings: ' . print_r( $update_settings, true ) );
		}

		// REST API応答オブジェクトを作成
		$response = new WP_REST_Response( $update_settings );
		$response->set_status( 200 );

		return $response;
	}

	/**
	 * 設定を検証
	 */
	public function validate_settings( $value ) {
		if ( ! is_array( $value ) ) {
			return false;
		}

		// APIキーの検証
		if ( !isset($value['apiKey']) || !is_string($value['apiKey']) ) {
			return false;
		}

		// API URLの検証
		if ( !isset($value['apiUrl']) || !is_string($value['apiUrl']) ) {
			return false;
		}

		return true;
	}

	/**
	 * Register the stylesheets for the admin area.
	 */
	public function enqueue_styles($hook) {
		// Only load on our plugin pages
		if (strpos($hook, 'agentic-ai-cms') === false) {
			return;
		}

		// WordPress Component styles
		wp_enqueue_style('wp-components');
		wp_enqueue_style('wp-element');
	}

	/**
	 * Register the JavaScript for the admin area.
	 */
	public function enqueue_scripts($hook) {
		// Only load on our plugin pages
		if (strpos($hook, 'agentic-ai-cms') === false) {
			return;
		}

		// WordPress dependencies
		wp_enqueue_script('wp-components');
		wp_enqueue_script('wp-element');
		wp_enqueue_script('wp-i18n');
	}
}
