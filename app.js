require("dotenv").config();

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

const { TRUSTED_PROXIES } = require("./utils/trustedProxies.js");

const LocalStrategy = require("passport-local").Strategy;

const app = express();

const MONGO_URL =
    process.env.MONGO_URL || "mongodb://127.0.0.1:27017/stayio";

const PORT = process.env.PORT || 8080;

const isProduction = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

// ============================================
// PRODUCTION CONFIGURATION
// ============================================

app.disable("x-powered-by");

app.set("trust proxy", TRUSTED_PROXIES);

if (isProduction) {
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

const { sanitizeMongoInput } = require("./utils/sanitize.js");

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

// Reuse Mongoose's connection instead of opening a second pool.
const sessionStore = MongoStore.create({
    clientPromise: new Promise((resolve) => {
        if (mongoose.connection.readyState === 1) {
            return resolve(mongoose.connection.getClient());
        }

        mongoose.connection.once("connected", () =>
            resolve(mongoose.connection.getClient())
        );
    }),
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
    skip: () => isTest,
    message: "Too many requests. Please try again later."
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    // Failed logins redirect (302), so the status code can't tell them
    // from successful ones. The login and signup routes set this flag.
    requestWasSuccessful: (req, res) => res.locals.authSucceeded === true,
    skip: () => isTest,
    message: "Too many login or registration attempts. Please try again later."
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

if (!isTest) {
    app.use((req, res, next) => {
        console.log(`${req.method} ${req.originalUrl}`);
        next();
    });
}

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
// HEALTH CHECK (used by Render and uptime monitors)
// ============================================

app.get("/healthz", (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;

    res.status(dbReady ? 200 : 503).json({
        status: dbReady ? "ok" : "degraded",
        database: dbReady ? "connected" : "disconnected",
        uptimeSeconds: Math.round(process.uptime())
    });
});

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

    // Errors can happen before the template-variable middleware runs.
    res.locals.currentUser = res.locals.currentUser ?? req.user ?? null;
    res.locals.success = res.locals.success ?? [];
    res.locals.error = res.locals.error ?? [];
    res.locals.unreadNotificationCount =
        res.locals.unreadNotificationCount ?? 0;

    if (statusCode >= 500) {
        console.error(err);
    }

    const message =
        statusCode === 404
            ? "We couldn't find that page."
            : isProduction
                ? "Something went wrong. Please try again later."
                : err.message || "Something went wrong!";

    res.status(statusCode).render("error", {
        statusCode,
        message
    });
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

const start = async () => {
    await mongoose.connect(MONGO_URL);
    console.log(`Connected to MongoDB: ${mongoose.connection.name}`);

    completeExpiredReservations();

    const reservationCompletionTimer = setInterval(
        completeExpiredReservations,
        60 * 1000
    );

    reservationCompletionTimer.unref();

    return app.listen(PORT, () => {
        console.log(`STAYIO server running on port ${PORT}`);
    });
};

// Start the server only when run directly (`node app.js`).
// Tests import the app without opening a port.
if (require.main === module) {
    start().catch((err) => {
        console.error("MongoDB connection error:", err);
        process.exit(1);
    });
}

module.exports = {
    app,
    start,
    sessionStore,
    completeExpiredReservations
};
