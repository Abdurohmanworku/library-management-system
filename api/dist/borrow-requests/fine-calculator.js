"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateFine = calculateFine;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
function startOfUtcDay(date) {
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}
function calculateFine(dueDate, returnDate, ratePerDay) {
    if (Number.isNaN(dueDate.getTime()) || Number.isNaN(returnDate.getTime())) {
        throw new RangeError('dueDate and returnDate must be valid dates');
    }
    if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
        throw new RangeError('ratePerDay must be a non-negative number');
    }
    const daysLate = Math.round((startOfUtcDay(returnDate) - startOfUtcDay(dueDate)) / MS_PER_DAY);
    if (daysLate <= 0)
        return 0;
    return Math.round(daysLate * ratePerDay * 100) / 100;
}
//# sourceMappingURL=fine-calculator.js.map