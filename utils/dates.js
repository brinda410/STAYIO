// Date helpers for reservations. All dates are stored as UTC midnight
// so that night counts and overlap checks are timezone independent.

const parseDate = (value) => {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return null;
    }

    const [year, month, day] = value.split("-").map(Number);

    const date = new Date(Date.UTC(year, month - 1, day));

    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }

    return date;
};

const getToday = () => {
    const now = new Date();

    return new Date(Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    ));
};

const getNights = (checkIn, checkOut) => {
    return Math.round(
        (checkOut - checkIn) / (1000 * 60 * 60 * 24)
    );
};

// Two stays overlap when each one starts before the other ends.
// Checkout day == next check-in day is allowed (same-day turnover).
const rangesOverlap = (startA, endA, startB, endB) =>
    startA < endB && endA > startB;

module.exports = {
    parseDate,
    getToday,
    getNights,
    rangesOverlap
};
