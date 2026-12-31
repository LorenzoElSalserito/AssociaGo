// Dates as the calendar on the wall has them. toISOString() answers in UTC: in Italy it moves an hour back by one or
// two, and the first hours of the night to the day before.
const two = (number) => String(number).padStart(2, '0');

/** "2026-12-30" */
export const localDay = (date = new Date()) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

/** "2026-12-30T18:05:09", the form the server keeps, without a time zone. */
export const localDateTime = (date = new Date()) => `${localDay(date)}T${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`;
