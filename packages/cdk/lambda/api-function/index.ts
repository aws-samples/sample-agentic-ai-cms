import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { Router } from './utils/router';
import { success } from './utils/response';
import * as styles from './handlers/styles';
import * as prompts from './handlers/prompts';
import * as assetGroups from './handlers/asset-groups';
import * as assets from './handlers/assets';
import * as signedUrl from './handlers/signed-url';
import * as factCheck from './handlers/fact-check';

const router = new Router();

// Health check
router.get('/health', async () =>
  success({ status: 'ok', timestamp: new Date().toISOString() })
);

// Styles
router.get('/styles', styles.listStyles);
router.post('/styles', styles.createStyle);
router.get('/styles/([^/]+)', styles.getStyle);
router.put('/styles/([^/]+)', styles.updateStyle);
router.delete('/styles/([^/]+)', styles.deleteStyle);

// Prompts
router.get('/prompts', prompts.listPrompts);
router.post('/prompts', prompts.createPrompt);
router.get('/prompts/([^/]+)', prompts.getPrompt);
router.put('/prompts/([^/]+)', prompts.updatePrompt);
router.delete('/prompts/([^/]+)', prompts.deletePrompt);

// Asset Groups
router.get('/asset-groups', assetGroups.listAssetGroups);
router.post('/asset-groups', assetGroups.createAssetGroup);
router.get('/asset-groups/([^/]+)', assetGroups.getAssetGroup);
router.put('/asset-groups/([^/]+)', assetGroups.updateAssetGroup);
router.delete('/asset-groups/([^/]+)', assetGroups.deleteAssetGroup);

// Assets (nested under asset-groups)
router.get('/asset-groups/([^/]+)/assets', assets.listAssets);
router.post('/asset-groups/([^/]+)/assets', assets.createAsset);
router.get('/asset-groups/([^/]+)/assets/([^/]+)', assets.getAsset);
router.put('/asset-groups/([^/]+)/assets/([^/]+)', assets.updateAsset);
router.delete('/asset-groups/([^/]+)/assets/([^/]+)', assets.deleteAsset);
router.post(
  '/asset-groups/([^/]+)/assets/([^/]+)/analyze',
  assets.analyzeAsset
);

// Signed URL
router.post('/signed-url', signedUrl.createSignedUrl);
router.post('/download-signed-url', signedUrl.getDownloadSignedUrl);

// Fact Check (nested under asset-groups)
router.post('/asset-groups/([^/]+)/fact-checks', factCheck.performFactCheck);
router.get('/asset-groups/([^/]+)/fact-checks', factCheck.getFactCheckReports);
router.get(
  '/asset-groups/([^/]+)/fact-checks/([^/]+)',
  factCheck.getFactCheckReport
);
router.put(
  '/asset-groups/([^/]+)/fact-checks/([^/]+)',
  factCheck.updateFactCheckReport
);
router.delete(
  '/asset-groups/([^/]+)/fact-checks/([^/]+)',
  factCheck.deleteFactCheckReport
);

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  return router.handle(event);
};
