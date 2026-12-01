const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const reservationSchema = new Schema(
    {
        // Property being reserved
        listing: {
            type: Schema.Types.ObjectId,
            ref: "Listing",
            required: true,
            index: true
        },

        // Guest making the reservation
        guest: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // Host who owns the property
        host: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        checkIn: {
            type: Date,
            required: true
        },

        checkOut: {
            type: Date,
            required: true
        },

        guests: {
            type: Number,
            required: true,
            min: 1,
            max: 30
        },

        // Price snapshot at the time of reservation
        pricePerNight: {
            type: Number,
            required: true,
            min: 0
        },

        totalNights: {
            type: Number,
            required: true,
            min: 1
        },

        totalPrice: {
            type: Number,
            required: true,
            min: 0
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Confirmed",
                "Rejected",
                "Cancellation Requested",
                "Cancelled",
                "Completed"
            ],
            default: "Pending",
            index: true
        },

        guestMessage: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        hostMessage: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        cancellationReason: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

// Guest reservation history
reservationSchema.index({
    guest: 1,
    createdAt: -1
});

// Host reservation management
reservationSchema.index({
    host: 1,
    status: 1,
    createdAt: -1
});

// Availability queries
reservationSchema.index({
    listing: 1,
    checkIn: 1,
    checkOut: 1,
    status: 1
});

const Reservation =
    mongoose.models.Reservation ||
    mongoose.model("Reservation", reservationSchema);

module.exports = Reservation;