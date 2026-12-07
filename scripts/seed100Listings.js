require("dotenv").config();

const mongoose = require("mongoose");
const crypto = require("crypto");

const Listing = require("../models/listing");
const User = require("../models/user");

const MONGO_URI =
    process.env.ATLASDB_URL ||
    process.env.MONGODB_URI ||
    process.env.MONGO_URL ||
    "mongodb://127.0.0.1:27017/stayio";

// Listings are assigned to an existing user with this email.
const OWNER_EMAIL = process.env.SEED_OWNER_EMAIL || "host@stayio.dev";
const TOTAL_LISTINGS = 100;

// ==========================================
// DESTINATIONS
// ==========================================

const destinations = [
    { city: "Bali", country: "Indonesia", lat: -8.4095, lng: 115.1889 },
    { city: "Goa", country: "India", lat: 15.2993, lng: 74.124 },
    { city: "Santorini", country: "Greece", lat: 36.3932, lng: 25.4615 },
    { city: "Kyoto", country: "Japan", lat: 35.0116, lng: 135.7681 },
    { city: "Tuscany", country: "Italy", lat: 43.7711, lng: 11.2486 },
    { city: "Cape Town", country: "South Africa", lat: -33.9249, lng: 18.4241 },
    { city: "Vancouver", country: "Canada", lat: 49.2827, lng: -123.1207 },
    { city: "Marrakech", country: "Morocco", lat: 31.6295, lng: -7.9811 },
    { city: "Queenstown", country: "New Zealand", lat: -45.0312, lng: 168.6626 },
    { city: "Swiss Alps", country: "Switzerland", lat: 46.8182, lng: 8.2275 },
];

// ==========================================
// PROPERTY TYPES AND CATEGORIES
// ==========================================

const templates = [
    {
        title: "Oceanfront Escape",
        category: "Beach",
        propertyType: "Villa",
        price: 8500,
        description: "A beautiful coastal escape featuring comfortable interiors and stunning surroundings."
    },
    {
        title: "Mountain View Retreat",
        category: "Mountains",
        propertyType: "Cabin",
        price: 6200,
        description: "A peaceful mountain retreat surrounded by scenic landscapes."
    },
    {
        title: "Countryside Cottage",
        category: "Countryside",
        propertyType: "Cottage",
        price: 4800,
        description: "A charming countryside stay with welcoming interiors."
    },
    {
        title: "Luxury Residence",
        category: "Luxury",
        propertyType: "Entire Home",
        price: 14500,
        description: "A premium residence with elegant interiors and spacious living areas."
    },
    {
        title: "Urban Living Apartment",
        category: "City",
        propertyType: "Apartment",
        price: 5500,
        description: "A stylish apartment close to restaurants and local attractions."
    },
    {
        title: "Forest Glamping Stay",
        category: "Camping",
        propertyType: "Other",
        price: 3900,
        description: "A unique outdoor getaway surrounded by nature."
    },
    {
        title: "Lakeside Guesthouse",
        category: "Lakeside",
        propertyType: "Guesthouse",
        price: 5100,
        description: "A relaxing lakeside accommodation with beautiful views."
    },
    {
        title: "Island Hideaway",
        category: "Island",
        propertyType: "Villa",
        price: 11000,
        description: "A private island-inspired stay for a memorable holiday."
    },
    {
        title: "Boutique Heritage Hotel",
        category: "Other",
        propertyType: "Hotel",
        price: 6800,
        description: "A boutique accommodation combining local character and comfort."
    },
    {
        title: "Premium City Suite",
        category: "City",
        propertyType: "Apartment",
        price: 4300,
        description: "A comfortable modern suite offering a convenient city stay."
    }
];

// ==========================================
// GENERATE 100 LISTINGS
// ==========================================

function generateListings(ownerId) {
    const listings = [];

    destinations.forEach((destination, destinationIndex) => {
        templates.forEach((template, templateIndex) => {
            const index = destinationIndex * 10 + templateIndex;

            const latitude =
                destination.lat + templateIndex * 0.002;

            const longitude =
                destination.lng + templateIndex * 0.002;

            listings.push({
                title: `${template.title} in ${destination.city}`,
                description: template.description,
                category: template.category,
                propertyType: template.propertyType,
                price: template.price + ((index * 317) % 2500),
                location: destination.city,
                country: destination.country,
                featured: index % 10 === 0,
                owner: ownerId,
                latitude,
                longitude,
                geometry: {
                    type: "Point",
                    coordinates: [longitude, latitude]
                }
            });
        });
    });

    return listings;
}

// ==========================================
// FETCH PHOTO CATALOGUE
// ==========================================

async function getPhotoCatalogue() {
    console.log("\nFetching photo catalogue...");

    const photos = new Map();

    for (let page = 1; page <= 15; page++) {
        const response = await fetch(
            `https://picsum.photos/v2/list?page=${page}&limit=100`,
            { signal: AbortSignal.timeout(30000) }
        );

        if (!response.ok) {
            throw new Error(
                `Photo catalogue failed: ${response.status}`
            );
        }

        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
            break;
        }

        for (const photo of data) {
            if (
                photo.id &&
                photo.width >= 800 &&
                photo.height >= 600 &&
                photo.width > photo.height
            ) {
                photos.set(String(photo.id), photo);
            }
        }

        console.log(`Photos found: ${photos.size}`);

        if (photos.size >= 200) break;
    }

    return Array.from(photos.values());
}

// ==========================================
// DOWNLOAD 100 UNIQUE IMAGES
// ==========================================

async function downloadUniqueImages() {
    const catalogue = await getPhotoCatalogue();

    const hashes = new Set();
    const ids = new Set();
    const images = [];

    let cursor = 0;

    async function worker() {
        while (true) {
            const index = cursor++;

            if (index >= catalogue.length) return;
            if (images.length >= TOTAL_LISTINGS) return;

            const photo = catalogue[index];
            const id = String(photo.id);

            if (ids.has(id)) continue;

            const url = `https://picsum.photos/id/${id}/1200/800`;

            try {
                const response = await fetch(url, {
                    redirect: "follow",
                    signal: AbortSignal.timeout(30000)
                });

                if (!response.ok) continue;

                const contentType =
                    response.headers.get("content-type") || "";

                if (!contentType.startsWith("image/")) continue;

                const buffer = Buffer.from(
                    await response.arrayBuffer()
                );

                if (buffer.length < 5000) continue;

                const hash = crypto
                    .createHash("sha256")
                    .update(buffer)
                    .digest("hex");

                if (images.length >= TOTAL_LISTINGS) return;
                if (hashes.has(hash)) continue;

                hashes.add(hash);
                ids.add(id);

                images.push({
                    url,
                    filename: `picsum-${id}-${hash.slice(0, 16)}`
                });

                console.log(
                    `Unique images verified: ${images.length}/100`
                );

            } catch (error) {
                console.log(`Skipping photo ${id}`);
            }
        }
    }

    await Promise.all(
        Array.from({ length: 6 }, () => worker())
    );

    if (images.length !== TOTAL_LISTINGS) {
        throw new Error(
            `Only ${images.length} unique images verified. Database unchanged.`
        );
    }

    console.log("\n100 unique images verified.");

    return images;
}

// ==========================================
// REPLACE OWNER'S LISTINGS
// ==========================================

async function saveListings(listings, images, ownerId) {
    // Delete only after all 100 images have been verified.
    const deleted = await Listing.deleteMany({
        owner: ownerId
    });

    console.log(
        `Previous listings deleted: ${deleted.deletedCount}`
    );

    const documents = listings.map((listing, index) => {
        const photo = images[index];

        return {
            ...listing,

            image: {
                url: photo.url,
                filename: photo.filename
            },

            images: [
                {
                    url: photo.url,
                    filename: photo.filename
                }
            ]
        };
    });

    await Listing.insertMany(documents, {
        ordered: true
    });

    console.log("100 listings inserted successfully.");
}

// ==========================================
// MAIN
// ==========================================

async function seedDatabase() {
    try {
        console.log("\n================================");
        console.log("       STAYIO SEED SCRIPT");
        console.log("================================");

        await mongoose.connect(MONGO_URI);

        console.log("MongoDB connected.");

        const owner = await User.findOne({
            email: new RegExp(`^${OWNER_EMAIL}$`, "i")
        });

        if (!owner) {
            throw new Error(
                `Owner ${OWNER_EMAIL} not found.`
            );
        }

        console.log(`Owner found: ${owner.username}`);

        const listings = generateListings(owner._id);

        console.log(`Prepared listings: ${listings.length}`);

        if (listings.length !== TOTAL_LISTINGS) {
            throw new Error("Listing count is not 100.");
        }

        console.log("\nDownloading 100 unique images...");

        // Verify all images before modifying the database.
        const images = await downloadUniqueImages();

        console.log("\nReplacing existing owner listings...");

        await saveListings(listings, images, owner._id);

        const totalOwnerListings =
            await Listing.countDocuments({
                owner: owner._id
            });

        const totalDatabaseListings =
            await Listing.countDocuments();

        console.log("\n================================");
        console.log("       STAYIO SEED COMPLETE");
        console.log("================================");

        console.log(
            `Owner listings: ${totalOwnerListings}`
        );

        console.log(
            `Total database listings: ${totalDatabaseListings}`
        );

        console.log("Destinations: 10");
        console.log("Unique images: 100");
        console.log("Images per listing: 1");

        console.log("================================");

    } catch (error) {
        console.error("\nSEED ERROR:");
        console.error(error.message);

        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();

        console.log("\nMongoDB connection closed.");
    }
}

seedDatabase();