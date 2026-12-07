const test = require("node:test");
const assert = require("node:assert/strict");

const {
    parseDate,
    getNights,
    rangesOverlap
} = require("../../utils/dates.js");

test("parseDate accepts YYYY-MM-DD as UTC midnight", () => {
    const date = parseDate("2027-03-15");

    assert.equal(date.toISOString(), "2027-03-15T00:00:00.000Z");
});

test("parseDate rejects impossible and malformed dates", () => {
    assert.equal(parseDate("2027-02-30"), null);
    assert.equal(parseDate("2027-13-01"), null);
    assert.equal(parseDate("15-03-2027"), null);
    assert.equal(parseDate("2027-3-5"), null);
    assert.equal(parseDate(""), null);
    assert.equal(parseDate({ $gt: "" }), null);
});

test("parseDate handles leap years", () => {
    assert.ok(parseDate("2028-02-29"));
    assert.equal(parseDate("2027-02-29"), null);
});

test("getNights counts nights between dates", () => {
    assert.equal(getNights(parseDate("2027-01-01"), parseDate("2027-01-04")), 3);
    assert.equal(getNights(parseDate("2027-12-31"), parseDate("2028-01-01")), 1);
});

test("overlapping stays are detected", () => {
    const a = [parseDate("2027-05-01"), parseDate("2027-05-05")];

    // Starts inside, ends after.
    assert.equal(rangesOverlap(...a, parseDate("2027-05-04"), parseDate("2027-05-08")), true);
    // Fully contains.
    assert.equal(rangesOverlap(...a, parseDate("2027-04-28"), parseDate("2027-05-10")), true);
});

test("back-to-back stays do not overlap (same-day turnover)", () => {
    const a = [parseDate("2027-05-01"), parseDate("2027-05-05")];

    assert.equal(rangesOverlap(...a, parseDate("2027-05-05"), parseDate("2027-05-07")), false);
    assert.equal(rangesOverlap(...a, parseDate("2027-04-28"), parseDate("2027-05-01")), false);
});
