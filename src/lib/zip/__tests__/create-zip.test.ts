import { describe, expect, it } from "vitest";
import { createZipBuffer } from "../create-zip";

describe("createZipBuffer", () => {
  it("produces a valid PKZIP archive with expected headers and filenames", () => {
    const buf = createZipBuffer([
      { name: "applyflow-extension/manifest.json", data: Buffer.from('{"name":"ApplyFlow"}') },
      { name: "applyflow-extension/icons/icon-16.png", data: Buffer.from([0x89, 0x50, 0x4e, 0x47]) },
    ]);

    // Local file header signature PK\x03\x04
    expect(buf.readUInt32LE(0)).toBe(0x04034b50);
    // End of central directory signature PK\x05\x06 at tail
    expect(buf.readUInt32LE(buf.length - 22)).toBe(0x06054b50);
    // Entry count in EOCD = 2
    expect(buf.readUInt16LE(buf.length - 12)).toBe(2);
    expect(buf.toString("utf8")).toContain("applyflow-extension/manifest.json");
    expect(buf.toString("utf8")).toContain("applyflow-extension/icons/icon-16.png");
  });
});
