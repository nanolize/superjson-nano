const pad = (n: number) => (n < 10 ? '0' : '') + n;
const pad3 = (n: number) => (n < 100 ? '0' : '') + pad(n);

// Both functions give what the native ones give for a valid date; the hand-written paths only
// exist because they are several times faster in V8 for a four-digit year. An invalid date is not
// handed to the native method, so it gives a string of NaNs instead of a RangeError.
export function toISOString(date: Date): string {
  const year = date.getUTCFullYear();
  if (year < 1000 || year > 9999) return date.toISOString();
  return `${year}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T${pad(
    date.getUTCHours()
  )}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}.${pad3(
    date.getUTCMilliseconds()
  )}Z`;
}

const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;

const twoDigits = (s: string, at: number) =>
  s.charCodeAt(at) * 10 + s.charCodeAt(at + 1) - 528;

export function parseISOString(value: string): Date {
  if (typeof value === 'string' && ISO.test(value)) {
    const year = twoDigits(value, 0) * 100 + twoDigits(value, 2);
    const month = twoDigits(value, 5);
    const day = twoDigits(value, 8);
    const hours = twoDigits(value, 11);
    const minutes = twoDigits(value, 14);
    const seconds = twoDigits(value, 17);
    const ms = twoDigits(value, 20) * 10 + value.charCodeAt(22) - 48;
    if (
      year > 999 &&
      month > 0 &&
      month < 13 &&
      day > 0 &&
      hours < 24 &&
      minutes < 60 &&
      seconds < 60
    ) {
      const date = new Date(
        Date.UTC(year, month - 1, day, hours, minutes, seconds, ms)
      );
      // A day past the month's end rolls over; the native parser decides those.
      if (date.getUTCDate() === day) return date;
    }
  }

  return new Date(value);
}
