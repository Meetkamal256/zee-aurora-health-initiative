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
    
    // 5. Retrieve the actual file from the private R2 bucket.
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
    
    // 6. Convert the file into a response the browser can display.
    const fileBytes = await result.Body.transformToByteArray();
    const fileBuffer = Buffer.from(fileBytes);
    
    // 7. Decide whether the browser should display or download the file.
    const shouldDownload =
      request.nextUrl.searchParams.get("download") === "true";
    
    const safeFileName = document.fileName.replace(/["\\\r\n]/g, "_");
    
    const disposition = shouldDownload ? "attachment" : "inline";
    
    return new Response(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": document.mimeType,
        "Content-Length": String(document.fileSize),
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
