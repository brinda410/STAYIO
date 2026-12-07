// SmartMatch: weighted, rule-based scoring of a listing against a
// traveller's preferences. Pure functions so they can be unit-tested.
//
// Weights (max 100):
//   location 35 (exact) / 25 (partial), category 25, property type 20,
//   budget up to 20 (5 if at most 10% over), featured bonus 2.

const CATEGORIES = [
    "Beach",
    "Mountains",
    "Countryside",
    "Luxury",
    "City",
    "Camping",
    "Lakeside",
    "Island",
    "Other"
];

const PROPERTY_TYPES = [
    "Entire Home",
    "Apartment",
    "Villa",
    "Cottage",
    "Hotel",
    "Guesthouse",
    "Cabin",
    "Other"
];

const normalize = (value = "") =>
    String(value).trim().toLowerCase();

const validNumber = (value) => {
    if (value === undefined || value === "") return null;

    const number = Number(value);

    return Number.isFinite(number) && number >= 0
        ? number
        : null;
};

// ============================================
// SMARTMATCH RECOMMENDATION ALGORITHM
// ============================================

const calculateMatch = (listing, preferences) => {
    let score = 0;
    const reasons = [];

    // LOCATION MATCH — 35 POINTS
    if (preferences.location) {
        const destination = normalize(preferences.location);

        const listingLocation = normalize(listing.location);
        const listingCountry = normalize(listing.country);

        if (listingLocation === destination ||
            listingCountry === destination) {
            score += 35;
            reasons.push("Matches your destination");
        } else if (
            listingLocation.includes(destination) ||
            listingCountry.includes(destination)
        ) {
            score += 25;
            reasons.push("Close destination match");
        }
    }

    // CATEGORY MATCH — 25 POINTS
    if (preferences.category) {
        if (
            normalize(listing.category) ===
            normalize(preferences.category)
        ) {
            score += 25;
            reasons.push(`${listing.category} experience`);
        }
    }

    // PROPERTY TYPE MATCH — 20 POINTS
    if (preferences.propertyType) {
        if (
            normalize(listing.propertyType) ===
            normalize(preferences.propertyType)
        ) {
            score += 20;
            reasons.push(`${listing.propertyType} property`);
        }
    }

    // BUDGET MATCH — 20 POINTS
    if (preferences.budget !== null) {
        const price = Number(listing.price);

        if (Number.isFinite(price) && price >= 0) {
            if (price <= preferences.budget) {
                const difference =
                    preferences.budget - price;

                const percentage =
                    preferences.budget > 0
                        ? difference / preferences.budget
                        : 0;

                const budgetScore =
                    percentage <= 0.15 ? 20 :
                    percentage <= 0.30 ? 17 :
                    percentage <= 0.50 ? 14 :
                    10;

                score += budgetScore;
                reasons.push("Within your budget");
            } else {
                const overBudget =
                    (price - preferences.budget) /
                    Math.max(preferences.budget, 1);

                if (overBudget <= 0.10) {
                    score += 5;
                    reasons.push("Slightly above your budget");
                }
            }
        }
    }

    // SMALL FEATURED LISTING BONUS
    if (listing.featured) {
        score += 2;
        reasons.push("Featured stay");
    }

    return {
        score: Math.min(100, Math.round(score)),
        reasons
    };
};

module.exports = {
    CATEGORIES,
    PROPERTY_TYPES,
    normalize,
    validNumber,
    calculateMatch
};
