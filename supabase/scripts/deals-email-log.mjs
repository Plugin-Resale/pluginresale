// Keeps the promise made to the people who opted in to the good deals email: twice a month at
// most. Every real send is written to deals-email-log.json (committed, no personal data: date,
// subject, listing ids, number of recipients), and send-deals-email.mjs refuses a new --send
// less than MIN_DAYS after the last one, unless --force is given.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

export const LOG_PATH = new URL("./deals-email-log.json", import.meta.url);
export const MIN_DAYS = 14;
const DAY = 86_400_000;

// A log that cannot be read stops the script before anything is sent.
export function readLog(path = LOG_PATH) {
  if (!existsSync(path)) return [];
  const log = JSON.parse(readFileSync(path, "utf8"));
  if (!Array.isArray(log)) throw new Error("deals-email-log.json is not a list");
  for (const entry of log) {
    if (Number.isNaN(new Date(entry?.sent_at).getTime())) {
      throw new Error("deals-email-log.json has an entry without a valid sent_at");
    }
  }
  return log;
}

// Null when a send is allowed, else the reason it is refused.
export function refusal(log, now = new Date(), minDays = MIN_DAYS) {
  if (log.length === 0) return null;
  const last = new Date(Math.max(...log.map((entry) => new Date(entry.sent_at).getTime())));
  const days = (now.getTime() - last.getTime()) / DAY;
  if (days >= minDays) return null;
  const next = new Date(last.getTime() + minDays * DAY).toISOString().slice(0, 10);
  return (
    `the last good deals email went out on ${last.toISOString().slice(0, 10)}, ` +
    `${Math.max(0, Math.floor(days))} days ago. The next one can go out from ${next}.`
  );
}

// Adds the entry, or replaces the one with the same sent_at (the final count of a finished run).
export function record(entry, path = LOG_PATH) {
  const log = readLog(path);
  const at = log.findIndex((e) => e.sent_at === entry.sent_at);
  if (at === -1) log.push(entry);
  else log[at] = entry;
  writeFileSync(path, JSON.stringify(log, null, 1) + "\n");
}
