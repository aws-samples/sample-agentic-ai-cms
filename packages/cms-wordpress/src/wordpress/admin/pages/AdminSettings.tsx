/**
 * WP Agentic AI CMS Admin Settings
 *
 * This file is responsible for the admin settings page.
 */

import '../../../i18n/config';
import { useTranslation } from 'react-i18next';
import { useState, useEffect, createRoot } from '@wordpress/element';
import {
  Button,
  Card,
  CardHeader,
  CardBody,
  TextControl,
  Spinner,
  Notice,
} from '@wordpress/components';
import { useSettings } from '@agentic-ai-cms/cms-core/hooks/useSettings';
import { AuthProvider } from '../../auth/AuthProvider';

const AdminSettings = () => {
  const { t } = useTranslation();
  const { settings, isLoading, saveSettings, loadSettings } = useSettings();
  const [localSettings, setLocalSettings] = useState({
    apiUrl: '',
    authType: 'cognito',
    cognitoSettings: {
      userPoolId: '',
      userPoolClientId: '',
      identityPoolId: '',
      region: '',
    },
    agentCoreRuntimeArn: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    setLocalSettings({
      apiUrl: settings.apiUrl || '',
      authType: 'cognito',
      cognitoSettings: {
        userPoolId: settings.cognitoSettings?.userPoolId || '',
        userPoolClientId: settings.cognitoSettings?.userPoolClientId || '',
        identityPoolId: settings.cognitoSettings?.identityPoolId || '',
        region: settings.cognitoSettings?.region || '',
      },
      agentCoreRuntimeArn: settings.agentCoreRuntimeArn || '',
    });
  }, [settings]);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveMessage('');

    console.log('Saving localSettings:', localSettings);

    try {
      const settingsToSave = {
        apiKey: '',
        apiUrl: localSettings.apiUrl,
        authType: 'cognito' as const,
        cognitoSettings: localSettings.cognitoSettings,
        agentCoreRuntimeArn: localSettings.agentCoreRuntimeArn,
      };
      await saveSettings(settingsToSave);
      setSaveMessage(t('admin.admin_settings.settings_saved_successfully'));
    } catch (error) {
      console.error('Save error:', error);
      setSaveMessage(t('admin.admin_settings.failed_to_save_settings'));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <Spinner />;
  }

  return (
    <div className="wrap">
      <h1>{t('admin.admin_settings.page_title')}</h1>

      {saveMessage && (
        <Notice
          status={saveMessage.includes('successfully') ? 'success' : 'error'}
          isDismissible={false}
        >
          <p>{saveMessage}</p>
        </Notice>
      )}

      <Card>
        <CardHeader>
          <h2>{t('admin.admin_settings.api_configuration')}</h2>
        </CardHeader>
        <CardBody>
          <TextControl
            label={t('admin.admin_settings.api_endpoint')}
            value={localSettings.apiUrl || ''}
            onChange={(value) =>
              setLocalSettings({
                ...localSettings,
                apiUrl: value,
              })
            }
            help={t('admin.admin_settings.aws_api_gateway_endpoint_url')}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2>
            {t('admin.admin_settings.cognito_authentication_configuration')}
          </h2>
        </CardHeader>
        <CardBody>
          <TextControl
            label={t('admin.admin_settings.user_pool_id')}
            value={localSettings.cognitoSettings?.userPoolId || ''}
            onChange={(value) =>
              setLocalSettings({
                ...localSettings,
                cognitoSettings: {
                  ...localSettings.cognitoSettings,
                  userPoolId: value,
                  userPoolClientId:
                    localSettings.cognitoSettings?.userPoolClientId || '',
                  identityPoolId:
                    localSettings.cognitoSettings?.identityPoolId || '',
                  region: localSettings.cognitoSettings?.region || '',
                },
              })
            }
            help={t('admin.admin_settings.aws_cognito_user_pool_id')}
          />
          <TextControl
            label={t('admin.admin_settings.user_pool_client_id')}
            value={localSettings.cognitoSettings?.userPoolClientId || ''}
            onChange={(value) =>
              setLocalSettings({
                ...localSettings,
                cognitoSettings: {
                  ...localSettings.cognitoSettings,
                  userPoolId: localSettings.cognitoSettings?.userPoolId || '',
                  userPoolClientId: value,
                  identityPoolId:
                    localSettings.cognitoSettings?.identityPoolId || '',
                  region: localSettings.cognitoSettings?.region || '',
                },
              })
            }
            help={t('admin.admin_settings.aws_cognito_user_pool_client_id')}
          />
          <TextControl
            label={t('admin.admin_settings.identity_pool_id')}
            value={localSettings.cognitoSettings?.identityPoolId || ''}
            onChange={(value) =>
              setLocalSettings({
                ...localSettings,
                cognitoSettings: {
                  ...localSettings.cognitoSettings,
                  userPoolId: localSettings.cognitoSettings?.userPoolId || '',
                  userPoolClientId:
                    localSettings.cognitoSettings?.userPoolClientId || '',
                  identityPoolId: value,
                  region: localSettings.cognitoSettings?.region || '',
                },
              })
            }
            help={t('admin.admin_settings.aws_cognito_identity_pool_id')}
          />
          <TextControl
            label={t('admin.admin_settings.region')}
            value={localSettings.cognitoSettings?.region || ''}
            onChange={(value) =>
              setLocalSettings({
                ...localSettings,
                cognitoSettings: {
                  ...localSettings.cognitoSettings,
                  userPoolId: localSettings.cognitoSettings?.userPoolId || '',
                  userPoolClientId:
                    localSettings.cognitoSettings?.userPoolClientId || '',
                  identityPoolId:
                    localSettings.cognitoSettings?.identityPoolId || '',
                  region: value,
                },
              })
            }
            help={t('admin.admin_settings.aws_region')}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2>{t('admin.admin_settings.agentcore_configuration')}</h2>
        </CardHeader>
        <CardBody>
          <TextControl
            label={t('admin.admin_settings.agentcore_runtime_arn')}
            value={localSettings.agentCoreRuntimeArn || ''}
            onChange={(value) => {
              setLocalSettings({
                ...localSettings,
                agentCoreRuntimeArn: value,
              });
            }}
            help={t(
              'admin.admin_settings.aws_lambda_arn_for_agentcore_runtime'
            )}
          />
        </CardBody>
      </Card>

      <div style={{ marginTop: '20px' }}>
        <Button variant="primary" onClick={handleSave} isBusy={isSaving}>
          {isSaving
            ? t('admin.admin_settings.saving')
            : t('admin.admin_settings.save_settings')}
        </Button>
      </div>
    </div>
  );
};

// Render the component
const container = document.getElementById('agentic-ai-cms-admin-settings');
if (container) {
  const root = createRoot(container);
  root.render(
    <AuthProvider>
      <AdminSettings />
    </AuthProvider>
  );
}
