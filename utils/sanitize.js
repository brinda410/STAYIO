// Strips MongoDB operator keys ("$gt", "$where", ...) and dotted keys
// from user input so they can't be smuggled into queries.

const sanitizeMongoInput = (value) => {
    if (Array.isArray(value)) {
        return value.map(sanitizeMongoInput);
    }

    if (value && typeof value === "object") {
        const sanitized = {};

        for (const [key, item] of Object.entries(value)) {
            if (key.startsWith("$") || key.includes(".")) {
                continue;
            }

            sanitized[key] = sanitizeMongoInput(item);
        }

        return sanitized;
    }

    return value;
};

module.exports = { sanitizeMongoInput };
