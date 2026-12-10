/**
 * Calcul calendaire en heure de Paris.
 * Un jour calendaire est représenté par une chaîne "YYYY-MM-DD".
 */
const TIME_ZONE = "Europe/Paris";

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const CALENDAR_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isCalendarDay(value: string): boolean {
  if (!CALENDAR_DAY_PATTERN.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && toIso(date) === value;
}

function toIso(utcDate: Date): string {
  return utcDate.toISOString().slice(0, 10);
}

function fromIso(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

/** Jour calendaire parisien d'un instant */
function parisDayOf(instant: Date): string {
  return dayFormatter.format(instant);
}

function parisOffsetMs(instant: Date): number {
  const parts = Object.fromEntries(
    partsFormatter.formatToParts(instant).map((p) => [p.type, p.value])
  );
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second)
  );
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** Instant correspondant à minuit, heure de Paris, du jour donné */
function parisMidnight(day: string): Date {
  const utcMidnight = fromIso(day).getTime();
  const firstGuess = utcMidnight - parisOffsetMs(new Date(utcMidnight));
  return new Date(utcMidnight - parisOffsetMs(new Date(firstGuess)));
}

function addDays(day: string, days: number): string {
  const date = fromIso(day);
  date.setUTCDate(date.getUTCDate() + days);
  return toIso(date);
}

/**
 * Instant du jour donné, à la même heure (heure de Paris) que l'instant de référence.
 * Reste borné au jour donné (les jours de changement d'heure ne durent pas 24 h).
 */
function atTimeOfDayOf(day: string, reference: Date): Date {
  const elapsed =
    reference.getTime() - parisMidnight(parisDayOf(reference)).getTime();
  const lastInstantOfDay = parisMidnight(addDays(day, 1)).getTime() - 1;
  return new Date(
    Math.min(parisMidnight(day).getTime() + elapsed, lastInstantOfDay)
  );
}

function addMonths(day: string, months: number): string {
  const date = fromIso(day);
  date.setUTCMonth(date.getUTCMonth() + months);
  return toIso(date);
}

/** Lundi de la semaine du jour donné */
function startOfWeek(day: string): string {
  const weekday = fromIso(day).getUTCDay(); // 0 = dimanche
  const daysSinceMonday = (weekday + 6) % 7;
  return addDays(day, -daysSinceMonday);
}

function startOfMonth(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Nombre de tranches (jours, semaines ou mois) couvertes par [from, to], calculé sans les générer */
function countBuckets(
  from: string,
  to: string,
  granularity: "day" | "week" | "month"
): number {
  switch (granularity) {
    case "day":
      return (fromIso(to).getTime() - fromIso(from).getTime()) / DAY_MS + 1;
    case "week":
      return (
        (fromIso(startOfWeek(to)).getTime() -
          fromIso(startOfWeek(from)).getTime()) /
          (7 * DAY_MS) +
        1
      );
    case "month": {
      const [fromYear, fromMonth] = from.split("-").map(Number);
      const [toYear, toMonth] = to.split("-").map(Number);
      return (toYear - fromYear) * 12 + (toMonth - fromMonth) + 1;
    }
  }
}

export default {
  countBuckets,
  isCalendarDay,
  parisDayOf,
  parisMidnight,
  atTimeOfDayOf,
  addDays,
  addMonths,
  startOfWeek,
  startOfMonth,
};
