<?php
/**
 * メディア分析関連のクラス
 *
 * WordPressのメディアに対してAI分析機能を追加するクラスです。
 * メディアライブラリでの画像・動画・音声・PDFなどのメディア分析をサポートします。
 *
 * @package WpAgenticAICMS
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class AGENTIC_AI_CMS_Media
 *
 * WordPressのメディア機能を拡張し、AI分析機能を追加します。
 * - メディアライブラリにAI分析ボタンを追加
 * - メディア編集画面にAI分析アセットグループを追加
 * - Reactコンポーネントと連携して分析結果を表示
 */
class AGENTIC_AI_CMS_Media {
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
	 * フックの登録
	 */
	private function init_hooks() {
		// メディアライブラリの機能拡張
		add_filter( 'attachment_fields_to_edit', array( $this, 'add_media_analysis_button' ), 10, 2 );

		// メディア編集画面の機能拡張
		add_action( 'attachment_submitbox_misc_actions', array( $this, 'add_media_edit_container' ), 10, 1 );

		// ダイアログモーダルにもアセットグループを追加（追加のフック）
		add_filter( 'attachment_fields_to_edit', array( $this, 'add_media_modal_container' ), 20, 2 );

		// スクリプトの読み込み
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_media_analysis_scripts' ) );

		// メディア詳細画面のフック
		add_action( 'edit_attachment', array( $this, 'on_edit_attachment' ) );
	}

	/**
	 * メディアライブラリのアイテムに分析ボタンを追加
	 *
	 * @param array    $form_fields フォームフィールドの配列
	 * @param WP_Post  $post        添付ファイルのポスト
	 * @return array  変更されたフォームフィールド
	 */
	public function add_media_analysis_button( $form_fields, $post ) {
		$mime_type = get_post_mime_type( $post->ID );

		// 対応するメディアタイプのみに表示
		$supported_types = array( 'image', 'video', 'audio', 'application/pdf' );
		$is_supported = false;

		foreach ( $supported_types as $type ) {
			if ( strpos( $mime_type, $type ) === 0 ) {
				$is_supported = true;
				break;
			}
		}

		if ( $is_supported ) {
			$form_fields['ai_analysis'] = array(
				'label' => 'AI分析',
				'input' => 'html',
				'html'  => '<div id="wp-aws-ai-media-analysis-' . $post->ID . '"
							   data-media-id="' . $post->ID . '"
							   data-media-url="' . wp_get_attachment_url( $post->ID ) . '"
							   data-media-type="' . $mime_type . '">
						   </div>'
			);
		}

		return $form_fields;
	}

	/**
	 * メディアモーダルにもAI分析アセットグループを追加（追加のフック）
	 *
	 * @param array    $form_fields フォームフィールドの配列
	 * @param WP_Post  $post        添付ファイルのポスト
	 * @return array  変更されたフォームフィールド
	 */
	public function add_media_modal_container( $form_fields, $post ) {
		// 既にai_analysisフィールドがある場合はスキップ
		if ( isset( $form_fields['ai_analysis'] ) ) {
			return $form_fields;
		}

		// 現在のスクリーンがメディア編集画面かどうかをチェック
		$current_screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		$is_attachment_details = $current_screen && 'attachment' === $current_screen->id;

		// メディア編集画面の場合は別のフックで処理するのでスキップ
		if ( $is_attachment_details ) {
			return $form_fields;
		}

		$mime_type = get_post_mime_type( $post->ID );

		// 対応するメディアタイプのみに表示
		$supported_types = array( 'image', 'video', 'audio', 'application/pdf' );
		$is_supported = false;

		foreach ( $supported_types as $type ) {
			if ( strpos( $mime_type, $type ) === 0 ) {
				$is_supported = true;
				break;
			}
		}

		if ( $is_supported ) {
			// 特定のセクションが存在しない場合は新規に追加
			if ( ! isset( $form_fields['ai_analysis_section'] ) ) {
				$form_fields['ai_analysis_section'] = array(
					'label' => __( 'AI分析', 'agentic-ai-cms' ),
					'input' => 'html',
					'html'  => '<div class="ai-analysis-container">
						<div id="wp-aws-ai-media-analysis-modal-' . $post->ID . '"
							data-media-id="' . $post->ID . '"
							data-media-url="' . wp_get_attachment_url( $post->ID ) . '"
							data-media-type="' . $mime_type . '">
						</div>
					</div>'
				);
			}
		}

		return $form_fields;
	}

	/**
	 * メディア分析用のスクリプトを読み込む
	 *
	 * @param string $hook 現在のadmin page hook
	 */
	public function enqueue_media_analysis_scripts( $hook ) {
		// 管理画面のみでスクリプトを読み込む
		if ( ! is_admin() ) {
			return;
		}

		// メディア関連ページのみで読み込む
		$media_pages = array( 'upload.php', 'post.php', 'post-new.php', 'media-new.php' );
		if ( ! in_array( $hook, $media_pages ) && strpos( $hook, 'media' ) === false ) {
			return;
		}

		// 設定情報を取得
		$options = get_option( 'wp_agentic_ai_cms_settings', array() );
		$api_url = isset( $options['apiUrl'] ) ? trim( $options['apiUrl'] ) : '';
		$api_key = isset( $options['apiKey'] ) ? trim( $options['apiKey'] ) : '';

		// Tailwind CSSの読み込み
		wp_enqueue_style(
			'agentic-ai-cms-tailwind',
			plugin_dir_url( dirname( dirname( __FILE__ ) ) ) . 'build/styles/tailwind.css',
			array(),
			$this->version
		);

		// JSの読み込み
		wp_enqueue_script(
			'agentic-ai-cms-media-analysis',
			plugin_dir_url( dirname( dirname( __FILE__ ) ) ) . 'build/frontend/media-analysis.js',
			array( 'wp-element', 'wp-api-fetch', 'wp-plugins', 'wp-components', 'wp-i18n' ),
			$this->version,
			true
		);

		// JSに渡す変数を設定
		wp_localize_script(
			'agentic-ai-cms-media-analysis',
			'wpAwsAiFlowMedia',
			array(
				'apiNonce' => wp_create_nonce( 'wp_rest' ),
				'ajaxUrl'  => admin_url( 'admin-ajax.php' ),
				'debug'    => defined( 'WP_DEBUG' ) && WP_DEBUG,
				'apiUrl'   => $api_url,
				'apiKey'   => $api_key,
				'settingsUrl' => rest_url( 'agentic-ai-cms/v1/settings' ),
				'l10n'     => array(
					'analyze'          => __( 'AIで分析', 'agentic-ai-cms' ),
					'analyzing'        => __( '分析中...', 'agentic-ai-cms' ),
					'generateAlt'      => __( '代替テキスト生成', 'agentic-ai-cms' ),
					'generateCaption'  => __( 'キャプション生成', 'agentic-ai-cms' ),
					'generateDesc'     => __( '説明文生成', 'agentic-ai-cms' ),
					'generating'       => __( '生成中...', 'agentic-ai-cms' ),
					'error'            => __( 'エラーが発生しました', 'agentic-ai-cms' ),
				),
				'mediaFrameTitle'  => __( 'メディア選択', 'agentic-ai-cms' ),
				'mediaFrameButton' => __( 'このメディアを使用', 'agentic-ai-cms' ),
			)
		);
	}

	/**
	 * メディア編集画面にAI分析アセットグループを追加
	 *
	 * @param WP_Post $post 添付ファイルのポスト
	 */
	public function add_media_edit_container( $post ) {
		$mime_type = get_post_mime_type( $post->ID );

		// 対応するメディアタイプのみに表示
		$supported_types = array( 'image', 'video', 'audio', 'application/pdf' );
		$is_supported = false;

		foreach ( $supported_types as $type ) {
			if ( strpos( $mime_type, $type ) === 0 ) {
				$is_supported = true;
				break;
			}
		}

		if ( $is_supported ) {
			?>
			<div class="misc-pub-section misc-pub-ai-analysis">
				<h4><?php _e( 'AI分析', 'agentic-ai-cms' ); ?></h4>
				<div id="wp-aws-ai-media-analysis-<?php echo esc_attr( $post->ID ); ?>"
					data-media-id="<?php echo esc_attr( $post->ID ); ?>"
					data-media-url="<?php echo esc_attr( wp_get_attachment_url( $post->ID ) ); ?>"
					data-media-type="<?php echo esc_attr( $mime_type ); ?>">
				</div>
			</div>
			<?php
		}
	}

	/**
	 * メディア詳細画面での処理
	 *
	 * @param int $post_id 添付ファイルのポストID
	 */
	public function on_edit_attachment( $post_id ) {
		// 追加のアクションが必要な場合はここに実装
	}
}
