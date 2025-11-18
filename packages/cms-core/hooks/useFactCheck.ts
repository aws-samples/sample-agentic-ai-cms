/**
 * ファクトチェック専用フック
 */

import { create } from 'zustand';
import { useAI } from './useAI';
import { useAsset } from './useAsset';
import type {
  Fact,
  FactCheckResult,
  FactCheckReport,
  ProcessingJob,
  AIRequest,
} from '@agentic-ai-cms/types';
import {
  generateFactExtractionMessages,
  generateFactCheckMessages,
  generateAssetFactCheckMessages,
} from '../prompts/contentPrompts';
import * as api from '../api/apiClient';

interface FactCheckState {
  isLoading: boolean;
  error: string | null;
  progress: {
    step: string;
    current: number;
    total: number;
    message: string;
  } | null;
  processingJobs: ProcessingJob[];
  reports: FactCheckReport[];
  currentReport: FactCheckReport | null;

  // Actions
  addProcessingJob: (job: ProcessingJob) => void;
  updateProcessingJob: (jobId: string, updates: Partial<ProcessingJob>) => void;
  removeProcessingJob: (jobId: string) => void;
  getProcessingJobsByAssetGroup: (assetGroupId?: string) => ProcessingJob[];
  setProgress: (
    progress: {
      step: string;
      current: number;
      total: number;
      message: string;
    } | null
  ) => void;
  setReports: (reports: FactCheckReport[]) => void;
  setCurrentReport: (report: FactCheckReport | null) => void;

  // Core methods
  extractFacts: (content: string) => Promise<Fact[]>;
  checkFactsWithSearch: (facts: Fact[]) => Promise<FactCheckResult[]>;
  checkFactsAgainstAssetGroup: (
    facts: Fact[],
    assetGroupId: string
  ) => Promise<FactCheckResult[]>;
  performFactCheck: (
    content: string,
    assetGroupId?: string,
    onProgress?: (progress: ProcessingJob['progress']) => void
  ) => Promise<FactCheckReport>;

  // Report management
  saveFactCheckReport: (
    report: FactCheckReport,
    assetGroupId: string
  ) => Promise<{ id: string }>;
  getFactCheckReport: (
    reportId: string,
    assetGroupId: string
  ) => Promise<FactCheckReport | null>;
  listFactCheckReports: (assetGroupId: string) => Promise<FactCheckReport[]>;
}

export const useFactCheckStore = create<FactCheckState>((set, get) => ({
  isLoading: false,
  error: null,
  progress: null,
  processingJobs: [],
  reports: [],
  currentReport: null,

  addProcessingJob: (job) => {
    set((state) => ({ processingJobs: [...state.processingJobs, job] }));
  },

  updateProcessingJob: (jobId, updates) => {
    set((state) => ({
      processingJobs: state.processingJobs.map((job) =>
        job.id === jobId ? { ...job, ...updates } : job
      ),
    }));
  },

  removeProcessingJob: (jobId) => {
    set((state) => ({
      processingJobs: state.processingJobs.filter((job) => job.id !== jobId),
    }));
  },

  getProcessingJobsByAssetGroup: (assetGroupId) => {
    const state = get();
    return state.processingJobs.filter((job) =>
      assetGroupId ? job.assetGroupId === assetGroupId : !job.assetGroupId
    );
  },

  setProgress: (progress) => {
    set({ progress });
  },

  setReports: (reports) => {
    console.log('Set reports: ', reports);
    set({ reports });
  },

  setCurrentReport: (report) => {
    set({ currentReport: report });
  },

  extractFacts: async (content: string): Promise<Fact[]> => {
    try {
      set({ isLoading: true, error: null });

      const aiStore = useAI.getState();
      const messages = generateFactExtractionMessages(content);

      const request: AIRequest = {
        messages,
        modelId: aiStore.selectedModel,
        temperature: 0.3,
        maxTokens: 4096,
      };

      const result = await aiStore.callAI(request);

      if (result.text) {
        // Remove XML tags and extract JSON
        let cleanText = result.text
          .replace(/<result>/g, '')
          .replace(/<\/result>/g, '')
          .replace(/<output>/g, '')
          .replace(/<\/output>/g, '')
          .trim();

        // Extract JSON from code blocks if present
        const jsonMatch = cleanText.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          cleanText = jsonMatch[1];
        }

        const parsedResult = JSON.parse(cleanText);
        return parsedResult.facts.map(
          (
            fact: {
              id?: string;
              claim: string;
              status: string;
              confidence: number;
              sources: string[];
              explanation: string;
              extractedFrom?: string;
            },
            index: number
          ) => ({
            ...fact,
            id: fact.id || `fact_${index + 1}`,
            extractedFrom: fact.extractedFrom || 'user_content',
          })
        );
      }

      return [];
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : '事実抽出中にエラーが発生しました。';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  checkFactsWithSearch: async (facts: Fact[]): Promise<FactCheckResult[]> => {
    try {
      set({ isLoading: true, error: null });

      const aiStore = useAI.getState();
      const messages = generateFactCheckMessages(facts);

      const request: AIRequest = {
        messages,
        modelId: aiStore.selectedModel,
        temperature: 0.2,
        maxTokens: 4096,
      };

      const result = await aiStore.callAgent(request);

      if (result.text) {
        // Remove XML tags and extract JSON
        let cleanText = result.text
          .replace(/<result>/g, '')
          .replace(/<\/result>/g, '')
          .replace(/<output>/g, '')
          .replace(/<\/output>/g, '')
          .trim();

        // Extract JSON from code blocks if present
        const jsonMatch = cleanText.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          cleanText = jsonMatch[1];
        }

        const parsedResult = JSON.parse(cleanText);
        return parsedResult.results || parsedResult;
      }

      return [];
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : '検索照合中にエラーが発生しました。';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  checkFactsAgainstAssetGroup: async (
    facts: Fact[],
    assetGroupId: string
  ): Promise<FactCheckResult[]> => {
    try {
      set({ isLoading: true, error: null });

      // useAssetのloadAssetsから直接結果を取得
      const assetStore = useAsset.getState();
      const assets = await assetStore.loadAssets(assetGroupId);

      // 各アセットの処理結果を詳細ログ
      assets.forEach((asset, index) => {
        console.log(`Agentic AI CMS: アセット${index + 1}詳細`, {
          name: asset.name,
          processingResult: asset.processingResult,
        });
      });

      let combinedContent = '';
      for (const asset of assets) {
        let assetContent = '';

        // 処理結果を優先的に使用
        if (asset.processingResult?.ai_analysis?.analysis?.summary) {
          assetContent += asset.processingResult.ai_analysis.analysis.summary;
        }
        if (asset.processingResult?.transcript) {
          assetContent += '\n' + asset.processingResult.transcript;
        }
        if (asset.processingResult?.ai_analysis?.analysis?.key_points) {
          const keyPoints =
            asset.processingResult.ai_analysis.analysis.key_points;
          assetContent +=
            '\n主要ポイント:\n' +
            keyPoints.map((point) => `- ${point}`).join('\n');
        }
        if (asset.processingResult?.extractedText) {
          assetContent += '\n' + asset.processingResult.extractedText;
        }

        // 処理結果がない場合は生データを使用
        if (!assetContent.trim() && asset.content) {
          assetContent = asset.content;
        }

        if (assetContent.trim()) {
          combinedContent += `\n\n=== ${asset.name} ===\n${assetContent.trim()}`;
        }
      }

      console.log('Agentic AI CMS: 結合されたコンテンツ', {
        contentLength: combinedContent.length,
        contentPreview: combinedContent.substring(0, 200) + '...',
      });

      // コンテンツが空の場合は早期リターン
      if (!combinedContent.trim()) {
        console.warn('Agentic AI CMS: アセットコンテンツが空です');

        const hasUnprocessedAssets = assets.some(
          (asset) =>
            asset.processingResult &&
            !asset.processingResult.summary &&
            !asset.processingResult.transcription &&
            !asset.processingResult.extractedText
        );

        const errorMessage = hasUnprocessedAssets
          ? `アセットグループ内の${assets.length}個のアセットが未処理です。各アセットを分析してから再度ファクトチェックを実行してください。`
          : assets.length === 0
            ? 'アセットグループにアセットが登録されていません。アセットを追加してから再度お試しください。'
            : '参照資料が空のため、事実の検証を行うことができません。アセットを処理してから再度お試しください。';

        return facts.map((fact) => ({
          factId: fact.id,
          verified: false,
          confidence: 0.1,
          explanation: errorMessage,
          recommendation: 'verify' as const,
          sources: [
            {
              type: 'asset',
              source: `アセットグループ: ${assetGroupId} (${assets.length}個のアセット)`,
              relevance: 0.1,
              snippet: hasUnprocessedAssets
                ? '未処理のアセットがあります'
                : 'コンテンツが見つかりません',
              url: '',
            },
          ],
        }));
      }

      const aiStore = useAI.getState();
      const messages = generateAssetFactCheckMessages(facts, combinedContent);

      const request: AIRequest = {
        messages,
        modelId: aiStore.selectedModel,
        temperature: 0.2,
        maxTokens: 4096,
      };

      const result = await aiStore.callAI(request);

      if (result.text) {
        // Remove XML tags and extract JSON
        let cleanText = result.text
          .replace(/<result>/g, '')
          .replace(/<\/result>/g, '')
          .replace(/<output>/g, '')
          .replace(/<\/output>/g, '')
          .trim();

        // Extract JSON from code blocks if present
        const jsonMatch = cleanText.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          cleanText = jsonMatch[1];
        }

        const parsedResult = JSON.parse(cleanText);
        return parsedResult.results || parsedResult;
      }

      return [];
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'アセットグループ照合中にエラーが発生しました。';
      set({ error: errorMessage });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  performFactCheck: async (
    content: string,
    assetGroupId?: string,
    onProgress?: (progress: ProcessingJob['progress']) => void
  ): Promise<FactCheckReport> => {
    const jobId = `fact-check-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const job: ProcessingJob = {
      id: jobId,
      type: 'fact-check',
      status: 'processing',
      progress: {
        step: 'init',
        current: 0,
        total: 4,
        message: 'ファクトチェックを開始します...',
      },
      assetGroupId,
      startTime: new Date().toISOString(),
    };

    get().addProcessingJob(job);
    get().setProgress(job.progress);
    onProgress?.(job.progress);

    try {
      // Step 1: 事実抽出
      const extractProgress = {
        step: 'extract',
        current: 1,
        total: 4,
        message: '事実を抽出中...',
      };
      get().updateProcessingJob(jobId, { progress: extractProgress });
      get().setProgress(extractProgress);
      onProgress?.(extractProgress);

      const facts = await get().extractFacts(content);
      const allResults: FactCheckResult[] = [];

      // Step 2: アセットグループとの照合
      if (assetGroupId) {
        const assetProgress = {
          step: 'asset',
          current: 2,
          total: 4,
          message: 'アセットグループと照合中...',
        };
        get().updateProcessingJob(jobId, { progress: assetProgress });
        get().setProgress(assetProgress);
        onProgress?.(assetProgress);

        const assetResults = await get().checkFactsAgainstAssetGroup(
          facts,
          assetGroupId
        );
        allResults.push(...assetResults);
      }

      // Step 3: 外部検索で照合
      const searchProgress = {
        step: 'search',
        current: 3,
        total: 4,
        message: '外部検索で検証中...',
      };
      get().updateProcessingJob(jobId, { progress: searchProgress });
      get().setProgress(searchProgress);
      onProgress?.(searchProgress);

      const searchResults = await get().checkFactsWithSearch(facts);
      allResults.push(...searchResults);

      // Step 4: レポート生成
      const reportProgress = {
        step: 'report',
        current: 4,
        total: 4,
        message: 'レポートを生成中...',
      };
      get().updateProcessingJob(jobId, { progress: reportProgress });
      get().setProgress(reportProgress);
      onProgress?.(reportProgress);

      const verifiedFactIds = new Set();
      allResults.forEach((result) => {
        if (result.verified) {
          verifiedFactIds.add(result.factId);
        }
      });
      const verifiedCount = verifiedFactIds.size;
      const overallAccuracy =
        facts.length > 0 ? (verifiedCount / facts.length) : 1;

      const report: FactCheckReport = {
        id: '',
        content,
        assetGroupId,
        facts,
        results: allResults,
        overallAccuracy,
        summary: `ファクトチェックが完了しました。${facts.length}個の事実のうち、${verifiedCount}個が検証済みです。`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // レポートの保存
      if (assetGroupId) {
        try {
          const savedReport = await get().saveFactCheckReport(
            report,
            assetGroupId
          );
          report.id = savedReport.id;

          // 保存後にレポート一覧を更新
          await get().listFactCheckReports(assetGroupId);
        } catch (saveError) {
          console.warn(
            'ファクトチェックレポート保存エラー（継続）:',
            saveError
          );
        }
      }

      get().updateProcessingJob(jobId, {
        status: 'completed',
        endTime: new Date().toISOString(),
        result: report,
      });

      // 完了時にプログレスをクリア
      get().setProgress(null);

      return report;
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'ファクトチェック中にエラーが発生しました。';

      get().updateProcessingJob(jobId, {
        status: 'failed',
        endTime: new Date().toISOString(),
        error: errorMessage,
      });

      // エラー時にもプログレスをクリア
      get().setProgress(null);

      throw error;
    }
  },

  saveFactCheckReport: async (
    report: FactCheckReport,
    assetGroupId: string
  ) => {
    return await api.saveFactCheckReport(assetGroupId, report);
  },

  getFactCheckReport: async (reportId: string, assetGroupId: string) => {
    try {
      const report = await api.getFactCheckReport(assetGroupId, reportId);
      if (report) {
        get().setCurrentReport(report);
      }
      return report;
    } catch (error) {
      console.error('Error getting fact check report:', error);
      throw error;
    }
  },

  listFactCheckReports: async (assetGroupId: string) => {
    try {
      const response = await api.listFactCheckReports(assetGroupId);
      console.log('ListFactCheckReport:', response);
      const reports = response || [];
      get().setReports(reports);
      return reports;
    } catch (error) {
      console.error('Error listing fact check reports:', error);
      get().setReports([]);
      throw error;
    }
  },
}));

export const useFactCheck = () => {
  const store = useFactCheckStore();

  return {
    isLoading: store.isLoading,
    error: store.error,
    progress: store.progress,
    processingJobs: store.processingJobs,
    reports: store.reports,
    currentReport: store.currentReport,
    performFactCheck: store.performFactCheck,
    extractFacts: store.extractFacts,
    checkFactsWithSearch: store.checkFactsWithSearch,
    checkFactsAgainstAssetGroup: store.checkFactsAgainstAssetGroup,
    saveReport: store.saveFactCheckReport,
    getReport: store.getFactCheckReport,
    listReports: store.listFactCheckReports,
    getProcessingJobs: store.getProcessingJobsByAssetGroup,
    setCurrentReport: store.setCurrentReport,
  };
};

export default useFactCheck;
