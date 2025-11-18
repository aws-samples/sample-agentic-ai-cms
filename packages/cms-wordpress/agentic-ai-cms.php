<?php
/**
 * Plugin Name:       Agentic AI CMS
 * Description:       AI workflows integrated with AWS to boost website
 * Version:           0.1.0
 * Requires at least: 6.7
 * Requires PHP:      7.4
 * Author:            The WordPress Contributors
 * License:           MIT
 * License URI:       https://opensource.org/license/mit
 * Text Domain:       agentic-ai-cms
 *
 * @package WpAgenticAICMS
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

// デバッグ情報を出力（開発時のみ有効にすること）
if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
	error_log( 'Agentic AI CMS Plugin initialized' );
}

// プラグイン有効化時の処理
register_activation_hook( __FILE__, 'wp_agentic_ai_cms_activate' );
function wp_agentic_ai_cms_activate() {
	if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
		error_log( 'Agentic AI CMS Plugin activated' );
	}
	// キャッシュをクリア
	wp_cache_flush();
	// パーマリンクをフラッシュ
	flush_rewrite_rules();
}

// プラグイン無効化時の処理
register_deactivation_hook( __FILE__, 'wp_agentic_ai_cms_deactivate' );
function wp_agentic_ai_cms_deactivate() {
	if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
		error_log( 'Agentic AI CMS Plugin deactivated' );
	}
}

// メインクラスを読み込む
require_once plugin_dir_path( __FILE__ ) . 'includes/class-agentic-ai-cms.php';

// プラグインの初期化
add_action( 'plugins_loaded', 'wp_agentic_ai_cms_init', 0 );
function wp_agentic_ai_cms_init() {
	// メインクラスのインスタンス化
	$instance = AGENTIC_AI_CMS::get_instance();

	// デバッグ情報を出力
	if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
		error_log( 'Agentic AI CMS Plugin initialized with instance: ' . get_class( $instance ) );
	}
}

// 直接URLハンドリング（最も確実な方法）
add_action( 'init', 'agentic_ai_cms_handle_direct_request', 1 );
function agentic_ai_cms_handle_direct_request() {
	$request_uri = $_SERVER['REQUEST_URI'] ?? '';
	
	// wp-json/agentic-ai-cms/v1/locales/{ns}/{lang} パターンをチェック
	if ( preg_match( '#/wp-json/agentic-ai-cms/v1/locales/([^/]+)/([^/]+)#', $request_uri, $matches ) ) {
		$ns = sanitize_file_name( $matches[1] );
		$lang = sanitize_file_name( $matches[2] );
		
		// 許可されたネームスペースと言語をチェック
		$allowed_ns = array( 'translation', 'prompts' );
		$allowed_langs = array( 'en', 'ja' );

		if ( ! in_array( $ns, $allowed_ns, true ) || ! in_array( $lang, $allowed_langs, true ) ) {
			status_header( 404 );
			exit;
		}

		// ファイルパスを構築
		$file_path = plugin_dir_path( __FILE__ ) . "build/locales/{$ns}/{$lang}.yaml";

		if ( ! file_exists( $file_path ) ) {
			status_header( 404 );
			exit;
		}

		// ヘッダーを設定
		header( 'Content-Type: application/x-yaml; charset=utf-8' );
		header( 'Cache-Control: public, max-age=3600' );
		header( 'Access-Control-Allow-Origin: *' );

		// ファイル内容を出力
		readfile( $file_path );
		exit;
	}
}

