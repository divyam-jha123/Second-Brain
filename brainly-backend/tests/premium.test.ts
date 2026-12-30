import { describe, expect, it } from "vitest";
import { isPremium, type SubscriptionStatus } from "../src/models/subscription.js";

const at = (iso: string) => new Date(iso);
const now = at("2026-06-15T12:00:00.000Z");

const sub = (
  status: SubscriptionStatus,
  extra: { currentPeriodEnd?: Date | null; pastDueEndsAt?: Date | null } = {},
) => ({
  status,
  currentPeriodEnd: extra.currentPeriodEnd ?? null,
  pastDueEndsAt: extra.pastDueEndsAt ?? null,
});

describe("isPremium", () => {
  it("is free when there is no subscription", () => {
    expect(isPremium(null, now)).toBe(false);
  });

  it("is premium only for active, a grace past_due, and a cancelled period that is still paid", () => {
    expect(isPremium(sub("pending"), now)).toBe(false);
    expect(isPremium(sub("active"), now)).toBe(true);
    expect(isPremium(sub("on_hold"), now)).toBe(false);
    expect(isPremium(sub("paused"), now)).toBe(false);
    expect(isPremium(sub("failed"), now)).toBe(false);
    expect(isPremium(sub("expired"), now)).toBe(false);

    expect(
      isPremium(sub("past_due", { pastDueEndsAt: at("2026-06-20T00:00:00.000Z") }), now),
    ).toBe(true);
    expect(
      isPremium(sub("past_due", { pastDueEndsAt: at("2026-06-01T00:00:00.000Z") }), now),
    ).toBe(false);
    expect(isPremium(sub("past_due"), now)).toBe(false);

    expect(
      isPremium(
        sub("cancelled", { currentPeriodEnd: at("2026-07-01T00:00:00.000Z") }),
        now,
      ),
    ).toBe(true);
    expect(
      isPremium(
        sub("cancelled", { currentPeriodEnd: at("2026-06-01T00:00:00.000Z") }),
        now,
      ),
    ).toBe(false);
    expect(isPremium(sub("cancelled"), now)).toBe(false);
  });

  it("keeps access for a lifetime purchase after the monthly status ends", () => {
    expect(isPremium({ ...sub("expired"), lifetime: true }, now)).toBe(true);
    expect(isPremium({ ...sub("cancelled"), lifetime: false }, now)).toBe(false);
  });

  it("keeps access while a live subscription is set to cancel at period end", () => {
    expect(isPremium(sub("active", { currentPeriodEnd: at("2026-07-01T00:00:00.000Z") }), now)).toBe(
      true,
    );
  });
});
