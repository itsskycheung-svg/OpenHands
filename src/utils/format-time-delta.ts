import { parseEventTimestamp } from "#/utils/format-event-timestamp";

/**
 * Parses a date string as UTC if it doesn't have a timezone indicator.
 * This fixes the issue where ISO strings without timezone info are interpreted as local time.
 * Shares the event-timestamp parser, so offsets and sub-millisecond
 * precision ("2026-12-23T10:30:50.846682+00:00") are handled everywhere.
 * @param dateString ISO 8601 date string
 * @returns Date object parsed as UTC
 *
 * @example
 * parseDateAsUTC("2025-12-01T11:53:37.273886"); // Parsed as UTC
 * parseDateAsUTC("2025-12-01T11:53:37.273886Z"); // Already has timezone, parsed correctly
 * parseDateAsUTC("2025-12-01T11:53:37+00:00"); // Already has timezone, parsed correctly
 */
export const parseDateAsUTC = (dateString: string): Date =>
  parseEventTimestamp(dateString) ?? new Date(NaN);

/**
 * Formats a date into a compact string representing the time delta between the given date and the current date.
 * @param date The date to format (Date object or ISO 8601 string)
 * @returns A compact string representing the time delta between the given date and the current date
 *
 * @example
 * // now is 2024-01-01T00:00:00Z
 * formatTimeDelta(new Date("2023-12-31T23:59:59Z")); // "1s"
 * formatTimeDelta("2023-12-31T23:59:59Z"); // "1s"
 * formatTimeDelta("2025-12-01T11:53:37.273886"); // Parsed as UTC automatically
 */
export const formatTimeDelta = (date: Date | string) => {
  // Parse string dates as UTC if needed, or use Date object directly
  const dateObj = typeof date === "string" ? parseDateAsUTC(date) : date;
  const now = new Date();
  const delta = now.getTime() - dateObj.getTime();

  const seconds = Math.floor(delta / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(months / 12);

  if (seconds < 60) return `${seconds}s`;
  if (minutes < 60) return `${minutes}m`;
  if (hours < 24) return `${hours}h`;
  if (days < 30) return `${days}d`;
  if (months < 12) return `${months}mo`;
  return `${years}y`;
};
