const mongoose = require("mongoose");
const Schema = mongoose.Schema;

let passportLocalMongoose = require("passport-local-mongoose");

// Handle module exports
while (
    typeof passportLocalMongoose !== "function" &&
    passportLocalMongoose &&
    typeof passportLocalMongoose === "object" &&
    passportLocalMongoose.default
) {
    passportLocalMongoose = passportLocalMongoose.default;
}

if (typeof passportLocalMongoose !== "function") {
    throw new Error(
        "Could not load passport-local-mongoose correctly."
    );
}

const userSchema = new Schema({

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    // ======================================
    // USER WISHLIST
    // ======================================

    wishlist: [
        {
            type: Schema.Types.ObjectId,
            ref: "Listing"
        }
    ]

});

// Preserve username capitalization
userSchema.plugin(passportLocalMongoose, {
    usernameLowerCase: false
});

const User =
    mongoose.models.User ||
    mongoose.model("User", userSchema);

module.exports = User;