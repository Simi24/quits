/**
 * Makes the Web Push signing keys and stores them as Worker secrets, once (SPEC.md §3.21). The private key
 * is never printed or written to disk. Run again only to rotate: every device then has to tap "Avvisami" anew.
 */
import { spawnSync } from "node:child_process";

const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"])) as CryptoKeyPair;
const { d } = await crypto.subtle.exportKey("jwk", pair.privateKey);
const publicKey = Buffer.from(await crypto.subtle.exportKey("raw", pair.publicKey)).toString("base64url");

const secrets = JSON.stringify({ VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: d });
const upload = spawnSync("npx", ["wrangler", "secret", "bulk"], { input: secrets, stdio: ["pipe", "inherit", "inherit"] });
process.exit(upload.status ?? 1);
