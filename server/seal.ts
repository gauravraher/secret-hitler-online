// Encrypts a room so players' browsers can hold a copy without being able to read or change it.
// If the server restarts, the first player back brings the room with them.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';

const IV_BYTES = 12;
const TAG_BYTES = 16;

export class Sealer {
  readonly #key: Buffer;

  /** Without a lasting secret, copies stop working when the process ends. */
  constructor(secret: string | undefined) {
    this.#key = secret ? createHash('sha256').update(secret).digest() : randomBytes(32);
  }

  seal(value: unknown): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv('aes-256-gcm', this.#key, iv);
    const data = Buffer.concat([
      cipher.update(deflateRawSync(JSON.stringify(value))),
      cipher.final(),
    ]);
    return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url');
  }

  /** Null for anything this server did not make, or that was changed. */
  open(sealed: unknown): unknown {
    if (typeof sealed !== 'string') return null;
    try {
      const raw = Buffer.from(sealed, 'base64url');
      const iv = raw.subarray(0, IV_BYTES);
      const tag = raw.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
      if (tag.length !== TAG_BYTES) return null;
      const decipher = createDecipheriv('aes-256-gcm', this.#key, iv, { authTagLength: TAG_BYTES });
      decipher.setAuthTag(tag);
      // Nothing is unpacked until the tag proves the data is ours.
      const packed = Buffer.concat([
        decipher.update(raw.subarray(IV_BYTES + TAG_BYTES)),
        decipher.final(),
      ]);
      return JSON.parse(inflateRawSync(packed).toString());
    } catch {
      return null;
    }
  }
}
