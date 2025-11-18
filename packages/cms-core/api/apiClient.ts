import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import type {
  MediaAnalysisRequest,
  MediaAnalysisResponse,
  Asset,
  AssetGroup,
  AIContentSettings,
  StyleSetting,
  PromptSetting,
  FactCheckReport,
} from '@agentic-ai-cms/types';
import { useSettings } from '../hooks/useSettings';
import { useAuth } from '../hooks/useAuth';

// APIクライアントのインスタンスを作成する関数
export async function createApiClient(): Promise<ApiClient> {
  try {
    // 設定を読み込み
    const { loadSettings } = useSettings.getState();
    await loadSettings();

    // 設定を取得
    const { settings } = useSettings.getState();

    if (!settings.apiUrl) {
      console.error('API URL is not configured');
      throw new Error(
        'API URLが設定されていません。設定ページでAPIの設定を確認してください。'
      );
    }

    // Cognito認証を初期化
    if (
      settings.authType === 'cognito' &&
      settings.cognitoSettings &&
      settings.cognitoSettings.userPoolId &&
      settings.cognitoSettings.userPoolClientId &&
      settings.cognitoSettings.identityPoolId &&
      settings.cognitoSettings.region
    ) {
      const { initialize, checkAuth, isInitialized } = useAuth.getState();

      if (!isInitialized) {
        initialize(settings.cognitoSettings);
        await checkAuth();
      }
    }

    const client = new ApiClient(settings.apiUrl);
    return client;
  } catch (error) {
    console.error('Failed to create ApiClient:', error);
    throw error;
  }
}

export class ApiClient {
  private axiosInstance: AxiosInstance;

  constructor(baseURL: string) {
    if (!baseURL) {
      console.warn('Creating ApiClient with empty baseURL');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    this.axiosInstance = axios.create({
      baseURL,
      headers,
      withCredentials: false,
    });

    // Cognito認証のリクエストインターセプターを追加
    this.axiosInstance.interceptors.request.use(async (config) => {
      try {
        const { getAccessToken, isInitialized } = useAuth.getState();

        if (!isInitialized) {
          throw new Error('認証サービスが初期化されていません');
        }

        const token = await getAccessToken();
        config.headers.Authorization = token;
        config.headers['Content-Type'] = 'application/json';
        config.headers['x-workspace-id'] = 'default';
      } catch (error) {
        console.error('Failed to get access token:', error);
        throw new Error('認証トークンの取得に失敗しました');
      }
      return config;
    });
  }

  public async request<T>(
    path: string,
    method: 'get' | 'post' | 'put' | 'delete',
    config: {
      params?: Record<string, string>;
      body?: unknown;
      options?: AxiosRequestConfig;
    }
  ): Promise<T> {
    const { params, body, options } = config;

    // パスパラメータの置換
    let url = path;
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url = url.replace(`{${key}}`, value);
      });
    }

    // クエリパラメータの処理
    // パスパラメータとして使用されなかったparamsをクエリパラメータとして使用
    const queryParams: Record<string, string> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        // パスパラメータとして使用されていない場合はクエリパラメータとして追加
        if (!path.includes(`{${key}}`)) {
          queryParams[key] = value;
        }
      });
    }

    try {
      const response = await this.axiosInstance.request({
        url,
        method,
        data: body,
        params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        ...options,
      });

      return response.data as T;
    } catch (error) {
      console.error('ApiClient.request error:', {
        error,
        url,
        method,
        body,
      });

      if (axios.isAxiosError(error)) {
        console.error('Axios error details:', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          headers: error.response?.headers,
        });

        if (error.response?.status === 403) {
          throw new Error('API認証エラー: APIキーを確認してください');
        }
        throw new Error(error.response?.data?.message || error.message);
      }
      throw error;
    }
  }

  async analyzeMedia(
    body: MediaAnalysisRequest
  ): Promise<MediaAnalysisResponse> {
    return this.request('/media-analysis', 'post', { body });
  }

  // AI Content 関連のヘルパーメソッド
  async getAIContentSettings(): Promise<AIContentSettings> {
    // スタイルとプロンプトを個別に取得して結合
    const [styles, prompts] = await Promise.all([
      this.getStyles(),
      this.getPrompts(),
    ]);

    return {
      styles: styles || [],
      prompts: prompts || [],
    };
  }

  async getStyles(): Promise<StyleSetting[]> {
    return this.request('/styles', 'get', {});
  }

  async addStyle(body: StyleSetting): Promise<StyleSetting> {
    return this.request('/styles', 'post', { body });
  }

  async getStyleById(styleId: string): Promise<StyleSetting> {
    return this.request('/styles/{styleId}', 'get', {
      params: { styleId },
    });
  }

  async updateStyle(
    styleId: string,
    body: StyleSetting
  ): Promise<StyleSetting> {
    return this.request('/styles/{styleId}', 'put', {
      params: { styleId },
      body,
    });
  }

  async deleteStyle(
    styleId: string
  ): Promise<{ success: boolean; message: string }> {
    return this.request('/styles/{styleId}', 'delete', {
      params: { styleId },
    });
  }

  async getPrompts(): Promise<PromptSetting[]> {
    return this.request('/prompts', 'get', {});
  }

  async addPrompt(body: PromptSetting): Promise<PromptSetting> {
    return this.request('/prompts', 'post', { body });
  }

  async getPromptById(promptId: string): Promise<PromptSetting> {
    return this.request('/prompts/{promptId}', 'get', {
      params: { promptId },
    });
  }

  async updatePrompt(
    promptId: string,
    body: PromptSetting
  ): Promise<PromptSetting> {
    return this.request('/prompts/{promptId}', 'put', {
      params: { promptId },
      body,
    });
  }

  async deletePrompt(
    promptId: string
  ): Promise<{ success: boolean; message: string }> {
    return this.request('/prompts/{promptId}', 'delete', {
      params: { promptId },
    });
  }

  // アセットグループ関連のメソッド
  async listAssetGroups(status?: string): Promise<AssetGroup[]> {
    const queryParams: Record<string, string> = {};
    if (status) {
      queryParams.status = status;
    }

    try {
      const result = await this.request<AssetGroup[]>('/asset-groups', 'get', {
        options: { params: queryParams },
      });
      return Array.isArray(result) ? result : [];
    } catch (error) {
      console.error('ApiClient.listAssetGroups error:', error);
      throw error;
    }
  }

  async createAssetGroup(
    title: string,
    description?: string
  ): Promise<AssetGroup> {
    return this.request('/asset-groups', 'post', {
      body: { title, description },
    });
  }

  async getAssetGroup(assetGroupId: string): Promise<AssetGroup> {
    return this.request('/asset-groups/{assetGroupId}', 'get', {
      params: { assetGroupId },
    });
  }

  async updateAssetGroup(
    assetGroupId: string,
    updates: Partial<AssetGroup>
  ): Promise<AssetGroup> {
    return this.request('/asset-groups/{assetGroupId}', 'put', {
      params: { assetGroupId },
      body: updates,
    });
  }

  async deleteAssetGroup(assetGroupId: string): Promise<void> {
    return this.request('/asset-groups/{assetGroupId}', 'delete', {
      params: { assetGroupId },
    });
  }

  async listAssets(assetGroupId: string, type?: string): Promise<Asset[]> {
    const queryParams: Record<string, string> = {};
    if (type) {
      queryParams.type = type;
    }

    try {
      const result = await this.request<Asset[]>(
        '/asset-groups/{assetGroupId}/assets',
        'get',
        {
          params: { assetGroupId },
          options: { params: queryParams },
        }
      );
      return Array.isArray(result) ? result : [];
    } catch (error) {
      console.error('ApiClient.listAssets error:', error);
      throw error;
    }
  }

  async createAsset(
    assetGroupId: string,
    assetData: Partial<Asset>
  ): Promise<Asset> {
    try {
      const result = await this.request<Asset>(
        '/asset-groups/{assetGroupId}/assets',
        'post',
        {
          params: { assetGroupId },
          body: assetData,
        }
      );
      return result;
    } catch (error) {
      console.error('ApiClient.createAsset error:', error);
      throw error;
    }
  }

  async getAsset(assetGroupId: string, assetId: string): Promise<Asset> {
    return this.request(
      '/asset-groups/{assetGroupId}/assets/{assetId}',
      'get',
      {
        params: { assetGroupId, assetId },
      }
    );
  }

  async updateAsset(
    assetGroupId: string,
    assetId: string,
    updates: Partial<Asset>
  ): Promise<Asset> {
    try {
      const result = await this.request<Asset>(
        '/asset-groups/{assetGroupId}/assets/{assetId}',
        'put',
        {
          params: { assetGroupId, assetId },
          body: updates,
        }
      );
      return result;
    } catch (error) {
      console.error('ApiClient.updateAsset error:', error);
      throw error;
    }
  }

  async deleteAsset(assetGroupId: string, assetId: string): Promise<void> {
    return this.request(
      '/asset-groups/{assetGroupId}/assets/{assetId}',
      'delete',
      {
        params: { assetGroupId, assetId },
      }
    );
  }

  async analyzeAsset(
    assetGroupId: string,
    assetId: string
  ): Promise<{
    success: boolean;
    message: string;
    assetId: string;
    status: string;
  }> {
    return this.request(
      '/asset-groups/{assetGroupId}/assets/{assetId}/analyze',
      'post',
      {
        params: { assetGroupId, assetId },
      }
    );
  }

  async getDownloadSignedUrl(
    s3Key: string
  ): Promise<{ signedUrl: string; s3Key: string }> {
    try {
      const response = await this.request<{
        signedUrl: string;
        s3Key: string;
      }>('/download-signed-url', 'post', {
        body: { s3Key },
      });
      return response;
    } catch (error) {
      console.error('getDownloadSignedUrl error:', error);
      throw new Error(
        `ダウンロードURL取得に失敗しました: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  // ファクトチェック関連のメソッド
  async saveFactCheckReport(
    assetGroupId: string,
    report: FactCheckReport
  ): Promise<{ id: string }> {
    return this.request(`/asset-groups/${assetGroupId}/fact-checks`, 'post', {
      body: report,
    });
  }

  async getFactCheckReport(
    assetGroupId: string,
    reportId: string
  ): Promise<FactCheckReport> {
    return this.request(
      `/asset-groups/${assetGroupId}/fact-checks/${reportId}`,
      'get',
      {}
    );
  }

  async listFactCheckReports(assetGroupId: string): Promise<FactCheckReport[]> {
    return this.request(`/asset-groups/${assetGroupId}/fact-checks`, 'get', {});
  }
}

/**
 * S3アップロード用のSigned URLを取得
 * @param request
 */
export async function getUploadSignedUrl(request: {
  fileName: string;
  fileType: string;
  assetGroupId?: string;
  assetId?: string;
}): Promise<{
  uploadUrl: string;
  fields: Record<string, string>;
  key: string;
}> {
  const client = await createApiClient();
  return client.request('/upload-url', 'post', { body: request });
}

/**
 * ファイルをS3にアップロード
 * @param url
 * @param file
 */
export async function uploadToS3(url: string, file: File): Promise<void> {
  const response = await fetch(url, {
    method: 'PUT',
    body: file,
    headers: {
      'Content-Type': file.type,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to upload file');
  }
}

/**
 * S3へのアップロード用の署名付きURLを取得
 * @param assetGroupId
 * @param assetId
 * @param fileName
 * @param fileType
 */
export const getS3UploadUrl = async (
  assetGroupId: string,
  assetId: string,
  fileName: string,
  fileType: string
): Promise<{
  uploadUrl: string;
  fields: Record<string, string>;
  key: string;
}> => {
  const client = await createApiClient();
  const queryParams = {
    assetGroupId,
    assetId,
    fileName: encodeURIComponent(fileName),
    fileType: encodeURIComponent(fileType),
  };

  return client.request('/s3/upload', 'get', {
    options: { params: queryParams },
  });
};

/**
 * S3へのファイルアップロード
 * @param file
 * @param uploadUrl
 */
export const uploadFileToS3 = async (
  file: File,
  uploadUrl: string,
  fields: { [key: string]: string }
): Promise<void> => {
  const formData = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    formData.append(key, value);
  });
  formData.append('file', file);

  const response = await fetch(uploadUrl, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Failed to upload file to S3');
  }
};

/**
 * アップロード完了を通知
 * @param assetGroupId
 * @param assetId
 * @param key
 * @param size
 * @param mimeType
 */
export const notifyUploadComplete = async (
  assetGroupId: string,
  assetId: string,
  key: string,
  size: number,
  mimeType: string
): Promise<void> => {
  const client = await createApiClient();
  await client.request('/s3/complete', 'post', {
    body: {
      assetGroupId,
      assetId,
      key,
      size,
      mimeType,
    },
  });
};

// アセットグループ関連のエクスポート関数
export const listAssetGroups = async (
  status?: string
): Promise<AssetGroup[]> => {
  const client = await createApiClient();
  const response = await client.listAssetGroups(status);
  return response;
};

export const createAssetGroup = async (
  title: string,
  description?: string
): Promise<AssetGroup> => {
  const client = await createApiClient();
  const response = await client.createAssetGroup(title, description);
  return response;
};

export const getAssetGroup = async (
  assetGroupId: string
): Promise<AssetGroup> => {
  const client = await createApiClient();
  const response = await client.getAssetGroup(assetGroupId);
  return response;
};

export const updateAssetGroup = async (
  assetGroupId: string,
  updates: Partial<AssetGroup>
): Promise<AssetGroup> => {
  const client = await createApiClient();
  const response = await client.updateAssetGroup(assetGroupId, updates);
  return response;
};

export const deleteAssetGroup = async (assetGroupId: string): Promise<void> => {
  const client = await createApiClient();
  await client.deleteAssetGroup(assetGroupId);
};

// アセット関連のエクスポート関数
export const listAssets = async (
  assetGroupId: string,
  type?: string
): Promise<Asset[]> => {
  const client = await createApiClient();
  const response = await client.listAssets(assetGroupId, type);
  return response || [];
};

export const createAsset = async (
  assetGroupId: string,
  assetData: Partial<Asset>
): Promise<Asset> => {
  const client = await createApiClient();
  const response = await client.createAsset(assetGroupId, assetData);
  return response;
};

export const getAsset = async (
  assetGroupId: string,
  assetId: string
): Promise<Asset> => {
  const client = await createApiClient();
  const response = await client.getAsset(assetGroupId, assetId);
  return response;
};

export const updateAsset = async (
  assetGroupId: string,
  assetId: string,
  updates: Partial<Asset>
): Promise<Asset> => {
  const client = await createApiClient();
  const response = await client.updateAsset(assetGroupId, assetId, updates);
  return response;
};

export const deleteAsset = async (
  assetGroupId: string,
  assetId: string
): Promise<void> => {
  const client = await createApiClient();
  await client.deleteAsset(assetGroupId, assetId);
};

export const analyzeAsset = async (
  assetGroupId: string,
  assetId: string
): Promise<{
  success: boolean;
  message: string;
  assetId: string;
  status: string;
}> => {
  const client = await createApiClient();
  return client.analyzeAsset(assetGroupId, assetId);
};

export const getDownloadSignedUrl = async (
  s3Key: string
): Promise<{ signedUrl: string; s3Key: string }> => {
  const client = await createApiClient();
  return client.getDownloadSignedUrl(s3Key);
};

/**
 * ファクトチェックの実行
 * @param request               - ファクトチェックリクエスト
 * @param request.content       - ファクトチェック対象のテキスト
 * @param request.assetGroupId  - 参照するアセットグループのID
 * @param request.searchEnabled - 外部検索を有効にするかどうか
 * @param request.modelId       - 使用するAIモデルのID
 */
export const saveFactCheckReport = async (
  assetGroupId: string,
  report: FactCheckReport
): Promise<{ id: string }> => {
  const client = await createApiClient();
  return client.saveFactCheckReport(assetGroupId, report);
};

export const getFactCheckReport = async (
  assetGroupId: string,
  reportId: string
): Promise<FactCheckReport> => {
  const client = await createApiClient();
  return client.getFactCheckReport(assetGroupId, reportId);
};

export const listFactCheckReports = async (
  assetGroupId: string
): Promise<FactCheckReport[]> => {
  const client = await createApiClient();
  return client.listFactCheckReports(assetGroupId);
};
