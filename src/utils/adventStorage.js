export const STORAGE_KEY = "tet_quest_opened_days_v1";
export const OPENED_DATES_KEY = "tet_quest_opened_dates_v1";
export const SOUND_KEY = "tet_quest_sound_v1";

const vnDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getTodayVN(now = new Date()) {
  const parts = Object.fromEntries(vnDate.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function normalizeDate(input) {
  if (!input) return "";
  const str = String(input).trim();
  let iso = str;

  const slashMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const [, dd, mm, yyyy] = slashMatch;
    iso = `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : "";
}

// Read each copy independently. A malformed or empty value must not mask older history.
export function readValue(key, storage = "localStorage") {
  try {
    return globalThis[storage].getItem(key);
  } catch {
    return null;
  }
}

export function writeValue(key, value, storage = "localStorage") {
  try {
    const target = globalThis[storage];
    if (target.getItem(key) !== value) target.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function readList(key, storage) {
  try {
    const parsed = JSON.parse(readValue(key, storage));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function historyFor(key, legacyKey) {
  return [...readList(key), ...readList(legacyKey), ...readList(key, "sessionStorage")];
}

export function loadOpenedDays(maxDay = Infinity, current = []) {
  const values = [...current, ...historyFor(STORAGE_KEY, "tet-quest-57-opened")];
  return [...new Set(values.map(Number).filter(n =>
    Number.isInteger(n) && n >= 1 && n <= maxDay
  ))].sort((a, b) => a - b);
}

export function loadOpenedDates(current = []) {
  const values = [...current, ...historyFor(OPENED_DATES_KEY, "tet-quest-open-dates")];
  return [...new Set(values.map(normalizeDate).filter(Boolean))].sort();
}

export function persistProgress(days, dates) {
  let saved = true;
  for (const [key, values] of [[STORAGE_KEY, days], [OPENED_DATES_KEY, dates]]) {
    if (!values.length) continue;
    const json = JSON.stringify(values);
    writeValue(key, json, "sessionStorage");
    if (!writeValue(key, json)) saved = false;
  }
  return saved;
}

export function saveOpenedDays(days, maxDay = Infinity) {
  const merged = loadOpenedDays(maxDay, days);
  persistProgress(merged, []);
  return merged;
}

export function saveOpenedDates(dates) {
  const merged = loadOpenedDates(dates);
  persistProgress([], merged);
  return merged;
}

export function getTileStatus(tile, openedSet, todayVN = getTodayVN()) {
  const dayNum = Number(tile.day);
  if (openedSet.has(dayNum)) return "opened";

  const tileDate = normalizeDate(tile.date);
  const today = normalizeDate(todayVN);
  if (tileDate && today && tileDate <= today) return "available";

  return "locked";
}