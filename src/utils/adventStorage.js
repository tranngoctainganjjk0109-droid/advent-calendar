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

export function loadOpenedDays(maxDay = Infinity) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("tet-quest-57-opened");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [
      ...new Set(
        parsed
          .map(Number)
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= maxDay)
      ),
    ].sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function saveOpenedDays(days, maxDay = Infinity) {
  const uniqueSorted = [
    ...new Set(
      days
        .map(Number)
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= maxDay)
    ),
  ].sort((a, b) => a - b);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(uniqueSorted));
  return uniqueSorted;
}

export function loadOpenedDates() {
  try {
    const raw = localStorage.getItem(OPENED_DATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.map((d) => normalizeDate(d)).filter(Boolean))];
  } catch {
    return [];
  }
}

export function saveOpenedDates(dates) {
  const unique = [...new Set(dates.map((d) => normalizeDate(d)).filter(Boolean))];
  localStorage.setItem(OPENED_DATES_KEY, JSON.stringify(unique));
  return unique;
}

export function getTileStatus(tile, openedSet, todayVN = getTodayVN()) {
  const dayNum = Number(tile.day);
  if (openedSet.has(dayNum)) return "opened";

  const tileDate = normalizeDate(tile.date);
  const today = normalizeDate(todayVN);
  if (tileDate && today && tileDate <= today) return "available";

  return "locked";
}