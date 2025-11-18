/**
 * ファクトチェック機能のUIコンポーネント
 */

import React, { useState, useEffect } from 'react';
import {
  Button,
  Card,
  CardBody,
  Notice,
  SelectControl,
  Spinner,
} from '@wordpress/components';
import { useFactCheck } from '@agentic-ai-cms/cms-core/hooks/useFactCheck';
import { useEditorContent, useEditorReady } from '../../hooks/useEditor';
import { useAssetGroup } from '@agentic-ai-cms/cms-core/hooks/useAssetGroup';
import type { FactCheckReport } from '@agentic-ai-cms/types';
import { useTranslation } from 'react-i18next';

// 相対時間表示関数
const getRelativeTime = (dateString: string): string => {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) {
    return 'たった今';
  } else if (diffMinutes < 60) {
    return `${diffMinutes}分前`;
  } else if (diffHours < 24) {
    return `${diffHours}時間前`;
  } else if (diffDays < 7) {
    return `${diffDays}日前`;
  }
  return date.toLocaleDateString('ja-JP');
};

const FactCheckComponent: React.FC = () => {
  const { t } = useTranslation();
  const [selectedAssetGroupId, setSelectedAssetGroupId] = useState<string>('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [report, setReport] = useState<FactCheckReport | null>(null);
  const [isLoadingSavedReports, setIsLoadingSavedReports] = useState(false);

  const isEditorReady = useEditorReady();
  const { content } = useEditorContent();
  const {
    isLoading,
    error,
    progress,
    reports,
    performFactCheck,
    listReports,
    getReport,
  } = useFactCheck();
  const assetGroups = useAssetGroup((state) => state.assetGroups);
  const loadAssetGroups = useAssetGroup((state) => state.loadAssetGroups);

  const getStepClass = (stepIndex: number, currentStep: number) => {
    if (stepIndex < currentStep) {
      return 'bg-green-500 text-white'; // 完了
    } else if (stepIndex === currentStep) {
      return 'bg-blue-500 text-white'; // 現在
    }
    return 'bg-gray-200 text-gray-600'; // 未完了
  };

  // アセットグループを初期化時に取得
  useEffect(() => {
    loadAssetGroups();
  }, [loadAssetGroups]);

  // アセットグループが選択された時に保存されたレポートを取得
  useEffect(() => {
    const loadSavedReports = async () => {
      if (selectedAssetGroupId) {
        setIsLoadingSavedReports(true);
        try {
          await listReports(selectedAssetGroupId);
        } catch (err) {
          console.error('保存されたレポートの取得エラー:', err);
        } finally {
          setIsLoadingSavedReports(false);
        }
      }
    };

    loadSavedReports();
  }, [selectedAssetGroupId, listReports]);

  const handleFactCheck = async () => {
    if (!content || content.trim().length === 0) {
      return;
    }

    try {
      const result = await performFactCheck(
        content,
        selectedAssetGroupId || undefined
      );
      if (result) {
        setReport(result as FactCheckReport);
        setIsExpanded(true);
      }
    } catch (err) {
      console.error('ファクトチェック実行エラー:', err);
    }
  };

  const handleViewSavedReport = async (reportId: string) => {
    try {
      const savedReport = await getReport(reportId, selectedAssetGroupId);
      if (savedReport) {
        setReport(savedReport as FactCheckReport);
        setIsExpanded(true);
      }
    } catch (err) {
      console.error('保存されたレポートの読み込みエラー:', err);
    }
  };

  const assetGroupOptions = [
    {
      label: t('editor.fact_check_.select_asset_group'),
      value: '',
    },
    ...assetGroups.map((group) => ({
      label: group.title,
      value: group.id,
    })),
  ];

  return (
    <div>
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {t('editor.fact_check_.label')}
          </h3>
          {report && (
            <Button
              variant="tertiary"
              size="small"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded
                ? t('editor.fact_check_.collapse')
                : t('editor.fact_check_.view_details')}
            </Button>
          )}
        </div>

        <div className="space-y-4">
          {/* アセットグループ選択 */}
          <div>
            <SelectControl
              label={t('editor.fact_check_.reference_asset_group')}
              value={selectedAssetGroupId}
              options={assetGroupOptions}
              onChange={(value) => setSelectedAssetGroupId(value || '')}
              help={t('editor.fact_check_.asset_group_fact_check_description')}
            />
          </div>

          {/* ファクトチェック実行ボタン */}
          <div className="flex items-center justify-between">
            <Button
              variant="primary"
              onClick={handleFactCheck}
              disabled={
                isLoading ||
                !isEditorReady ||
                !content ||
                content.trim().length === 0
              }
            >
              {isLoading && <Spinner />}
              {t('editor.fact_check_.execute')}
            </Button>

            {/* ステータス表示 */}
            <div className="text-xs text-gray-500">
              エディター: {isEditorReady ? '準備完了' : '読み込み中'} |
              コンテンツ: {content?.length || 0}文字
            </div>
          </div>

          {/* 進捗表示（処理中の場合のみ） */}
          {isLoading && progress && (
            <div className="border-t pt-4">
              <h4 className="text-md font-semibold text-gray-900 mb-3">
                {t('editor.fact_check_.processing_status')}
              </h4>

              <div className="bg-blue-50 border-blue-200 border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-sm font-medium text-blue-900">
                    {(() => {
                      switch (progress.step) {
                        case 'extract':
                          return '事実抽出';
                        case 'asset':
                          return 'アセット照合';
                        case 'search':
                          return '外部検索';
                        case 'report':
                          return 'レポート生成';
                        default:
                          return 'ファクトチェック実行中';
                      }
                    })()}
                  </h5>
                  <span className="text-xs text-blue-600">
                    {progress.current}/{progress.total}
                  </span>
                </div>

                {/* プログレスバー */}
                <div className="w-full bg-blue-200 rounded-full h-2 mb-3">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${(progress.current / progress.total) * 100}%`,
                    }}
                  ></div>
                </div>

                {/* ステップの詳細解説 */}
                <div className="text-xs text-blue-700 mb-3 leading-relaxed">
                  {(() => {
                    switch (progress.step) {
                      case 'extract':
                        return 'AIがテキストから検証可能な事実（日付、統計、引用など）を自動抽出しています。曖昧な表現や意見は除外し、客観的に検証できる情報のみを特定します。';
                      case 'asset':
                        return '抽出した事実をアセットグループ内の参照資料と照合しています。文字起こし、要約、抽出テキストなどの内容から、事実の正確性を検証します。';
                      case 'search':
                        return '外部の信頼できる情報源を検索して事実を検証しています。複数のソースから情報を収集し、事実の信頼性を多角的に評価します。';
                      case 'report':
                        return '検証結果をまとめて詳細なファクトチェックレポートを生成しています。各事実の検証状況と総合的な信頼度を算出します。';
                      default:
                        return 'ファクトチェック処理を実行しています...';
                    }
                  })()}
                </div>

                {/* ステップインジケーター */}
                <div className="flex items-center justify-between">
                  {['事実抽出', 'アセット照合', '外部検索', 'レポート生成'].map(
                    (stepName, stepIndex) => (
                      <div key={stepIndex} className="flex items-center">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${getStepClass(
                            stepIndex,
                            progress.current - 1
                          )}`}
                        >
                          {stepIndex + 1}
                        </div>
                        <span className="ml-2 text-xs text-gray-600 hidden sm:inline">
                          {stepName}
                        </span>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 保存されたレポート一覧 */}
          {selectedAssetGroupId && (
            <div className="border-t pt-4">
              <h4 className="text-md font-semibold text-gray-900 mb-3">
                {t('editor.fact_check_.saved_result')}
              </h4>

              {(() => {
                if (isLoadingSavedReports) {
                  return (
                    <div className="flex items-center justify-center py-4">
                      <Spinner />
                      <span className="ml-2 text-sm text-gray-600">
                        {t('editor.fact_check_.loading_report')}
                      </span>
                    </div>
                  );
                }

                if (reports.length > 0) {
                  return (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {reports
                        .slice(0, 5)
                        .map((savedReport: FactCheckReport, index: number) => (
                          <div
                            key={savedReport.id || index}
                            className="flex items-center justify-between p-3 border border-gray-200 rounded hover:bg-gray-50"
                          >
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-medium text-gray-900">
                                  ファクトチェック結果
                                </span>
                                <span className="text-xs text-gray-500">
                                  {getRelativeTime(savedReport.updatedAt)}
                                </span>
                              </div>
                              <div className="text-xs text-gray-600">
                                {savedReport.facts.length}
                                個の事実を検証 | 信頼度:{' '}
                                {Math.round(savedReport.overallAccuracy * 100)}%
                              </div>
                              <div className="text-xs text-gray-500 mt-1 truncate">
                                {savedReport.summary}
                              </div>
                            </div>
                            <Button
                              variant="secondary"
                              size="small"
                              onClick={() =>
                                handleViewSavedReport(savedReport.id!)
                              }
                            >
                              {t('editor.fact_check_.display')}
                            </Button>
                          </div>
                        ))}
                    </div>
                  );
                }

                return (
                  <div className="text-sm text-gray-500 text-center py-4">
                    {t('editor.fact_check_.no_result')}
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* ファクトチェック結果の詳細表示 */}
        {isExpanded && report && (
          <div className="mt-6 space-y-6">
            {/* 概要 */}
            <div>
              <h4 className="text-md font-semibold text-gray-900 mb-3">
                {t('editor.fact_check_.overview')}
              </h4>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center p-3 bg-blue-50 rounded">
                  <div className="text-2xl font-bold text-blue-600">
                    {report.facts.length}
                  </div>
                  <div className="text-sm text-blue-800">
                    {t('editor.fact_check_.extracted_facts')}
                  </div>
                </div>
                <div className="text-center p-3 bg-green-50 rounded">
                  <div className="text-2xl font-bold text-green-600">
                    {Math.round(report.overallAccuracy * 100)}%
                  </div>
                  <div className="text-sm text-green-800">
                    {t('editor.fact_check_.confidence')}
                  </div>
                </div>
              </div>
              <div className="p-3 bg-gray-50 rounded">
                <p className="text-sm text-gray-700">{report.summary}</p>
              </div>
            </div>

            {/* 詳細結果 */}
            <div>
              <h4 className="text-md font-semibold text-gray-900 mb-3">
                {t('editor.fact_check_.detailed_result')}
              </h4>
              <Card>
                <CardBody>
                  <div className="space-y-4">
                    {report.facts.map((fact) => {
                      const result = report.results.find(
                        (r) => r.factId === fact.id
                      );
                      return (
                        <div
                          key={fact.id}
                          className="border-l-4 pl-4 py-2"
                          style={{
                            borderLeftColor: (() => {
                              if (result?.verified) {
                                return '#10b981';
                              }
                              if (result?.recommendation === 'reject') {
                                return '#ef4444';
                              }
                              return '#f59e0b';
                            })(),
                          }}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="font-medium text-gray-900">
                                {fact.claim}
                              </p>
                              <div className="mt-1 flex items-center space-x-4 text-sm text-gray-500">
                                <span>
                                  {t('editor.fact_check_.category_label')}{' '}
                                  {fact.category}
                                </span>
                                <span>
                                  {t('editor.fact_check_.confidence_label')}{' '}
                                  {Math.round(fact.confidence * 100)}%
                                </span>
                              </div>
                            </div>
                            <div className="ml-4">
                              {(() => {
                                if (result?.verified) {
                                  return (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                      {t('editor.fact_check_.verified')}
                                    </span>
                                  );
                                }
                                if (result?.recommendation === 'reject') {
                                  return (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                      {t('editor.fact_check_.needs_correction')}
                                    </span>
                                  );
                                }
                                return (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                    {t('editor.fact_check_.needs_confirmation')}
                                  </span>
                                );
                              })()}
                            </div>
                          </div>
                          {result?.explanation && (
                            <div className="mt-2 text-sm text-gray-600">
                              <p>{result.explanation}</p>
                            </div>
                          )}
                          {result?.sources && result.sources.length > 0 && (
                            <div className="mt-2">
                              <p className="text-xs font-medium text-gray-700 mb-1">
                                {t('editor.fact_check_.source_label')}
                              </p>
                              <div className="space-y-2">
                                {result.sources.map((source, index) => (
                                  <div
                                    key={index}
                                    className="text-xs text-gray-600 bg-gray-50 p-3 rounded border-l-2 border-gray-300"
                                  >
                                    <div>
                                      <div className="font-medium text-gray-800 mb-1 flex items-center">
                                        {source.type === 'search' ? '🔍' : '📁'}{' '}
                                        {source.source}
                                        {source.relevance && (
                                          <span className="ml-2 px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded text-xs">
                                            関連度:{' '}
                                            {Math.round(source.relevance * 100)}
                                            %
                                          </span>
                                        )}
                                      </div>
                                      {source.snippet && (
                                        <div className="mt-1 text-gray-600 italic">
                                          &ldquo;
                                          {source.snippet}
                                          &rdquo;
                                        </div>
                                      )}
                                      {source.url && (
                                        <div className="mt-1">
                                          <a
                                            href={source.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:text-blue-800 underline"
                                          >
                                            {source.url}
                                          </a>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardBody>
              </Card>
            </div>
          </div>
        )}

        {/* エラー表示 */}
        {error && (
          <Notice status="error" isDismissible={false}>
            <p>
              {t('editor.fact_check_.error_message')} {error}
            </p>
          </Notice>
        )}
      </div>
    </div>
  );
};

export default FactCheckComponent;
