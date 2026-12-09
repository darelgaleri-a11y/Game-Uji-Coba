import type { ContentPackIntegrityVerifier } from "../domain/ContentPackContracts";
export class WebCryptoSha256Verifier implements ContentPackIntegrityVerifier {
  async sha256(bytes: Uint8Array): Promise<string> {
    if (!globalThis.crypto?.subtle) throw new Error("Web Crypto SHA-256 tidak tersedia.");
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", copy.buffer);
    return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("");
  }
}
