import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { success, error } from '../utils/response';

const s3Client = new S3Client({});

export async function createSignedUrl(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    console.log('createSignedUrl: Request received', {
      body: event.body,
      headers: event.headers,
    });

    if (!event.body) {
      console.error('createSignedUrl: No request body');
      return error('Request body is required');
    }

    const { fileName, fileType, assetGroupId } = JSON.parse(event.body);
    console.log('createSignedUrl: Parsed request', {
      fileName,
      fileType,
      assetGroupId,
    });

    if (!fileName || !fileType || !assetGroupId) {
      console.error('createSignedUrl: Missing required fields', {
        fileName: !!fileName,
        fileType: !!fileType,
        assetGroupId: !!assetGroupId,
      });
      return error('ファイル名、ファイルタイプ、アセットグループIDが必要です');
    }

    const s3Key = `uploads/${assetGroupId}/${Date.now()}-${fileName}`;
    const bucketName = process.env.BUCKET_NAME;
    console.log('createSignedUrl: S3 configuration', {
      s3Key,
      bucketName: !!bucketName,
    });

    if (!bucketName) {
      console.error(
        'createSignedUrl: BUCKET_NAME environment variable not set'
      );
      return error('S3 bucket is not configured', 500);
    }

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
      ContentType: fileType,
    });

    console.log('createSignedUrl: Generating signed URL...');
    const signedUrl = await getSignedUrl(s3Client, command, {
      expiresIn: 3600,
    });

    console.log('createSignedUrl: Success', { s3Key });
    return success({
      signedUrl,
      s3Key,
      fileName,
      fileType,
    });
  } catch (err) {
    console.error('createSignedUrl: Error occurred', {
      error: err,
      message: err instanceof Error ? err.message : 'Unknown error',
      stack: err instanceof Error ? err.stack : undefined,
    });
    return error('Failed to create signed URL', 500);
  }
}

export async function getDownloadSignedUrl(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    console.log('getDownloadSignedUrl: Request received', {
      body: event.body,
      headers: event.headers,
    });

    if (!event.body) {
      console.error('getDownloadSignedUrl: No request body');
      return error('Request body is required');
    }

    const { s3Key } = JSON.parse(event.body);
    console.log('getDownloadSignedUrl: Parsed request', { s3Key });

    if (!s3Key) {
      console.error('getDownloadSignedUrl: Missing s3Key');
      return error('S3キーが必要です');
    }

    const bucketName = process.env.BUCKET_NAME;
    console.log('getDownloadSignedUrl: S3 configuration', {
      s3Key,
      bucketName: !!bucketName,
    });

    if (!bucketName) {
      console.error(
        'getDownloadSignedUrl: BUCKET_NAME environment variable not set'
      );
      return error('S3 bucket is not configured', 500);
    }

    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
    });

    console.log('getDownloadSignedUrl: Generating download signed URL...');
    const signedUrl = await getSignedUrl(s3Client, command, {
      expiresIn: 3600,
    });

    console.log('getDownloadSignedUrl: Success', { s3Key });
    return success({
      signedUrl,
      s3Key,
    });
  } catch (err) {
    console.error('getDownloadSignedUrl: Error occurred', {
      error: err,
      message: err instanceof Error ? err.message : 'Unknown error',
      stack: err instanceof Error ? err.stack : undefined,
    });
    return error('Failed to create download signed URL', 500);
  }
}
