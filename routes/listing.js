const express = require("express");
const router = express.Router();

const multer = require("multer");

const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const Reservation = require("../models/reservation.js");

const { isLoggedIn, isOwner } = require("../middleware.js");

const { storage, cloudinary } = require("../cloudConfig.js");

// ============================================
// DISCOVERY CONFIGURATION
// ============================================

const CATEGORIES = [
    "Beach",
    "Mountains",
    "Countryside",
    "Luxury",
    "City",
    "Camping",
    "Lakeside",
    "Island",
    "Other"
];

const PROPERTY_TYPES = [
    "Entire Home",
    "Apartment",
    "Villa",
    "Cottage",
    "Hotel",
    "Guesthouse",
    "Cabin",
    "Other"
];

const LISTINGS_PER_PAGE = 9;
const MAX_RECENTLY_VIEWED = 8;

const ACTIVE_RESERVATION_STATUSES = [
    "Pending",
    "Confirmed",
    "Cancellation Requested"
];

// ============================================
// COUNTRY CACHE
// ============================================

// Cache countries to avoid running distinct()
// on every Explore page request.

const COUNTRY_CACHE_DURATION = 5 * 60 * 1000;

let countryCache = {
    data: null,
    expiresAt: 0
};

const getAvailableCountries = async () => {
    const now = Date.now();

    if (
        countryCache.data &&
        countryCache.expiresAt > now
    ) {
        return countryCache.data;
    }

    const countries = await Listing.distinct("country");

    const availableCountries = countries
        .filter(country =>
            typeof country === "string" &&
            country.trim() !== ""
        )
        .sort((a, b) => a.localeCompare(b));

    countryCache = {
        data: availableCountries,
        expiresAt: now + COUNTRY_CACHE_DURATION
    };

    return availableCountries;
};

const invalidateCountryCache = () => {
    countryCache = {
        data: null,
        expiresAt: 0
    };
};

// ============================================
// HELPER FUNCTIONS
// ============================================

const escapeRegex = (value = "") => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const getValidNumber = (value) => {
    if (value === undefined || value === "") {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number) && number >= 0
        ? number
        : null;
};

const getValidChoice = (value, choices) => {
    return choices.includes(value) ? value : "";
};

// ============================================
// RECENTLY VIEWED HELPER
// ============================================

const trackRecentlyViewed = (req, listingId) => {
    if (!req.session) return;

    const listingIdString = listingId.toString();

    const recentlyViewed = Array.isArray(
        req.session.recentlyViewed
    )
        ? req.session.recentlyViewed
        : [];

    const updatedRecentlyViewed = recentlyViewed.filter(
        id => id.toString() !== listingIdString
    );

    updatedRecentlyViewed.unshift(listingIdString);

    req.session.recentlyViewed = updatedRecentlyViewed.slice(
        0,
        MAX_RECENTLY_VIEWED
    );
};

// ============================================
// MAPBOX CONFIGURATION
// ============================================

const MAPBOX_TOKEN = process.env.MAP_TOKEN;

// ============================================
// MAPBOX GEOCODING FUNCTION
// ============================================

const geocodeAddress = async (location, country) => {
    let timeout;

    try {
        if (!MAPBOX_TOKEN) {
            console.error("Mapbox token is missing from .env");
            return null;
        }

        if (!location || !country) {
            return null;
        }

        const address = `${location}, ${country}`;

        const encodedAddress = encodeURIComponent(address);

        const url =
            `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodedAddress}.json` +
            `?access_token=${MAPBOX_TOKEN}&limit=1&types=place,locality,neighborhood,address,postcode`;

        const controller = new AbortController();

        timeout = setTimeout(() => {
            controller.abort();
        }, 8000);

        const response = await fetch(url, {
            signal: controller.signal
        });

        if (!response.ok) {
            console.error(
                "Mapbox API Error:",
                response.status
            );

            return null;
        }

        const data = await response.json();

        if (!data.features || data.features.length === 0) {
            console.log("Mapbox could not find:", address);
            return null;
        }

        const [longitude, latitude] = data.features[0].center;

        if (
            !Number.isFinite(longitude) ||
            !Number.isFinite(latitude)
        ) {
            return null;
        }

        return {
            latitude,
            longitude,
            geometry: {
                type: "Point",
                coordinates: [longitude, latitude]
            }
        };

    } catch (err) {
        if (err.name === "AbortError") {
            console.error("Mapbox request timed out.");
        } else {
            console.error("Geocoding Error:", err.message);
        }

        return null;

    } finally {
        if (timeout) {
            clearTimeout(timeout);
        }
    }
};

// ============================================
// MULTER CONFIGURATION
// ============================================

const upload = multer({
    storage,

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 10
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(
                new Error(
                    "Only JPG, PNG, and WEBP images are allowed."
                )
            );
        }
    }
});

// ============================================
// CLOUDINARY HELPER FUNCTIONS
// ============================================

const getCloudinaryImages = (files = []) => {
    return files.map(file => ({
        url: file.path,
        filename: file.filename
    }));
};

const getCloudinaryPublicIds = (listing) => {
    const publicIds = new Set();

    const possibleImages = [
        ...(listing.images || []),
        listing.image
    ];

    possibleImages.forEach(image => {
        if (
            image &&
            typeof image.filename === "string" &&
            image.filename.startsWith("STAYIO_LISTINGS/")
        ) {
            publicIds.add(image.filename);
        }
    });

    return [...publicIds];
};

const deleteCloudinaryImages = async (publicIds = []) => {
    if (!publicIds.length) return;

    const results = await Promise.allSettled(
        publicIds.map(publicId =>
            cloudinary.uploader.destroy(publicId)
        )
    );

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            console.error(
                `Failed to delete Cloudinary image ${publicIds[index]}:`,
                result.reason
            );
        }
    });
};

const cleanupUploadedFiles = async (files = []) => {
    const publicIds = files
        .map(file => file.filename)
        .filter(filename =>
            typeof filename === "string" &&
            filename.startsWith("STAYIO_LISTINGS/")
        );

    await deleteCloudinaryImages([...new Set(publicIds)]);
};

// ============================================
// MULTER ERROR HANDLER
// ============================================

const handleImageUpload = (req, res, next) => {
    upload.array("images", 10)(req, res, async err => {
        if (!err) {
            return next();
        }

        await cleanupUploadedFiles(req.files || []);

        console.error("Image Upload Error:", err);

        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") {
                req.flash(
                    "error",
                    "Each image must be smaller than 5 MB."
                );

            } else if (err.code === "LIMIT_FILE_COUNT") {
                req.flash(
                    "error",
                    "You can upload a maximum of 10 images."
                );

            } else {
                req.flash("error", err.message);
            }

        } else {
            req.flash(
                "error",
                err.message || "Image upload failed."
            );
        }

        const fallback =
            req.method === "PUT"
                ? `/listings/${req.params.id}/edit`
                : "/listings/new";

        return res.redirect(
            req.get("Referrer") || fallback
        );
    });
};

// ============================================
// BUILD DISCOVERY FILTERS
// ============================================

const buildListingFilters = query => {
    const filter = {};

    const search = String(
        query.search || ""
    ).trim().slice(0, 100);

    const country = String(
        query.country || ""
    ).trim().slice(0, 100);

    const category = getValidChoice(
        query.category,
        CATEGORIES
    );

    const propertyType = getValidChoice(
        query.propertyType,
        PROPERTY_TYPES
    );

    const minPrice = getValidNumber(query.minPrice);
    const maxPrice = getValidNumber(query.maxPrice);

    if (search) {
        const searchRegex = new RegExp(
            escapeRegex(search),
            "i"
        );

        filter.$or = [
            { title: searchRegex },
            { location: searchRegex },
            { country: searchRegex },
            { description: searchRegex }
        ];
    }

    if (country) {
        filter.country = new RegExp(
            `^${escapeRegex(country)}$`,
            "i"
        );
    }

    if (category) {
        if (category === "Other") {
            filter.$and = [
                ...(filter.$and || []),
                {
                    $or: [
                        { category: "Other" },
                        { category: { $exists: false } },
                        { category: null }
                    ]
                }
            ];

        } else {
            filter.category = category;
        }
    }

    if (propertyType) {
        if (propertyType === "Other") {
            filter.$and = [
                ...(filter.$and || []),
                {
                    $or: [
                        { propertyType: "Other" },
                        { propertyType: { $exists: false } },
                        { propertyType: null }
                    ]
                }
            ];

        } else {
            filter.propertyType = propertyType;
        }
    }

    if (
        minPrice !== null &&
        maxPrice !== null &&
        minPrice > maxPrice
    ) {
        // Ignore invalid price range.

    } else if (
        minPrice !== null ||
        maxPrice !== null
    ) {
        filter.price = {};

        if (minPrice !== null) {
            filter.price.$gte = minPrice;
        }

        if (maxPrice !== null) {
            filter.price.$lte = maxPrice;
        }
    }

    return {
        filter,

        filters: {
            search,
            country,
            category,
            propertyType,
            minPrice: minPrice ?? "",
            maxPrice: maxPrice ?? "",
            sort: query.sort || "recommended"
        }
    };
};

// ============================================
// GET ALL LISTINGS
// SEARCH + FILTERS + SORTING + PAGINATION
// + EXPLORE MAP DATA
// ============================================

router.get("/", async (req, res, next) => {
    try {
        const {
            filter,
            filters
        } = buildListingFilters(req.query);

        const allowedSorts = [
            "recommended",
            "price-low",
            "price-high",
            "newest"
        ];

        if (!allowedSorts.includes(filters.sort)) {
            filters.sort = "recommended";
        }

        let sortOption = {};

        switch (filters.sort) {
            case "price-low":
                sortOption = {
                    price: 1,
                    _id: -1
                };
                break;

            case "price-high":
                sortOption = {
                    price: -1,
                    _id: -1
                };
                break;

            case "newest":
                sortOption = {
                    _id: -1
                };
                break;

            default:
                sortOption = {
                    featured: -1,
                    _id: -1
                };
        }

        const requestedPage = Number.parseInt(
            req.query.page,
            10
        );

        const page =
            Number.isInteger(requestedPage) &&
            requestedPage > 0
                ? Math.min(requestedPage, 100000)
                : 1;

        // Map query: retrieve only the fields needed by the map.
        const mapFilter = {
            ...filter,

            "geometry.type": "Point",

            "geometry.coordinates.0": {
                $exists: true
            },

            "geometry.coordinates.1": {
                $exists: true
            }
        };

        // Run independent database operations concurrently.
        const [
            totalListings,
            mapListings,
            availableCountries
        ] = await Promise.all([
            Listing.countDocuments(filter),

            Listing.find(mapFilter)
                .select(
                    "title location country price category images image geometry latitude longitude"
                )
                .lean(),

            getAvailableCountries()
        ]);

        const totalPages = Math.max(
            1,
            Math.ceil(totalListings / LISTINGS_PER_PAGE)
        );

        const currentPage = Math.min(
            page,
            totalPages
        );

        // Fetch the requested page after calculating its valid range.
        const allListings = await Listing.find(filter)
            .sort(sortOption)
            .skip(
                (currentPage - 1) * LISTINGS_PER_PAGE
            )
            .limit(LISTINGS_PER_PAGE);

        res.render("listings/index.ejs", {
            allListings,
            mapListings,
            mapToken: MAPBOX_TOKEN || "",
            filters,
            countries: availableCountries,
            categories: CATEGORIES,
            propertyTypes: PROPERTY_TYPES,
            totalListings,
            currentPage,
            totalPages,
            hasPreviousPage: currentPage > 1,
            hasNextPage: currentPage < totalPages
        });

    } catch (err) {
        next(err);
    }
});

// ============================================
// RENDER NEW LISTING FORM
// ============================================

router.get("/new", isLoggedIn, (req, res) => {
    res.render("listings/new.ejs", {
        categories: CATEGORIES,
        propertyTypes: PROPERTY_TYPES
    });
});

// ============================================
// CREATE NEW LISTING
// ============================================

router.post(
    "/",
    isLoggedIn,
    handleImageUpload,
    async (req, res, next) => {
        try {
            const listingData = req.body.listing || {};

            const uploadedImages = getCloudinaryImages(
                req.files || []
            );

            const coordinates = await geocodeAddress(
                listingData.location,
                listingData.country
            );

            const category = getValidChoice(
                listingData.category,
                CATEGORIES
            ) || "Other";

            const propertyType = getValidChoice(
                listingData.propertyType,
                PROPERTY_TYPES
            ) || "Other";

            const listing = new Listing({
                title: listingData.title,
                description: listingData.description,
                price: listingData.price,
                location: listingData.location,
                country: listingData.country,
                category,
                propertyType,
                owner: req.user._id,
                images: uploadedImages,

                image: uploadedImages.length > 0
                    ? uploadedImages[0]
                    : {
                        url: listingData.image?.url ||
                            "https://images.unsplash.com/photo-1564013799919-ab600027ffc6",
                        filename: "listingimage"
                    },

                ...(coordinates || {})
            });

            await listing.save();

            invalidateCountryCache();

            req.flash(
                "success",
                coordinates
                    ? "Listing created successfully with its map location!"
                    : "Listing created successfully! Map coordinates could not be found."
            );

            return res.redirect(
                `/listings/${listing._id}`
            );

        } catch (err) {
            await cleanupUploadedFiles(req.files || []);

            console.error(
                "Create Listing Error:",
                err
            );

            req.flash(
                "error",
                "Unable to create listing."
            );

            return res.redirect("/listings/new");
        }
    }
);

// ============================================
// RENDER EDIT LISTING FORM
// ============================================

router.get(
    "/:id/edit",
    isLoggedIn,
    isOwner,
    (req, res) => {
        const listing = res.locals.listing;

        res.render("listings/edit.ejs", {
            listing,
            categories: CATEGORIES,
            propertyTypes: PROPERTY_TYPES
        });
    }
);

// ============================================
// UPDATE LISTING
// ============================================

router.put(
    "/:id",
    isLoggedIn,
    isOwner,
    handleImageUpload,
    async (req, res, next) => {
        const { id } = req.params;

        try {
            const listing = res.locals.listing;

            const listingData = req.body.listing || {};

            const oldCloudinaryIds =
                getCloudinaryPublicIds(listing);

            const uploadedImages = getCloudinaryImages(
                req.files || []
            );

            const oldLocation = listing.location;
            const oldCountry = listing.country;

            listing.title = listingData.title;
            listing.description = listingData.description;
            listing.price = listingData.price;
            listing.location = listingData.location;
            listing.country = listingData.country;

            listing.category =
                getValidChoice(
                    listingData.category,
                    CATEGORIES
                ) || "Other";

            listing.propertyType =
                getValidChoice(
                    listingData.propertyType,
                    PROPERTY_TYPES
                ) || "Other";

            if (uploadedImages.length > 0) {
                listing.images = uploadedImages;
                listing.image = uploadedImages[0];

            } else if (
                listing.images &&
                listing.images.length > 0
            ) {
                listing.image = listing.images[0];

            } else if (listingData.image?.url) {
                listing.image = {
                    url: listingData.image.url,
                    filename: "external-image"
                };
            }

            const addressChanged =
                oldLocation !== listing.location ||
                oldCountry !== listing.country;

            if (
                addressChanged ||
                !listing.geometry ||
                !listing.geometry.coordinates ||
                listing.geometry.coordinates.length !== 2
            ) {
                const coordinates = await geocodeAddress(
                    listing.location,
                    listing.country
                );

                if (coordinates) {
                    listing.latitude = coordinates.latitude;
                    listing.longitude = coordinates.longitude;
                    listing.geometry = coordinates.geometry;

                } else if (addressChanged) {
                    listing.latitude = undefined;
                    listing.longitude = undefined;
                    listing.geometry = undefined;
                }
            }

            await listing.save();

            invalidateCountryCache();

            const newCloudinaryIds = new Set(
                getCloudinaryPublicIds(listing)
            );

            const imagesToDelete = oldCloudinaryIds.filter(
                publicId => !newCloudinaryIds.has(publicId)
            );

            await deleteCloudinaryImages(imagesToDelete);

            req.flash(
                "success",
                "Listing updated successfully!"
            );

            return res.redirect(`/listings/${id}`);

        } catch (err) {
            await cleanupUploadedFiles(req.files || []);

            console.error(
                "Update Listing Error:",
                err
            );

            req.flash(
                "error",
                "Unable to update listing."
            );

            return res.redirect(
                `/listings/${id}/edit`
            );
        }
    }
);

// ============================================
// DELETE LISTING
// PROTECT ACTIVE RESERVATIONS
// ============================================

router.delete(
    "/:id",
    isLoggedIn,
    isOwner,
    async (req, res, next) => {
        try {
            const { id } = req.params;

            const listing = res.locals.listing;

            if (!listing) {
                req.flash(
                    "error",
                    "Listing not found!"
                );

                return res.redirect("/listings");
            }

            const activeReservationCount =
                await Reservation.countDocuments({
                    listing: id,

                    status: {
                        $in: ACTIVE_RESERVATION_STATUSES
                    }
                });

            if (activeReservationCount > 0) {
                req.flash(
                    "error",
                    `This property cannot be deleted because it has ${activeReservationCount} active reservation(s). Resolve all pending, confirmed, or cancellation-requested reservations first.`
                );

                return res.redirect(`/listings/${id}`);
            }

            const cloudinaryIds =
                getCloudinaryPublicIds(listing);

            await Listing.findByIdAndDelete(id);

            invalidateCountryCache();

            await Review.deleteMany({
                listing: id
            });

            await deleteCloudinaryImages(
                cloudinaryIds
            );

            req.flash(
                "success",
                "Listing, associated reviews, and uploaded images deleted successfully!"
            );

            return res.redirect("/listings");

        } catch (err) {
            console.error(
                "Delete Listing Error:",
                err
            );

            next(err);
        }
    }
);

// ============================================
// SHOW INDIVIDUAL LISTING
// + TRACK RECENTLY VIEWED
// ============================================

router.get(
    "/:id",
    async (req, res, next) => {
        try {
            const { id } = req.params;

            const listing = await Listing.findById(id)
                .populate({
                    path: "reviews",

                    populate: {
                        path: "author",
                        select: "username"
                    }
                })
                .populate({
                    path: "owner",
                    select: "username"
                });

            if (!listing) {
                req.flash(
                    "error",
                    "Listing not found!"
                );

                return res.redirect("/listings");
            }

            trackRecentlyViewed(
                req,
                listing._id
            );

            res.render("listings/show.ejs", {
                listing,
                mapToken: MAPBOX_TOKEN || ""
            });

        } catch (err) {
            next(err);
        }
    }
);

module.exports = router;