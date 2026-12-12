import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  const due = new Date('2026-12-10T10:00:00Z');
  const rate = 0.5;

  it('charges nothing when returned before the due date', () => {
    expect(calculateFine(due, new Date('2026-12-08T09:00:00Z'), rate)).toBe(0);
  });

  it('charges nothing when returned on the due date, even later in the day', () => {
    expect(calculateFine(due, new Date('2026-12-10T23:59:00Z'), rate)).toBe(0);
  });

  it('charges per full day when returned late', () => {
    // 3 days late x 0.50 = 1.50
    expect(calculateFine(due, new Date('2026-12-13T08:00:00Z'), rate)).toBe(1.5);
  });

  it('charges one day as soon as the next calendar day starts', () => {
    expect(calculateFine(due, new Date('2026-12-11T00:01:00Z'), rate)).toBe(0.5);
  });

  it('rounds money to 2 decimals', () => {
    // 3 days x 0.333 = 0.999 -> 1.00
    expect(calculateFine(due, new Date('2026-12-13T00:00:00Z'), 0.333)).toBe(1);
  });

  it('returns 0 when the rate is 0', () => {
    expect(calculateFine(due, new Date('2027-01-10T00:00:00Z'), 0)).toBe(0);
  });

  it('rejects invalid input', () => {
    expect(() => calculateFine(due, new Date('nope'), rate)).toThrow(RangeError);
    expect(() => calculateFine(due, new Date(), -1)).toThrow(RangeError);
  });
});