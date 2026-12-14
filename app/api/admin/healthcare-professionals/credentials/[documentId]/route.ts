import { GetObjectCommand } from "@aws-sdk/client-s3";

import { prisma } from "@/lib/db/prisma";
import { getAdminSession, hasAdminPermissionForRole } from "@/lib/auth/session";
import { r2Private, PRIVATE_CREDENTIALS_BUCKET } from "@/lib/storage/r2";

import type { NextRequest } from "next/server";

type AdminRole =
  | "superadmin"
  | "admin"
  | "appointmentManager"
  | "contentManager";

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

const ALLOWED_CREDENTIAL_FILES = {
  "application/pdf": [0x25, 0x50, 0x44, 0x46],
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
} as const;

function hasValidDocumentSignature(
  buffer: Buffer,
  mimeType: keyof typeof ALLOWED_CREDENTIAL_FILES,
): boolean {
  const signature = ALLOWED_CREDENTIAL_FILES[mimeType];

  return (
    buffer.length >= signature.length &&
    signature.every((byte, index) => buffer[index] === byte)
  );
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    // 1. Check that an administrator is logged in.
    const session = await getAdminSession();

    if (!session) {
      return Response.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    // 2. Check permission to read credential documents.
    const canReadCredentials = await hasAdminPermissionForRole(
      session.user.role as AdminRole,
      {
        credentials: ["read"],
      },
    );

    if (!canReadCredentials) {
      return Response.json(
        { message: "You do not have permission to access this document." },
        { status: 403 },
      );
    }

    // 3. Get the document ID from the URL.
    const { documentId } = await params;

    // 4. Find the document's storage information in PostgreSQL.
    const document = await prisma.professionalCredentialDocument.findUnique({
      where: { id: documentId },
      select: {
        fileName: true,
        storageKey: true,
        mimeType: true,
        fileSize: true,
      },
    });

    if (!document) {
      return Response.json({ message: "Document not found." }, { status: 404 });
    }

    // 5. Confirm that the stored MIME type is supported.
    if (!Object.hasOwn(ALLOWED_CREDENTIAL_FILES, document.mimeType)) {
      console.error(
        "Credential document has an unsupported stored MIME type:",
        documentId,
      );

      return Response.json(
        { message: "The stored document failed integrity validation." },
        { status: 500 },
      );
    }

    // 6. Retrieve the actual file from the private R2 bucket.
    const result = await r2Private.send(
      new GetObjectCommand({
        Bucket: PRIVATE_CREDENTIALS_BUCKET,
        Key: document.storageKey,
      }),
    );

    if (!result.Body) {
      return Response.json(
        { message: "Unable to retrieve document." },
        { status: 404 },
      );
    }

    // 7. Convert the file into a response the browser can display.
    const fileBytes = await result.Body.transformToByteArray();
    const fileBuffer = Buffer.from(fileBytes);

    // 8. Verify the retrieved file size.
    if (fileBuffer.length !== document.fileSize) {
      console.error("Credential document file size mismatch:", documentId);

      return Response.json(
        { message: "The stored document failed integrity validation." },
        { status: 500 },
      );
    }

    // 9. Verify the actual file signature.
    if (
      !hasValidDocumentSignature(
        fileBuffer,
        document.mimeType as keyof typeof ALLOWED_CREDENTIAL_FILES,
      )
    ) {
      console.error("Credential document signature mismatch:", documentId);

      return Response.json(
        { message: "The stored document failed integrity validation." },
        { status: 500 },
      );
    }

    // 10. Decide whether the browser should display or download the file.
    const shouldDownload =
      request.nextUrl.searchParams.get("download") === "true";

    const safeFileName = document.fileName.replace(/["\\\r\n]/g, "_");

    const disposition = shouldDownload ? "attachment" : "inline";

    return new Response(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": document.mimeType,
        "Content-Length": String(fileBuffer.length),
        "Content-Disposition": `${disposition}; filename="${safeFileName}"; filename*=UTF-8''${encodeURIComponent(document.fileName)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Failed to retrieve credential document:", error);

    return Response.json(
      { message: "Unable to retrieve the document. Please try again." },
      { status: 500 },
    );
  }
}
