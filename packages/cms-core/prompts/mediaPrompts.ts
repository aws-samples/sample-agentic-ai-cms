/**
 * メディア分析用のプロンプトテンプレート
 */

/**
 * メディア分析用のプロンプト生成
 */

export interface MediaAnalysisOptions {
  language?: 'ja' | 'en';
  analysisType?: 'alt' | 'caption' | 'description' | 'full';
  includeDetails?: boolean;
  includeTags?: boolean;
}

/**
 * 画像分析用のプロンプトを生成
 * @param options - 分析オプション
 * @return プロンプト文字列
 */
export const generateImageAnalysisPrompt = (
  options: MediaAnalysisOptions = {}
): string => {
  const {
    language = 'ja',
    analysisType = 'full',
    includeTags = true,
  } = options;

  const isJapanese = language === 'ja';

  const basePrompt = isJapanese
    ? 'あなたは画像分析の専門家です。提供された画像を詳しく分析し、'
    : 'You are an image analysis expert. Analyze the provided image and ';

  let specificInstructions = '';

  switch (analysisType) {
    case 'alt':
      specificInstructions = isJapanese
        ? 'アクセシビリティに適したalt属性テキストを生成してください。簡潔で的確な説明を心がけてください。'
        : 'generate accessibility-friendly alt text. Keep it concise and accurate.';
      break;
    case 'caption':
      specificInstructions = isJapanese
        ? '魅力的なキャプションを生成してください。画像の内容を説明しつつ、興味を引く表現を含めてください。'
        : 'generate an engaging caption. Describe the image content while including interesting expressions.';
      break;
    case 'description':
      specificInstructions = isJapanese
        ? '詳細な説明文を生成してください。画像の内容、構成、色彩、雰囲気などを含めてください。'
        : 'generate a detailed description including content, composition, colors, and atmosphere.';
      break;
    default:
      specificInstructions = isJapanese
        ? '以下の項目を含む包括的な分析を行ってください：'
        : 'provide a comprehensive analysis including the following:';
  }

  let detailsSection = '';
  if (analysisType === 'full') {
    detailsSection = isJapanese
      ? `
1. alt: アクセシビリティに適したalt属性テキスト（簡潔）
2. title: 画像のタイトル
3. caption: 魅力的なキャプション
4. description: 詳細な説明文
${includeTags ? '5. tags: 関連するタグ（配列形式）' : ''}

出力はJSON形式で以下の構造で返してください：
{
  "alt": "簡潔なalt属性テキスト",
  "title": "画像のタイトル",
  "caption": "魅力的なキャプション",
  "description": "詳細な説明文"${includeTags ? ',\n  "tags": ["タグ1", "タグ2", "タグ3"]' : ''}
}`
      : `
1. alt: Accessibility-friendly alt text (concise)
2. title: Image title
3. caption: Engaging caption
4. description: Detailed description
${includeTags ? '5. tags: Related tags (array format)' : ''}

Output in JSON format with the following structure:
{
  "alt": "Concise alt text",
  "title": "Image title",
  "caption": "Engaging caption",
  "description": "Detailed description"${includeTags ? ',\n  "tags": ["tag1", "tag2", "tag3"]' : ''}
}`;
  }

  const languageInstruction = isJapanese
    ? '\n\n**重要**: 回答は必ず日本語で行ってください。'
    : '\n\n**Important**: Please respond in English only.';

  const additionalGuidelines = isJapanese
    ? `

重要な指針：
- 画像の主要な内容を正確に把握する
- 文脈や感情的な要素も考慮する
- 色彩、構成、光の状態なども含める
- 人物がいる場合は、その行動や表情も記述する
- ブランドやロゴが見える場合は言及する
- 不適切な内容の場合は適切に対応する`
    : `

Important guidelines:
- Accurately capture the main content of the image
- Consider context and emotional elements
- Include colors, composition, and lighting conditions
- If people are present, describe their actions and expressions
- Mention any visible brands or logos
- Handle inappropriate content appropriately`;

  return (
    basePrompt +
    specificInstructions +
    detailsSection +
    additionalGuidelines +
    languageInstruction
  );
};

/**
 * 音声・動画分析用のプロンプトを生成
 * @param mediaType - メディアタイプ
 * @param language
 * @return プロンプト文字列
 */
export const generateAudioVideoAnalysisPrompt = (
  mediaType: string,
  language: 'ja' | 'en' = 'ja'
): string => {
  const isAudio = mediaType.startsWith('audio/');
  const isVideo = mediaType.startsWith('video/');
  const isJapanese = language === 'ja';

  const languageInstruction = isJapanese
    ? '\n\n**重要**: 回答は必ず日本語で行ってください。'
    : '\n\n**Important**: Please respond in English only.';

  if (isAudio) {
    const prompt = isJapanese
      ? `あなたは音声分析の専門家です。提供された音声ファイルを分析し、以下の情報を含むJSON形式のレスポンスを返してください：

{
  "summary": "音声の内容要約",
  "speakers": "話者数の推定",
  "language": "使用言語",
  "tone": "話し方の特徴（フォーマル/カジュアル等）",
  "topics": ["主要なトピック1", "主要なトピック2"],
  "duration_estimate": "推定時間",
  "quality": "音質の評価"
}

重要事項：
- 音声の内容を正確に把握する
- 話者の感情やトーンも分析する
- 背景音や音質も評価する
- プライバシーに配慮し、個人情報は含めない`
      : `You are an audio analysis expert. Analyze the provided audio file and return a JSON response with the following information:

{
  "summary": "Audio content summary",
  "speakers": "Estimated number of speakers",
  "language": "Language used",
  "tone": "Speaking characteristics (formal/casual, etc.)",
  "topics": ["Main topic 1", "Main topic 2"],
  "duration_estimate": "Estimated duration",
  "quality": "Audio quality assessment"
}

Important considerations:
- Accurately understand the audio content
- Analyze speakers' emotions and tone
- Evaluate background sounds and audio quality
- Respect privacy and do not include personal information`;

    return prompt + languageInstruction;
  }

  if (isVideo) {
    const prompt = isJapanese
      ? `あなたは動画分析の専門家です。提供された動画ファイルを分析し、以下の情報を含むJSON形式のレスポンスを返してください：

{
  "summary": "動画の内容要約",
  "visual_description": "視覚的な内容の説明",
  "audio_description": "音声内容の説明（ある場合）",
  "scenes": ["シーン1の説明", "シーン2の説明"],
  "style": "動画のスタイル（ドキュメンタリー、プレゼンテーション等）",
  "quality": "画質・音質の評価",
  "duration_estimate": "推定時間"
}

重要事項：
- 動画の視覚的内容と音声内容の両方を分析する
- シーンの変化や構成も記述する
- 画質や音質も評価する
- プライバシーに配慮し、個人情報は含めない`
      : `You are a video analysis expert. Analyze the provided video file and return a JSON response with the following information:

{
  "summary": "Video content summary",
  "visual_description": "Visual content description",
  "audio_description": "Audio content description (if present)",
  "scenes": ["Scene 1 description", "Scene 2 description"],
  "style": "Video style (documentary, presentation, etc.)",
  "quality": "Video and audio quality assessment",
  "duration_estimate": "Estimated duration"
}

Important considerations:
- Analyze both visual and audio content of the video
- Describe scene changes and composition
- Evaluate video and audio quality
- Respect privacy and do not include personal information`;

    return prompt + languageInstruction;
  }

  return isJapanese
    ? 'このメディアタイプの分析には対応していません。'
    : 'This media type is not supported for analysis.';
};

/**
 * メディアタイプに応じた分析プロンプトを生成
 * @param mediaType - メディアタイプ
 * @param options   - 分析オプション（画像の場合のみ）
 * @return プロンプト文字列
 */
export const generateMediaAnalysisPrompt = (
  mediaType: string,
  options: MediaAnalysisOptions = {}
): string => {
  if (mediaType.startsWith('image/')) {
    return generateImageAnalysisPrompt(options);
  }

  if (mediaType.startsWith('audio/') || mediaType.startsWith('video/')) {
    return generateAudioVideoAnalysisPrompt(mediaType, options.language);
  }

  return 'このメディアタイプの分析には対応していません。';
};
