const test = require("node:test");
const assert = require("node:assert/strict");

const { sanitizeMongoInput } = require("../../utils/sanitize.js");
const { safeReturnTo } = require("../../utils/safeRedirect.js");

test("strips MongoDB operators from input", () => {
    const clean = sanitizeMongoInput({
        username: { $ne: null },
        password: { $gt: "" }
    });

    assert.deepEqual(clean, { username: {}, password: {} });
});

test("strips nested and dotted keys", () => {
    const clean = sanitizeMongoInput({
        listing: { title: "Villa", "owner.role": "admin", $where: "1" },
        tags: [{ $regex: ".*" }, "ok"]
    });

    assert.deepEqual(clean, {
        listing: { title: "Villa" },
        tags: [{}, "ok"]
    });
});

test("leaves normal values untouched", () => {
    const input = { title: "Sea View", price: 4500, amenities: ["wifi", "pool"] };

    assert.deepEqual(sanitizeMongoInput(input), input);
});

test("safeReturnTo only allows local paths", () => {
    assert.equal(safeReturnTo("/reservations"), "/reservations");
    assert.equal(safeReturnTo("//evil.com"), "/listings");
    assert.equal(safeReturnTo("https://evil.com"), "/listings");
    assert.equal(safeReturnTo(undefined), "/listings");
});
