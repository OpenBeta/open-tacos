import { Storage, GetSignedUrlConfig } from '@google-cloud/storage'

// GC_BUCKET_PRIVATE_KEY is base64 of the service account JSON's private_key field. That
// field is itself JSON-escaped (literal \n, not real newlines); if it was base64-encoded
// without unescaping those first, the decoded PEM still has literal \n sequences instead
// of real newlines, which OpenSSL 3's PEM decoder rejects with a cryptic
// "DECODER routines::unsupported" error instead of a clear parse error. Normalize either
// way so both encodings work.
const decodePrivateKey = (value: string): string =>
  Buffer.from(value, 'base64').toString('utf-8').replace(/\\n/g, '\n')

/**
 * GCloud storage client.  Todo: move this to its own module.
 */
const storage = new Storage({
  credentials: {
    type: 'service_account',
    private_key: decodePrivateKey(process.env.GC_BUCKET_PRIVATE_KEY ?? ''),
    client_email: process.env.GC_BUCKET_CLIENT_EMAIL ?? ''
  }
})

/**
 * Get a signed url for uploading to a bucket
 * @param filename
 */
export const getSignedUrlForUpload = async (filename: string): Promise<string> => {
  const options: GetSignedUrlConfig = {
    version: 'v4',
    action: 'write',
    expires: Date.now() + 15 * 60 * 1000 // 15 minutes
  }

  // Get a signed URL for uploading the file
  const [url] = await storage
    .bucket(process.env.GC_BUCKET_NAME ?? '')
    .file(filename)
    .getSignedUrl(options)

  if (url == null) {
    throw new Error('Unable get signed url for uploading')
  }

  return url
}

export const deleteMediaFromBucket = async (filename: string): Promise<void> => {
  await storage.bucket(process.env.GC_BUCKET_NAME ?? '').file(filename, { }).delete()
}
