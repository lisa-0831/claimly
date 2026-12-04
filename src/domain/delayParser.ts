import { formatMinutes } from "./dates";

const MAX_DELAY_MINUTES = 14 * 24 * 60;

export type DelayParseResult =
  | { ok: true; minutes: number; text: string }
  | { ok: false; reason: "empty" | "ambiguous" | "invalid" | "too_large" };

export function parseDelay(input: string): DelayParseResult {
  const text = input.trim().replace(/\s+/g, " ");
  if (!text) return { ok: false, reason: "empty" };
  if (
    /[:~]|\b(about|approx(?:imate(?:ly)?)?|roughly|around|nearly|almost)\b/i.test(
      text,
    ) ||
    /\b(sec|secs|second|seconds)\b/i.test(text)
  ) {
    return { ok: false, reason: "ambiguous" };
  }

  const decimalHours = /^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)$/i.exec(text);
  if (decimalHours) {
    const minutes = Number(decimalHours[1]) * 60;
    if (!Number.isFinite(minutes) || minutes < 0) return { ok: false, reason: "invalid" };
    if (Math.abs(minutes - Math.round(minutes)) > 1e-6) {
      return { ok: false, reason: "ambiguous" };
    }
    return finish(Math.round(minutes));
  }

  if (/\d+\.\d+/.test(text)) return { ok: false, reason: "ambiguous" };

  const parts =
    /^(?:(\d+)\s*(?:h|hr|hrs|hour|hours))?(?:\s*(\d+)\s*(?:m|min|mins|minute|minutes))?$/i.exec(
      text,
    );
  if (!parts || (parts[1] === undefined && parts[2] === undefined)) {
    return { ok: false, reason: "ambiguous" };
  }
  const hours = parts[1] === undefined ? 0 : Number(parts[1]);
  const mins = parts[2] === undefined ? 0 : Number(parts[2]);
  if (!Number.isInteger(hours) || !Number.isInteger(mins) || hours < 0 || mins < 0) {
    return { ok: false, reason: "invalid" };
  }
  return finish(hours * 60 + mins);
}

function finish(minutes: number): DelayParseResult {
  if (!Number.isFinite(minutes) || minutes < 0) return { ok: false, reason: "invalid" };
  if (minutes > MAX_DELAY_MINUTES) return { ok: false, reason: "too_large" };
  return { ok: true, minutes, text: formatMinutes(minutes) };
}

export type ArrivalDelayResult =
  | { ok: true; minutes: number; text: string }
  | {
      ok: false;
      reason: "incomplete" | "invalid" | "negative" | "too_large";
    };

export function calculateArrivalDelay(
  scheduled: string,
  actual: string,
): ArrivalDelayResult {
  if (!scheduled.trim() || !actual.trim()) return { ok: false, reason: "incomplete" };
  const scheduledDate = parseLocalDateTime(scheduled);
  const actualDate = parseLocalDateTime(actual);
  if (!scheduledDate || !actualDate) return { ok: false, reason: "invalid" };
  const minutes = Math.round((actualDate.getTime() - scheduledDate.getTime()) / 60000);
  if (minutes < 0) return { ok: false, reason: "negative" };
  if (minutes > MAX_DELAY_MINUTES) return { ok: false, reason: "too_large" };
  return { ok: true, minutes, text: formatMinutes(minutes) };
}

function parseLocalDateTime(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (hour > 23 || minute > 59) return null;
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null;
  }
  return date;
}

export function delayFieldMessage(
  reason: "empty" | "ambiguous" | "invalid" | "too_large" | "incomplete" | "negative",
): string {
  switch (reason) {
    case "empty":
      return "Enter the arrival delay, or mark it as unknown.";
    case "incomplete":
      return "Enter both the scheduled arrival and the actual arrival.";
    case "ambiguous":
      return "This is ambiguous. Use a duration such as 4h 30m or 270 minutes, or enter both arrival times.";
    case "invalid":
      return "This value could not be read. Check the date and time.";
    case "negative":
      return "Actual arrival is earlier than scheduled arrival. If the flight arrived after midnight, put the next calendar day on the actual arrival.";
    case "too_large":
      return "This delay is longer than 14 days. Check the value before it is used.";
  }
}
