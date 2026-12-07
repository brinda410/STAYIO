// End-to-end HTTP tests against a throwaway in-memory MongoDB.
// They need the MongoDB binary download used by mongodb-memory-server;
// if that isn't reachable the suite is skipped with a clear message.

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");

process.env.NODE_ENV = "test";

let mongod;
let app;
let mongoose;
let Listing;
let Reservation;
let User;
let completeExpiredReservations;
let request;
let skipReason = null;

const isoDay = (daysFromToday) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + daysFromToday);
    return date.toISOString().slice(0, 10);
};

const signup = async (agent, username) => {
    const res = await agent
        .post("/signup")
        .type("form")
        .send({
            username,
            email: `${username}@example.com`,
            password: "correct-horse-1"
        });

    assert.equal(res.status, 302);
    assert.equal(res.headers.location, "/listings");
};

const createListing = (ownerId, overrides = {}) =>
    Listing.create({
        title: "Sea View Villa",
        description: "Test stay",
        location: "Goa",
        country: "India",
        price: 4000,
        category: "Beach",
        propertyType: "Villa",
        owner: ownerId,
        ...overrides
    });

before(async () => {
    try {
        const { MongoMemoryServer } = require("mongodb-memory-server");
        mongod = await MongoMemoryServer.create();
    } catch (err) {
        skipReason = `in-memory MongoDB unavailable: ${err.message.split("\n")[0]}`;
        return;
    }

    process.env.MONGO_URL = mongod.getUri("stayio-test");

    request = require("supertest");
    mongoose = require("mongoose");
    ({ app, completeExpiredReservations } = require("../../app.js"));
    Listing = require("../../models/listing.js");
    Reservation = require("../../models/reservation.js");
    User = require("../../models/user.js");

    await mongoose.connect(process.env.MONGO_URL);
});

after(async () => {
    if (mongoose) await mongoose.disconnect();
    if (mongod) await mongod.stop();
});

describe("STAYIO HTTP", () => {
    it("reports healthy when the database is connected", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const res = await request(app).get("/healthz");

        assert.equal(res.status, 200);
        assert.equal(res.body.database, "connected");
    });

    it("renders a friendly 404 page", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const res = await request(app).get("/definitely-not-a-page");

        assert.equal(res.status, 404);
        assert.match(res.text, /couldn't find that page/);
    });

    it("redirects guests away from protected pages and back after login", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const agent = request.agent(app);
        await signup(agent, "returner");
        await agent.post("/logout");

        const blocked = await agent.get("/reservations");
        assert.equal(blocked.status, 302);
        assert.equal(blocked.headers.location, "/login");

        const login = await agent
            .post("/login")
            .type("form")
            .send({ username: "returner", password: "correct-horse-1" });

        assert.equal(login.status, 302);
        assert.equal(login.headers.location, "/reservations");
    });

    it("rejects a wrong password", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const res = await request(app)
            .post("/login")
            .type("form")
            .send({ username: "returner", password: "wrong-password" });

        assert.equal(res.headers.location, "/login");
    });

    it("blocks NoSQL operator injection on login", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const res = await request(app)
            .post("/login")
            .send({ username: { $ne: null }, password: { $ne: null } });

        assert.notEqual(res.headers.location, "/listings");
    });

    it("rejects weak passwords at signup", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const res = await request(app)
            .post("/signup")
            .type("form")
            .send({ username: "weak", email: "weak@example.com", password: "123" });

        assert.equal(res.headers.location, "/signup");
        assert.equal(await User.countDocuments({ username: "weak" }), 0);
    });

    describe("reservation lifecycle", () => {
        let host;
        let guest;
        let other;
        let listing;

        before(async () => {
            if (skipReason) return;

            host = request.agent(app);
            guest = request.agent(app);
            other = request.agent(app);

            await signup(host, "hosty");
            await signup(guest, "guesty");
            await signup(other, "othery");

            const hostUser = await User.findOne({ username: "hosty" });
            listing = await createListing(hostUser._id);
        });

        const book = (agent, checkIn, checkOut, extra = {}) =>
            agent
                .post("/reservations")
                .type("form")
                .send({
                    listingId: String(listing._id),
                    checkIn,
                    checkOut,
                    guests: 2,
                    ...extra
                });

        it("creates a pending reservation with the right price", async (t) => {
            if (skipReason) return t.skip(skipReason);

            const res = await book(guest, isoDay(10), isoDay(13));
            assert.equal(res.headers.location, "/reservations");

            const reservation = await Reservation.findOne({ listing: listing._id });
            assert.equal(reservation.status, "Pending");
            assert.equal(reservation.totalNights, 3);
            assert.equal(reservation.totalPrice, 12000);
        });

        it("refuses overlapping dates", async (t) => {
            if (skipReason) return t.skip(skipReason);

            const res = await book(other, isoDay(12), isoDay(15));

            assert.match(res.headers.location, /\/reservations\/new\//);
            assert.equal(await Reservation.countDocuments({ listing: listing._id }), 1);
        });

        it("allows a back-to-back stay starting on checkout day", async (t) => {
            if (skipReason) return t.skip(skipReason);

            const res = await book(other, isoDay(13), isoDay(15));

            assert.equal(res.headers.location, "/reservations");
            assert.equal(await Reservation.countDocuments({ listing: listing._id }), 2);
        });

        it("refuses check-in in the past and checkout before check-in", async (t) => {
            if (skipReason) return t.skip(skipReason);

            await book(guest, isoDay(-2), isoDay(1));
            await book(guest, isoDay(30), isoDay(29));

            assert.equal(await Reservation.countDocuments({ listing: listing._id }), 2);
        });

        it("stops hosts from booking their own property", async (t) => {
            if (skipReason) return t.skip(skipReason);

            const res = await book(host, isoDay(40), isoDay(42));

            assert.equal(res.headers.location, `/listings/${listing._id}`);
        });

        it("only the host can confirm a reservation", async (t) => {
            if (skipReason) return t.skip(skipReason);

            const reservation = await Reservation.findOne({
                listing: listing._id,
                status: "Pending"
            }).sort({ checkIn: 1 });

            await guest
                .patch(`/reservations/${reservation._id}/host-action`)
                .type("form")
                .send({ action: "confirm" });

            assert.equal((await Reservation.findById(reservation._id)).status, "Pending");

            await host
                .patch(`/reservations/${reservation._id}/host-action`)
                .type("form")
                .send({ action: "confirm" });

            assert.equal((await Reservation.findById(reservation._id)).status, "Confirmed");
        });

        it("marks confirmed stays as completed after checkout", async (t) => {
            if (skipReason) return t.skip(skipReason);

            const hostUser = await User.findOne({ username: "hosty" });
            const guestUser = await User.findOne({ username: "guesty" });

            const past = await Reservation.create({
                listing: listing._id,
                guest: guestUser._id,
                host: hostUser._id,
                checkIn: new Date(isoDay(-5)),
                checkOut: new Date(isoDay(-2)),
                guests: 1,
                pricePerNight: 4000,
                totalNights: 3,
                totalPrice: 12000,
                status: "Confirmed"
            });

            await completeExpiredReservations();

            assert.equal((await Reservation.findById(past._id)).status, "Completed");
        });
    });
});
