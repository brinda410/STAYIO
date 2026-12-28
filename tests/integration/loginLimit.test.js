// Login rate limiting against a throwaway in-memory MongoDB.
// Runs outside NODE_ENV=test because the limiter is switched off there.

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");

process.env.NODE_ENV = "development";

const PASSWORD = "correct-horse-1";
const MAX_FAILURES = 15;

let mongod;
let app;
let mongoose;
let User;
let request;
let skipReason = null;

// Each test uses its own client IP, so their counts don't mix.
const login = (client, ip, username, password) =>
    client
        .post("/login")
        .set("X-Forwarded-For", ip)
        .type("form")
        .send({ username, password });

const failLogins = async (client, ip, times) => {
    const statuses = [];

    for (let i = 0; i < times; i++) {
        const res = await login(client, ip, "victim", `wrong-${i}`);
        statuses.push(res.status);
    }

    return statuses;
};

before(async () => {
    try {
        const { MongoMemoryServer } = require("mongodb-memory-server");
        mongod = await MongoMemoryServer.create();
    } catch (err) {
        skipReason = `in-memory MongoDB unavailable: ${err.message.split("\n")[0]}`;
        return;
    }

    process.env.MONGO_URL = mongod.getUri("stayio-login-limit");
    console.log = () => {}; // silence the request logger

    request = require("supertest");
    mongoose = require("mongoose");
    ({ app } = require("../../app.js"));
    User = require("../../models/user.js");

    app.set("trust proxy", 1);
    await mongoose.connect(process.env.MONGO_URL);

    for (const username of ["victim", "attacker"]) {
        await User.register(
            new User({ username, email: `${username}@example.com` }),
            PASSWORD
        );
    }
});

after(async () => {
    if (mongoose) await mongoose.disconnect();
    if (mongod) await mongod.stop();
});

describe("login rate limit", () => {
    it("blocks an IP after 15 wrong passwords", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const ip = "203.0.113.1";
        const allowed = await failLogins(request(app), ip, MAX_FAILURES);
        const blocked = await login(request(app), ip, "victim", "wrong-again");

        assert.deepEqual(allowed, Array(MAX_FAILURES).fill(302));
        assert.equal(blocked.status, 429);
    });

    it("blocks guessing by someone signed in to another account", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const ip = "203.0.113.2";
        const attacker = request.agent(app);
        const signedIn = await login(attacker, ip, "attacker", PASSWORD);
        assert.equal(signedIn.headers.location, "/listings");

        await failLogins(attacker, ip, MAX_FAILURES);
        const blocked = await login(attacker, ip, "victim", "wrong-again");

        assert.equal(blocked.status, 429);
    });

    it("does not count successful logins", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const ip = "203.0.113.3";

        for (let i = 0; i <= MAX_FAILURES; i++) {
            const res = await login(request(app), ip, "victim", PASSWORD);
            assert.equal(res.headers.location, "/listings");
        }
    });

    it("does not count successful signups", async (t) => {
        if (skipReason) return t.skip(skipReason);

        for (let i = 0; i <= MAX_FAILURES; i++) {
            const res = await request(app)
                .post("/signup")
                .set("X-Forwarded-For", "203.0.113.4")
                .type("form")
                .send({
                    username: `newuser${i}`,
                    email: `newuser${i}@example.com`,
                    password: PASSWORD
                });

            assert.equal(res.headers.location, "/listings");
        }
    });
});
