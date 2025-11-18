/**
 * WP Agentic AI CMS Dashboard
 *
 * This file is responsible for the dashboard page.
 */

import '../../../i18n/config';
import { useTranslation } from 'react-i18next';
import { useState, useEffect, Suspense } from '@wordpress/element';
import {
  Card,
  CardBody,
  Spinner,
  Notice,
  Button,
  TabPanel,
} from '@wordpress/components';
import { useAIContentSettings } from '@agentic-ai-cms/cms-core/hooks/useAIContentSettings';
import { useAuth } from '@agentic-ai-cms/cms-core';
import { StyleSetting, PromptSetting } from '@agentic-ai-cms/types';
import StyleListItem from '../components/StyleListItem';
import PromptListItem from '../components/PromptListItem';
import StyleForm from '../components/StyleForm';
import PromptForm from '../components/PromptForm';
import ConfirmDialog from '../components/ConfirmDialog';
import { AuthProvider } from '../../auth/AuthProvider';

const Dashboard = () => {
  const { t } = useTranslation();
  const { isAuthenticated, isLoading: authLoading, isInitialized } = useAuth();
  const {
    aiContentSettings,
    loadAIContentSettings,
    addStyle,
    updateStyle,
    deleteStyle,
    toggleStyleEnabled,
    copyDefaultStyle,
    addPrompt,
    updatePrompt,
    deletePrompt,
    togglePromptEnabled,
    copyDefaultPrompt,
    isLoading,
    error,
  } = useAIContentSettings();

  // スタイル関連の状態
  const [isStyleFormOpen, setIsStyleFormOpen] = useState(false);
  const [currentStyle, setCurrentStyle] = useState<StyleSetting | undefined>();
  const [isStyleDeleteConfirmOpen, setIsStyleDeleteConfirmOpen] =
    useState(false);
  const [styleToDelete, setStyleToDelete] = useState<string | null>(null);
  const [isStyleProcessing, setIsStyleProcessing] = useState(false);

  // プロンプト関連の状態
  const [isPromptFormOpen, setIsPromptFormOpen] = useState(false);
  const [currentPrompt, setCurrentPrompt] = useState<
    PromptSetting | undefined
  >();
  const [isPromptDeleteConfirmOpen, setIsPromptDeleteConfirmOpen] =
    useState(false);
  const [promptToDelete, setPromptToDelete] = useState<string | null>(null);
  const [isPromptProcessing, setIsPromptProcessing] = useState(false);

  // フィルタリング状態
  const [promptCategory, setPromptCategory] = useState<string | null>(null);
  // 検索機能は将来の拡張のために残しておく
  const [searchTerm] = useState('');

  // 通知状態
  const [notification, setNotification] = useState<{
    message: string;
    status: 'success' | 'error';
    visible: boolean;
  }>({
    message: '',
    status: 'success',
    visible: false,
  });

  useEffect(() => {
    // 認証が初期化され、認証済みの場合のみAPIからデータを取得
    if (isInitialized && isAuthenticated) {
      loadAIContentSettings();
    }
  }, [isInitialized, isAuthenticated, loadAIContentSettings]);

  // 通知を表示する関数
  const showNotification = (message: string, status: 'success' | 'error') => {
    setNotification({
      message,
      status,
      visible: true,
    });

    // 5秒後に通知を消す
    setTimeout(() => {
      setNotification((prev) => ({ ...prev, visible: false }));
    }, 5000);
  };

  // スタイル関連のハンドラー
  const handleAddStyle = () => {
    setCurrentStyle(undefined);
    setIsStyleFormOpen(true);
  };

  const handleEditStyle = (style: StyleSetting) => {
    setCurrentStyle(style);
    setIsStyleFormOpen(true);
  };

  const handleDeleteStyleConfirm = (styleId: string) => {
    setStyleToDelete(styleId);
    setIsStyleDeleteConfirmOpen(true);
  };

  const handleStyleSave = async (
    styleData: Omit<StyleSetting, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    setIsStyleProcessing(true);
    try {
      if (currentStyle?.id) {
        await updateStyle({
          ...styleData,
          id: currentStyle.id,
          createdAt: currentStyle.createdAt,
          updatedAt: new Date().toISOString(),
          isDefault: currentStyle.isDefault,
          enabled: currentStyle.enabled,
        });
        showNotification(t('admin.dashboard.style_updated'), 'success');
      } else {
        await addStyle(styleData);
        showNotification(t('admin.dashboard.new_style_added'), 'success');
      }
      setIsStyleFormOpen(false);
    } catch (err) {
      showNotification(
        err instanceof Error
          ? err.message
          : t('admin.dashboard.error_saving_style'),
        'error'
      );
    } finally {
      setIsStyleProcessing(false);
    }
  };

  const handleStyleDelete = async () => {
    if (!styleToDelete) {
      return;
    }

    setIsStyleProcessing(true);
    try {
      await deleteStyle(styleToDelete);
      showNotification(t('admin.dashboard.style_deleted'), 'success');
      setIsStyleDeleteConfirmOpen(false);
    } catch (err) {
      showNotification(
        err instanceof Error
          ? err.message
          : t('admin.dashboard.error_deleting_style'),
        'error'
      );
    } finally {
      setIsStyleProcessing(false);
    }
  };

  const handleToggleStyleEnabled = async (
    styleId: string,
    enabled: boolean
  ) => {
    try {
      await toggleStyleEnabled(styleId, enabled);
      showNotification(
        enabled
          ? t('admin.dashboard.style_enabled')
          : t('admin.dashboard.style_disabled'),
        'success'
      );
    } catch (err) {
      showNotification(
        err instanceof Error
          ? err.message
          : t('admin.dashboard.error_updating_style'),
        'error'
      );
    }
  };

  const handleCopyStyle = async (styleId: string) => {
    try {
      await copyDefaultStyle(styleId);
      showNotification(t('admin.dashboard.style_copied'), 'success');
    } catch (err) {
      showNotification(
        err instanceof Error
          ? err.message
          : t('admin.dashboard.error_copying_style'),
        'error'
      );
    }
  };

  // プロンプト関連のハンドラー
  const handleAddPrompt = () => {
    setCurrentPrompt(undefined);
    setIsPromptFormOpen(true);
  };

  const handleEditPrompt = (prompt: PromptSetting) => {
    setCurrentPrompt(prompt);
    setIsPromptFormOpen(true);
  };

  const handleDeletePromptConfirm = (promptId: string) => {
    setPromptToDelete(promptId);
    setIsPromptDeleteConfirmOpen(true);
  };

  const handlePromptSave = async (
    promptData: Omit<PromptSetting, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    setIsPromptProcessing(true);
    try {
      if (currentPrompt?.id) {
        await updatePrompt({
          ...promptData,
          id: currentPrompt.id,
          createdAt: currentPrompt.createdAt,
          updatedAt: new Date().toISOString(),
          isDefault: currentPrompt.isDefault,
          enabled: currentPrompt.enabled,
          order: currentPrompt.order,
        });
        showNotification(t('admin.dashboard.prompt_updated'), 'success');
      } else {
        await addPrompt(promptData);
        showNotification(t('admin.dashboard.new_prompt_added'), 'success');
      }
      setIsPromptFormOpen(false);
    } catch (err) {
      showNotification(
        err instanceof Error
          ? err.message
          : t('admin.dashboard.error_saving_prompt'),
        'error'
      );
    } finally {
      setIsPromptProcessing(false);
    }
  };

  const handlePromptDelete = async () => {
    if (!promptToDelete) {
      return;
    }

    setIsPromptProcessing(true);
    try {
      await deletePrompt(promptToDelete);
      showNotification(t('admin.dashboard.prompt_deleted'), 'success');
      setIsPromptDeleteConfirmOpen(false);
    } catch (err) {
      showNotification(
        err instanceof Error
          ? err.message
          : t('admin.dashboard.error_deleting_prompt'),
        'error'
      );
    } finally {
      setIsPromptProcessing(false);
    }
  };

  const handleTogglePromptEnabled = async (
    promptId: string,
    enabled: boolean
  ) => {
    try {
      await togglePromptEnabled(promptId, enabled);
      showNotification(
        enabled
          ? t('admin.dashboard.prompt_enabled')
          : t('admin.dashboard.prompt_disabled'),
        'success'
      );
    } catch (err) {
      showNotification(
        err instanceof Error
          ? err.message
          : t('admin.dashboard.error_updating_prompt'),
        'error'
      );
    }
  };

  const handleCopyPrompt = async (promptId: string) => {
    try {
      await copyDefaultPrompt(promptId);
      showNotification(t('admin.dashboard.prompt_copied'), 'success');
    } catch (err) {
      showNotification(
        err instanceof Error
          ? err.message
          : t('admin.dashboard.error_copying_prompt'),
        'error'
      );
    }
  };

  // フィルタリングされたプロンプトを取得
  const getFilteredPrompts = () => {
    // デフォルトプロンプトと通常のプロンプトを結合
    let allPrompts = [
      ...(aiContentSettings.defaultPrompts || []),
      ...(aiContentSettings.prompts || []),
    ];

    // カテゴリーフィルター
    if (promptCategory) {
      allPrompts = allPrompts.filter((p) => p.category === promptCategory);
    }

    // 検索語句フィルター
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      allPrompts = allPrompts.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          (p.description && p.description.toLowerCase().includes(term))
      );
    }

    // 順序でソート
    return allPrompts.sort((a, b) => {
      if (a.order !== undefined && b.order !== undefined) {
        return a.order - b.order;
      }
      return 0;
    });
  };

  // プロンプトの分類
  const promptCategories = [
    { name: null, label: '全て' },
    { name: 'editor', label: 'エディター' },
    { name: 'toolbar', label: 'ツールバー' },
    { name: 'workflow', label: 'ワークフロー' },
    { name: 'media', label: 'メディア' },
    { name: 'custom', label: 'カスタム' },
  ];

  // フィルタリングされたプロンプト
  const filteredPrompts = getFilteredPrompts();

  // 全てのスタイルを結合して表示
  const allStyles = [
    ...(aiContentSettings.defaultStyles || []),
    ...(aiContentSettings.styles || []),
  ].sort((a, b) => {
    // デフォルトスタイルを先頭に
    if (a.isDefault && !b.isDefault) {
      return -1;
    }
    if (!a.isDefault && b.isDefault) {
      return 1;
    }
    // 同じカテゴリ内では名前でソート
    return a.name.localeCompare(b.name);
  });

  // 認証チェック
  if (authLoading || !isInitialized) {
    return <Spinner />;
  }

  if (!isAuthenticated) {
    return (
      <div className="agentic-ai-cms-dashboard">
        <Card>
          <CardBody>
            <h2>{t('admin.dashboard.authentication_required')}</h2>
            <p>{t('admin.dashboard.authenticate_to_access')}</p>
            <Button
              variant="primary"
              href={`${window.location.origin}/wp-admin/admin.php?page=agentic-ai-cms-settings`}
            >
              {t('admin.dashboard.go_to_authentication')}
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="agentic-ai-cms-dashboard">
      <div className="flex justify-between items-center">
        <h1>{t('admin.dashboard.title')}</h1>
      </div>

      {notification.visible && (
        <Notice
          status={notification.status}
          isDismissible={true}
          onRemove={() =>
            setNotification((prev) => ({
              ...prev,
              visible: false,
            }))
          }
          className="mb-4"
        >
          {notification.message}
        </Notice>
      )}

      {isLoading && <Spinner />}
      {error && (
        <Notice status="error" isDismissible={false} className="mb-4">
          {error}
        </Notice>
      )}

      <TabPanel
        className="agentic-ai-cms-tabs mt-4"
        activeClass="active-tab"
        tabs={[
          {
            name: 'styles',
            title: t('admin.dashboard.ai_styles'),
            className: 'tab-styles',
          },
          {
            name: 'prompts',
            title: t('admin.dashboard.ai_prompts'),
            className: 'tab-prompts',
          },
        ]}
      >
        {(tab) => {
          if (tab.name === 'styles') {
            return (
              <div className="agentic-ai-cms-styles">
                <div className="flex justify-end mb-4">
                  <Button variant="primary" onClick={handleAddStyle}>
                    {t('admin.dashboard.add_new_style')}
                  </Button>
                </div>

                {allStyles.length === 0 ? (
                  <Card>
                    <CardBody>
                      <p>{t('admin.dashboard.no_styles_add_new')}</p>
                    </CardBody>
                  </Card>
                ) : (
                  <div>
                    {/* デフォルトスタイルセクション */}
                    {aiContentSettings.defaultStyles &&
                      aiContentSettings.defaultStyles.length > 0 && (
                        <div className="mb-6">
                          <h2 className="text-xl font-bold mb-2">
                            {t('admin.dashboard.default_style')}
                          </h2>
                          <div className="agentic-ai-cms-style-list">
                            {aiContentSettings.defaultStyles.map((style) => (
                              <StyleListItem
                                key={style.id}
                                style={style}
                                isDefault={true}
                                onEdit={handleEditStyle}
                                onDelete={handleDeleteStyleConfirm}
                                onToggleEnabled={handleToggleStyleEnabled}
                                onCopy={handleCopyStyle}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                    {/* カスタムスタイルセクション */}
                    {(aiContentSettings.styles || []).length > 0 && (
                      <div>
                        <h2 className="text-xl font-bold mb-2">
                          {t('admin.dashboard.custom_style')}
                        </h2>
                        <div className="agentic-ai-cms-style-list">
                          {(aiContentSettings.styles || []).map((style) => (
                            <StyleListItem
                              key={style.id}
                              style={style}
                              onEdit={handleEditStyle}
                              onDelete={handleDeleteStyleConfirm}
                              onToggleEnabled={handleToggleStyleEnabled}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          }

          return (
            <div className="agentic-ai-cms-prompts">
              <div className="flex justify-between items-center mb-4">
                <div className="flex gap-2">
                  {promptCategories.map((category) => (
                    <Button
                      key={category.name || 'all'}
                      variant={
                        promptCategory === category.name
                          ? 'primary'
                          : 'secondary'
                      }
                      onClick={() => setPromptCategory(category.name)}
                    >
                      {category.label}
                    </Button>
                  ))}
                </div>
                <Button variant="primary" onClick={handleAddPrompt}>
                  {t('admin.dashboard.add_new_prompt')}
                </Button>
              </div>

              {filteredPrompts.length === 0 ? (
                <Card>
                  <CardBody>
                    <p>{t('admin.dashboard.no_prompts_add_new')}</p>
                  </CardBody>
                </Card>
              ) : (
                <div className="agentic-ai-cms-prompt-list">
                  {filteredPrompts.map((prompt) => (
                    <PromptListItem
                      key={prompt.id}
                      prompt={prompt}
                      isDefault={prompt.isDefault}
                      onEdit={handleEditPrompt}
                      onDelete={handleDeletePromptConfirm}
                      onToggleEnabled={handleTogglePromptEnabled}
                      onCopy={prompt.isDefault ? handleCopyPrompt : undefined}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        }}
      </TabPanel>

      {/* スタイルフォームモーダル */}
      <StyleForm
        style={currentStyle}
        isOpen={isStyleFormOpen}
        onClose={() => setIsStyleFormOpen(false)}
        onSave={handleStyleSave}
        isProcessing={isStyleProcessing}
      />

      {/* スタイル削除確認ダイアログ */}
      <ConfirmDialog
        isOpen={isStyleDeleteConfirmOpen}
        title={t('admin.dashboard.delete_style')}
        message={t('admin.dashboard.confirm_delete_style')}
        confirmLabel={t('admin.dashboard.delete')}
        onConfirm={handleStyleDelete}
        onCancel={() => setIsStyleDeleteConfirmOpen(false)}
        isProcessing={isStyleProcessing}
        isDestructive={true}
      />

      {/* プロンプトフォームモーダル */}
      <PromptForm
        prompt={currentPrompt}
        styles={allStyles}
        isOpen={isPromptFormOpen}
        onClose={() => setIsPromptFormOpen(false)}
        onSave={handlePromptSave}
        isProcessing={isPromptProcessing}
      />

      {/* プロンプト削除確認ダイアログ */}
      <ConfirmDialog
        isOpen={isPromptDeleteConfirmOpen}
        title={t('admin.dashboard.delete_prompt')}
        message={t('admin.dashboard.confirm_delete_prompt')}
        confirmLabel={t('admin.dashboard.delete')}
        onConfirm={handlePromptDelete}
        onCancel={() => setIsPromptDeleteConfirmOpen(false)}
        isProcessing={isPromptProcessing}
        isDestructive={true}
      />
    </div>
  );
};

// コンポーネントをマウント
const dashboardContainer = document.getElementById('agentic-ai-cms-dashboard');
if (dashboardContainer) {
  window.wp.element.render(
    <AuthProvider>
      <Suspense fallback={<div>Loading...</div>}>
        <Dashboard />
      </Suspense>
    </AuthProvider>,
    dashboardContainer
  );
}

export default Dashboard;
