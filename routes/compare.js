const express = require("express");
const router = express.Router();

const mongoose = require("mongoose");
const Listing = require("../models/listing.js");

// ============================================
// STAYCOMPARE — PROPERTY COMPARISON
// ============================================

router.get("/", async (req, res, next) => {
    try {
        let selectedIds = req.query.ids || [];

        if (!Array.isArray(selectedIds)) {
            selectedIds = String(selectedIds).split(",");
        }

        selectedIds = [...new Set(
            selectedIds
                .map(id => String(id).trim())
                .filter(id => mongoose.isValidObjectId(id))
        )].slice(0, 3);

        const allListings = await Listing.find({})
            .select("title image images price location country category propertyType featured")
            .sort({ title: 1 })
            .lean();

        let selectedListings = [];

        if (selectedIds.length > 0) {
            const listings = await Listing.find({
                _id: { $in: selectedIds }
            }).lean();

            // Preserve the user's selected order.
            selectedListings = selectedIds
                .map(id => listings.find(
                    listing => listing._id.toString() === id
                ))
                .filter(Boolean);
        }

        res.render("listings/compare.ejs", {
            allListings,
            selectedListings,
            selectedIds
        });

    } catch (err) {
        console.error("StayCompare Error:", err);
        next(err);
    }
});

module.exports = router;