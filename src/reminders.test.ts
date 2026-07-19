import { describe, expect, it, vi } from "vitest";
import {
  inQuietHours,
  localDateKey,
  nextReminder,
  notificationDefaults,
  notificationSupport,
  reminderDue,
  followUpDue,
  weeklyReviewDue,
  monthlyReviewDue,
} from "./reminders";

describe("local reminders", () => {
  it("handles overnight and daytime quiet hours", () => {
    expect(inQuietHours("23:00", "21:00", "08:00")).toBe(true);
    expect(inQuietHours("07:30", "21:00", "08:00")).toBe(true);
    expect(inQuietHours("18:00", "21:00", "08:00")).toBe(false);
    expect(inQuietHours("13:00", "12:00", "14:00")).toBe(true);
  });
  it("creates the next enabled local occurrence", () => {
    const settings = {
      ...notificationDefaults,
      enabled: true,
      days: [1],
      time: "18:00",
    };
    const next = nextReminder(settings, new Date(2026, 6, 20, 17, 0));
    expect(next?.getDay()).toBe(1);
    expect(next?.getHours()).toBe(18);
  });
  it("moves a quiet scheduled time to quiet-hours end", () => {
    const settings = {
      ...notificationDefaults,
      enabled: true,
      days: [1],
      time: "22:00",
    };
    expect(
      nextReminder(settings, new Date(2026, 6, 20, 17, 0))?.getHours(),
    ).toBe(8);
  });
  it("fires at most once per local date and respects disable flow", () => {
    const now = new Date(2026, 6, 20, 18, 5),
      key = localDateKey(now);
    expect(reminderDue({ ...notificationDefaults, enabled: false }, now)).toBe(
      false,
    );
    expect(
      reminderDue(
        { ...notificationDefaults, enabled: true, time: "18:00" },
        now,
      ),
    ).toBe(true);
    expect(
      reminderDue(
        {
          ...notificationDefaults,
          enabled: true,
          time: "18:00",
          lastNotifiedDate: key,
        },
        now,
      ),
    ).toBe(false);
  });
  it("recalculates using the current local timezone", () => {
    const settings = {
      ...notificationDefaults,
      enabled: true,
      timezone: "Old/Zone",
    };
    const next = nextReminder(settings, new Date(2026, 6, 20, 17, 0));
    expect(next).toBeInstanceOf(Date);
  });
  it("reports unsupported notification environments", () => {
    vi.stubGlobal("Notification", undefined);
    expect(notificationSupport()).toBe(false);
  });
  it("limits follow-ups and weekly reviews to once per date", () => {
    const sunday = new Date(2026, 6, 19, 20, 30),
      today = localDateKey(sunday);
    const settings = {
      ...notificationDefaults,
      enabled: true,
      followUp: true,
      time: "18:00",
      lastNotifiedDate: today,
    };
    expect(followUpDue(settings, sunday)).toBe(true);
    expect(followUpDue({ ...settings, lastFollowUpDate: today }, sunday)).toBe(
      false,
    );
    expect(weeklyReviewDue(settings, sunday)).toBe(true);
    expect(
      weeklyReviewDue({ ...settings, lastWeeklyDate: today }, sunday),
    ).toBe(false);
  });
  it("offers one optional monthly journey reminder", () => {
    const first = new Date(2026, 7, 1, 18, 30),
      settings = {
        ...notificationDefaults,
        enabled: true,
        time: "18:00",
      };
    expect(monthlyReviewDue(settings, first)).toBe(true);
    expect(
      monthlyReviewDue({ ...settings, lastMonthlyDate: "2026-08-01" }, first),
    ).toBe(false);
    expect(monthlyReviewDue({ ...settings, monthlyReview: false }, first)).toBe(
      false,
    );
  });
});
