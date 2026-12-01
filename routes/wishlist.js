const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const User = require("../models/user.js");
const Listing = require("../models/listing.js");

const { isLoggedIn } = require("../middleware.js");

// ============================================
// GET MY WISHLIST
// ============================================

router.get("/", isLoggedIn, async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id)
            .populate({
                path: "wishlist",
                populate: {
                    path: "owner",
                    select: "username"
                }
            });

        if (!user) {
            req.logout(() => {});
            req.flash("error", "Please log in again.");
            return res.redirect("/login");
        }

        // Remove references to listings that no longer exist.
        const validListings = user.wishlist.filter(Boolean);

        res.render("users/wishlist.ejs", {
            wishlist: validListings
        });

    } catch (err) {
        next(err);
    }
});

// ============================================
// ADD LISTING TO WISHLIST
// ============================================

router.post("/:id", isLoggedIn, async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            req.flash("error", "Invalid listing.");
            return res.redirect("/listings");
        }

        const listing = await Listing.findById(id);

        if (!listing) {
            req.flash("error", "This stay is no longer available.");
            return res.redirect("/listings");
        }

        await User.findByIdAndUpdate(
            req.user._id,
            {
                $addToSet: {
                    wishlist: listing._id
                }
            }
        );

        req.flash("success", "Stay added to your wishlist!");

        const referer = req.get("Referrer");

        if (referer && referer.startsWith("/") && !referer.startsWith("//")) {
            return res.redirect(referer);
        }

        return res.redirect("/wishlist");

    } catch (err) {
        next(err);
    }
});

// ============================================
// REMOVE LISTING FROM WISHLIST
// ============================================

router.delete("/:id", isLoggedIn, async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            req.flash("error", "Invalid listing.");
            return res.redirect("/wishlist");
        }

        await User.findByIdAndUpdate(
            req.user._id,
            {
                $pull: {
                    wishlist: new mongoose.Types.ObjectId(id)
                }
            }
        );

        req.flash("success", "Stay removed from your wishlist!");

        const referer = req.get("Referrer");

        if (referer && referer.startsWith("/") && !referer.startsWith("//")) {
            return res.redirect(referer);
        }

        return res.redirect("/wishlist");

    } catch (err) {
        next(err);
    }
});

module.exports = router;