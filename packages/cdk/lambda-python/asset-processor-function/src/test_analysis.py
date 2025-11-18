#!/usr/bin/env python3
"""
動画分析機能のテストスクリプト

Vision AI分析とフォールバック分析の改善版をテストする
"""

import json
from src.video_processor import (
    analyze_scenes_with_text_fallback,
    create_default_analysis,
)


def test_fallback_analysis():
    """フォールバック分析のテスト"""
    print("=== フォールバック分析テスト ===")

    # テスト用のシーンデータ
    test_scenes = [
        {"scene_index": 1, "time": 5.2, "quality_score": 850},
        {"scene_index": 2, "time": 17.6, "quality_score": 920},
        {"scene_index": 3, "time": 25.4, "quality_score": 680},
        {"scene_index": 4, "time": 35.2, "quality_score": 980},
        {"scene_index": 5, "time": 48.1, "quality_score": 750},
        {"scene_index": 6, "time": 61.5, "quality_score": 890},
    ]

    print(f"テスト用シーン数: {len(test_scenes)}")
    print("シーン詳細:", json.dumps(test_scenes, indent=2))

    return test_scenes


def test_default_analysis():
    """デフォルト分析のテスト"""
    print("\n=== デフォルト分析テスト ===")

    test_scenes = test_fallback_analysis()

    try:
        result = create_default_analysis(test_scenes)
        print(f"デフォルト分析完了: {len(result)}シーン")

        for scene in result:
            print(
                f"シーン {scene['scene_index']}: スコア={scene['thumbnail_score']:.2f}, 品質={scene['visual_quality']}, AI分析={scene['ai_analyzed']}"
            )

        return True
    except Exception as e:
        print(f"デフォルト分析エラー: {str(e)}")
        return False


def test_json_parsing():
    """JSON解析のテスト"""
    print("\n=== JSON解析テスト ===")

    # 正常なJSONレスポンスのテスト
    valid_json = """Based on the analysis, here are the scene evaluations:

[
  {
    "scene_index": 1,
    "time": 5.2,
    "caption": "Opening scene with introduction",
    "thumbnail_score": 7,
    "category": "introduction"
  },
  {
    "scene_index": 2,
    "time": 17.6,
    "caption": "Main content discussion",
    "thumbnail_score": 8,
    "category": "content"
  }
]

This analysis provides thumbnail scores based on visual quality."""

    # JSONの開始と終了を検索
    json_start = valid_json.find("[")
    json_end = valid_json.rfind("]") + 1

    if json_start != -1 and json_end != 0:
        json_text = valid_json[json_start:json_end]
        try:
            parsed = json.loads(json_text)
            print("正常JSONテスト: 成功")
            print(f"解析された要素数: {len(parsed)}")
            return True
        except json.JSONDecodeError as e:
            print(f"正常JSONテスト: 失敗 - {str(e)}")
            return False
    else:
        print("正常JSONテスト: JSONが見つかりません")
        return False


def main():
    """メインテスト関数"""
    print("動画分析機能改善版テストを開始します\n")

    tests_passed = 0
    total_tests = 3

    # テスト1: デフォルト分析
    if test_default_analysis():
        tests_passed += 1
        print("✅ デフォルト分析テスト: 成功")
    else:
        print("❌ デフォルト分析テスト: 失敗")

    # テスト2: JSON解析
    if test_json_parsing():
        tests_passed += 1
        print("✅ JSON解析テスト: 成功")
    else:
        print("❌ JSON解析テスト: 失敗")

    # テスト3: エラーハンドリング
    try:
        # 空のシーンリストでテスト
        empty_result = create_default_analysis([])
        if len(empty_result) == 0:
            tests_passed += 1
            print("✅ エラーハンドリングテスト: 成功")
        else:
            print(
                "❌ エラーハンドリングテスト: 失敗（空リストが正しく処理されていない）"
            )
    except Exception as e:
        print(f"❌ エラーハンドリングテスト: 失敗 - {str(e)}")

    print(f"\n=== テスト結果 ===")
    print(f"成功: {tests_passed}/{total_tests}")

    if tests_passed == total_tests:
        print("🎉 すべてのテストが成功しました！")
        return True
    else:
        print("⚠️  一部のテストが失敗しました。")
        return False


if __name__ == "__main__":
    main()
