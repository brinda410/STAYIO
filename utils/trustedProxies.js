// Proxies allowed to report a visitor's IP in X-Forwarded-For. Render sends
// requests through Cloudflare and then an internal load balancer whose address
// changes, so trusting only the last hop gives a different IP every time.
// Express uses the last address outside these ranges, so entries a visitor
// adds to the header themselves are ignored.

// https://www.cloudflare.com/ips/ (checked December 2026)
const CLOUDFLARE = [
    "173.245.48.0/20",
    "103.21.244.0/22",
    "103.22.200.0/22",
    "103.31.4.0/22",
    "141.101.64.0/18",
    "108.162.192.0/18",
    "190.93.240.0/20",
    "188.114.96.0/20",
    "197.234.240.0/22",
    "198.41.128.0/17",
    "162.158.0.0/15",
    "104.16.0.0/13",
    "104.24.0.0/14",
    "172.64.0.0/13",
    "131.0.72.0/22",
    "2400:cb00::/32",
    "2606:4700::/32",
    "2803:f800::/32",
    "2405:b500::/32",
    "2405:8100::/32",
    "2a06:98c0::/29",
    "2c0f:f248::/32"
];

const TRUSTED_PROXIES = ["loopback", "linklocal", "uniquelocal", ...CLOUDFLARE];

module.exports = { TRUSTED_PROXIES };
