import { describe, expect, it } from "vitest";
import { notificationSupport } from "./support";

describe("can this browser be told", () => {
  it("asks an iPhone to install first", () => {
    expect(notificationSupport({ hasApis: false, ios: true, standalone: false })).toBe("needs_install");
    expect(notificationSupport({ hasApis: true, ios: true, standalone: true })).toBe("ready");
  });

  it("works in a plain browser elsewhere, when it has push at all", () => {
    expect(notificationSupport({ hasApis: true, ios: false, standalone: false })).toBe("ready");
    expect(notificationSupport({ hasApis: false, ios: false, standalone: false })).toBe("unsupported");
  });
});
