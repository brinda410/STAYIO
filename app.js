const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const flash = require("connect-flash");
const passport = require("passport");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const connectMongo = require("connect-mongo");
const MongoStore = connectMongo.default || connectMongo;

const Listing = require("./models/listing.js");
const User = require("./models/user.js");
const Reservation = require("./models/reservation.js");
const Notification = require("./models/notification.js");

// ============================================
// ROUTES
// ============================================

const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");
const wishlistRouter = require("./routes/wishlist.js");
const smartMatchRouter = require("./routes/smartMatch.js");
const compareRouter = require("./routes/compare.js");
const recentlyViewedRouter = require("./routes/recentlyViewed.js");
const reservationRouter = require("./routes/reservation.js");
const notificationRouter = require("./routes/notifications.js");

const LocalStrategy = require("passport-local").Strategy;

const app = express();

const MONGO_URL =
    process.env.MONGO_URL || "mongodb://127.0.0.1:27017/wanderlust";

const PORT = process.env.PORT || 8080;

const isProduction = process.env.NODE_ENV === "production";

// ============================================
// PRODUCTION CONFIGURATION
// ============================================

app.disable("x-powered-by");

if (isProduction) {
    app.set("trust proxy", 1);

    if (!process.env.SESSION_SECRET) {
        throw new Error(
            "SESSION_SECRET must be configured in production."
        );
    }
}

// ============================================
// APP CONFIGURATION
// ============================================

app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ============================================
// SECURITY HEADERS
// ============================================

app.use(
    helmet({
        contentSecurityPolicy: false,
        crossOriginResourcePolicy: {
            policy: "cross-origin"
        }
    })
);

// ============================================
// REQUEST BODY LIMITS
// ============================================

app.use(
    express.urlencoded({
        extended: true,
        limit: "1mb",
        parameterLimit: 1000
    })
);

app.use(
    express.json({
        limit: "1mb"
    })
);

// ============================================
// NO SQL INJECTION PROTECTION
// ============================================

const sanitizeMongoInput = (value) => {
    if (Array.isArray(value)) {
        return value.map(sanitizeMongoInput);
    }

    if (value && typeof value === "object") {
        const sanitized = {};

        for (const [key, item] of Object.entries(value)) {
            if (key.startsWith("$") || key.includes(".")) {
                continue;
            }

            sanitized[key] = sanitizeMongoInput(item);
        }

        return sanitized;
    }

    return value;
};

app.use((req, res, next) => {
    if (req.body && typeof req.body === "object") {
        req.body = sanitizeMongoInput(req.body);
    }

    next();
});

// ============================================
// METHOD OVERRIDE
// ============================================

app.use(methodOverride("_method"));

// ============================================
// STATIC FILES
// ============================================

app.use(express.static(path.join(__dirname, "public"), {
    maxAge: isProduction ? "7d" : 0
}));

// ============================================
// COOKIE CONFIGURATION
// ============================================

app.use(cookieParser(process.env.COOKIE_SECRET || "stayio_cookie_secret"));

// ============================================
// MONGODB SESSION STORE
// ============================================

const sessionStore = MongoStore.create({
    mongoUrl: MONGO_URL,
    collectionName: "sessions",
    ttl: 7 * 24 * 60 * 60,
    autoRemove: "native"
});

sessionStore.on("error", (err) => {
    console.error("Session Store Error:", err);
});

// ============================================
// EXPRESS SESSION
// ============================================

app.use(
    session({
        name: "stayio.sid",

        secret: process.env.SESSION_SECRET || "stayio_session_secret",

        store: sessionStore,

        resave: false,

        saveUninitialized: false,

        rolling: true,

        cookie: {
            maxAge: 7 * 24 * 60 * 60 * 1000,
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax"
        }
    })
);

// ============================================
// PASSPORT CONFIGURATION
// ============================================

passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use(passport.initialize());
app.use(passport.session());

// ============================================
// FLASH MESSAGES
// ============================================

app.use(flash());

// ============================================
// RATE LIMITING
// ============================================

const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        success: false,
        message: "Too many login or registration attempts. Please try again later."
    }
});

app.use(generalLimiter);

// Apply stricter limits to authentication submissions.
app.use((req, res, next) => {
    const isAuthSubmission =
        req.method === "POST" &&
        /^\/(login|signup|register)(\/|$)/i.test(req.path);

    if (isAuthSubmission) {
        return authLimiter(req, res, next);
    }

    next();
});

// ============================================
// GLOBAL TEMPLATE VARIABLES
// ============================================

app.use(async (req, res, next) => {
    res.locals.currentUser = req.user || null;
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.unreadNotificationCount = 0;

    try {
        if (req.user) {
            res.locals.unreadNotificationCount =
                await Notification.countDocuments({
                    recipient: req.user._id,
                    isRead: false
                });
        }

        next();

    } catch (err) {
        console.error("Global Template Variables Error:", err);

        res.locals.unreadNotificationCount = 0;

        next();
    }
});

// ============================================
// REQUEST LOGGER
// ============================================

app.use((req, res, next) => {
    console.log(`${req.method} ${req.originalUrl}`);
    next();
});

// ============================================
// FAVICON
// ============================================

app.get("/favicon.svg", (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "favicon.svg"),
        (err) => {
            if (err) {
                console.error("Favicon loading error:", err);

                if (!res.headersSent) {
                    res.status(err.statusCode || 404)
                        .send("Favicon Not Found!");
                }
            }
        }
    );
});

// ============================================
// HOMEPAGE
// ============================================

app.get("/", async (req, res, next) => {
    try {
        const featuredListings = await Listing.find()
            .sort({ _id: -1 })
            .limit(6);

        res.render("home", {
            featuredListings
        });

    } catch (err) {
        next(err);
    }
});

// ============================================
// COOKIE DEMO ROUTES
// ============================================

if (!isProduction) {

    app.get("/set-cookie", (req, res) => {
        res.cookie("name", "STAYIO", {
            maxAge: 900000,
            httpOnly: true
        });

        res.send("Cookie has been set!");
    });

    app.get("/get-cookie", (req, res) => {
        res.send(req.cookies);
    });

    app.get("/clear-cookie", (req, res) => {
        res.clearCookie("name");
        res.send("Cookie cleared!");
    });

    // ========================================
    // SIGNED COOKIE DEMO
    // ========================================

    app.get("/set-signed-cookie", (req, res) => {
        res.cookie("signedName", "STAYIO", {
            signed: true,
            httpOnly: true
        });

        res.send("Signed cookie has been set!");
    });

    app.get("/get-signed-cookie", (req, res) => {
        res.send(req.signedCookies);
    });

    app.get("/clear-signed-cookie", (req, res) => {
        res.clearCookie("signedName");
        res.send("Signed cookie cleared!");
    });

    // ========================================
    // SESSION DEMO
    // ========================================

    app.get("/session/set", (req, res) => {
        req.session.name = "STAYIO";
        res.send("Session value has been set!");
    });

    app.get("/session/get", (req, res) => {
        res.send({
            session: req.session
        });
    });

    app.get("/session/count", (req, res) => {
        if (!req.session.count) {
            req.session.count = 1;
        } else {
            req.session.count++;
        }

        res.send({
            message: "Session visit count",
            count: req.session.count
        });
    });

    app.get("/session/profile", (req, res) => {
        res.send({
            sessionID: req.sessionID,
            session: req.session
        });
    });

    app.get("/session/destroy", (req, res) => {
        req.session.destroy((err) => {
            if (err) {
                return res.status(500)
                    .send("Unable to destroy session");
            }

            res.clearCookie("stayio.sid");
            res.send("Session destroyed successfully!");
        });
    });

    // ========================================
    // FLASH DEMO
    // ========================================

    app.get("/test-flash", (req, res) => {
        req.flash("success", "Welcome to STAYIO!");
        res.redirect("/show-flash");
    });

    app.get("/show-flash", (req, res) => {
        res.send({
            success: req.flash("success"),
            error: req.flash("error")
        });
    });
}

// ============================================
// APPLICATION ROUTES
// ============================================

app.use("/", userRouter);

app.use("/listings", listingRouter);

app.use("/listings/:id/reviews", reviewRouter);

app.use("/wishlist", wishlistRouter);

app.use("/smart-match", smartMatchRouter);

app.use("/compare", compareRouter);

app.use("/recently-viewed", recentlyViewedRouter);

app.use("/reservations", reservationRouter);

// Notifications AFTER session and Passport middleware.
app.use("/notifications", notificationRouter);

// ============================================
// 404 HANDLER
// ============================================

app.use((req, res, next) => {
    const err = new Error("Page Not Found!");
    err.statusCode = 404;
    next(err);
});

// ============================================
// ERROR HANDLER
// ============================================

app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err.statusCode || err.status || 500;

    console.error(err);

    res.status(statusCode).send(
        isProduction
            ? "Something went wrong. Please try again later."
            : err.message || "Something went wrong!"
    );
});

// ============================================
// AUTOMATIC RESERVATION COMPLETION
// ============================================

const completeExpiredReservations = async () => {
    try {
        const today = new Date();

        today.setUTCHours(0, 0, 0, 0);

        const result = await Reservation.updateMany(
            {
                status: "Confirmed",
                checkOut: {
                    $lt: today
                }
            },
            {
                $set: {
                    status: "Completed"
                }
            }
        );

        if (result.modifiedCount > 0) {
            console.log(
                `STAYIO: ${result.modifiedCount} reservation(s) automatically marked as Completed.`
            );
        }

    } catch (err) {
        console.error(
            "Automatic Reservation Completion Error:",
            err
        );
    }
};

// ============================================
// DATABASE CONNECTION AND SERVER
// ============================================

mongoose.connect(MONGO_URL)
    .then(() => {
        console.log("Connected to MongoDB: wanderlust");

        completeExpiredReservations();

        const reservationCompletionTimer = setInterval(() => {
            completeExpiredReservations();
        }, 60 * 1000);

        reservationCompletionTimer.unref();

        app.listen(PORT, () => {
            console.log(`STAYIO server running on port ${PORT}`);
            console.log("Automatic reservation completion enabled.");
            console.log("Notification support enabled.");
            console.log("Helmet security headers enabled.");
            console.log("Request rate limiting enabled.");
            console.log("NoSQL input sanitization enabled.");
        });
    })
    .catch((err) => {
        console.error("MongoDB connection error:", err);
        process.exit(1);
    });