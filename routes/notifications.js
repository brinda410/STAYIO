const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const Notification = require("../models/notification.js");
const { isLoggedIn } = require("../middleware.js");

// ============================================
// GET ALL NOTIFICATIONS
// ============================================

router.get("/", isLoggedIn, async (req, res, next) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user._id
        })
            .populate("actor", "username")
            .populate("listing", "title image images")
            .populate("reservation")
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        const unreadCount = await Notification.countDocuments({
            recipient: req.user._id,
            isRead: false
        });

        res.render("notifications/index.ejs", {
            notifications,
            unreadCount
        });
    } catch (error) {
        next(error);
    }
});

// ============================================
// MARK ONE NOTIFICATION AS READ
// ============================================

router.patch("/:id/read", isLoggedIn, async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            req.flash("error", "Invalid notification.");
            return res.redirect("/notifications");
        }

        await Notification.findOneAndUpdate(
            {
                _id: id,
                recipient: req.user._id
            },
            {
                $set: { isRead: true }
            }
        );

        req.flash("success", "Notification marked as read.");
        res.redirect("/notifications");
    } catch (error) {
        next(error);
    }
});

// ============================================
// MARK ALL NOTIFICATIONS AS READ
// ============================================

router.patch("/read-all", isLoggedIn, async (req, res, next) => {
    try {
        await Notification.updateMany(
            {
                recipient: req.user._id,
                isRead: false
            },
            {
                $set: { isRead: true }
            }
        );

        req.flash("success", "All notifications marked as read.");
        res.redirect("/notifications");
    } catch (error) {
        next(error);
    }
});

// ============================================
// DELETE ONE NOTIFICATION
// ============================================

router.delete("/:id", isLoggedIn, async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            req.flash("error", "Invalid notification.");
            return res.redirect("/notifications");
        }

        await Notification.findOneAndDelete({
            _id: id,
            recipient: req.user._id
        });

        req.flash("success", "Notification deleted.");
        res.redirect("/notifications");
    } catch (error) {
        next(error);
    }
});

// ============================================
// CLEAR ALL NOTIFICATIONS
// ============================================

router.delete("/clear-all", isLoggedIn, async (req, res, next) => {
    try {
        await Notification.deleteMany({
            recipient: req.user._id
        });

        req.flash("success", "All notifications cleared.");
        res.redirect("/notifications");
    } catch (error) {
        next(error);
    }
});

module.exports = router;