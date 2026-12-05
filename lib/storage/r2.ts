import "server-only";

import { S3Client } from "@aws-sdk/client-s3";

// Public storage client - professional profile images
export const r2 = new S3Client({
  region: process.env.R2_REGION,
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

// Private storage client - professional credential documents
export const r2Private = new S3Client({
  region: process.env.R2_REGION,
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_PRIVATE_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_PRIVATE_SECRET_ACCESS_KEY!,
  },
});

export const PRIVATE_CREDENTIALS_BUCKET = process.env.R2_PRIVATE_BUCKET_NAME!;
