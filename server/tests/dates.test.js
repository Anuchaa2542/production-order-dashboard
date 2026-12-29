const { addDays, isValidIsoDate, todayIn } = require('../src/dates');

test('"today" follows the business time zone, not UTC', () => {
  const lateEveningUtc = new Date('2027-01-10T20:00:00Z');
  expect(todayIn('UTC', lateEveningUtc)).toBe('2027-01-10');
  expect(todayIn('Asia/Kuala_Lumpur', lateEveningUtc)).toBe('2027-01-11');
});

test('leap days are only valid in leap years', () => {
  expect(isValidIsoDate('2028-02-29')).toBe(true);
  expect(isValidIsoDate('2027-02-29')).toBe(false);
});

test('adding days crosses month and year boundaries', () => {
  expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
});
