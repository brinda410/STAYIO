const mongoose = require("mongoose");

const Listing = require("./models/listing.js");
const Review = require("./models/review.js");

// ============================================
// AUTHENTICATION CHECK
// ============================================

module.exports.isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
        // Only remember GET pages; a POST/PATCH URL can't be revisited.
        if (req.method === "GET") {
            req.session.returnTo = req.originalUrl;
        }

        req.flash("error", "You must be logged in to continue.");
        return res.redirect("/login");
    }

    next();
};

// ============================================
// LISTING OWNERSHIP CHECK
// ============================================

module.exports.isOwner = async (req, res, next) => {
    try {
        const listingId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(listingId)) {
            req.flash("error", "Invalid property.");
            return res.redirect("/listings");
        }

        const listing = await Listing.findById(listingId);

        if (!listing) {
            req.flash("error", "Property not found.");
            return res.redirect("/listings");
        }

        if (!listing.owner || !listing.owner.equals(req.user._id)) {
            req.flash("error", "You are not authorized to modify this property.");
            return res.redirect(`/listings/${listingId}`);
        }

        res.locals.listing = listing;

        next();
    } catch (error) {
        next(error);
    }
};

// ============================================
// REVIEW OWNERSHIP CHECK
// ============================================

module.exports.isReviewAuthor = async (req, res, next) => {
    try {
        const { id, reviewId } = req.params;

        if (
            !mongoose.Types.ObjectId.isValid(id) ||
            !mongoose.Types.ObjectId.isValid(reviewId)
        ) {
            req.flash("error", "Invalid review.");
            return res.redirect("/listings");
        }

        const review = await Review.findById(reviewId);

        if (!review) {
            req.flash("error", "Review not found.");
            return res.redirect(`/listings/${id}`);
        }

        if (!review.author || !review.author.equals(req.user._id)) {
            req.flash("error", "You can only delete your own reviews.");
            return res.redirect(`/listings/${id}`);
        }

        if (!review.listing.equals(id)) {
            req.flash("error", "Invalid review for this property.");
            return res.redirect(`/listings/${id}`);
        }

        res.locals.review = review;

        next();
    } catch (error) {
        next(error);
    }
};