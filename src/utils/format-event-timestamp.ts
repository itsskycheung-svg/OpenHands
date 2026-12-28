const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

const HAS_TIMEZONE_OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/i;
const FRACTIONAL_SECONDS = /\.(\d+)/;
const COMPACT_OFFSET = /([+-]\d{2})(\d{2})$/;

// WebKit only accepts exactly three fractional digits, while agent-server
// 1.72+ serialises microseconds ("2026-12-23T10:30:50.846682+00:00").
const truncateToMilliseconds = (timestamp: string): string =>
  timestamp.replace(
    FRACTIONAL_SECONDS,
    (_, digits: string) => `.${`${digits}000`.slice(0, 3)}`,
  );

// ISO 8601 allows "+0000"; the date-time string format engines parse needs it
// written as "+00:00".
const expandCompactOffset = (timestamp: string): string =>
  timestamp.replace(COMPACT_OFFSET, "$1:$2");

/**
 * Parses an event timestamp into the instant it denotes.
 *
 * Timestamps without an offset were stamped in naive local time by
 * agent-server releases before 1.72. Canvas has always read those as UTC
 * (`compatibility.minimumAgentServer` now refuses such backends), so a stray
 * legacy payload keeps that interpretation instead of being read as
 * browser-local time.
 */
export function parseEventTimestamp(timestamp?: string): Date | null {
  if (!timestamp) return null;

  const trimmed = timestamp.trim();
  if (!trimmed) return null;

  const zoned = HAS_TIMEZONE_OFFSET.test(trimmed) ? trimmed : `${trimmed}Z`;
  const date = new Date(expandCompactOffset(truncateToMilliseconds(zoned)));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatEventTimestamp(
  timestamp?: string,
  locale?: string,
): string | null {
  return (
    parseEventTimestamp(timestamp)?.toLocaleString(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }) ?? null
  );
}

export function formatRelativeEventTimestamp(
  timestamp: string | undefined,
  locale: string | undefined,
  justNowLabel: string,
  now = Date.now(),
): string | null {
  const date = parseEventTimestamp(timestamp);
  if (!date) return null;
  const elapsed = Math.max(0, now - date.getTime());
  if (elapsed < MINUTE_MS) return justNowLabel;
  if (elapsed >= WEEK_MS) {
    return date.toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
      ...(date.getFullYear() !== new Date(now).getFullYear()
        ? { year: "numeric" }
        : {}),
    });
  }

  const unit = elapsed < HOUR_MS ? "minute" : elapsed < DAY_MS ? "hour" : "day";
  const divisor =
    unit === "minute" ? MINUTE_MS : unit === "hour" ? HOUR_MS : DAY_MS;
  return new Intl.RelativeTimeFormat(locale, {
    numeric: "always",
    style: "long",
  }).format(-Math.floor(elapsed / divisor), unit);
}
