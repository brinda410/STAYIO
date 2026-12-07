// Only allow redirects back to local paths (prevents open redirects).
const safeReturnTo = (value) =>
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//")
        ? value
        : "/listings";

module.exports = { safeReturnTo };
