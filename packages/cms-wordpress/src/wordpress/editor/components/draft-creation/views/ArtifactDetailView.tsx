import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Spinner,
} from '@wordpress/components';
import { PiArrowLeft, PiArrowClockwise, PiWarningCircle } from 'react-icons/pi';
import { useAsset } from '@agentic-ai-cms/cms-core/hooks/useAsset';
import AssetPreview from '../components/AssetPreview';
import { getStatusClass, useStatusText } from '../utils';
import { ArtifactDetailViewProps } from '../types';

const ArtifactDetailView: React.FC<ArtifactDetailViewProps> = ({
  artifact,
  onBack,
}) => {
  const { t } = useTranslation();
  const getStatusText = useStatusText();

  const analyzeAsset = useAsset((state: any) => state.analyzeAssetAPI);

  // 分析再実行ハンドラー
  const handleReanalyze = useCallback(async () => {
    try {
      await analyzeAsset(artifact.assetGroupId, artifact.id);
    } catch (error) {
      console.error('Error reanalyzing asset:', error);
    }
  }, [analyzeAsset, artifact.assetGroupId, artifact.id]);

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button
          variant="tertiary"
          onClick={onBack}
          className="text-gray-600 hover:text-gray-800"
        >
          <PiArrowLeft className="w-4 h-4 mr-1" />
          {t('editor.artifact_detail_view.back')}
        </Button>
        <h2 className="text-xl font-semibold text-gray-900">{artifact.name}</h2>
        <div className="flex items-center space-x-2 ml-auto">
          {/* 分析再実行ボタン */}
          {(artifact.status === 'error' || artifact.status === 'completed') && (
            <Button
              variant="secondary"
              onClick={handleReanalyze}
              size="small"
              className="text-orange-600 border-orange-500 hover:bg-orange-50"
            >
              <PiArrowClockwise className="w-4 h-4 mr-1" />
              {artifact.status === 'error'
                ? t('editor.artifact_detail_view.retry_analysis')
                : t('editor.artifact_detail_view.rerun_analysis')}
            </Button>
          )}
        </div>
      </div>

      {/* エラー情報の表示 */}
      {artifact.status === 'error' && artifact.error && (
        <Card className="border-red-200 bg-red-50">
          <CardBody>
            <div className="flex items-start space-x-3">
              <PiWarningCircle className="w-5 h-5 text-red-500 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-red-800">
                  {t('editor.artifact_detail_view.analysis_error')}
                </h4>
                <p className="text-sm text-red-700 mt-1">{artifact.error}</p>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {/* 処理中の表示 */}
      {artifact.status === 'processing' && (
        <Card className="border-orange-200 bg-orange-50">
          <CardBody>
            <div className="flex items-center space-x-3">
              <Spinner className="w-5 h-5 text-orange-500" />
              <div>
                <h4 className="text-sm font-medium text-orange-800">
                  {t('editor.artifact_detail_view.analyzing')}
                </h4>
                <p className="text-sm text-orange-700">
                  {t('editor.artifact_detail_view.analyzing_asset_message')}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {/* プレビューセクション */}
      {artifact.status === 'completed' && artifact.s3Key && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-medium">
              {t('editor.artifact_detail_view.preview')}
            </h3>
          </CardHeader>
          <CardBody>
            <AssetPreview asset={artifact} />
          </CardBody>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <h3 className="text-lg font-medium">
                {t('editor.artifact_detail_view.basic_info')}
              </h3>
            </CardHeader>
            <CardBody className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  {t('editor.artifact_detail_view.type')}
                </dt>
                <dd className="text-sm text-gray-900 capitalize">
                  {artifact.type}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  {t('editor.artifact_detail_view.mime_type')}
                </dt>
                <dd className="text-sm text-gray-900">{artifact.mimeType}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  {t('editor.artifact_detail_view.status')}
                </dt>
                <dd>
                  <span
                    className={`inline-flex px-2 py-1 text-xs rounded-full ${getStatusClass(
                      artifact.status
                    )}`}
                  >
                    {getStatusText(artifact.status)}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  {t('editor.artifact_detail_view.created_at')}
                </dt>
                <dd className="text-sm text-gray-900">
                  {new Date(artifact.createdAt).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  {t('editor.artifact_detail_view.updated_at')}
                </dt>
                <dd className="text-sm text-gray-900">
                  {new Date(artifact.updatedAt).toLocaleString()}
                </dd>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <h3 className="text-lg font-medium">
                {t('editor.artifact_detail_view.content')}
              </h3>
            </CardHeader>
            <CardBody>
              {/* 文字起こし結果の表示 */}
              {artifact.processingResult?.transcript && (
                <div className="mb-6">
                  <h4 className="font-medium text-gray-900 mb-3">
                    {t('editor.artifact_detail_view.transcription_result')}
                  </h4>
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <pre className="whitespace-pre-wrap text-sm text-blue-900 leading-relaxed">
                      {artifact.processingResult.transcript}
                    </pre>
                  </div>
                </div>
              )}

              {/* AI分析結果の表示 */}
              {artifact.processingResult?.ai_analysis && (
                <div className="mb-6">
                  <h4 className="font-medium text-gray-900 mb-3">
                    {t('editor.artifact_detail_view.ai_analysis_result')}
                  </h4>
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <div className="text-sm text-green-900">
                      {typeof artifact.processingResult.ai_analysis ===
                      'string' ? (
                        <pre className="whitespace-pre-wrap leading-relaxed">
                          {artifact.processingResult.ai_analysis}
                        </pre>
                      ) : (
                        <>
                          {/* AI分析結果がオブジェクトの場合 */}
                          {artifact.processingResult.ai_analysis.analysis && (
                            <div className="mb-4">
                              {typeof artifact.processingResult.ai_analysis
                                .analysis === 'string' ? (
                                <pre className="whitespace-pre-wrap leading-relaxed">
                                  {
                                    artifact.processingResult.ai_analysis
                                      .analysis
                                  }
                                </pre>
                              ) : (
                                <>
                                  {artifact.processingResult.ai_analysis
                                    .analysis.summary && (
                                    <div className="mb-3">
                                      <h5 className="font-medium text-green-800 mb-2">
                                        {t(
                                          'editor.artifact_detail_view.summary'
                                        )}
                                      </h5>
                                      <p className="leading-relaxed">
                                        {
                                          artifact.processingResult.ai_analysis
                                            .analysis.summary
                                        }
                                      </p>
                                    </div>
                                  )}
                                  {artifact.processingResult.ai_analysis
                                    .analysis.key_points &&
                                    Array.isArray(
                                      artifact.processingResult.ai_analysis
                                        .analysis.key_points
                                    ) && (
                                      <div className="mb-3">
                                        <h5 className="font-medium text-green-800 mb-2">
                                          {t(
                                            'editor.artifact_detail_view.key_points'
                                          )}
                                        </h5>
                                        <ul className="space-y-1">
                                          {artifact.processingResult.ai_analysis.analysis.key_points.map(
                                            (point: string, index: number) => (
                                              <li
                                                key={`point-${index}`}
                                                className="flex items-start"
                                              >
                                                <span className="text-green-600 mr-2 mt-1">
                                                  •
                                                </span>
                                                <span className="leading-relaxed">
                                                  {point}
                                                </span>
                                              </li>
                                            )
                                          )}
                                        </ul>
                                      </div>
                                    )}
                                </>
                              )}
                            </div>
                          )}
                          {/* その他のAI分析フィールド */}
                          {Object.entries(
                            artifact.processingResult.ai_analysis
                          ).map(([key, value]) => {
                            if (key === 'analysis') {
                              return null;
                            }
                            return (
                              <div key={key} className="mb-3 last:mb-0">
                                <h5 className="font-medium text-green-800 mb-1 capitalize">
                                  {key.replace(/_/g, ' ')}:
                                </h5>
                                <div className="text-sm">
                                  {typeof value === 'string' ? (
                                    <pre className="whitespace-pre-wrap">
                                      {value}
                                    </pre>
                                  ) : (
                                    <pre className="text-xs bg-white p-2 rounded border overflow-x-auto">
                                      {JSON.stringify(value, null, 2)}
                                    </pre>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 従来の要約表示（後方互換性のため） */}
              {artifact.processingResult?.summary &&
                !artifact.processingResult?.ai_analysis && (
                  <div className="mb-6">
                    <h4 className="font-medium text-gray-900 mb-3">
                      {t('editor.artifact_detail_view.summary')}
                    </h4>
                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                      <div className="text-sm text-green-900">
                        <p className="leading-relaxed">
                          {artifact.processingResult.summary}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

              {/* 生成された記事の表示 */}
              {artifact.processingResult?.article && (
                <div className="mb-6">
                  <h4 className="font-medium text-gray-900 mb-3">
                    {t('editor.artifact_detail_view.generated_article')}
                  </h4>
                  <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                    <div className="text-sm text-purple-900">
                      <pre className="whitespace-pre-wrap leading-relaxed">
                        {artifact.processingResult.article}
                      </pre>
                    </div>
                  </div>
                </div>
              )}

              {/* 元のコンテンツ（上記で表示されていない場合のみ） */}
              {artifact.content && !artifact.processingResult?.transcript && (
                <div className="mb-6">
                  <h4 className="font-medium text-gray-900 mb-3">
                    {t('editor.artifact_detail_view.original_content')}
                  </h4>
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <pre className="whitespace-pre-wrap text-sm text-gray-900 leading-relaxed">
                      {artifact.content}
                    </pre>
                  </div>
                </div>
              )}

              {/* コンテンツがない場合 */}
              {!artifact.content && !artifact.processingResult && (
                <div className="text-center py-8 text-gray-500">
                  {t('editor.artifact_detail_view.no_content')}
                </div>
              )}
            </CardBody>
          </Card>

          {/* 処理情報の表示 */}
          {artifact.processingResult?.transcribeJobName && (
            <Card className="mt-6">
              <CardHeader>
                <h3 className="text-lg font-medium">
                  {t('editor.artifact_detail_view.processing_info')}
                </h3>
              </CardHeader>
              <CardBody>
                <div className="space-y-3">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">
                      {t('editor.artifact_detail_view.transcription_job_name')}
                    </dt>
                    <dd className="text-sm text-gray-900 font-mono">
                      {artifact.processingResult.transcribeJobName}
                    </dd>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArtifactDetailView;
