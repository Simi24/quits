const encoder = new TextEncoder();
const RECORD_SIZE = 4096;

const concat = (...parts: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

const hkdf = async (salt: Uint8Array<ArrayBuffer>, ikm: ArrayBuffer | Uint8Array, info: Uint8Array, length: number) => {
  const key = await crypto.subtle.importKey("raw", ikm as BufferSource, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info: info as BufferSource }, key, length * 8));
};

/** The sender's one-off key pair and salt. Passed in only by the test that replays the standard's example. */
export type Ephemeral = { keys: CryptoKeyPair; salt: Uint8Array<ArrayBuffer> };

const freshEphemeral = async (): Promise<Ephemeral> => ({
  keys: (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"])) as CryptoKeyPair,
  salt: crypto.getRandomValues(new Uint8Array(16)),
});

/** Encrypts a push message for one browser (RFC 8291, `aes128gcm` of RFC 8188, a single record). */
export async function encryptPush(
  plaintext: Uint8Array,
  subscriber: { p256dh: Uint8Array<ArrayBuffer>; auth: Uint8Array<ArrayBuffer> },
  ephemeral?: Ephemeral,
): Promise<Uint8Array<ArrayBuffer>> {
  const { keys, salt } = ephemeral ?? (await freshEphemeral());
  const serverPublic = new Uint8Array((await crypto.subtle.exportKey("raw", keys.publicKey)) as ArrayBuffer);
  const subscriberKey = await crypto.subtle.importKey("raw", subscriber.p256dh, { name: "ECDH", namedCurve: "P-256" }, false, []);
  // The Workers types call the field `$public`; the runtime and the standard call it `public`.
  const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: subscriberKey } as unknown as SubtleCryptoDeriveKeyAlgorithm, keys.privateKey, 256);

  const ikm = await hkdf(subscriber.auth, shared, concat(encoder.encode("WebPush: info\0"), subscriber.p256dh, serverPublic), 32);
  const cek = await hkdf(salt, ikm, encoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, encoder.encode("Content-Encoding: nonce\0"), 12);

  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  // 0x02 marks the last (and only) record.
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, concat(plaintext, new Uint8Array([2])));

  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, RECORD_SIZE);
  return concat(salt, size, new Uint8Array([serverPublic.length]), serverPublic, new Uint8Array(ciphertext));
}

