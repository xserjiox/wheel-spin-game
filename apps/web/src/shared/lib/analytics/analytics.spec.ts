// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  analyticsCampaignQuery,
  analyticsPageTitle,
  normalizeAnalyticsPath,
} from "./analytics";

type TestAnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  "ga-disable-G-TEST123"?: boolean;
};

function testAnalyticsWindow(): TestAnalyticsWindow {
  return window as unknown as TestAnalyticsWindow;
}

describe("analytics privacy normalization", () => {
  it("removes room identifiers and query strings from page paths", () => {
    expect(normalizeAnalyticsPath("/r/SecretRoom123")).toBe("/r/:room");
    expect(normalizeAnalyticsPath("/r/SecretRoom123/?invite=yes")).toBe("/r/:room");
    expect(normalizeAnalyticsPath("/privacy?from=footer")).toBe("/privacy");
  });

  it("uses generic titles that cannot contain room data", () => {
    expect(analyticsPageTitle("/r/SecretRoom123")).toBe("Shared room");
    expect(analyticsPageTitle("/cookies")).toBe("Cookie Policy");
    expect(analyticsPageTitle("/es/")).toBe("Home");
    expect(analyticsPageTitle("/zh-hant/")).toBe("Home");
    expect(analyticsPageTitle("/vi/")).toBe("Home");
    expect(analyticsPageTitle("/ms/")).toBe("Home");
    expect(analyticsPageTitle("/unknown")).toBe("Page");
  });

  it("keeps only campaign tags from query strings", () => {
    expect(
      analyticsCampaignQuery(
        "?utm_source=alternativeto&invite=SecretRoom123&utm_medium=referral&name=Alex",
      ),
    ).toBe("?utm_source=alternativeto&utm_medium=referral");
    expect(analyticsCampaignQuery("?utm_campaign=" + "x".repeat(150))).toBe(
      `?utm_campaign=${"x".repeat(100)}`,
    );
    expect(analyticsCampaignQuery("?utm_source=%20%20")).toBe("");
    expect(analyticsCampaignQuery("")).toBe("");
  });
});

describe("analytics consent application", () => {
  afterEach(() => {
    const testWindow = testAnalyticsWindow();
    vi.unstubAllEnvs();
    document.getElementById("gatherwheel-google-analytics")?.remove();
    delete testWindow.dataLayer;
    delete testWindow.gtag;
    delete testWindow["ga-disable-G-TEST123"];
  });

  it("loads the tag only after consent and disables it after withdrawal", async () => {
    vi.stubEnv("VITE_GA_MEASUREMENT_ID", "G-TEST123");
    vi.resetModules();
    const { applyAnalyticsConsent } = await import("./analytics");

    applyAnalyticsConsent(false);
    expect(document.getElementById("gatherwheel-google-analytics")).toBeNull();
    expect(testAnalyticsWindow()["ga-disable-G-TEST123"]).toBe(true);

    applyAnalyticsConsent(true);
    expect(
      document.getElementById("gatherwheel-google-analytics")?.getAttribute("src"),
    ).toBe("https://www.googletagmanager.com/gtag/js?id=G-TEST123");
    expect(testAnalyticsWindow()["ga-disable-G-TEST123"]).toBeUndefined();
    expect(testAnalyticsWindow().gtag).toBeTypeOf("function");

    applyAnalyticsConsent(false);
    expect(testAnalyticsWindow()["ga-disable-G-TEST123"]).toBe(true);
  });

  it("does not let page tracking enable analytics without consent", async () => {
    vi.stubEnv("VITE_GA_MEASUREMENT_ID", "G-TEST123");
    vi.resetModules();
    const { trackAnalyticsPageView } = await import("./analytics");

    trackAnalyticsPageView("/privacy");

    expect(document.getElementById("gatherwheel-google-analytics")).toBeNull();
    expect(testAnalyticsWindow().dataLayer).toBeUndefined();
  });

  it("queues Google tag commands in the official arguments format", async () => {
    vi.stubEnv("VITE_GA_MEASUREMENT_ID", "G-TEST123");
    vi.resetModules();
    const { applyAnalyticsConsent, trackAnalyticsEvent, trackAnalyticsPageView } =
      await import("./analytics");

    applyAnalyticsConsent(true);
    trackAnalyticsPageView("/privacy");
    trackAnalyticsEvent("share_room", { role: "host", method: "copy_link" });
    trackAnalyticsEvent("room_join_failed", {
      entry_type: "shared_link",
      has_password: true,
      reason: "unauthorized",
    });
    trackAnalyticsEvent("template_save");
    trackAnalyticsEvent("feature_interest", {
      feature: "split_teams",
      placement: "survey",
    });

    const commands = (testAnalyticsWindow().dataLayer ?? []).map((command) =>
      Array.from(command as ArrayLike<unknown>),
    );

    expect(commands).toContainEqual([
      "config",
      "G-TEST123",
      expect.not.objectContaining({ cookie_domain: expect.anything() }),
    ]);
    expect(commands).toContainEqual([
      "event",
      "page_view",
      expect.objectContaining({
        page_path: "/privacy",
        send_to: "G-TEST123",
      }),
    ]);
    expect(commands).toContainEqual([
      "event",
      "share_room",
      { role: "host", method: "copy_link", send_to: "G-TEST123" },
    ]);
    expect(commands).toContainEqual([
      "event",
      "room_join_failed",
      {
        entry_type: "shared_link",
        has_password: true,
        reason: "unauthorized",
        send_to: "G-TEST123",
      },
    ]);
    expect(commands).toContainEqual([
      "event",
      "template_save",
      { send_to: "G-TEST123" },
    ]);
    expect(commands).toContainEqual([
      "event",
      "feature_interest",
      { feature: "split_teams", placement: "survey", send_to: "G-TEST123" },
    ]);
  });

  it("applies the normalized room location to every later event", async () => {
    vi.stubEnv("VITE_GA_MEASUREMENT_ID", "G-TEST123");
    vi.resetModules();
    const { applyAnalyticsConsent, trackAnalyticsEvent, trackAnalyticsPageView } =
      await import("./analytics");

    applyAnalyticsConsent(true);
    trackAnalyticsPageView("/r/SecretRoom123", "?utm_source=telegram&invite=yes");
    trackAnalyticsEvent("room_create", { has_password: false, origin: "guest_cta" });

    const commands = (testAnalyticsWindow().dataLayer ?? []).map((command) =>
      Array.from(command as ArrayLike<unknown>),
    );
    const roomLocation = `${window.location.origin}/r/:room?utm_source=telegram`;

    expect(commands).toContainEqual([
      "set",
      expect.objectContaining({
        page_location: roomLocation,
        page_title: "Shared room",
      }),
    ]);
    expect(commands).toContainEqual([
      "event",
      "page_view",
      expect.objectContaining({ page_location: roomLocation, page_path: "/r/:room" }),
    ]);
    expect(commands).toContainEqual([
      "event",
      "room_create",
      { has_password: false, origin: "guest_cta", send_to: "G-TEST123" },
    ]);
    expect(JSON.stringify(commands)).not.toContain("SecretRoom123");
  });

  it("only accepts the fixed feature and source values", () => {
    // Compile-time guard: free text must never reach feature_interest.
    const check = (track: typeof import("./analytics").trackAnalyticsEvent) => {
      // @ts-expect-error unknown feature names are rejected
      track("feature_interest", { feature: "dark mode", placement: "survey" });
      // @ts-expect-error unknown sources are rejected
      track("feature_interest", { feature: "pro", placement: "email" });
      // @ts-expect-error room_create needs the room origin
      track("room_create", { has_password: true });
      // @ts-expect-error origins are a fixed list
      track("room_create", { has_password: true, origin: "facebook" });
      // @ts-expect-error share methods are a fixed list
      track("share_room", { role: "host", method: "telegram" });
      // @ts-expect-error the customize step reports a fixed quick set
      track("customize_step", { action: "apply", quick_set: "Pizza, Sushi" });
    };
    expect(check).toBeTypeOf("function");
  });
});
