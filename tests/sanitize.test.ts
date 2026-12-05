import { describe, expect, it } from 'vitest';
import {
  detectImageMimeType,
  sanitizeImageUpload,
  sanitizeText,
  stripJpegMetadata,
} from '../server/utils/sanitize.js';

describe('Sanitization & Image Validation', () => {
  it('strips HTML/script tags from user text inputs', () => {
    const cleaned = sanitizeText('<script>alert(1)</script>Broken <b>footpath</b>', 200);
    expect(cleaned).not.toContain('<script>');
    expect(cleaned).not.toContain('<b>');
    expect(cleaned).toContain('Broken');
  });

  it('rejects non-image payloads disguised as images', () => {
    const fakeSvg = Buffer.from('<svg onload="alert(1)"></svg>', 'utf8');
    expect(detectImageMimeType(fakeSvg)).toBeNull();
    expect(() => sanitizeImageUpload(fakeSvg, 1024 * 1024)).toThrow();
  });

  it('accepts valid PNG headers and strips JPEG APP1 EXIF segments', () => {
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(detectImageMimeType(validPng)).toBe('image/png');

    // Minimal JPEG with SOI + APP1 (EXIF) + SOS + EOI
    const app1Payload = Buffer.from('Exif\0\0SecretGPS', 'ascii');
    const app1Len = Buffer.alloc(2);
    app1Len.writeUInt16BE(2 + app1Payload.length, 0);
    const jpegWithExif = Buffer.concat([
      Buffer.from([0xff, 0xd8]), // SOI
      Buffer.from([0xff, 0xe1]), // APP1
      app1Len,
      app1Payload,
      Buffer.from([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00]), // SOS
      Buffer.from([0x12, 0x34, 0x56, 0x78, 0xff, 0xd9]), // scan bytes + EOI
    ]);

    const stripped = stripJpegMetadata(jpegWithExif);
    expect(stripped.includes(Buffer.from('SecretGPS'))).toBe(false);
    expect(detectImageMimeType(stripped)).toBe('image/jpeg');
  });
});
