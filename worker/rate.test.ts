import { afterEach, describe, expect, it, vi } from "vitest";
import { api, bearer, newTrip } from "./testing/api.ts";

const ask = (token: string, query = "?from=CZK&to=EUR&date=2026-06-14") => api("GET", "/api/rate", { auth: bearer(token), query });
const source = (body: unknown) => vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json(body));

afterEach(() => vi.restoreAllMocks());

describe("exchange rates", () => {
  it("answer the reference rate of the day, sending the source only currencies and date", async () => {
    const { token } = await newTrip();
    const fetched = source([{ date: "2026-06-14", base: "CZK", quote: "EUR", rate: 0.041364 }]);
    expect((await ask(token)).body).toMatchObject({ rate: 0.041364, date: "2026-06-14" });
    expect(fetched.mock.calls[0]![0]).toBe("https://api.frankfurter.dev/v2/rates?base=CZK&quotes=EUR&date=2026-06-14");
  });

  it("need a trip link", async () => {
    expect((await api("GET", "/api/rate", { query: "?from=CZK&to=EUR&date=2026-06-14" })).status).toBe(401);
  });

  it("refuse anything but currency codes and a date", async () => {
    const { token } = await newTrip();
    expect((await ask(token, "?from=CZK&to=EUR%26x=1&date=2026-06-14")).status).toBe(400);
  });

  it("say when there is no rate", async () => {
    const { token } = await newTrip();
    source([]);
    expect((await ask(token)).status).toBe(404);
  });
});
