const express = require("express");
const router = express.Router();

const Listing = require("../models/listing.js");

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

// ============================================
// SMARTMATCH PAGE
// ============================================

router.get("/", (req, res) => {
    res.render("listings/smart-match.ejs", {
        categories: CATEGORIES,
        propertyTypes: PROPERTY_TYPES,
        preferences: {},
        recommendations: null
    });
});

// ============================================
// GENERATE RECOMMENDATIONS
// ============================================

router.post("/", async (req, res, next) => {
    try {
        const location = String(
            req.body.location || ""
        ).trim().slice(0, 100);

        const category = CATEGORIES.includes(
            req.body.category
        ) ? req.body.category : "";

        const propertyType = PROPERTY_TYPES.includes(
            req.body.propertyType
        ) ? req.body.propertyType : "";

        const budget = validNumber(req.body.budget);

        const preferences = {
            location,
            category,
            propertyType,
            budget
        };

        // Fetch listings from MongoDB.
        const listings = await Listing.find({})
            .populate("reviews")
            .lean();

        // Calculate recommendation score.
        const recommendations = listings
            .map((listing) => {
                const match = calculateMatch(
                    listing,
                    preferences
                );

                return {
                    ...listing,
                    matchScore: match.score,
                    matchReasons: match.reasons
                };
            })

            // Require at least one preference match.
            .filter((listing) => listing.matchScore > 0)

            // Highest matching properties first.
            .sort((a, b) => {
                if (b.matchScore !== a.matchScore) {
                    return b.matchScore - a.matchScore;
                }

                return Number(b.featured) -
                    Number(a.featured);
            })
            .slice(0, 12);

        res.render("listings/smart-match.ejs", {
            categories: CATEGORIES,
            propertyTypes: PROPERTY_TYPES,
            preferences,
            recommendations
        });

    } catch (err) {
        console.error("SmartMatch Error:", err);
        next(err);
    }
});

module.exports = router;