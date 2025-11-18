import { PanelBody, Button } from '@wordpress/components';
import { useTranslation } from 'react-i18next';
import { useState } from '@wordpress/element';
import {
  PiFileText,
  PiShareNetwork,
  PiTwitterLogo,
  PiInstagramLogo,
  PiYoutubeLogo,
  PiTiktokLogo,
  PiVideoCamera,
  PiChatCircle,
  PiMagnifyingGlass,
} from 'react-icons/pi';
import AIFlowModal from './AIFlowModal';
import DraftCreationModal from './draft-creation';
// import ShortVideoModal from './short-video/ShortVideoModal';
import TextGenerationComponent from './TextGenerationComponent';
import FactCheckComponent from './FactCheckComponent';

export const WorkflowComponent = () => {
  const { t } = useTranslation();
  const [isDraftModalOpen, setIsDraftModalOpen] = useState(false);
  const [isFactCheckModalOpen, setIsFactCheckModalOpen] = useState(false);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isTextGenerationModalOpen, setIsTextGenerationModalOpen] =
    useState(false);

  const handleSNSAction = (sns: string) => {
    if (sns === 'twitter') {
      // X (Twitter) → テキスト生成
      setIsTextGenerationModalOpen(true);
    } else {
      // YouTube, Instagram, TikTok → 縦型動画生成
      setIsVideoModalOpen(true);
    }
  };

  return (
    <div className="agentic-ai-cms-workflow">
      <PanelBody
        title={t('editor.workflow_.create_draft')}
        initialOpen={true}
        icon={<PiFileText className="w-5 h-5" />}
      >
        <p className="text-sm text-gray-600 mb-4">
          {t('editor.workflow_.auto_generate_draft_from_multimedia')}
        </p>
        <Button
          variant="secondary"
          className="w-full justify-center"
          onClick={() => setIsDraftModalOpen(true)}
        >
          {t('editor.workflow_.start_create_draft')}
        </Button>
      </PanelBody>

      <PanelBody
        title={t('editor.assistance_.fact_checking')}
        initialOpen={true}
        icon={<PiMagnifyingGlass />}
      >
        <p className="text-sm text-gray-600 mb-4">
          {t('editor.assistance_.verify_article_content_and_sources')}
        </p>
        <Button
          variant="secondary"
          className="w-full justify-center"
          onClick={() => setIsFactCheckModalOpen(true)}
        >
          {t('editor.assistance_.start_fact_checking')}
        </Button>
      </PanelBody>

      <PanelBody
        title={t('editor.workflow_.multimedia_integration')}
        initialOpen={true}
        icon={<PiShareNetwork className="w-5 h-5" />}
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 mb-4">
            {t('editor.workflow_.configure_media_platform_integration')}
          </p>
          <Button
            variant="secondary"
            className="w-full justify-center"
            onClick={() => setIsMediaModalOpen(true)}
          >
            {t('editor.workflow_.configure_media_integration')}
          </Button>
        </div>
      </PanelBody>

      <AIFlowModal
        isOpen={isDraftModalOpen}
        onClose={() => setIsDraftModalOpen(false)}
        title={t('editor.workflow_.create_draft')}
        size="full"
        showFooter={false}
      >
        <DraftCreationModal />
      </AIFlowModal>

      <AIFlowModal
        isOpen={isFactCheckModalOpen}
        onClose={() => setIsFactCheckModalOpen(false)}
        title={t('editor.assistance_.fact_checking')}
        size="large"
      >
        <FactCheckComponent />
      </AIFlowModal>

      <AIFlowModal
        isOpen={isMediaModalOpen}
        onClose={() => setIsMediaModalOpen(false)}
        title={t('editor.workflow_.multimedia_integration')}
        size="large"
      >
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-medium mb-4">
              {t('editor.workflow_.social_media_integration')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  key: 'twitter',
                  label: 'X (Twitter)',
                  icon: <PiTwitterLogo className="w-7 h-7 text-blue-500" />,
                  action: 'text',
                  description: t('editor.workflow_.generate_text'),
                },
                {
                  key: 'instagram',
                  label: 'Instagram',
                  icon: <PiInstagramLogo className="w-7 h-7 text-pink-500" />,
                  action: 'video',
                  description: t('editor.workflow_.generate_vertical_video'),
                },
                {
                  key: 'youtube',
                  label: 'YouTube',
                  icon: <PiYoutubeLogo className="w-7 h-7 text-red-500" />,
                  action: 'video',
                  description: t('editor.workflow_.generate_vertical_video'),
                },
                {
                  key: 'tiktok',
                  label: 'TikTok',
                  icon: <PiTiktokLogo className="w-7 h-7 text-black" />,
                  action: 'video',
                  description: t('editor.workflow_.generate_vertical_video'),
                },
              ].map((sns) => (
                <div
                  key={sns.key}
                  className="flex flex-col p-4 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center space-x-3 mb-2">
                    {sns.icon}
                    <span className="flex-1 font-medium">{sns.label}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">
                    {sns.description}
                  </p>
                  <Button
                    variant="primary"
                    onClick={() => handleSNSAction(sns.key)}
                    className="w-full flex items-center justify-center gap-2"
                  >
                    {sns.action === 'text' ? (
                      <PiChatCircle className="w-4 h-4" />
                    ) : (
                      <PiVideoCamera className="w-4 h-4" />
                    )}
                    {sns.action === 'text'
                      ? t('editor.workflow_.create_text')
                      : t('editor.workflow_.create_video')}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </AIFlowModal>

      {/* テキスト生成モーダル（新規開発用プレースホルダー） */}
      <AIFlowModal
        isOpen={isTextGenerationModalOpen}
        onClose={() => setIsTextGenerationModalOpen(false)}
        title={t('editor.workflow_.generate_text')}
        size="large"
      >
        <TextGenerationComponent />
      </AIFlowModal>

      {/* 動画生成モーダル（Coming Soon） */}
      <AIFlowModal
        isOpen={isVideoModalOpen}
        onClose={() => setIsVideoModalOpen(false)}
        title={t('editor.workflow_.create_video')}
        size="medium"
      >
        <div className="text-center py-8">
          <PiVideoCamera className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Coming Soon</h3>
          <p className="text-gray-600">
            {t('editor.workflow_.video_generation_feature_coming_soon')}
          </p>
        </div>
      </AIFlowModal>
    </div>
  );
};

export default WorkflowComponent;
