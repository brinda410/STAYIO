const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        actor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reservation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Reservation",
            default: null
        },

        listing: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Listing",
            default: null
        },

        type: {
            type: String,
            required: true,
            enum: [
                "booking_request",
                "booking_confirmed",
                "booking_rejected",
                "booking_cancelled",
                "cancellation_requested",
                "cancellation_approved",
                "cancellation_denied",
                "booking_completed"
            ]
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        },

        isRead: {
            type: Boolean,
            default: false,
            index: true
        }
    },
    {
        timestamps: true
    }
);

// Efficient notification queries
notificationSchema.index({
    recipient: 1,
    isRead: 1,
    createdAt: -1
});

notificationSchema.index({
    recipient: 1,
    createdAt: -1
});

const Notification =
    mongoose.models.Notification ||
    mongoose.model("Notification", notificationSchema);

module.exports = Notification;