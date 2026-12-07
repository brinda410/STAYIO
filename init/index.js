const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");

require("dotenv").config();

const MONGO_URL =
    process.env.MONGO_URL || "mongodb://127.0.0.1:27017/stayio";

async function initDB() {
    try {
        await mongoose.connect(MONGO_URL);

        console.log("Connected to STAYIO database");

        // Check whether listings already exist.
        const existingCount = await Listing.countDocuments();

        if (existingCount > 0) {
            console.log(
                `Database already contains ${existingCount} listings.`
            );

            console.log("Existing listings and user data have been preserved.");

            return;
        }

        // Find an existing user to assign as listing owner.
        const existingUser = await User.findOne();

        if (!existingUser) {
            console.log(
                "No registered user found. Please register an account before initializing sample listings."
            );

            return;
        }

        // Prepare sample listings with a valid owner.
        const listings = initData.data.map((listing) => ({
            ...listing,
            owner: existingUser._id
        }));

        // Insert sample listings.
        await Listing.insertMany(listings);

        console.log(
            `${listings.length} sample listings initialized successfully.`
        );

    } catch (err) {
        console.error("Initialization error:", err);

    } finally {
        await mongoose.connection.close();

        console.log("Database connection closed.");
    }
}

initDB();