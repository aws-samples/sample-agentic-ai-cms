/**
 * WP Agentic AI CMS User Settings
 *
 * This file is responsible for the user settings page.
 */

import { useEffect, useState, Suspense, startTransition } from 'react';
import { useTranslation } from 'react-i18next';
import { render } from '@wordpress/element';
import {
  Card,
  CardHeader,
  CardBody,
  Spinner,
  SelectControl,
} from '@wordpress/components';
import { useSettings } from '@agentic-ai-cms/cms-core/hooks/useSettings';
import i18n from '../../../i18n/config';
import '@aws-amplify/ui-react/styles.css';
import { AmplifyAuthenticator } from '../../auth/AmplifyAuthenticator';
import { AuthProvider } from '../../auth/AuthProvider';

const Settings = () => {
  const { t } = useTranslation();
  const { isLoading } = useSettings();
  const [currentLanguage, setCurrentLanguage] = useState(i18n.language);

  useEffect(() => {
    // Load saved language preference
    const savedLanguage = localStorage.getItem('agentic-ai-cms-language');
    if (savedLanguage && savedLanguage !== i18n.language) {
      setCurrentLanguage(savedLanguage);
      startTransition(() => {
        i18n.changeLanguage(savedLanguage);
      });
    }
  }, []);

  const handleLanguageChange = (language: string) => {
    setCurrentLanguage(language);
    localStorage.setItem('agentic-ai-cms-language', language);
    startTransition(() => {
      i18n.changeLanguage(language);
    });
  };

  if (isLoading) {
    return <Spinner />;
  }

  return (
    <div className="wrap">
      <h1>{t('admin.setting.user_settings')}</h1>

      {/* Language Settings */}
      <Card>
        <CardHeader>
          <h2>{t('admin.setting.language_settings')}</h2>
        </CardHeader>
        <CardBody>
          <SelectControl
            label={t('admin.setting.language')}
            value={currentLanguage}
            options={[
              { label: '日本語', value: 'ja' as string },
              { label: 'English', value: 'en' as string },
            ]}
            onChange={(value: string | undefined) =>
              handleLanguageChange(value || 'ja')
            }
            help={t('admin.setting.language_help')}
          />
        </CardBody>
      </Card>

      {/* Authentication Settings */}
      <Card>
        <CardHeader>
          <h2>{t('admin.setting.authentication_method')}</h2>
        </CardHeader>
        <CardBody>
          <AmplifyAuthenticator>
            <div
              style={{
                padding: '20px',
                backgroundColor: '#f0f8ff',
                border: '1px solid #b3d9ff',
                borderRadius: '4px',
                textAlign: 'center',
              }}
            >
              <h3>{t('admin.setting.authentication_success')}</h3>
              <p>{t('admin.setting.authentication_success_message')}</p>
            </div>
          </AmplifyAuthenticator>
        </CardBody>
      </Card>
    </div>
  );
};

// Wrap with Suspense to handle async loading
const SettingsWithSuspense = () => (
  <Suspense fallback={<Spinner />}>
    <Settings />
  </Suspense>
);

// Render the component
const container = document.getElementById('agentic-ai-cms-settings');
if (container) {
  render(
    <AuthProvider>
      <SettingsWithSuspense />
    </AuthProvider>,
    container
  );
}
