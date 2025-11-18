import { PluginSidebar, PluginSidebarMoreMenuItem } from '@wordpress/editor';
import { TabPanel } from '@wordpress/components';
import { Fragment, useEffect } from '@wordpress/element';
import { PiFlowArrow, PiGear } from 'react-icons/pi';
import { useAI } from '@agentic-ai-cms/cms-core/hooks/useAI';

// コンポーネントのインポート
import WorkflowComponent from './WorkflowComponent';
import SettingsComponent from './SettingsComponent';
import { AgenticAICMSIcon } from '@/wordpress/components/Icon';
import { useTranslation } from 'react-i18next';

export const AgenticAICMSSidebar = function () {
  const { t } = useTranslation();
  const { currentStyle } = useAI();

  useEffect(() => {
    console.log('Sidebar - currentStyle changed:', currentStyle);
  }, [currentStyle]);

  return (
    <Fragment>
      <PluginSidebarMoreMenuItem
        target="agentic-ai-cms-sidebar"
        icon={<AgenticAICMSIcon />}
      >
        {t('editor.sidebar.app_title')}
      </PluginSidebarMoreMenuItem>
      <PluginSidebar
        name="agentic-ai-cms-sidebar"
        title={t('editor.sidebar.logo_text')}
        icon={<AgenticAICMSIcon />}
        className="agentic-ai-cms-sidebar"
      >
        <TabPanel
          className="agentic-ai-cms-tabs"
          activeClass="active-tab"
          tabs={[
            {
              name: 'workflow',
              title: t('editor.sidebar.workflows'),
              icon: <PiFlowArrow />,
            },
            {
              name: 'settings',
              title: t('editor.sidebar.settings'),
              icon: <PiGear />,
            },
          ]}
        >
          {(tab) => {
            switch (tab.name) {
              case 'workflow':
                return <WorkflowComponent />;
              case 'settings':
                return <SettingsComponent />;
              default:
                return null;
            }
          }}
        </TabPanel>
      </PluginSidebar>
    </Fragment>
  );
};

export default AgenticAICMSSidebar;
