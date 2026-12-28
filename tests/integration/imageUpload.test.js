// Photo uploads end to end: the real app, the real Cloudinary SDK and a local
// stand-in for Cloudinary's API, so nothing leaves this machine.

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const http = require("node:http");

process.env.NODE_ENV = "test";
process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
process.env.CLOUDINARY_API_KEY = "test-key";
process.env.CLOUDINARY_API_SECRET = "test-secret";

const PHOTO = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);

let mongod;
let cloud;
let calls = [];
let app;
let mongoose;
let Listing;
let request;
let agent;
let skipReason = null;

// Cloudinary's documented signature: sorted params + secret, hashed.
const signatureIsValid = (fields) => {
    const { signature, api_key, file, ...signed } = fields;
    const text = Object.keys(signed)
        .sort()
        .map(key => `${key}=${signed[key]}`)
        .join("&") + "test-secret";

    return ["sha1", "sha256"].some(algorithm =>
        crypto.createHash(algorithm).update(text).digest("hex") === signature
    );
};

const readFields = (body, contentType) => {
    const boundary = /boundary=(.+)$/.exec(contentType || "")?.[1];

    if (!boundary) {
        return Object.fromEntries(new URLSearchParams(body.toString()));
    }

    const fields = {};

    for (const part of body.toString("latin1").split(`--${boundary}`)) {
        const match = /name="([^"]+)"[\s\S]*?\r\n\r\n([\s\S]*)\r\n$/.exec(part);
        if (match) fields[match[1]] = match[2];
    }

    return fields;
};

const startCloud = () => new Promise(resolve => {
    const server = http.createServer((req, res) => {
        const chunks = [];
        req.on("data", chunk => chunks.push(chunk));
        req.on("end", () => {
            const fields = readFields(
                Buffer.concat(chunks),
                req.headers["content-type"]
            );
            const action = req.url.split("/").pop();
            calls.push({ action, fields });

            const publicId = `STAYIO_LISTINGS/photo${calls.length}`;
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify(action === "destroy"
                ? { result: "ok" }
                : {
                    public_id: publicId,
                    secure_url: `https://res.cloudinary.com/test-cloud/${publicId}.jpg`,
                    bytes: PHOTO.length
                }));
        });
    });

    server.listen(0, "127.0.0.1", () => resolve(server));
});

const postListing = (title) => agent
    .post("/listings")
    .field("listing[title]", title)
    .field("listing[description]", "Test stay")
    .field("listing[location]", "Goa")
    .field("listing[country]", "India")
    .field("listing[price]", "4000");

before(async () => {
    try {
        const { MongoMemoryServer } = require("mongodb-memory-server");
        mongod = await MongoMemoryServer.create();
    } catch (err) {
        skipReason = `in-memory MongoDB unavailable: ${err.message.split("\n")[0]}`;
        return;
    }

    process.env.MONGO_URL = mongod.getUri("stayio-upload-test");

    cloud = await startCloud();
    // The SDK chooses http or https when it loads, so set this before app.js.
    process.env.CLOUDINARY_URL =
        "cloudinary://test-key:test-secret@test-cloud" +
        `?upload_prefix=http://127.0.0.1:${cloud.address().port}`;

    request = require("supertest");
    mongoose = require("mongoose");
    ({ app } = require("../../app.js"));
    Listing = require("../../models/listing.js");

    await mongoose.connect(process.env.MONGO_URL);

    agent = request.agent(app);
    await agent.post("/signup").type("form").send({
        username: "photohost",
        email: "photohost@example.com",
        password: "correct-horse-1"
    });
});

beforeEach(() => { calls = []; });

after(async () => {
    if (mongoose) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    if (cloud) await new Promise(resolve => cloud.close(resolve));
});

describe("listing photos", () => {
    it("uploads each photo with a valid signature and saves its link", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const res = await postListing("Two photos")
            .attach("images", PHOTO, { filename: "a.jpg", contentType: "image/jpeg" })
            .attach("images", PHOTO, { filename: "b.jpg", contentType: "image/jpeg" });

        assert.equal(res.status, 302);

        const listing = await Listing.findOne({ title: "Two photos" });
        assert.equal(listing.images.length, 2);

        for (const image of listing.images) {
            assert.match(image.filename, /^STAYIO_LISTINGS\/photo\d$/);
            assert.equal(
                image.url,
                `https://res.cloudinary.com/test-cloud/${image.filename}.jpg`
            );
        }

        assert.equal(calls.length, 2);

        for (const { action, fields } of calls) {
            assert.equal(action, "upload");
            assert.equal(fields.folder, "STAYIO_LISTINGS");
            assert.equal(fields.allowed_formats, "jpg,jpeg,png,webp");
            assert.equal(
                fields.transformation,
                "c_limit,f_auto,h_1200,q_auto,w_1600"
            );
            assert.equal(fields.file, PHOTO.toString("latin1"));
            assert.ok(signatureIsValid(fields), "signature must be valid");
        }
    });

    it("refuses files that are not photos and uploads nothing", async (t) => {
        if (skipReason) return t.skip(skipReason);

        await postListing("Not a photo")
            .attach("images", Buffer.from("hello"), {
                filename: "a.txt",
                contentType: "text/plain"
            });

        assert.equal(calls.length, 0);
        assert.equal(await Listing.countDocuments({ title: "Not a photo" }), 0);
    });

    it("deletes the photos when the listing is deleted", async (t) => {
        if (skipReason) return t.skip(skipReason);

        await postListing("Short lived")
            .attach("images", PHOTO, { filename: "a.jpg", contentType: "image/jpeg" });

        const listing = await Listing.findOne({ title: "Short lived" });
        calls = [];

        await agent.delete(`/listings/${listing._id}`);

        assert.equal(await Listing.countDocuments({ title: "Short lived" }), 0);
        assert.deepEqual(
            calls.map(call => [call.action, call.fields.public_id]),
            [["destroy", listing.images[0].filename]]
        );
    });
});
