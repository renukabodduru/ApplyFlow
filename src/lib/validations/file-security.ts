import {
  ALLOWED_RESUME_MIME_TYPES,
  MAX_RESUME_SIZE_BYTES,
} from "@/lib/constants";

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  extension?: string;
  safeFileName?: string;
}

const EXTENSION_TO_MIME: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function hasMatchingMagicBytes(bytes: Uint8Array, ext: string): boolean {
  if (bytes.length < 4) return false;
  if (ext === "pdf") {
    // %PDF
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    );
  }
  if (ext === "docx") {
    // PK\x03\x04 (ZIP container)
    return (
      bytes[0] === 0x50 &&
      bytes[1] === 0x4b &&
      bytes[2] === 0x03 &&
      bytes[3] === 0x04
    );
  }
  if (ext === "doc") {
    // OLE2 compound document: D0 CF 11 E0
    return (
      bytes[0] === 0xd0 &&
      bytes[1] === 0xcf &&
      bytes[2] === 0x11 &&
      bytes[3] === 0xe0
    );
  }
  return false;
}

export function sanitizeResumeFileName(originalName: string): string {
  const base = originalName.split(/[/\\]/).pop() ?? "resume.pdf";
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}

export function validateResumeFile(
  fileName: string,
  mimeType: string,
  size: number,
  headerBytes: Uint8Array
): FileValidationResult {
  if (size <= 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }
  if (size > MAX_RESUME_SIZE_BYTES) {
    return { valid: false, error: "Resume file must be 5 MB or smaller." };
  }

  const parts = fileName.toLowerCase().split(".");
  const ext = parts.length > 1 ? parts.pop()! : "";
  if (!ext || !(ext in EXTENSION_TO_MIME)) {
    return {
      valid: false,
      error: "Only PDF, DOC, and DOCX resume files are supported.",
    };
  }

  if (
    mimeType &&
    !(ALLOWED_RESUME_MIME_TYPES as readonly string[]).includes(mimeType)
  ) {
    return {
      valid: false,
      error: "Invalid file MIME type. Upload a PDF, DOC, or DOCX document.",
    };
  }

  if (!hasMatchingMagicBytes(headerBytes, ext)) {
    return {
      valid: false,
      error:
        "File contents do not match the declared document format (.pdf, .doc, or .docx).",
    };
  }

  return {
    valid: true,
    extension: ext,
    safeFileName: sanitizeResumeFileName(fileName),
  };
}
