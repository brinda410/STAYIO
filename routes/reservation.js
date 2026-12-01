const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const Reservation = require("../models/reservation.js");
const Listing = require("../models/listing.js");
const Notification = require("../models/notification.js");

const { isLoggedIn } = require("../middleware.js");

// ============================================
// CONFIGURATION
// ============================================

const ACTIVE_STATUSES = [
    "Pending",
    "Confirmed",
    "Cancellation Requested"
];

const MAX_GUESTS = 30;

// ============================================
// HELPERS
// ============================================

const parseDate = (value) => {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return null;
    }

    const [year, month, day] = value.split("-").map(Number);

    const date = new Date(Date.UTC(year, month - 1, day));

    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }

    return date;
};

const getToday = () => {
    const now = new Date();

    return new Date(Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    ));
};

const getNights = (checkIn, checkOut) => {
    return Math.round(
        (checkOut - checkIn) / (1000 * 60 * 60 * 24)
    );
};

const hasDateConflict = async ({
    listingId,
    checkIn,
    checkOut,
    excludeReservationId
}) => {
    const filter = {
        listing: listingId,
        status: { $in: ACTIVE_STATUSES },
        checkIn: { $lt: checkOut },
        checkOut: { $gt: checkIn }
    };

    if (excludeReservationId) {
        filter._id = {
            $ne: excludeReservationId
        };
    }

    return Reservation.exists(filter);
};

const redirectWithError = (req, res, message, destination) => {
    req.flash("error", message);
    return res.redirect(destination);
};

// ============================================
// NOTIFICATION HELPER
// ============================================

const createNotification = async ({
    recipient,
    actor,
    reservation,
    listing,
    type,
    title,
    message
}) => {
    try {
        if (!recipient) {
            return;
        }

        await Notification.create({
            recipient,
            actor: actor || null,
            reservation: reservation || null,
            listing: listing || null,
            type,
            title,
            message,
            isRead: false
        });

    } catch (err) {
        // Notification errors should not undo a successful booking action.
        console.error("STAYIO Notification Error:", err);
    }
};

// ============================================
// STATUS COUNTS
// ============================================

const getStatusCounts = (reservations) => ({
    total: reservations.length,

    pending: reservations.filter(
        reservation => reservation.status === "Pending"
    ).length,

    confirmed: reservations.filter(
        reservation => reservation.status === "Confirmed"
    ).length,

    cancellationRequests: reservations.filter(
        reservation => reservation.status === "Cancellation Requested"
    ).length,

    cancelled: reservations.filter(
        reservation => reservation.status === "Cancelled"
    ).length,

    rejected: reservations.filter(
        reservation => reservation.status === "Rejected"
    ).length,

    completed: reservations.filter(
        reservation => reservation.status === "Completed"
    ).length
});

// ============================================
// GUEST RESERVATION DASHBOARD
// GET /reservations
// ============================================

router.get("/", isLoggedIn, async (req, res, next) => {
    try {
        const reservations = await Reservation.find({
            guest: req.user._id
        })
            .populate({
                path: "listing",
                select: "title image images location country price"
            })
            .populate({
                path: "host",
                select: "username email"
            })
            .sort({ createdAt: -1 });

        const stats = getStatusCounts(reservations);

        res.render("reservations/index.ejs", {
            reservations,
            stats
        });

    } catch (err) {
        console.error("Guest Reservations Error:", err);
        next(err);
    }
});

// ============================================
// HOST RESERVATION DASHBOARD
// GET /reservations/host
// ============================================

router.get("/host", isLoggedIn, async (req, res, next) => {
    try {
        const reservations = await Reservation.find({
            host: req.user._id
        })
            .populate({
                path: "listing",
                select: "title image images location country price"
            })
            .populate({
                path: "guest",
                select: "username email"
            })
            .sort({ createdAt: -1 });

        const stats = getStatusCounts(reservations);

        res.render("reservations/host.ejs", {
            reservations,
            stats
        });

    } catch (err) {
        console.error("Host Reservations Error:", err);
        next(err);
    }
});

// ============================================
// NEW RESERVATION FORM
// GET /reservations/new/:listingId
// ============================================

router.get(
    "/new/:listingId",
    isLoggedIn,
    async (req, res, next) => {
        try {
            const { listingId } = req.params;

            if (!mongoose.isValidObjectId(listingId)) {
                return redirectWithError(
                    req,
                    res,
                    "Invalid property.",
                    "/listings"
                );
            }

            const listing = await Listing.findById(listingId)
                .populate("owner", "username");

            if (!listing) {
                return redirectWithError(
                    req,
                    res,
                    "Property not found.",
                    "/listings"
                );
            }

            if (
                listing.owner &&
                listing.owner._id.equals(req.user._id)
            ) {
                return redirectWithError(
                    req,
                    res,
                    "You cannot reserve your own property.",
                    `/listings/${listingId}`
                );
            }

            res.render("reservations/new.ejs", {
                listing,
                today: getToday().toISOString().split("T")[0]
            });

        } catch (err) {
            next(err);
        }
    }
);

// ============================================
// CREATE RESERVATION
// POST /reservations
// ============================================

router.post("/", isLoggedIn, async (req, res, next) => {
    try {
        const {
            listingId,
            checkIn,
            checkOut,
            guests,
            guestMessage
        } = req.body;

        if (!mongoose.isValidObjectId(listingId)) {
            return redirectWithError(
                req,
                res,
                "Invalid property.",
                "/listings"
            );
        }

        const listing = await Listing.findById(listingId);

        if (!listing) {
            return redirectWithError(
                req,
                res,
                "Property no longer exists.",
                "/listings"
            );
        }

        if (
            !listing.owner ||
            listing.owner.equals(req.user._id)
        ) {
            return redirectWithError(
                req,
                res,
                "You cannot reserve your own property.",
                `/listings/${listingId}`
            );
        }

        const startDate = parseDate(checkIn);
        const endDate = parseDate(checkOut);

        if (!startDate || !endDate) {
            return redirectWithError(
                req,
                res,
                "Please select valid check-in and check-out dates.",
                `/reservations/new/${listingId}`
            );
        }

        if (startDate < getToday()) {
            return redirectWithError(
                req,
                res,
                "Check-in cannot be in the past.",
                `/reservations/new/${listingId}`
            );
        }

        if (endDate <= startDate) {
            return redirectWithError(
                req,
                res,
                "Check-out must be after check-in.",
                `/reservations/new/${listingId}`
            );
        }

        const numberOfGuests = Number(guests);

        if (
            !Number.isInteger(numberOfGuests) ||
            numberOfGuests < 1 ||
            numberOfGuests > MAX_GUESTS
        ) {
            return redirectWithError(
                req,
                res,
                `Guest count must be between 1 and ${MAX_GUESTS}.`,
                `/reservations/new/${listingId}`
            );
        }

        if (
            guestMessage !== undefined &&
            typeof guestMessage !== "string"
        ) {
            return redirectWithError(
                req,
                res,
                "Invalid guest message.",
                `/reservations/new/${listingId}`
            );
        }

        const cleanGuestMessage = String(
            guestMessage || ""
        ).trim();

        if (cleanGuestMessage.length > 500) {
            return redirectWithError(
                req,
                res,
                "Your message cannot exceed 500 characters.",
                `/reservations/new/${listingId}`
            );
        }

        const nights = getNights(startDate, endDate);
        const pricePerNight = Number(listing.price);

        if (
            !Number.isFinite(pricePerNight) ||
            pricePerNight < 0 ||
            nights < 1
        ) {
            return redirectWithError(
                req,
                res,
                "Invalid property pricing.",
                `/listings/${listingId}`
            );
        }

        const conflict = await hasDateConflict({
            listingId,
            checkIn: startDate,
            checkOut: endDate
        });

        if (conflict) {
            return redirectWithError(
                req,
                res,
                "These dates already have an active reservation. Please choose different dates.",
                `/reservations/new/${listingId}`
            );
        }

        const reservation = new Reservation({
            listing: listing._id,
            guest: req.user._id,
            host: listing.owner,
            checkIn: startDate,
            checkOut: endDate,
            guests: numberOfGuests,
            pricePerNight,
            totalNights: nights,
            totalPrice: pricePerNight * nights,
            guestMessage: cleanGuestMessage
        });

        await reservation.save();

        // Notify property host.
        await createNotification({
            recipient: listing.owner,
            actor: req.user._id,
            reservation: reservation._id,
            listing: listing._id,
            type: "booking_request",
            title: "New Booking Request",
            message: `${req.user.username} requested a reservation for ${listing.title}.`
        });

        req.flash(
            "success",
            "Reservation request sent! The host will review your request."
        );

        res.redirect("/reservations");

    } catch (err) {
        console.error("Create Reservation Error:", err);
        next(err);
    }
});

// ============================================
// GUEST CANCEL RESERVATION
// PATCH /reservations/:id/cancel
// ============================================

router.patch(
    "/:id/cancel",
    isLoggedIn,
    async (req, res, next) => {
        try {
            const { id } = req.params;

            if (!mongoose.isValidObjectId(id)) {
                return redirectWithError(
                    req,
                    res,
                    "Invalid reservation.",
                    "/reservations"
                );
            }

            const reservation = await Reservation.findOne({
                _id: id,
                guest: req.user._id
            });

            if (!reservation) {
                return redirectWithError(
                    req,
                    res,
                    "Reservation not found.",
                    "/reservations"
                );
            }

            const reason = String(
                req.body.reason || ""
            ).trim().slice(0, 300);

            let notificationType;
            let notificationTitle;
            let notificationMessage;

            if (reservation.status === "Pending") {

                reservation.status = "Cancelled";
                reservation.cancellationReason = reason;

                notificationType = "booking_cancelled";
                notificationTitle = "Booking Cancelled";
                notificationMessage =
                    `${req.user.username} cancelled their booking request.`;

            } else if (reservation.status === "Confirmed") {

                reservation.status = "Cancellation Requested";
                reservation.cancellationReason = reason;

                notificationType = "cancellation_requested";
                notificationTitle = "Cancellation Requested";
                notificationMessage =
                    `${req.user.username} requested cancellation of a confirmed reservation.`;

            } else {
                return redirectWithError(
                    req,
                    res,
                    "This reservation cannot be cancelled in its current status.",
                    "/reservations"
                );
            }

            await reservation.save();

            await createNotification({
                recipient: reservation.host,
                actor: req.user._id,
                reservation: reservation._id,
                listing: reservation.listing,
                type: notificationType,
                title: notificationTitle,
                message: notificationMessage
            });

            req.flash(
                "success",
                reservation.status === "Cancelled"
                    ? "Your reservation has been cancelled."
                    : "Cancellation request sent to the host."
            );

            res.redirect("/reservations");

        } catch (err) {
            next(err);
        }
    }
);

// ============================================
// HOST RESERVATION ACTIONS
// PATCH /reservations/:id/host-action
// ============================================

router.patch(
    "/:id/host-action",
    isLoggedIn,
    async (req, res, next) => {
        try {
            const { id } = req.params;
            const { action, hostMessage } = req.body;

            if (!mongoose.isValidObjectId(id)) {
                return redirectWithError(
                    req,
                    res,
                    "Invalid reservation.",
                    "/reservations/host"
                );
            }

            const reservation = await Reservation.findOne({
                _id: id,
                host: req.user._id
            });

            if (!reservation) {
                return redirectWithError(
                    req,
                    res,
                    "Reservation not found or access denied.",
                    "/reservations/host"
                );
            }

            const message = String(
                hostMessage || ""
            ).trim();

            if (message.length > 500) {
                return redirectWithError(
                    req,
                    res,
                    "Host message cannot exceed 500 characters.",
                    "/reservations/host"
                );
            }

            let notificationType;
            let notificationTitle;
            let notificationMessage;

            if (action === "confirm") {

                if (reservation.status !== "Pending") {
                    return redirectWithError(
                        req,
                        res,
                        "Only pending requests can be confirmed.",
                        "/reservations/host"
                    );
                }

                const conflict = await hasDateConflict({
                    listingId: reservation.listing,
                    checkIn: reservation.checkIn,
                    checkOut: reservation.checkOut,
                    excludeReservationId: reservation._id
                });

                if (conflict) {
                    return redirectWithError(
                        req,
                        res,
                        "These dates conflict with another active reservation.",
                        "/reservations/host"
                    );
                }

                reservation.status = "Confirmed";

                notificationType = "booking_confirmed";
                notificationTitle = "Reservation Confirmed";
                notificationMessage =
                    "Your reservation has been confirmed by the host.";

            } else if (action === "reject") {

                if (reservation.status !== "Pending") {
                    return redirectWithError(
                        req,
                        res,
                        "Only pending requests can be rejected.",
                        "/reservations/host"
                    );
                }

                reservation.status = "Rejected";

                notificationType = "booking_rejected";
                notificationTitle = "Reservation Rejected";
                notificationMessage =
                    "Unfortunately, your reservation request was rejected by the host.";

            } else if (action === "approve-cancellation") {

                if (reservation.status !== "Cancellation Requested") {
                    return redirectWithError(
                        req,
                        res,
                        "There is no pending cancellation request.",
                        "/reservations/host"
                    );
                }

                reservation.status = "Cancelled";

                notificationType = "cancellation_approved";
                notificationTitle = "Cancellation Approved";
                notificationMessage =
                    "The host has approved your cancellation request.";

            } else if (action === "deny-cancellation") {

                if (reservation.status !== "Cancellation Requested") {
                    return redirectWithError(
                        req,
                        res,
                        "There is no pending cancellation request.",
                        "/reservations/host"
                    );
                }

                reservation.status = "Confirmed";

                notificationType = "cancellation_denied";
                notificationTitle = "Cancellation Denied";
                notificationMessage =
                    "The host has declined your cancellation request. Your reservation remains confirmed.";

            } else {
                return redirectWithError(
                    req,
                    res,
                    "Invalid reservation action.",
                    "/reservations/host"
                );
            }

            reservation.hostMessage = message;

            await reservation.save();

            await createNotification({
                recipient: reservation.guest,
                actor: req.user._id,
                reservation: reservation._id,
                listing: reservation.listing,
                type: notificationType,
                title: notificationTitle,
                message: notificationMessage
            });

            req.flash(
                "success",
                "Reservation updated successfully!"
            );

            res.redirect("/reservations/host");

        } catch (err) {
            console.error("Host Reservation Action Error:", err);
            next(err);
        }
    }
);

module.exports = router;