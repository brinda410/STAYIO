const test = require("node:test");
const assert = require("node:assert/strict");

const { calculateMatch, validNumber } = require("../../utils/smartMatch.js");

const listing = {
    location: "Goa",
    country: "India",
    category: "Beach",
    propertyType: "Villa",
    price: 4500,
    featured: false
};

const prefs = (overrides = {}) => ({
    location: "",
    category: "",
    propertyType: "",
    budget: null,
    ...overrides
});

test("a perfect match scores 100", () => {
    const { score, reasons } = calculateMatch(
        { ...listing, featured: true },
        prefs({
            location: "goa",
            category: "Beach",
            propertyType: "Villa",
            budget: 5000
        })
    );

    assert.equal(score, 100);
    assert.ok(reasons.includes("Matches your destination"));
});

test("exact destination beats a partial match", () => {
    const exact = calculateMatch(listing, prefs({ location: "Goa" }));
    const partial = calculateMatch(listing, prefs({ location: "go" }));

    assert.equal(exact.score, 35);
    assert.equal(partial.score, 25);
});

test("matching on country counts as a destination match", () => {
    assert.equal(calculateMatch(listing, prefs({ location: "india" })).score, 35);
});

test("budget score rewards prices close to the budget", () => {
    // 10% under budget -> 20 pts, 60% under -> 10 pts.
    assert.equal(calculateMatch({ ...listing, price: 4500 }, prefs({ budget: 5000 })).score, 20);
    assert.equal(calculateMatch({ ...listing, price: 2000 }, prefs({ budget: 5000 })).score, 10);
});

test("slightly over budget gets partial credit, far over gets none", () => {
    assert.equal(calculateMatch({ ...listing, price: 5400 }, prefs({ budget: 5000 })).score, 5);
    assert.equal(calculateMatch({ ...listing, price: 9000 }, prefs({ budget: 5000 })).score, 0);
});

test("no preferences means no score", () => {
    assert.equal(calculateMatch(listing, prefs()).score, 0);
});

test("score is capped at 100", () => {
    const { score } = calculateMatch(
        { ...listing, featured: true, price: 5000 },
        prefs({ location: "Goa", category: "Beach", propertyType: "Villa", budget: 5000 })
    );

    assert.ok(score <= 100);
});

test("validNumber rejects negatives, blanks and junk", () => {
    assert.equal(validNumber("2500"), 2500);
    assert.equal(validNumber(""), null);
    assert.equal(validNumber(undefined), null);
    assert.equal(validNumber("-5"), null);
    assert.equal(validNumber("abc"), null);
});
