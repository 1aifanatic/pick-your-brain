/**
 * Minimal iCalendar (.ics) builder for scheduled rooms.
 *
 * The host link is the only credential a room has, and a room scheduled days out
 * is exactly when a host loses it. Dropping the link into the host's own calendar
 * entry puts it in the one place they are guaranteed to open at the right moment,
 * on whatever machine they end up presenting from.
 *
 * The event is written as a personal entry with no ATTENDEE lines: the host link
 * lives in the description, so this file is not meant to be forwarded.
 */

export interface RoomIcsInput {
  code: string;
  title: string;
  scheduledFor: string; // ISO datetime
  hostUrl: string;
  joinUrl: string;
  screenUrl: string;
  durationMinutes?: number;
}

/** RFC 5545 text escaping: backslash, semicolon, comma and newline. */
function escapeText(v: string): string {
  return v
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** RFC 5545 folds content lines at 75 octets; continuations start with a space.
 *  Room titles and URLs here are effectively ASCII, so length is a fine proxy. */
function fold(line: string): string {
  if (line.length <= 73) return line;
  const out: string[] = [line.slice(0, 73)];
  let rest = line.slice(73);
  while (rest.length > 72) {
    out.push(" " + rest.slice(0, 72));
    rest = rest.slice(72);
  }
  if (rest.length > 0) out.push(" " + rest);
  return out.join("\r\n");
}

/** UTC form: YYYYMMDDTHHMMSSZ */
function stamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function buildRoomIcs(input: RoomIcsInput): string {
  const start = new Date(input.scheduledFor);
  const end = new Date(
    start.getTime() + (input.durationMinutes ?? 60) * 60_000,
  );

  const description = [
    "Keep this event private. The host link below is the admin credential for this room:",
    "anyone who opens it can star, answer, reveal and archive questions.",
    "",
    `Host dashboard (only you): ${input.hostUrl}`,
    `Join link for the team: ${input.joinUrl}`,
    `Big screen: ${input.screenUrl}`,
    "",
    `Room code: ${input.code}`,
  ].join("\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Pick Your Brain//Room//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:pyb-${input.code}@pickyourbrain`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escapeText(input.title || "Pick Your Brain Q&A")}`,
    `DESCRIPTION:${escapeText(description)}`,
    `URL:${escapeText(input.hostUrl)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Your Q&A room starts in 15 minutes",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Build the .ics and hand it to the browser as a download. */
export function downloadRoomIcs(input: RoomIcsInput): void {
  const blob = new Blob([buildRoomIcs(input)], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pick-your-brain-${input.code}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
