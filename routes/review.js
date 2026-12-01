const express = require("express");
const mongoose = require("mongoose");

const router = express.Router({
    mergeParams: true
});

const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const Reservation = require("../models/reservation.js");

const {
    isLoggedIn,
    isReviewAuthor
} = require("../middleware.js");

// ======================================
// CREATE VERIFIED GUEST REVIEW
// ======================================

router.post("/", isLoggedIn, async (req, res, next) => {
    let createdReviewId = null;

    try {
        const { id } = req.params;

        // Validate listing ID.
        if (!mongoose.Types.ObjectId.isValid(id)) {
            req.flash("error", "Invalid listing ID.");
            return res.redirect("/listings");
        }

        const listing = await Listing.findById(id);

        if (!listing) {
            req.flash("error", "Listing not found!");
            return res.redirect("/listings");
        }

        // ======================================
        // VALIDATE REVIEW COMMENT
        // ======================================

        const { comment, rating } = req.body.review || {};

        if (typeof comment !== "string" || !comment.trim()) {
            req.flash("error", "Review comment is required.");
            return res.redirect(`/listings/${id}`);
        }

        const trimmedComment = comment.trim();

        if (trimmedComment.length < 5) {
            req.flash(
                "error",
                "Review must contain at least 5 characters."
            );

            return res.redirect(`/listings/${id}`);
        }

        if (trimmedComment.length > 500) {
            req.flash(
                "error",
                "Review cannot exceed 500 characters."
            );

            return res.redirect(`/listings/${id}`);
        }

        // ======================================
        // VALIDATE RATING
        // ======================================

        if (
            rating === undefined ||
            rating === "" ||
            !Number.isInteger(Number(rating)) ||
            Number(rating) < 1 ||
            Number(rating) > 5
        ) {
            req.flash(
                "error",
                "Please select a valid rating between 1 and 5."
            );

            return res.redirect(`/listings/${id}`);
        }

        // ======================================
        // FIND COMPLETED RESERVATIONS
        // ======================================

        const completedReservations = await Reservation.find({
            listing: listing._id,
            guest: req.user._id,
            status: "Completed"
        })
            .sort({ checkOut: -1 })
            .select("_id");

        if (completedReservations.length === 0) {
            req.flash(
                "error",
                "Only guests with a completed stay can review this property."
            );

            return res.redirect(`/listings/${id}`);
        }

        // ======================================
        // CHECK WHICH RESERVATIONS ARE ALREADY
        // ASSOCIATED WITH REVIEWS
        // ======================================

        const reservationIds = completedReservations.map(
            reservation => reservation._id
        );

        const existingReviews = await Review.find({
            reservation: {
                $in: reservationIds
            }
        }).select("reservation");

        const reviewedReservationIds = new Set(
            existingReviews.map(
                review => review.reservation.toString()
            )
        );

        // Find the latest completed stay that
        // does not already have a review.
        const eligibleReservation = completedReservations.find(
            reservation =>
                !reviewedReservationIds.has(
                    reservation._id.toString()
                )
        );

        if (!eligibleReservation) {
            req.flash(
                "error",
                "You have already reviewed all your completed stays at this property."
            );

            return res.redirect(`/listings/${id}`);
        }

        // ======================================
        // CREATE VERIFIED REVIEW
        // ======================================

        const newReview = new Review({
            comment: trimmedComment,
            rating: Number(rating),
            listing: listing._id,
            author: req.user._id,
            reservation: eligibleReservation._id
        });

        await newReview.save();

        createdReviewId = newReview._id;

        // ======================================
        // ADD REVIEW TO LISTING
        // ======================================

        await Listing.findByIdAndUpdate(
            listing._id,
            {
                $addToSet: {
                    reviews: newReview._id
                }
            }
        );

        req.flash(
            "success",
            "Your verified guest review has been submitted successfully!"
        );

        return res.redirect(`/listings/${id}`);

    } catch (err) {

        // Handle duplicate reservation review attempts.
        if (err.code === 11000) {
            req.flash(
                "error",
                "You have already submitted a review for this completed reservation."
            );

            return res.redirect(
                `/listings/${req.params.id}`
            );
        }

        // Clean up a review if adding it to the
        // listing failed after the review was saved.
        if (createdReviewId) {
            try {
                await Review.findByIdAndDelete(createdReviewId);
            } catch (cleanupError) {
                console.error(
                    "Review Cleanup Error:",
                    cleanupError
                );
            }
        }

        console.error("Create Review Error:", err);

        next(err);
    }
});

// ======================================
// DELETE REVIEW
// ONLY REVIEW AUTHOR CAN DELETE
// ======================================

router.delete(
    "/:reviewId",
    isLoggedIn,
    isReviewAuthor,
    async (req, res, next) => {
        try {
            const { id, reviewId } = req.params;

            if (
                !mongoose.Types.ObjectId.isValid(id) ||
                !mongoose.Types.ObjectId.isValid(reviewId)
            ) {
                req.flash("error", "Invalid review or listing ID.");
                return res.redirect("/listings");
            }

            await Review.findByIdAndDelete(reviewId);

            await Listing.findByIdAndUpdate(id, {
                $pull: {
                    reviews: reviewId
                }
            });

            req.flash(
                "success",
                "Review deleted successfully!"
            );

            return res.redirect(`/listings/${id}`);

        } catch (err) {
            console.error("Delete Review Error:", err);
            next(err);
        }
    }
);

module.exports = router;