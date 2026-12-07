const express = require("express");
const router = express.Router();

const Listing = require("../models/listing.js");

const {
    CATEGORIES,
    PROPERTY_TYPES,
    validNumber,
    calculateMatch
} = require("../utils/smartMatch.js");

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