import fs from 'node:fs/promises';
import path from 'node:path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

function getS3Client(): S3Client | null {
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return new S3Client({
    region: process.env.S3_REGION || 'auto',
    endpoint: process.env.S3_ENDPOINT || undefined,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function storeAssetBuffer(params: {
  buffer: Buffer;
  filename: string;
  contentType: string;
  folder: 'fonts' | 'references' | 'generated' | 'uploads' | 'logos';
}): Promise<string> {
  const safeName = `${Date.now()}_${sanitizeFilename(params.filename)}`;
  const key = `${params.folder}/${safeName}`;
  const s3 = getS3Client();

  if (s3 && process.env.S3_BUCKET) {
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: params.buffer,
        ContentType: params.contentType,
      })
    );
    const basePublic = (process.env.S3_PUBLIC_URL || '').replace(/\/$/, '');
    if (basePublic) {
      return `${basePublic}/${key}`;
    }
    return `https://${process.env.S3_BUCKET}.s3.amazonaws.com/${key}`;
  }

  const localDir = path.join(process.cwd(), 'public', 'uploads', params.folder);
  await fs.mkdir(localDir, { recursive: true });
  const localPath = path.join(localDir, safeName);
  await fs.writeFile(localPath, params.buffer);
  return `/uploads/${params.folder}/${safeName}`;
}
