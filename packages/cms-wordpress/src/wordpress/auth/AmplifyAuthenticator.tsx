import React, { useEffect, useMemo } from 'react';
import { Authenticator } from '@aws-amplify/ui-react';
import { useAuth, useSettings } from '@agentic-ai-cms/cms-core';
import '@aws-amplify/ui-react/styles.css';

interface AmplifyAuthenticatorProps {
  children: React.ReactNode;
}

export const AmplifyAuthenticator: React.FC<AmplifyAuthenticatorProps> = ({
  children,
}) => {
  const { authService } = useAuth();
  const { isLoading, loadSettings } = useSettings();

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const isReady = useMemo(() => {
    console.log('isReady', isLoading, authService);
    return !isLoading && authService !== null;
  }, [isLoading, authService]);

  // 設定読み込み中またはAmplifyが初期化されていない場合は待機
  if (!isReady) {
    return <div>認証を初期化中...</div>;
  }

  return (
    <Authenticator loginMechanisms={['email']} signUpAttributes={['email']}>
      {({ signOut, user }) => (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '15px',
              padding: '10px',
              backgroundColor: '#d4edda',
              border: '1px solid #c3e6cb',
              borderRadius: '4px',
              color: '#155724',
            }}
          >
            <span>
              ✓ 認証成功: {user?.signInDetails?.loginId || user?.username}
            </span>
            <button
              onClick={signOut}
              style={{
                padding: '5px 15px',
                backgroundColor: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              ログアウト
            </button>
          </div>
          {children}
        </div>
      )}
    </Authenticator>
  );
};
