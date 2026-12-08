import { describe, expect, it } from "vitest";
import {
  sanitizeResumeFileName,
  validateResumeFile,
} from "../file-security";

describe("Resume File Upload Security", () => {
  it("accepts a valid PDF with %PDF magic bytes", () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e]);
    const res = validateResumeFile(
      "Renuka_Resume.pdf",
      "application/pdf",
      120_000,
      bytes
    );
    expect(res.valid).toBe(true);
    expect(res.extension).toBe("pdf");
  });

  it("accepts a valid DOCX with PK zip magic bytes", () => {
    const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
    const res = validateResumeFile(
      "Resume.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      85_000,
      bytes
    );
    expect(res.valid).toBe(true);
  });

  it("rejects spoofed .pdf containing HTML/JS instead of PDF header", () => {
    const htmlBytes = new TextEncoder().encode("<script>alert(1)</script>");
    const res = validateResumeFile(
      "evil.pdf",
      "application/pdf",
      htmlBytes.length,
      htmlBytes
    );
    expect(res.valid).toBe(false);
  });

  it("rejects files larger than 5 MB", () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    const res = validateResumeFile(
      "huge.pdf",
      "application/pdf",
      6 * 1024 * 1024,
      bytes
    );
    expect(res.valid).toBe(false);
  });

  it("rejects unsupported executable extensions", () => {
    const bytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]);
    const res = validateResumeFile(
      "payload.exe",
      "application/octet-stream",
      1024,
      bytes
    );
    expect(res.valid).toBe(false);
  });

  it("sanitizes path traversal filenames", () => {
    expect(sanitizeResumeFileName("../../secret/my resume?.pdf")).toBe(
      "my_resume_.pdf"
    );
  });
});
