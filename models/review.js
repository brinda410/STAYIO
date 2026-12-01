const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
    {
        comment: {
            type: String,
            required: [true, "Review comment is required"],
            trim: true,
            minlength: [5, "Review must contain at least 5 characters"],
            maxlength: [500, "Review cannot exceed 500 characters"]
        },

        rating: {
            type: Number,
            required: [true, "Rating is required"],
            min: [1, "Rating must be at least 1"],
            max: [5, "Rating cannot exceed 5"],
            validate: {
                validator: Number.isInteger,
                message: "Rating must be a whole number between 1 and 5"
            }
        },

        createdAt: {
            type: Date,
            default: Date.now
        },

        listing: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Listing",
            required: true
        },

        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Reservation associated with this verified review.
        // Optional to preserve existing reviews.
        reservation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Reservation",
            default: undefined
        }
    },
    {
        timestamps: false
    }
);

// One review per reservation.
// Sparse index allows existing reviews without reservation references.
reviewSchema.index(
    { reservation: 1 },
    {
        unique: true,
        sparse: true
    }
);

const Review =
    mongoose.models.Review ||
    mongoose.model("Review", reviewSchema);

module.exports = Review;