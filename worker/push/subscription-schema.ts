import { z } from "zod";

/** The push services of the browsers: the Worker posts nowhere else, whatever a client sends. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /\.notify\.windows\.com$/];

const isPushEndpoint = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.port === "" && PUSH_HOSTS.some((host) => host.test(url.hostname));
  } catch {
    return false;
  }
};

const key = (length: number) => z.string().length(length).regex(/^[A-Za-z0-9_-]+$/);

export const subscriptionSchema = z.strictObject({
  deviceId: z.string().min(1).max(100),
  participantId: z.string().min(1).max(100),
  lang: z.enum(["it", "en"]),
  endpoint: z.string().max(1000).refine(isPushEndpoint),
  p256dh: key(87),
  auth: key(22),
});

export type Subscription = z.infer<typeof subscriptionSchema>;
