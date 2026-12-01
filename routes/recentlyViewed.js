const express = require("express");
const router = express.Router();

const mongoose = require("mongoose");
const Listing = require("../models/listing.js");

// ============================================
// STAYIO — RECENTLY VIEWED STAYS
// ============================================

router.get("/", async (req, res, next) => {
    try {
        const recentlyViewedIds = Array.isArray(
            req.session.recentlyViewed
        )
            ? req.session.recentlyViewed
            : [];

        // Validate IDs and remove duplicates.
        const validIds = [
            ...new Set(
                recentlyViewedIds
                    .map(id => String(id))
                    .filter(id => mongoose.isValidObjectId(id))
            )
        ].slice(0, 8);

        if (validIds.length === 0) {
            return res.render("listings/recently-viewed.ejs", {
                recentlyViewed: []
            });
        }

        const listings = await Listing.find({
            _id: { $in: validIds }
        })
            .populate("reviews")
            .lean();

        // Preserve the order in which properties were viewed.
        const recentlyViewed = validIds
            .map(id => listings.find(
                listing => listing._id.toString() === id
            ))
            .filter(Boolean);

        res.render("listings/recently-viewed.ejs", {
            recentlyViewed
        });

    } catch (err) {
        console.error("Recently Viewed Error:", err);
        next(err);
    }
});

// ============================================
// CLEAR RECENTLY VIEWED
// ============================================

router.post("/clear", (req, res) => {
    req.session.recentlyViewed = [];

    req.flash("success", "Your recently viewed stays have been cleared!");

    res.redirect("/recently-viewed");
});

module.exports = router;