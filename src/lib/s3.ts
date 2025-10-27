import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { nanoid } from "nanoid";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { PutObjectCommandInput } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: process.env.S3_REGION!,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID!,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
  },
});

export async function uploadToS3(buffer: Buffer, fileType: string) {
  const fileName = `${nanoid()}`;
  const input: PutObjectCommandInput = {
    Bucket: process.env.S3_BUCKET!,
    Key: fileName,
    Body: buffer,
    ContentType: fileType,
    ACL: "public-read",
  };
  await s3.send(new PutObjectCommand(input));
  return `https://${process.env.S3_BUCKET}.s3.amazonaws.com/${fileName}`;
}