const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// ==========================================
// CLOUDINARY IMAGE SCHEMA
// ==========================================

const imageSchema = new Schema(
    {
        url: {
            type: String,
            required: true
        },

        filename: {
            type: String,
            required: true
        }
    },
    {
        _id: false
    }
);


// ==========================================
// GEOJSON LOCATION SCHEMA
// ==========================================

const geometrySchema = new Schema(
    {
        type: {
            type: String,
            enum: ["Point"],
            default: "Point"
        },

        // GeoJSON coordinate order:
        // [longitude, latitude]
        coordinates: {
            type: [Number],
            default: undefined
        }
    },
    {
        _id: false
    }
);


// ==========================================
// LISTING SCHEMA
// ==========================================

const listingSchema = new Schema({

    // ======================================
    // BASIC LISTING DETAILS
    // ======================================

    title: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        trim: true
    },


    // ======================================
    // LEGACY SINGLE IMAGE
    // ======================================

    image: {
        filename: {
            type: String,
            default: "listingimage"
        },

        url: {
            type: String,
            default: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6"
        }
    },


    // ======================================
    // MULTIPLE CLOUDINARY IMAGES
    // ======================================

    images: {
        type: [imageSchema],
        default: []
    },


    // ======================================
    // PRICE
    // ======================================

    price: {
        type: Number,
        min: 0
    },


    // ======================================
    // LOCATION
    // ======================================

    location: {
        type: String,
        trim: true
    },

    country: {
        type: String,
        trim: true
    },


    // ======================================
    // LISTING CATEGORY
    // ======================================

    category: {
        type: String,

        enum: [
            "Beach",
            "Mountains",
            "Countryside",
            "Luxury",
            "City",
            "Camping",
            "Lakeside",
            "Island",
            "Other"
        ],

        default: "Other"
    },


    // ======================================
    // PROPERTY TYPE
    // ======================================

    propertyType: {
        type: String,

        enum: [
            "Entire Home",
            "Apartment",
            "Villa",
            "Cottage",
            "Hotel",
            "Guesthouse",
            "Cabin",
            "Other"
        ],

        default: "Other"
    },


    // ======================================
    // FEATURED LISTING
    // ======================================

    featured: {
        type: Boolean,
        default: false
    },


    // ======================================
    // MAPBOX COORDINATES
    // ======================================

    latitude: {
        type: Number,
        min: -90,
        max: 90
    },

    longitude: {
        type: Number,
        min: -180,
        max: 180
    },


    // GeoJSON Point for map markers
    geometry: {
        type: geometrySchema,
        default: undefined
    },


    // ======================================
    // LISTING OWNER
    // ======================================

    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },


    // ======================================
    // LISTING REVIEWS
    // ======================================

    reviews: [
        {
            type: Schema.Types.ObjectId,
            ref: "Review"
        }
    ]

}, {
    timestamps: true
});


// ==========================================
// DATABASE INDEXES
// ==========================================

// Geospatial search
listingSchema.index({
    geometry: "2dsphere"
});

// Location search
listingSchema.index({
    country: 1,
    location: 1
});

// Price filtering and sorting
listingSchema.index({
    price: 1
});

// Category filtering
listingSchema.index({
    category: 1
});

// Property type filtering
listingSchema.index({
    propertyType: 1
});

// Featured listings
listingSchema.index({
    featured: 1
});

// Newest listings
listingSchema.index({
    createdAt: -1
});


// ==========================================
// MODEL
// ==========================================

const Listing =
    mongoose.models.Listing ||
    mongoose.model("Listing", listingSchema);


module.exports = Listing;