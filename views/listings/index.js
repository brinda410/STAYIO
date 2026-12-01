const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");

const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

main()
    .then(() => {
        console.log("Connected to STAYIO database");
    })
    .catch((err) => {
        console.error("Database connection error:", err);
    });

async function main() {
    await mongoose.connect(MONGO_URL);
}

const initDB = async () => {
    try {
        // Find existing listings without deleting user data.
        const listings = initData.data.map((listing) => ({
            ...listing,
            owner: undefined
        }));

        // Insert seed listings only if the database is empty.
        const existingCount = await Listing.countDocuments();

        if (existingCount === 0) {
            await Listing.insertMany(listings);
            console.log("STAYIO sample listings initialized successfully");
        } else {
            console.log(
                `Database already contains ${existingCount} listings. No data was deleted or inserted.`
            );
        }

    } catch (err) {
        console.error("Initialization error:", err);
    } finally {
        await mongoose.connection.close();
    }
};

initDB();