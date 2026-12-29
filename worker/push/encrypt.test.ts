import { describe, expect, it } from "vitest";
import { fromBase64Url, toBase64Url } from "./base64url.ts";
import { encryptPush } from "./encrypt.ts";

// The worked example of RFC 8291, section 5 and appendix A.
const AS_PUBLIC = "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
const AS_PRIVATE = "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw";
const UA_PUBLIC = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
const AUTH = "BTBZMqHH6r4Tts7J_aSIgg";
const SALT = "DGv6ra1nlYgDCS1FRnbzlw";
const PLAINTEXT = "When I grow up, I want to be a watermelon";
const MESSAGE =
  "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";

const serverKeys = async (): Promise<CryptoKeyPair> => {
  const point = fromBase64Url(AS_PUBLIC);
  const jwk = { kty: "EC", crv: "P-256", x: toBase64Url(point.slice(1, 33)), y: toBase64Url(point.slice(33)) };
  const algorithm = { name: "ECDH", namedCurve: "P-256" };
  return {
    publicKey: await crypto.subtle.importKey("raw", point, algorithm, true, []),
    privateKey: await crypto.subtle.importKey("jwk", { ...jwk, d: AS_PRIVATE }, algorithm, false, ["deriveBits"]),
  };
};

describe("push encryption", () => {
  it("reproduces the standard's example byte for byte", async () => {
    const out = await encryptPush(
      new TextEncoder().encode(PLAINTEXT),
      { p256dh: fromBase64Url(UA_PUBLIC), auth: fromBase64Url(AUTH) },
      { keys: await serverKeys(), salt: fromBase64Url(SALT) },
    );
    expect(toBase64Url(out)).toBe(MESSAGE);
  });
});
