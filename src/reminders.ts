export type NotificationSettings = {
  version: 1;
  enabled: boolean;
  days: number[];
  time: string;
  followUp: boolean;
  weeklyReview: boolean;
  monthlyReview: boolean;
  retentionReview: boolean;
  quietStart: string;
  quietEnd: string;
  lastNotifiedDate: string;
  lastFollowUpDate: string;
  lastWeeklyDate: string;
  lastMonthlyDate: string;
  timezone: string;
};

export const notificationDefaults: NotificationSettings = {
  version: 1,
  enabled: false,
  days: [1, 2, 3, 4, 5, 6, 0],
  time: "18:00",
  followUp: false,
  weeklyReview: true,
  monthlyReview: true,
  retentionReview: true,
  quietStart: "21:00",
  quietEnd: "08:00",
  lastNotifiedDate: "",
  lastFollowUpDate: "",
  lastWeeklyDate: "",
  lastMonthlyDate: "",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
};

export const minutesOfDay = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return Math.max(0, Math.min(1439, hours * 60 + minutes));
};

export function inQuietHours(time: string, start: string, end: string) {
  const value = minutesOfDay(time),
    from = minutesOfDay(start),
    to = minutesOfDay(end);
  if (from === to) return false;
  return from < to ? value >= from && value < to : value >= from || value < to;
}

export function nextReminder(
  settings: NotificationSettings,
  from = new Date(),
) {
  if (!settings.enabled || !settings.days.length) return null;
  const targetMinutes = minutesOfDay(settings.time);
  for (let offset = 0; offset <= 7; offset += 1) {
    const candidate = new Date(from);
    candidate.setDate(from.getDate() + offset);
    candidate.setHours(
      Math.floor(targetMinutes / 60),
      targetMinutes % 60,
      0,
      0,
    );
    if (candidate <= from || !settings.days.includes(candidate.getDay()))
      continue;
    if (inQuietHours(settings.time, settings.quietStart, settings.quietEnd)) {
      const quietEnd = minutesOfDay(settings.quietEnd);
      candidate.setHours(Math.floor(quietEnd / 60), quietEnd % 60, 0, 0);
      if (candidate <= from) candidate.setDate(candidate.getDate() + 1);
    }
    return candidate;
  }
  return null;
}

export const localDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function reminderDue(settings: NotificationSettings, now = new Date()) {
  if (!settings.enabled || !settings.days.includes(now.getDay())) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  return (
    current >= minutesOfDay(settings.time) &&
    !inQuietHours(
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
      settings.quietStart,
      settings.quietEnd,
    ) &&
    settings.lastNotifiedDate !== localDateKey(now)
  );
}

const currentTime = (now: Date) =>
  `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
export function followUpDue(settings: NotificationSettings, now = new Date()) {
  const today = localDateKey(now),
    current = now.getHours() * 60 + now.getMinutes();
  return (
    settings.enabled &&
    settings.followUp &&
    settings.lastNotifiedDate === today &&
    settings.lastFollowUpDate !== today &&
    current >= minutesOfDay(settings.time) + 120 &&
    !inQuietHours(currentTime(now), settings.quietStart, settings.quietEnd)
  );
}
export function weeklyReviewDue(
  settings: NotificationSettings,
  now = new Date(),
) {
  const today = localDateKey(now),
    current = now.getHours() * 60 + now.getMinutes();
  return (
    settings.enabled &&
    settings.weeklyReview &&
    now.getDay() === 0 &&
    settings.lastWeeklyDate !== today &&
    current >= minutesOfDay(settings.time) &&
    !inQuietHours(currentTime(now), settings.quietStart, settings.quietEnd)
  );
}

export function monthlyReviewDue(
  settings: NotificationSettings,
  now = new Date(),
) {
  const month = localDateKey(now).slice(0, 7),
    current = now.getHours() * 60 + now.getMinutes();
  return (
    settings.enabled &&
    settings.monthlyReview &&
    now.getDate() === 1 &&
    !settings.lastMonthlyDate.startsWith(month) &&
    current >= minutesOfDay(settings.time) &&
    !inQuietHours(currentTime(now), settings.quietStart, settings.quietEnd)
  );
}

export const notificationSupport = () => typeof Notification !== "undefined";
export const permissionLabel = () =>
  !notificationSupport() ? "unsupported" : Notification.permission;
