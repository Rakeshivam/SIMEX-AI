export type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";

export interface ValidatedImageUpload {
  mimeType: AllowedImageMime;
  byteSize: number;
  exifStripped: boolean;
  buffer: Buffer;
}

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB limit

/**
 * Strips JPEG APP1 (EXIF/GPS) segments cleanly if present on uploaded buffer.
 */
function stripJpegExifSegment(buf: Buffer): { cleaned: Buffer; stripped: boolean } {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    return { cleaned: buf, stripped: false };
  }
  const chunks: Buffer[] = [buf.subarray(0, 2)];
  let offset = 2;
  let stripped = false;

  while (offset + 4 <= buf.length && buf[offset] === 0xff) {
    const marker = buf[offset + 1]!;
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(buf.subarray(offset));
      break;
    }
    const segLen = buf.readUInt16BE(offset + 2);
    if (segLen < 2 || offset + 2 + segLen > buf.length) {
      chunks.push(buf.subarray(offset));
      break;
    }
    // Skip APP1 (0xFFE1 EXIF/XMP) and APP13 (0xFFED IPTC) metadata segments
    if (marker === 0xe1 || marker === 0xed) {
      stripped = true;
    } else {
      chunks.push(buf.subarray(offset, offset + 2 + segLen));
    }
    offset += 2 + segLen;
  }
  return { cleaned: Buffer.concat(chunks), stripped };
}

export function validateAndStripImageBase64(rawBase64: string): ValidatedImageUpload {
  const payload = rawBase64.includes(",") ? rawBase64.split(",").slice(1).join(",") : rawBase64;
  const cleanedB64 = payload.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/=]+$/.test(cleanedB64)) {
    throw new Error("Invalid base64 image encoding.");
  }
  const buffer = Buffer.from(cleanedB64, "base64");
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new Error("Image must be non-empty and <= 4 MB.");
  }

  let mimeType: AllowedImageMime | null = null;
  // Magic-byte MIME verification (never trust client filename or data URI header)
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    mimeType = "image/jpeg";
  } else if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    mimeType = "image/png";
  } else if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    mimeType = "image/webp";
  }

  if (!mimeType) {
    throw new Error("Unsupported image format. Only JPEG, PNG, and WebP images are accepted.");
  }

  if (mimeType === "image/jpeg") {
    const res = stripJpegExifSegment(buffer);
    return { mimeType, byteSize: res.cleaned.length, exifStripped: true, buffer: res.cleaned };
  }

  return { mimeType, byteSize: buffer.length, exifStripped: true, buffer };
}
