// cdk/lib/construct/s3-construct.ts
import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class S3BucketsConstruct extends Construct {
  public readonly assetsBucket: s3.Bucket;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    // 統合アセット用のS3バケット
    this.assetsBucket = new s3.Bucket(this, 'AssetsBucket', {
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      versioned: true,
      cors: [
        {
          allowedMethods: [
            s3.HttpMethods.GET,
            s3.HttpMethods.PUT,
            s3.HttpMethods.POST,
            s3.HttpMethods.DELETE,
            s3.HttpMethods.HEAD,
          ],
          allowedOrigins: [
            'http://localhost:8888',
            'http://localhost:3000',
            'http://localhost:8080',
            'https://*.amazonaws.com',
            'https://*.cloudfront.net',
            '*', // 開発環境用、本番環境では適切なオリジンに制限する
          ],
          allowedHeaders: [
            '*',
            'Content-Type',
            'Content-MD5',
            'Content-Disposition',
            'Authorization',
            'x-amz-server-side-encryption',
            'x-amz-request-id',
            'x-amz-id-2',
            'ETag',
            'x-amz-checksum-crc32',
            'x-amz-sdk-checksum-algorithm',
            'Access-Control-Request-Headers',
            'Access-Control-Request-Method',
            'Origin',
          ],
          exposedHeaders: [
            'ETag',
            'x-amz-server-side-encryption',
            'x-amz-request-id',
            'x-amz-id-2',
            'x-amz-checksum-crc32',
            'Access-Control-Allow-Origin',
            'Access-Control-Allow-Credentials',
          ],
          maxAge: 3600,
        },
      ],
      lifecycleRules: [
        {
          abortIncompleteMultipartUploadAfter: cdk.Duration.days(7),
          noncurrentVersionExpiration: cdk.Duration.days(90),
        },
      ],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // SSL enforcement policy
    this.assetsBucket.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'DenyInsecureConnections',
        effect: iam.Effect.DENY,
        principals: [new iam.AnyPrincipal()],
        actions: ['s3:*'],
        resources: [
          this.assetsBucket.bucketArn,
          `${this.assetsBucket.bucketArn}/*`,
        ],
        conditions: {
          Bool: {
            'aws:SecureTransport': 'false',
          },
        },
      })
    );

    // TranscribeサービスがS3バケットにアクセスできるようにバケットポリシーを追加
    this.assetsBucket.addToResourcePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        principals: [new iam.ServicePrincipal('transcribe.amazonaws.com')],
        actions: ['s3:GetObject', 'S3:PutObject', 's3:DeleteObject'],
        resources: [`${this.assetsBucket.bucketArn}/*`],
      })
    );

    // TranscribeサービスがS3バケットをリストできるようにする
    this.assetsBucket.addToResourcePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        principals: [new iam.ServicePrincipal('transcribe.amazonaws.com')],
        actions: ['s3:ListBucket'],
        resources: [this.assetsBucket.bucketArn],
      })
    );
  }
}
