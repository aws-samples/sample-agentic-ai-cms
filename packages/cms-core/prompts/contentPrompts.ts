/**
 * コンテンツ分析と提案に関するプロンプトテンプレート
 */

import { AIOption, Asset } from '@agentic-ai-cms/types';
import type { CoreMessage, StrandsContentBlock } from '@agentic-ai-cms/types';
import type {
  StyleSetting,
  PromptSetting,
  Language,
} from '@agentic-ai-cms/types';

// 拡張されたAsset型（selectedImagesプロパティを含む）
interface ExtendedAsset extends Asset {
  selectedImages?: Array<{
    base64Data?: string;
    time?: number;
    caption?: string;
  }>;
}

/**
 * スタイル設定からシステムプロンプトを生成
 * @param style
 */
export const generateStyleSystemPrompt = (
  style: StyleSetting | null
): string => {
  if (!style) {
    return '';
  }

  return `
あなたは文章作成の専門家です。以下のスタイルガイドに従って文章を生成・改善してください：

<style>
スタイル名: ${style.name}
スタイルの説明: ${style.description || '特になし'}
言語: ${style.language}
指示: ${style.systemPrompt}
</style>
`;
};

/**
 * スタイルを含むシステムプロンプトを生成
 * @param basePrompt
 * @param style
 */
export const generateSystemPromptWithStyle = (
  basePrompt: string,
  style: StyleSetting | null
): string => {
  const stylePrompt = generateStyleSystemPrompt(style);
  return stylePrompt ? `${stylePrompt}\n\n${basePrompt}` : basePrompt;
};

/**
 * コンテンツ分析用のメッセージを生成
 * @param title
 * @param keyword
 * @param content
 * @param style
 */
export const generateAnalysisMessages = (
  title: string,
  keyword: string,
  content: string,
  style: StyleSetting | null = null
): CoreMessage[] => {
  const basePrompt = `あなたはコンテンツ分析の専門家です。
以下の観点から記事を分析し、JSON形式で結果を返してください:
1. 読みやすさ（スコア: 0-100）と改善提案
2. SEO対策（スコア: 0-100）と改善提案
3. コンテンツの感情分析（ポジティブ、ネガティブ、中立）と説明

JSON形式の返答例:
{
  "readability": {
    "score": 75,
    "suggestions": ["文を短くする", "専門用語を減らす"]
  },
  "seo": {
    "score": 65,
    "suggestions": ["キーワード密度を上げる", "見出しにキーワードを入れる"]
  },
  "sentiment": {
    "label": "ポジティブ",
    "explanation": "ポジティブな表現が多く使われています"
  }
}`;

  return [
    {
      role: 'system',
      content: [{ text: generateSystemPromptWithStyle(basePrompt, style) }],
    },
    {
      role: 'user',
      content: [
        {
          text: `以下の記事を分析してください:

標題: ${title}
キーワード: ${keyword}
内容:
${content}`,
        },
      ],
    },
  ];
};

/**
 * コンテンツ提案用のメッセージを生成
 * @param title
 * @param content
 * @param prompt
 * @param suggestType
 * @param style
 */
export const generateSuggestionMessages = (
  title: string,
  content: string,
  prompt: string,
  suggestType: string,
  style: StyleSetting | null = null
): CoreMessage[] => {
  let basePrompt = '';

  switch (suggestType) {
    case 'improve':
      basePrompt =
        'あなたは文章改善の専門家です。与えられた記事をより明確で効果的な表現に改善してください。';
      break;
    case 'conclusion':
      basePrompt =
        'あなたは文章作成の専門家です。与えられた記事に対して適切な結論部分を作成してください。';
      break;
    case 'introduction':
      basePrompt =
        'あなたは文章作成の専門家です。与えられた記事に対して適切な導入部分を作成してください。';
      break;
    case 'seo':
      basePrompt =
        'あなたはSEOの専門家です。与えられた記事をSEO最適化してください。';
      break;
    case 'custom':
    default:
      basePrompt =
        'あなたは文章作成の専門家です。与えられた記事に対して指示に従って提案を行ってください。';
  }

  return [
    {
      role: 'system',
      content: [{ text: generateSystemPromptWithStyle(basePrompt, style) }],
    },
    {
      role: 'user',
      content: [{ text: `標題: ${title}\n\n内容:\n${content}\n\n${prompt}` }],
    },
  ];
};

/**
 * AIオプションの定義
 */
export const TEXT_EDIT_OPTIONS: AIOption[] = [
  {
    label: '✏️ 文章を改善する',
    value: 'improve',
    systemPrompt: `あなたは文章改善の専門家です。与えられた文章をより明確で効果的な表現に改善してください。
改善された文章のみを <output></output> タグで囲って返答してください。`,
  },
  {
    label: '🤔 わかりやすくする',
    value: 'simplify',
    systemPrompt: `あなたは文章作成の専門家です。与えられた文章をより簡潔でわかりやすい表現に書き換えてください。
改善された文章のみを <output></output> タグで囲って返答してください。`,
  },
  {
    label: '🧐 詳しく説明する',
    value: 'elaborate',
    systemPrompt: `あなたは文章作成の専門家です。与えられた文章をより詳細に、例を加えて説明を充実させてください。
改善された文章のみを <output></output> タグで囲って返答してください。`,
  },
  {
    label: '💡 アナロジーを追加',
    value: 'analogy',
    systemPrompt: `あなたは文章作成の専門家です。与えられた概念を説明するための適切なアナロジー（例え）を追加してください。
改善された文章のみを <output></output> タグで囲って返答してください。`,
  },
  {
    label: '✅ 校閲',
    value: 'proofread',
    systemPrompt: `あなたは文章校閲の専門家です。与えられた文章を校閲してください。
校閲された文章のみを <output></output> タグで囲って返答してください。`,
  },
  {
    label: '👔 プロフェッショナルな表現に',
    value: 'professional',
    systemPrompt: `あなたは文章作成の専門家です。与えられた文章をよりプロフェッショナルな表現に書き換えてください。
改善された文章のみを <output></output> タグで囲って返答してください。`,
  },
];

export const AGENT_OPTIONS: AIOption[] = [
  {
    label: '🔍 検索して執筆...',
    value: 'search_write',
    systemPrompt: `あなたはリサーチエージェントです。与えられたテーマについて検索し、要点をまとめて執筆してください。
執筆した文章のみを <output></output> タグで囲って返答してください。`,
  },
  {
    label: '📊 裏付け・データを調査し追記',
    value: 'fact_add',
    systemPrompt: `あなたはファクトチェックエージェントです。与えられた文章に対して裏付けとなるデータや情報を調査し、必要に応じて追記してください。
改善された文章のみを <output></output> タグで囲って返答してください。`,
  },
  // 	{
  // 		label: '✔️ ファクトチェック',
  // 		value: 'fact_check',
  // 		systemPrompt: `あなたはファクトチェックエージェントです。与えられた文章の事実確認を行い、誤りや曖昧な点があれば指摘してください。
  // 最終的に改善された文章を <output> タグで囲って返答してください。
  // Output final response within <output> tags.`,
  // 	},
];

/**
 * テキスト処理用のメッセージを生成
 * @param text
 * @param option
 * @param style
 */
export const generateTextProcessingMessages = (
  text: string,
  option: AIOption,
  style: StyleSetting | null = null
): CoreMessage[] => {
  return [
    {
      role: 'system',
      content: [
        { text: generateSystemPromptWithStyle(option.systemPrompt, style) },
      ],
    },
    {
      role: 'user',
      content: [{ text: text }],
    },
    {
      role: 'assistant',
      content: [{ text: `<output>` }],
    },
  ];
};

/**
 * Agent用のメッセージを生成
 * @param text
 * @param option
 * @param style
 */
export const generateAgentMessages = (
  text: string,
  option: AIOption,
  style: StyleSetting | null = null
): CoreMessage[] => {
  return [
    {
      role: 'system',
      content: [
        { text: generateSystemPromptWithStyle(option.systemPrompt, style) },
      ],
    },
    {
      role: 'user',
      content: [{ text }],
    },
  ];
};

/**
 * デフォルトプロンプト設定の作成
 */
export const createDefaultPrompts = (): PromptSetting[] => {
  return [
    // テキスト編集用プロンプト
    ...TEXT_EDIT_OPTIONS.map((option, index) => ({
      id: `default-${option.value}`,
      name: option.label,
      description: `${option.label}するためのプロンプト`,
      category: 'editor' as const,
      promptText: option.systemPrompt,
      modelId: 'global.anthropic.claude-haiku-4-5-20251001-v1:0',
      isDefault: true,
      enabled: true,
      order: index,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })),

    // エージェント用プロンプト
    ...AGENT_OPTIONS.map((option, index) => ({
      id: `default-agent-${option.value}`,
      name: option.label,
      description: `${option.label}するためのプロンプト`,
      category: 'toolbar' as const,
      promptText: option.systemPrompt,
      modelId: 'us.anthropic.claude-3-sonnet-20240229-v1:0',
      useAgent: true,
      isDefault: true,
      enabled: true,
      order: index + 100, // エージェントプロンプトは順序を後ろにする
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })),
  ];
};

/**
 * デフォルトスタイル設定の作成
 */
export const createDefaultStyles = (): StyleSetting[] => {
  return [
    {
      id: 'default-standard',
      name: 'スタンダード',
      language: 'ja' as Language,
      description: 'デフォルトの標準的な文体',
      systemPrompt: 'あなたは簡潔で明確な日本語で執筆するライターです',
      isDefault: true,
      enabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'default-formal',
      name: 'フォーマル',
      language: 'ja' as Language,
      description: 'ビジネス向けの丁寧な文体',
      systemPrompt:
        'あなたはビジネス向けの丁寧な日本語で執筆するライターです。敬語を適切に使用し、フォーマルな表現を心がけてください。',
      isDefault: true,
      enabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'default-casual',
      name: 'カジュアル',
      language: 'ja' as Language,
      description: 'フレンドリーなカジュアル文体',
      systemPrompt:
        'あなたはフレンドリーでカジュアルな日本語で執筆するライターです。親しみやすく、くだけた表現を使って執筆してください。',
      isDefault: true,
      enabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
};

/**
 * 記事生成用のプリセット
 */
export const ARTICLE_GENERATION_PRESETS = {
  news: {
    id: 'news',
    name: 'ニュース記事',
    description: '事実に基づいた客観的なニュース記事を生成',
    prompt: `以下の素材を基に、客観的で事実に基づいたニュース記事を作成してください。

記事の構成：
1. 見出し（簡潔で興味を引く）
2. リード文（要点を簡潔にまとめる）
3. 本文（5W1Hを明確に、事実を時系列で整理）
4. 背景情報（必要に応じて）
5. 今後の展望（適切な場合のみ）

注意点：
- 事実と推測を明確に区別する
- 中立的な立場を保つ
- 読者にとって分かりやすい表現を使う
- 重要な情報を冒頭に配置する`,
  },
  interview: {
    id: 'interview',
    name: 'インタビュー記事',
    description: '対談や取材内容を記事形式に構成',
    prompt: `以下の素材を基に、読みやすいインタビュー記事を作成してください。

記事の構成：
1. 見出し（インタビュー対象者と主要テーマを含む）
2. 導入部（対象者の紹介と背景）
3. インタビュー内容（Q&A形式または地の文で構成）
4. まとめ（重要なポイントの再確認）

注意点：
- 発言者の意図を正確に伝える
- 読者が理解しやすいよう適切に編集する
- 重要な発言を強調する
- 対象者の人柄が伝わるよう配慮する`,
  },
  howto: {
    id: 'howto',
    name: 'ハウツー記事',
    description: '手順や方法を分かりやすく説明する記事',
    prompt: `以下の素材を基に、実用的なハウツー記事を作成してください。

記事の構成：
1. 見出し（具体的な成果を示す）
2. 導入部（読者の課題と解決策の概要）
3. 必要な準備・材料
4. 手順（番号付きで詳細に）
5. 注意点・コツ
6. まとめ（期待できる効果）

注意点：
- 手順は具体的で実行可能にする
- 初心者でも理解できる表現を使う
- 失敗しやすいポイントを明記する
- 視覚的に分かりやすく構成する`,
  },
  review: {
    id: 'review',
    name: 'レビュー記事',
    description: '商品やサービスの評価・レビュー記事',
    prompt: `以下の素材を基に、公正で詳細なレビュー記事を作成してください。

記事の構成：
1. 見出し（商品名と総合評価を含む）
2. 概要（商品の基本情報）
3. 良い点（具体的なメリット）
4. 改善点（客観的な課題）
5. 使用感・体験談
6. 総合評価とおすすめ度

注意点：
- 主観と客観を明確に区別する
- 具体的な根拠を示す
- 読者の参考になる情報を重視する
- バランスの取れた評価を心がける`,
  },
  analysis: {
    id: 'analysis',
    name: '分析記事',
    description: 'データや事象を深く分析する記事',
    prompt: `以下の素材を基に、深い洞察を含む分析記事を作成してください。

記事の構成：
1. 見出し（分析テーマと結論を示唆）
2. 問題提起（現状と課題の整理）
3. データ・事実の整理
4. 分析と考察（複数の視点から検討）
5. 結論と提言
6. 今後の展望

注意点：
- データに基づいた客観的な分析を行う
- 複数の視点から検討する
- 論理的な構成を心がける
- 読者にとって価値のある洞察を提供する`,
  },
  opinion: {
    id: 'opinion',
    name: 'オピニオン記事',
    description: '意見や主張を述べる記事',
    prompt: `以下の素材を基に、説得力のあるオピニオン記事を作成してください。

記事の構成：
1. 見出し（主張を明確に示す）
2. 問題提起（現状への問題意識）
3. 主張の根拠（データや事例）
4. 反対意見への配慮
5. 解決策の提案
6. 行動への呼びかけ

注意点：
- 明確な主張を持つ
- 根拠を具体的に示す
- 反対意見も考慮する
- 建設的な提案を含める`,
  },
};

/**
 * 記事生成用のメッセージを生成
 * @param assets
 * @param preset
 * @param customInstructions
 * @param style
 */
export function generateArticleMessages(
  assets: ExtendedAsset[], // ExtendedAsset[]型として扱う
  preset: string,
  customInstructions?: string,
  style?: StyleSetting | null
): CoreMessage[] {
  console.log('generateArticleMessages called with:', {
    assetsCount: assets?.length,
    preset,
    customInstructions,
    style: style?.name,
  });

  const selectedPreset =
    ARTICLE_GENERATION_PRESETS[
      preset as keyof typeof ARTICLE_GENERATION_PRESETS
    ];

  if (!selectedPreset) {
    throw new Error(`Unknown preset: ${preset}`);
  }

  // 選択された画像を収集（動画のサムネイル）
  const selectedImages: Array<{
    base64Data: string;
    caption?: string;
    time?: number;
    assetName?: string;
  }> = [];

  // ファイルデータを収集（画像、PDF）
  const fileData: Array<{
    type: 'image' | 'file';
    base64Data: string;
    mimeType: string;
    filename: string;
    assetName?: string;
  }> = [];

  // アセットから分析結果をまとめる
  const analysisContent = assets
    .map((asset, index) => {
      let content = `## 素材 ${index + 1}\n`;

      if (asset.name) {
        content += `**ファイル名**: ${asset.name}\n`;
      }

      if (asset.type) {
        content += `**種類**: ${asset.type}\n`;
      }

      if (asset.mimeType) {
        content += `**ファイル形式**: ${asset.mimeType}\n`;
      }

      // 動画：選択された画像を収集
      if (asset.selectedImages && Array.isArray(asset.selectedImages)) {
        console.log(`Processing selected images for asset: ${asset.name}`, {
          selectedImagesCount: asset.selectedImages.length,
          images: asset.selectedImages.map(
            (img: {
              base64Data?: string;
              caption?: string;
              time?: number;
            }) => ({
              hasBase64Data: !!img.base64Data,
              base64DataLength: img.base64Data?.length || 0,
              caption: img.caption,
              time: img.time,
            })
          ),
        });

        asset.selectedImages.forEach(
          (image: { base64Data?: string; time?: number; caption?: string }) => {
            if (image.base64Data) {
              selectedImages.push({
                base64Data: image.base64Data,
                caption: image.caption,
                time: image.time,
                assetName: asset.name,
              });
            } else {
              console.warn(
                `Selected image missing base64Data for asset: ${asset.name}`,
                image
              );
            }
          }
        );

        if (asset.selectedImages.length > 0) {
          const validImages = asset.selectedImages.filter(
            (img: { base64Data?: string }) => !!img.base64Data
          );
          content += `**選択された画像**: ${validImages.length}/${asset.selectedImages.length}枚の画像が記事生成に使用されます\n`;

          // 各画像の時間情報を表示
          const timeInfo = validImages
            .filter((img: { time?: number }) => img.time !== undefined)
            .map((img: { time?: number }) => `${img.time}秒`)
            .join(', ');
          if (timeInfo) {
            content += `**フレーム時間**: ${timeInfo}\n`;
          }
        }
      }

      // 画像・PDFファイル：元ファイルデータを収集
      if (asset.processingResult?.originalFile?.base64Data) {
        const originalFile = asset.processingResult.originalFile as {
          base64Data: string;
          mimeType?: string;
          name?: string;
        };

        // 画像ファイルの場合
        if (originalFile.mimeType?.startsWith('image/')) {
          fileData.push({
            type: 'image',
            base64Data: `data:${originalFile.mimeType};base64,${originalFile.base64Data}`, // 画像はdata URIが必要
            mimeType: originalFile.mimeType,
            filename: originalFile.name || asset.name || 'image',
            assetName: asset.name,
          });
          content += `**画像ファイル**: ${originalFile.name || asset.name} (${originalFile.mimeType})\n`;
        }
        // PDFファイルの場合
        else if (originalFile.mimeType === 'application/pdf') {
          fileData.push({
            type: 'file',
            base64Data: originalFile.base64Data, // Base64データのみ
            mimeType: 'application/pdf', // 正しいMIMEタイプ
            filename: originalFile.name || asset.name || 'document.pdf',
            assetName: asset.name,
          });
          content += `**PDFファイル**: ${originalFile.name || asset.name} (PDF文書)\n`;
        }
      } else if (
        asset.mimeType === 'application/pdf' ||
        asset.mimeType?.startsWith('image/')
      ) {
        // Base64データが存在しない場合でも、抽出テキストを使ってマルチモーダルメッセージを作成
        console.warn(
          `Base64データが存在しません: ${asset.name} (${asset.mimeType})`
        );
        console.log(
          'Creating text-based multimodal message for file without base64 data'
        );

        // 抽出済みテキストがある場合は、ファイル参照として追加
        // 複数の可能な場所でテキストを探す
        let extractedText: string | null = null;

        if (asset.processingResult?.text) {
          extractedText = asset.processingResult.text as string;
          console.log('Found text in processingResult.text');
        } else if (asset.processingResult?.extractedText) {
          extractedText = (asset.processingResult as { extractedText: string })
            .extractedText;
          console.log('Found text in processingResult.extractedText');
        } else if (asset.content) {
          extractedText = asset.content;
          console.log('Found text in asset.content');
        }

        console.log('Text extraction result:', {
          hasProcessingResult: !!asset.processingResult,
          hasText: !!asset.processingResult?.text,
          hasExtractedText: !!asset.processingResult?.extractedText,
          hasContent: !!asset.content,
          finalText: !!extractedText,
          textLength: extractedText?.length || 0,
        });

        if (extractedText) {
          // ファイル形式での送信は複雑なため、テキストコンテンツに直接組み込む
          content += `**ファイル**: ${asset.name} (${asset.mimeType}) - 抽出済みテキストを使用\n`;
          content += `**抽出テキスト**: \n${extractedText}\n`;

          // マルチモーダル条件を満たすためのダミーファイルデータ（実際には送信されない）
          fileData.push({
            type: 'file',
            base64Data: '',
            mimeType: 'txt',
            filename: `${asset.name}_extracted.txt`,
            assetName: asset.name,
          });
        } else {
          content += `**ファイル**: ${asset.name} (${asset.mimeType}) - ※テキスト抽出結果が利用できません\n`;
        }
      }

      // アセットの直接的なコンテンツ
      if (asset.content) {
        content += `**内容**:\n${asset.content}\n`;
      }

      // 処理結果から情報を抽出
      if (asset.processingResult) {
        const result = asset.processingResult;

        // 文字起こし結果
        if (result.transcript) {
          const transcriptLength = result.transcript.length;
          content += `**文字起こし** (${transcriptLength}文字):\n${result.transcript}\n`;
        }

        // 要約結果
        if (result.summary) {
          if (typeof result.summary === 'string') {
            content += `**要約**:\n${result.summary}\n`;
          } else if (typeof result.summary === 'object') {
            const summaryObj = result.summary as Record<string, unknown>;
            if (summaryObj.title && typeof summaryObj.title === 'string') {
              content += `**タイトル**: ${summaryObj.title}\n`;
            }
            if (summaryObj.summary && typeof summaryObj.summary === 'string') {
              content += `**要約**:\n${summaryObj.summary}\n`;
            }
            if (summaryObj.keyPoints && Array.isArray(summaryObj.keyPoints)) {
              content += `**重要ポイント**:\n${summaryObj.keyPoints
                .map((point: string) => `- ${point}`)
                .join('\n')}\n`;
            }
            if (
              summaryObj.category &&
              typeof summaryObj.category === 'string'
            ) {
              content += `**カテゴリ**: ${summaryObj.category}\n`;
            }
            if (
              summaryObj.wordCount &&
              typeof summaryObj.wordCount === 'number'
            ) {
              content += `**文字数**: ${summaryObj.wordCount}文字\n`;
            }
          }
        }

        // 記事結果
        if (result.article) {
          if (typeof result.article === 'string') {
            content += `**生成記事**:\n${result.article}\n`;
          } else if (typeof result.article === 'object') {
            const articleObj = result.article as Record<string, unknown>;
            if (articleObj.title && typeof articleObj.title === 'string') {
              content += `**記事タイトル**: ${articleObj.title}\n`;
            }
            if (articleObj.content && typeof articleObj.content === 'string') {
              content += `**記事内容**:\n${articleObj.content}\n`;
            }
          }
        }

        // その他の処理結果
        if (result.extractedTextPath) {
          content += `**抽出テキストパス**: ${result.extractedTextPath}\n`;
        }

        // エラーメッセージがある場合
        if (result.errorMessage) {
          content += `**エラー**: ${result.errorMessage}\n`;
        }

        // ステータス情報
        if (result.status) {
          content += `**処理状況**: ${result.status}\n`;
        }

        // メッセージ
        if (result.message) {
          content += `**メッセージ**: ${result.message}\n`;
        }
      }

      // メタデータから追加情報を抽出
      if (asset.metadata) {
        const metadata = asset.metadata;
        const metadataValues = Object.values(metadata);

        // ファイルサイズの処理
        const fileSizeMetadata = metadataValues.find(
          (m) => m && typeof m === 'object' && 'fileSize' in m
        );
        if (
          fileSizeMetadata &&
          'fileSize' in fileSizeMetadata &&
          typeof fileSizeMetadata.fileSize === 'number'
        ) {
          content += `**ファイルサイズ**: ${Math.round(
            fileSizeMetadata.fileSize / 1024
          )}KB\n`;
        }

        // 再生時間の処理
        const durationMetadata = metadataValues.find(
          (m) => m && typeof m === 'object' && 'duration' in m
        );
        if (
          durationMetadata &&
          'duration' in durationMetadata &&
          typeof durationMetadata.duration === 'number'
        ) {
          content += `**再生時間**: ${Math.round(durationMetadata.duration)}秒\n`;
        }

        // 文字起こしの処理
        const transcriptionMetadata = metadataValues.find(
          (m) => m && typeof m === 'object' && 'transcription' in m
        );
        if (
          transcriptionMetadata &&
          'transcription' in transcriptionMetadata &&
          typeof transcriptionMetadata.transcription === 'string'
        ) {
          content += `**文字起こし（メタデータ）**:\n${transcriptionMetadata.transcription}\n`;
        }

        // 分析結果の処理
        const analysisMetadata = metadataValues.find(
          (m) => m && typeof m === 'object' && 'analysis' in m
        );
        if (
          analysisMetadata &&
          'analysis' in analysisMetadata &&
          typeof analysisMetadata.analysis === 'string'
        ) {
          content += `**分析結果（メタデータ）**:\n${analysisMetadata.analysis}\n`;
        }

        // キャプションの処理
        const captionMetadata = metadataValues.find(
          (m) => m && typeof m === 'object' && 'caption' in m
        );
        if (
          captionMetadata &&
          'caption' in captionMetadata &&
          typeof captionMetadata.caption === 'string'
        ) {
          content += `**キャプション**: ${captionMetadata.caption}\n`;
        }
      }

      return content;
    })
    .join('\n\n');

  // スタイル指示を追加
  let styleInstructions = '';
  if (style) {
    styleInstructions = `\n\n**文体・スタイル指示**:\n${
      style.description || style.systemPrompt
    }`;
  }

  // カスタム指示を追加
  let customInstructionsText = '';
  if (customInstructions && customInstructions.trim()) {
    customInstructionsText = `\n\n**追加指示**:\n${customInstructions}`;
  }

  const systemMessage: CoreMessage = {
    role: 'system',
    content: [
      {
        text: `あなたは優秀なライターです。提供された素材を基に、指定された形式で記事を作成してください。

${selectedPreset.prompt}${styleInstructions}${customInstructionsText}

記事は日本語で作成し、読者にとって価値のある内容にしてください。提供された素材の情報を最大限活用して、充実した記事を作成してください。

マルチメディア素材の活用：
- 画像が提供されている場合は、その画像の内容を詳しく分析して記事に反映させてください
- PDFが提供されている場合は、その文書の内容を読み取って記事に活用してください
- 動画から抽出されたフレーム画像がある場合は、重要な瞬間を記事で言及してください
- ファイルの内容と文字起こし・要約データを組み合わせて、より豊かで理解しやすい記事を作成してください`,
      },
    ],
  };

  const contentBlocks: StrandsContentBlock[] = [
    {
      text: `以下の素材を基に記事を作成してください：

${analysisContent}

上記の素材を活用して、${selectedPreset.name}として適切な記事を作成してください。素材に含まれる文字起こし、要約、重要ポイントなどの情報を統合して、読みやすく価値のある記事にしてください。${
        selectedImages.length > 0 || fileData.length > 0
          ? '\n\n以下のマルチメディア素材も参考にしてください：'
          : ''
      }`,
    },
  ];

  // 元ファイルデータを追加（画像・PDF）
  fileData.forEach((file, index) => {
    if (file.type === 'image') {
      // Base64データからdata URIプレフィックスを除去
      let base64Data = file.base64Data;
      if (base64Data.startsWith('data:')) {
        base64Data = base64Data.split(',')[1];
      }

      contentBlocks.push({
        image: {
          format: file.mimeType?.includes('jpeg') ? 'jpeg' : 'png',
          source: {
            bytes: base64Data,
          },
        },
      });

      contentBlocks.push({
        text: `画像 ${index + 1}: ${file.filename} (${file.assetName}より)`,
      });
    } else if (file.type === 'file' && file.mimeType === 'application/pdf') {
      contentBlocks.push({
        document: {
          format: 'pdf',
          name: file.filename,
          source: {
            bytes: file.base64Data,
          },
        },
      });

      contentBlocks.push({
        text: `文書 ${index + 1}: ${file.filename} (${file.assetName}より)`,
      });
    }
  });

  // 動画から選択された画像を追加
  selectedImages.forEach((image, index) => {
    // Base64データの形式を確認してdata URIプレフィックスを除去
    let imageData = image.base64Data;
    if (imageData && imageData.startsWith('data:')) {
      imageData = imageData.split(',')[1];
    }

    if (imageData) {
      contentBlocks.push({
        image: {
          format: 'jpeg',
          source: {
            bytes: imageData,
          },
        },
      });

      // 画像の説明テキストを追加
      let imageDescription = `動画フレーム ${index + 1}`;
      if (image.assetName) {
        imageDescription += ` (${image.assetName}より)`;
      }
      if (image.time !== undefined) {
        imageDescription += ` - ${image.time}秒時点`;
      }
      if (image.caption) {
        imageDescription += `: ${image.caption}`;
      }

      contentBlocks.push({
        text: imageDescription,
      });
    }
  });

  const userMessage: CoreMessage = {
    role: 'user',
    content: contentBlocks,
  };

  return [systemMessage, userMessage];
}

// ファクトチェック関連の型定義
export interface Fact {
  id: string;
  claim: string;
  category:
    | 'date'
    | 'statistic'
    | 'quote'
    | 'event'
    | 'person'
    | 'location'
    | 'other';
  confidence: number;
  extractedFrom: string;
}

export interface FactCheckResult {
  factId: string;
  verified: boolean;
  confidence: number;
  explanation: string;
  recommendation: 'accept' | 'verify' | 'reject';
  sources?: Array<{
    type: 'search' | 'asset';
    source: string;
    relevance: number;
    snippet: string;
    url?: string;
  }>;
}

export interface FactCheckReport {
  id?: string;
  facts: Fact[];
  results: FactCheckResult[];
  overallAccuracy: number;
  summary: string;
  updatedAt: string;
}

/**
 * 事実抽出用のプロンプトを生成
 * @param content - 分析対象のテキストコンテンツ
 * @param style   - スタイル設定
 */
export const generateFactExtractionMessages = (
  content: string,
  style: StyleSetting | null = null
): CoreMessage[] => {
  const basePrompt = `あなたは事実抽出の専門家です。テキストから検証可能な事実を抽出し、構造化された情報として返してください。

<事実の分類>
- date: 日付や時期に関する情報
- statistic: 統計データや数値情報
- quote: 直接引用や発言
- event: 出来事や事件
- person: 人物に関する情報
- location: 場所や地理的情報
- other: その他の検証可能な事実
</事実の分類>

<重要な注意点>
- 意見や推測ではなく、検証可能な事実のみを抽出
- 各事実には適切な信頼度(0-1)を付与
- 曖昧な表現や不明確な情報は除外
- 文脈から明確に判断できる事実のみを含める
- 文字起こしで固有名詞が間違っているケースもあるので固有名詞を確認する
- 必ず以下のJSON形式のみを返す（他の説明文は不要）
</重要な注意点>

出力は以下のJSON形式で返してください:
{
  "facts": [
    {
      "id": "fact_1",
      "claim": "具体的な主張内容",
      "category": "事実のカテゴリ",
      "confidence": 0.9,
      "extractedFrom": "抽出元のテキスト部分"
    }
  ]
}`;

  return [
    {
      role: 'system',
      content: [{ text: generateSystemPromptWithStyle(basePrompt, style) }],
    },
    {
      role: 'user',
      content: [
        {
          text: `以下のテキストから事実を抽出してください。JSONフォーマットのみを返してください:\n\n<input>${content}</input>`,
        },
      ],
    },
  ];
};

/**
 * 外部検索を使ったファクトチェック用のプロンプトを生成
 * @param facts - 検証対象の事実リスト
 * @param style - スタイル設定
 */
export const generateFactCheckMessages = (
  facts: Fact[],
  style: StyleSetting | null = null
): CoreMessage[] => {
  const basePrompt = `あなたはファクトチェックの専門家です。提供された事実について、外部検索を行い正確性を検証してください。

<検索と検証の手順>
1. 各事実について関連するキーワードで検索を実行
2. 検索結果から信頼できる情報源を特定
3. 事実の内容と検索結果を詳細に比較
4. 検証レベルを判定し、信頼度を算出
5. 検索結果のURLと抜粋を含む構造化されたレスポンスを作成
</検索と検証の手順>

<検証レベル>
- verified: 信頼できる複数のソースで確認できる（true）
- partially_verified: 部分的に確認できるが不完全（false）
- contradicted: 信頼できるソースと矛盾する（false）
- no_evidence: 関連する信頼できる情報が見つからない（false）
</検証レベル>

<検証基準>
- 複数の信頼できるソースで確認できる情報は高い信頼度
- 単一ソースの情報は中程度の信頼度
- 矛盾する情報がある場合は低い信頼度
- 情報が見つからない場合は検証不可
</検証基準>

<重要な注意点>
- verifiedフィールドはboolean値（true/false）のみ使用
- 検索機能を使用して最新の情報を確認する
- 検索結果のURLを必ずsources配列に含める
- 検索結果の抜粋テキストをsnippetフィールドに含める
- 検索で得られた情報源の名前をsourceフィールドに記載
- 文字起こしで固有名詞が間違っているケースもあるので固有名詞を確認する
- 必ず以下のJSON形式のみを返す（他の説明文は不要）
</重要な注意点>

出力は以下のJSON形式で返してください:
{
  "results": [
    {
      "factId": "fact_1",
      "verified": true,
      "confidence": 0.8,
      "explanation": "検索結果に基づく詳細な検証説明",
      "recommendation": "accept",
      "sources": [
        {
          "type": "search",
          "source": "情報源の名前（例：Wikipedia、Reuters、BBC等）",
          "relevance": 0.9,
          "snippet": "検索結果から抜粋した関連テキスト",
          "url": "https://example.com/actual-source-url"
        }
      ]
    }
  ],
  "overallAccuracy": 0.85,
  "summary": "総合的な検証結果のサマリー"
}

<検索結果の処理について>
検索ツールを使用した際は、以下の手順で結果を処理してください：
1. 検索結果のtitle、url、contentを確認
2. 各検索結果の信頼性を評価（公式サイト、ニュースサイト、学術サイト等）
3. 事実との関連性を0-1のスコアで評価
4. 最も関連性の高い部分をsnippetとして抜粋
5. 検索結果のURLを必ずurlフィールドに含める`;

  const factsText = facts
    .map(
      (fact) =>
        `ID: ${fact.id}\n主張: "${fact.claim}"\nカテゴリ: ${fact.category}\n信頼度: ${fact.confidence}`
    )
    .join('\n\n');

  return [
    {
      role: 'system',
      content: [{ text: generateSystemPromptWithStyle(basePrompt, style) }],
    },
    {
      role: 'user',
      content: [
        {
          text: `以下の事実について検索して検証してください。各事実について検索ツールを使用し、見つかった情報源のURLと抜粋を含む構造化されたJSONを返してください:

<facts>
${factsText}
</facts>

各事実について信頼できる情報源を検索し、その正確性を検証して結果を返してください。検索結果のURLを必ず含めてください。`,
        },
      ],
    },
  ];
};

/**
 * アセットグループとの照合用ファクトチェックプロンプトを生成
 * @param facts        - 検証対象の事実リスト
 * @param assetContent - アセットグループのコンテンツ
 * @param style        - スタイル設定
 */
export const generateAssetFactCheckMessages = (
  facts: Fact[],
  assetContent: string,
  style: StyleSetting | null = null
): CoreMessage[] => {
  const basePrompt = `あなたはファクトチェックの専門家です。提供された事実が参照資料（アセットグループ）の内容と一致するかを詳細に検証してください。

<検証手順>
1. 各事実について参照資料内で関連する情報を探す
2. 事実の内容と参照資料の記述を詳細に比較する
3. 一致度と信頼性を評価する
4. 具体的な根拠となる箇所を特定する
</検証手順>

<検証基準>
- verified (true): 参照資料で明確に確認でき、内容が完全に一致する
- not_verified (false): 参照資料で確認できない、部分的な一致、または矛盾がある
</検証基準>

<重要な注意点>
- verifiedフィールドは必ずboolean値（true/false）のみ使用
- 参照資料の具体的な箇所を引用してsnippetに含める
- 検証の根拠を明確に説明する
- 参照資料に記載がない場合は verified: false とする
- 文字起こしで固有名詞が間違っているケースもあるので文字起こしの場合は固有名詞は not_verified とする
- 必ず以下のJSON形式のみを返す（他の説明文は不要）
</重要な注意点>

出力は以下のJSON形式で返してください:
{
  "results": [
    {
      "factId": "fact_1",
      "verified": true,
      "confidence": 0.9,
      "explanation": "参照資料の「○○」の部分で、この事実が明確に記載されています。具体的には「引用文」という記述があり、事実と完全に一致しています。",
      "recommendation": "accept",
      "sources": [
        {
          "type": "asset",
          "source": "アセットグループ内の参照資料",
          "relevance": 0.95,
          "snippet": "参照資料から抽出した具体的な関連テキスト"
        }
      ]
    }
  ],
  "overallAccuracy": 0.85,
  "summary": "○個中○個の事実が参照資料で確認できました。参照資料との整合性は○%です。"
}`;

  const factsText = facts
    .map(
      (fact) =>
        `ID: ${fact.id}\n主張: "${fact.claim}"\nカテゴリ: ${fact.category}\n信頼度: ${fact.confidence}\n抽出元: ${fact.extractedFrom}`
    )
    .join('\n\n');

  return [
    {
      role: 'system',
      content: [{ text: generateSystemPromptWithStyle(basePrompt, style) }],
    },
    {
      role: 'user',
      content: [
        {
          text: `以下の事実を参照資料と照合して検証してください。JSONフォーマットのみを返してください:

<facts>
${factsText}
</facts>

<reference_material>
${assetContent}
</reference_material>

各事実について、参照資料の具体的な記述と照合し、検証結果を返してください。`,
        },
      ],
    },
  ];
};


/**
 * Extract image format from MIME type
 */
export const getImageFormatFromMimeType = (
  mimeType: string
): 'png' | 'jpeg' | 'gif' | 'webp' | undefined => {
  const formatMap: Record<string, 'png' | 'jpeg' | 'gif' | 'webp'> = {
    'image/png': 'png',
    'image/jpeg': 'jpeg',
    'image/jpg': 'jpeg',
    'image/gif': 'gif',
    'image/webp': 'webp',
  };
  return formatMap[mimeType.toLowerCase()];
};