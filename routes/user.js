const express = require("express");
const passport = require("passport");

const User = require("../models/user.js");
const Listing = require("../models/listing.js");
const Reservation = require("../models/reservation.js");
const Review = require("../models/review.js");

const router = express.Router();

const { isLoggedIn } = require("../middleware.js");

const { safeReturnTo } = require("../utils/safeRedirect.js");

// ======================================
// SIGNUP GET
// ======================================

router.get("/signup", (req, res) => {
    res.render("users/signup.ejs");
});

// ======================================
// SIGNUP POST
// ======================================

router.post("/signup", async (req, res, next) => {
    try {
        const { username, email, password } = req.body;

        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !email.trim() ||
            !password
        ) {
            req.flash("error", "All fields are required!");
            return res.redirect("/signup");
        }

        if (username.trim().length < 3) {
            req.flash("error", "Username must contain at least 3 characters.");
            return res.redirect("/signup");
        }

        if (password.length < 8) {
            req.flash("error", "Password must contain at least 8 characters.");
            return res.redirect("/signup");
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingEmail = await User.findOne({
            email: normalizedEmail
        });

        if (existingEmail) {
            req.flash("error", "This email is already registered!");
            return res.redirect("/signup");
        }

        const newUser = new User({
            username: username.trim(),
            email: normalizedEmail
        });

        const registeredUser = await User.register(newUser, password);

        req.login(registeredUser, (err) => {
            if (err) {
                return next(err);
            }

            res.locals.authSucceeded = true;

            req.flash(
                "success",
                "Welcome to STAYIO! Your account was created successfully."
            );

            req.session.save((saveErr) => {
                if (saveErr) {
                    return next(saveErr);
                }

                res.redirect("/listings");
            });
        });

    } catch (err) {
        console.error("Signup Error:", err);

        if (err.name === "UserExistsError" || err.code === 11000) {
            req.flash("error", "Username or email is already registered!");
            return res.redirect("/signup");
        }

        next(err);
    }
});

// ======================================
// LOGIN GET
// ======================================

router.get("/login", (req, res) => {
    res.render("users/login.ejs");
});

// ======================================
// LOGIN POST
// ======================================

router.post(
    "/login",
    // Passport regenerates the session on login, so keep the
    // page the user was trying to reach before authenticating.
    (req, res, next) => {
        res.locals.returnTo = safeReturnTo(req.session.returnTo);
        next();
    },
    passport.authenticate("local", {
        failureRedirect: "/login",
        failureFlash: "Invalid username or password!"
    }),
    (req, res, next) => {
        res.locals.authSucceeded = true;

        req.flash("success", `Welcome back, ${req.user.username}!`);

        req.session.save((err) => {
            if (err) {
                return next(err);
            }

            res.redirect(res.locals.returnTo || "/listings");
        });
    }
);

// ======================================
// PROFILE GET
// ======================================

router.get("/profile", isLoggedIn, async (req, res, next) => {
    try {
        const userId = req.user._id;

        const [
            listings,
            reservations,
            totalReviews
        ] = await Promise.all([

            Listing.find({ owner: userId })
                .sort({ createdAt: -1 }),

            Reservation.find({ guest: userId })
                .populate("listing")
                .populate("host", "username")
                .sort({ createdAt: -1 }),

            Review.countDocuments({ author: userId })

        ]);

        const stats = {
            totalProperties: listings.length,
            totalBookings: reservations.length,
            totalReviews
        };

        res.render("users/profile.ejs", {
            user: req.user,
            listings,
            reservations,
            stats
        });

    } catch (err) {
        console.error("Profile Error:", err);
        next(err);
    }
});

// ======================================
// EDIT PROFILE GET
// ======================================

router.get("/profile/edit", isLoggedIn, (req, res) => {
    res.render("users/edit-profile.ejs", {
        user: req.user
    });
});

// ======================================
// UPDATE PROFILE PATCH
// ======================================

router.patch("/profile", isLoggedIn, async (req, res, next) => {
    try {
        const username = req.body.username?.trim();
        const email = req.body.email?.trim().toLowerCase();

        if (!username || !email) {
            req.flash("error", "Username and email are required!");
            return res.redirect("/profile/edit");
        }

        if (username.length < 3 || username.length > 30) {
            req.flash(
                "error",
                "Username must contain between 3 and 30 characters."
            );
            return res.redirect("/profile/edit");
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            req.flash("error", "Please enter a valid email address.");
            return res.redirect("/profile/edit");
        }

        const existingUsername = await User.findOne({
            username,
            _id: { $ne: req.user._id }
        });

        if (existingUsername) {
            req.flash("error", "This username is already taken!");
            return res.redirect("/profile/edit");
        }

        const existingEmail = await User.findOne({
            email,
            _id: { $ne: req.user._id }
        });

        if (existingEmail) {
            req.flash("error", "This email is already registered!");
            return res.redirect("/profile/edit");
        }

        req.user.username = username;
        req.user.email = email;

        await req.user.save();

        req.flash("success", "Your profile was updated successfully!");

        req.session.save((err) => {
            if (err) {
                return next(err);
            }

            res.redirect("/profile");
        });

    } catch (err) {
        console.error("Update Profile Error:", err);

        if (err.code === 11000) {
            req.flash(
                "error",
                "That username or email is already in use."
            );
            return res.redirect("/profile/edit");
        }

        next(err);
    }
});

// ======================================
// LOGOUT POST
// ======================================

router.post("/logout", (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }

        req.flash("success", "You have logged out successfully!");

        req.session.save((saveErr) => {
            if (saveErr) {
                return next(saveErr);
            }

            res.redirect("/listings");
        });
    });
});

module.exports = router;