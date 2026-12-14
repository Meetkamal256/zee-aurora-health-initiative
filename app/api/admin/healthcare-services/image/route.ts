import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";

import { hasAdminPermission } from "@/lib/auth/session";
import { r2 } from "@/lib/storage/r2";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

function hasValidImageSignature(
  buffer: Buffer,
  mimeType: keyof typeof ALLOWED_IMAGE_TYPES,
): boolean {
  if (mimeType === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  
  if (mimeType === "image/png") {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    
    return (
      buffer.length >= signature.length &&
      signature.every((byte, index) => buffer[index] === byte)
    );
  }
  
  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }
  
  return false;
}

export async function POST(request: Request) {
  // Allow administrators who can create OR update services,
  // provided they also have permission to upload media.
  const canCreate = await hasAdminPermission({
    services: ["create"],
    media: ["upload"],
  });
  
  const canUpdate = await hasAdminPermission({
    services: ["update"],
    media: ["upload"],
  });

  if (!canCreate && !canUpdate) {
    return NextResponse.json(
      { error: "You are not authorised to upload healthcare service images." },
      { status: 403 },
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please provide an image file." },
      { status: 400 },
    );
  }

  if (!Object.hasOwn(ALLOWED_IMAGE_TYPES, file.type)) {
    return NextResponse.json(
      { error: "Only JPEG, PNG and WebP images are allowed." },
      { status: 400 },
    );
  }

  if (file.size === 0 || file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "Image must be greater than 0 bytes and no larger than 5 MB." },
      { status: 400 },
    );
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer());

  if (
    !hasValidImageSignature(
      fileBuffer,
      file.type as keyof typeof ALLOWED_IMAGE_TYPES,
    )
  ) {
    return NextResponse.json(
      { error: "The file content does not match its declared image type." },
      { status: 400 },
    );
  }

  const bucket = process.env.R2_BUCKET_NAME;
  const publicUrl = process.env.R2_PUBLIC_URL;

  if (!bucket || !publicUrl) {
    console.error("R2 bucket or public URL configuration is missing.");

    return NextResponse.json(
      { error: "Image storage is not configured." },
      { status: 500 },
    );
  }

  const extension =
    ALLOWED_IMAGE_TYPES[file.type as keyof typeof ALLOWED_IMAGE_TYPES];

  const key = `healthcare-services/${randomUUID()}.${extension}`;

  try {
    await r2.send(
      new PutObjectCommand({
        Bucket: bucket,
        ContentType: file.type,
        Key: key,
        Body: fileBuffer,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );

    const url = `${publicUrl.replace(/\/$/, "")}/${key}`;

    return NextResponse.json({
      message: "Healthcare service image uploaded successfully.",
      key,
      url,
    });
  } catch (error) {
    console.error("R2 healthcare service image upload failed:", error);

    return NextResponse.json(
      { error: "Unable to upload image. Please try again." },
      { status: 500 },
    );
  }
}
