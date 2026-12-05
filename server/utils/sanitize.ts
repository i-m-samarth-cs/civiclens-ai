export function sanitizeText(input: unknown, maxLength = 1000): string {
  if (typeof input !== 'string') return '';
  // Strip HTML tags and control chars except newlines/tabs
  const stripped = input
    .replace(/<[^>]*>/g, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped.slice(0, maxLength);
}

export function sanitizeMultilineText(input: unknown, maxLength = 2000): string {
  if (typeof input !== 'string') return '';
  const stripped = input
    .replace(/<[^>]*>/g, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
  return stripped.slice(0, maxLength);
}

export type AllowedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export function detectImageMimeType(buffer: Buffer): AllowedImageMime | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WEBP: RIFF .... WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

/**
 * Removes JPEG APP1 (EXIF/XMP) and COM metadata segments so camera/GPS EXIF
 * data is not stored or exposed in uploaded evidence photos.
 */
export function stripJpegMetadata(buffer: Buffer): Buffer {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return buffer;
  }

  const chunks: Buffer[] = [buffer.subarray(0, 2)]; // SOI
  let offset = 2;

  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) {
      // Entropy-coded scan data reached; append rest as-is
      chunks.push(buffer.subarray(offset));
      break;
    }

    const marker = buffer[offset + 1];
    // Standalone markers (TEM, RST0-RST7, SOI, EOI)
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      chunks.push(buffer.subarray(offset, offset + 2));
      offset += 2;
      if (marker === 0xd9) break;
      continue;
    }

    // Start of Scan (SOS): copy header + remaining image stream
    if (marker === 0xda) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    const segLength = buffer.readUInt16BE(offset + 2);
    if (segLength < 2 || offset + 2 + segLength > buffer.length) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    // Strip APP1 (0xE1: EXIF/XMP), APP2-APP15 except ICC/Adobe if needed, and COM (0xFE)
    const shouldStrip = marker === 0xe1 || marker === 0xfe;
    if (!shouldStrip) {
      chunks.push(buffer.subarray(offset, offset + 2 + segLength));
    }

    offset += 2 + segLength;
  }

  return Buffer.concat(chunks);
}

export function sanitizeImageUpload(
  buffer: Buffer,
  maxBytes: number
): { buffer: Buffer; mimeType: AllowedImageMime; ext: string } {
  if (!buffer || buffer.length === 0) {
    throw new Error('Uploaded image is empty.');
  }
  if (buffer.length > maxBytes) {
    throw new Error(
      `Image exceeds maximum size of ${Math.round(maxBytes / (1024 * 1024))} MB.`
    );
  }
  const detected = detectImageMimeType(buffer);
  if (!detected) {
    throw new Error(
      'Unsupported or invalid image file. Only JPEG, PNG, and WebP are accepted.'
    );
  }

  const cleaned =
    detected === 'image/jpeg' ? stripJpegMetadata(buffer) : buffer;
  const ext =
    detected === 'image/jpeg'
      ? 'jpg'
      : detected === 'image/png'
        ? 'png'
        : 'webp';

  return { buffer: cleaned, mimeType: detected, ext };
}

export function maskDisplayName(name: string, role: 'citizen' | 'officer'): string {
  const clean = sanitizeText(name, 60) || 'Community Member';
  if (role === 'officer') {
    return `${clean} (Municipal Officer)`;
  }
  const parts = clean.split(' ').filter(Boolean);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}
