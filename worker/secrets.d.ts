// Worker secrets are not in wrangler.jsonc, so `wrangler types` cannot see them (SPEC.md §11.5).
// Declared on both Env interfaces that `wrangler types` generates.
declare namespace Cloudflare {
  interface Env {
    /** JSON of `{ label, hash }`: the creator codes' SHA-256 hashes, written by scripts/creator-codes.ts. */
    CREATOR_CODES: string;
    /** Web Push signing keys (scripts/vapid-keys.ts). Optional: without them notifications are off. */
    VAPID_PUBLIC_KEY?: string;
    VAPID_PRIVATE_KEY?: string;
  }
}
interface Env {
  CREATOR_CODES: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
}
