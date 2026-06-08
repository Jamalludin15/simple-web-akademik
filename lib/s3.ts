import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const REGION = process.env.AWS_REGION
const BUCKET = process.env.S3_BUCKET_NAME

const s3Client = new S3Client({
  region: REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
  }
})

export async function getUploadSignedUrl(key: string, contentType = 'application/pdf', expiresIn = 900) {
  if (!BUCKET) throw new Error('S3_BUCKET_NAME not configured')
  const command = new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: contentType })
  const url = await getSignedUrl(s3Client, command, { expiresIn })
  return url
}

export async function getDownloadSignedUrl(key: string, expiresIn = 900) {
  if (!BUCKET) throw new Error('S3_BUCKET_NAME not configured')
  const command = new GetObjectCommand({ Bucket: BUCKET, Key: key })
  const url = await getSignedUrl(s3Client, command, { expiresIn })
  return url
}

export default s3Client
