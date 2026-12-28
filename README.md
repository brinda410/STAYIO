<div align="center">

# STAYIO

**Discover stays. Compare them honestly. Book without double-bookings.**

A full-stack accommodation marketplace with a rule-based recommendation engine, side-by-side comparison and a complete host/guest reservation lifecycle.

[![CI](https://github.com/brinda410/STAYIO/actions/workflows/ci.yml/badge.svg)](https://github.com/brinda410/STAYIO/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

### [Live demo → stayio-ao47.onrender.com](https://stayio-ao47.onrender.com)

<sub>Hosted on Render's free tier: the first request after a quiet period can take ~30–50 s while the server wakes up.</sub>

</div>

---

## Contents

- [Why STAYIO](#why-stayio)
- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture](#architecture)
- [Engineering decisions](#engineering-decisions)
- [Security](#security)
- [Testing](#testing)
- [Run it locally](#run-it-locally)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Roadmap](#roadmap)

---

## Why STAYIO

Most listing sites stop at "search and click". STAYIO adds the two things travellers actually struggle with, **deciding** and **booking safely**:

| Problem | What STAYIO does |
|---|---|
| Too many options | **SmartMatch** scores every stay against your destination, vibe, property type and budget, and explains *why* each one matched. |
| Hard to compare | **StayCompare** puts shortlisted stays side by side: price, location, category, property type and photos. |
| Double bookings | Every booking is checked for date overlap when it's **requested** and again when the host **confirms** it. |
| Hosts lose track | A host dashboard with Pending → Confirmed → Completed states, cancellation requests and notifications. |

---

## Screenshots

| Home | Discovery |
|---|---|
| <img src="https://github.com/user-attachments/assets/851cc7e9-7995-45ce-a73b-0dc48c815ce7" alt="Home page" /> | <img src="https://github.com/user-attachments/assets/dab34e46-1ff0-4282-be78-579546070774" alt="Listing discovery with filters" /> |

| Property details | Map and reviews |
|---|---|
| <img src="https://github.com/user-attachments/assets/ac48be81-203d-4d1b-bab2-2b8ee8b5f2e3" alt="Property details" /> | <img src="https://github.com/user-attachments/assets/2224a73b-d99b-4df9-bfaa-b11998f5ce9b" alt="Location map and reviews" /> |

| SmartMatch | StayCompare |
|---|---|
| <img src="https://github.com/user-attachments/assets/1dc2e305-bd3a-4193-a5d2-05716cccd9d9" alt="SmartMatch recommendations" /> | <img src="https://github.com/user-attachments/assets/b700e4a4-e205-4266-9c4f-c5f84435fdf9" alt="StayCompare side by side" /> |

| Guest reservations | Host dashboard |
|---|---|
| <img src="https://github.com/user-attachments/assets/e257f3ac-1f52-4f19-9898-9fc9dfd9508e" alt="Guest reservations" /> | <img src="https://github.com/user-attachments/assets/3475d269-7fe4-4116-aa7f-61e664136320" alt="Host reservation management" /> |

<details>
<summary><b>More screenshots</b></summary>

| | |
|---|---|
| <img src="https://github.com/user-attachments/assets/fbde0322-97b3-48ed-a253-67f514c0728b" alt="Home featured stays" /> | <img src="https://github.com/user-attachments/assets/79f4ef79-e0e3-47bf-b00e-e24b0e60e973" alt="Home categories" /> |
| <img src="https://github.com/user-attachments/assets/d2a0231c-15bf-4323-87d3-cd40812f6be8" alt="Filters and pagination" /> | <img src="https://github.com/user-attachments/assets/13c2fba9-e983-4c50-932f-deef38246980" alt="Gallery" /> |
| <img src="https://github.com/user-attachments/assets/c8183fb8-d9d1-4a2e-8ba2-3b0b6ea036a0" alt="Reviews" /> | <img src="https://github.com/user-attachments/assets/b363b808-d32e-4e57-a87b-4c4f0a2c4272" alt="Comparison table" /> |
| <img src="https://github.com/user-attachments/assets/2dfbe3cb-a027-417c-bd5e-f3ffba333b81" alt="Booking form" /> | <img src="https://github.com/user-attachments/assets/6bb43b16-17ab-49fa-9621-192197413e9d" alt="Reservation status" /> |
| <img src="https://github.com/user-attachments/assets/122c1994-7da3-4450-8b98-5d03a79e6883" alt="Cancellation request" /> | <img src="https://github.com/user-attachments/assets/bb7067a8-2969-4013-9d76-ad905b6418bb" alt="Wishlist" /> |
| <img src="https://github.com/user-attachments/assets/1b136658-5a09-4d2b-b9e4-0bdbd78fb3ac" alt="Create listing" /> | <img src="https://github.com/user-attachments/assets/60bbd764-b629-4de4-88f9-721ac8991a85" alt="Edit listing" /> |
| <img src="https://github.com/user-attachments/assets/81f281f0-3d03-40c4-b57f-af9d2af31e9b" alt="Host actions" /> | |

</details>

---

## Features

**For travellers**
- Search by keyword or location, filter by category, property type and price, sort, and paginate.
- **SmartMatch** recommendations with a 0–100 match score and human-readable reasons.
- **StayCompare** for side-by-side comparison of shortlisted stays.
- Wishlist, recently viewed stays, reviews with star ratings.
- Book with date validation, guest count limits and a live price total.
- Cancel pending bookings instantly, or request cancellation of confirmed ones.

**For hosts**
- Create, edit and delete listings with up to 10 photos (Cloudinary, auto-resized to WebP/AVIF).
- Addresses are geocoded with Mapbox and stored as GeoJSON with a `2dsphere` index.
- Confirm or reject requests, approve or deny cancellations, add a message to the guest.
- In-app notifications with unread counts for every booking event.

**Platform**
- Persistent login sessions stored in MongoDB.
- Confirmed stays are automatically marked **Completed** after checkout.
- `/healthz` endpoint for uptime checks, friendly error pages, CI on every push.

---

## Architecture

Server-rendered MVC: Express routes handle requests, Mongoose models own the data, and EJS templates render the pages.

```mermaid
flowchart LR
    U["Traveller / Host<br/>(browser)"] --> E

    subgraph E["Express 5 app"]
        direction TB
        MW["Helmet · rate limits · NoSQL sanitizer<br/>sessions · Passport"]
        R["Routes<br/>listings · reservations · reviews<br/>smart-match · compare · wishlist<br/>notifications · users"]
        V["EJS views"]
        MW --> R --> V
    end

    R --> M["Mongoose models"]
    M --> DB[("MongoDB Atlas<br/>data + sessions")]
    R --> C["Cloudinary<br/>photos"]
    R --> X["Mapbox<br/>geocoding + maps"]
    J["Completion job<br/>(every 60 s)"] --> DB
```

### Reservation lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending: guest requests
    Pending --> Confirmed: host confirms (overlap re-checked)
    Pending --> Rejected: host rejects
    Pending --> Cancelled: guest cancels
    Confirmed --> CancellationRequested: guest asks to cancel
    CancellationRequested --> Cancelled: host approves
    CancellationRequested --> Confirmed: host denies
    Confirmed --> Completed: checkout date passes
    Rejected --> [*]
    Cancelled --> [*]
    Completed --> [*]
```

### Data model

| Collection | Key fields | Notes |
|---|---|---|
| `users` | username, email, hash/salt, wishlist | Passwords hashed by passport-local-mongoose (PBKDF2). |
| `listings` | title, price, category, propertyType, images, geometry, owner, reviews | Indexes on `geometry` (2dsphere) and category. |
| `reservations` | listing, guest, host, checkIn, checkOut, price snapshot, status | Compound index `{listing, checkIn, checkOut, status}` makes overlap checks fast. |
| `reviews` | rating, comment, author, listing | |
| `notifications` | recipient, actor, type, isRead | Index on `{recipient, isRead}` for unread counts. |
| `sessions` | connect-mongo store | 7-day TTL, removed by MongoDB automatically. |

---

## Engineering decisions

**Overlap check, done twice.** Two stays overlap when `existing.checkIn < new.checkOut && existing.checkOut > new.checkIn`. Checkout day equal to the next check-in is allowed (same-day turnover). The check runs when a guest requests dates and again when the host confirms. So even if two guests request the same dates at once, only one can ever be confirmed.

**Dates are UTC midnight.** `YYYY-MM-DD` input is parsed strictly (`2027-02-30` is rejected) and stored as UTC midnight, so night counts don't shift with the server's timezone.

**Price snapshot.** A reservation stores `pricePerNight` and `totalPrice` when it's made, so a host editing the price later doesn't change existing bookings.

**SmartMatch is explainable.** It's a deterministic weighted score, not a black box:

| Signal | Points |
|---|---|
| Destination: exact / partial match | 35 / 25 |
| Category (Beach, Mountains, …) | 25 |
| Property type | 20 |
| Budget: within 15% → 20, 30% → 17, 50% → 14, cheaper → 10; up to 10% over → 5 | ≤ 20 |
| Featured listing bonus | 2 |

The logic lives in [`utils/smartMatch.js`](utils/smartMatch.js) and is unit-tested.

**One database pool.** The session store reuses Mongoose's connection instead of opening a second one, which matters on Atlas's free tier connection limits.

---

## Security

| Threat | Mitigation |
|---|---|
| NoSQL injection (`{"$ne": null}` logins) | Recursive sanitizer drops `$`-prefixed and dotted keys from every request body ([`utils/sanitize.js`](utils/sanitize.js)). |
| Brute-force login | 15 failed auth attempts per 15 min per IP; 500 requests per 15 min overall. |
| Session theft | `httpOnly`, `secure` (prod) and `sameSite=lax` cookies; session secret required in production. |
| CSRF | `sameSite=lax` cookies mean the browser won't send the session cookie on cross-site POST/PATCH/DELETE. |
| Open redirects | After login, users go back only to local paths ([`utils/safeRedirect.js`](utils/safeRedirect.js)). |
| Broken access control | Ownership middleware on listing edit/delete and review delete; host actions query `{_id, host: req.user._id}`. |
| Header-based attacks | Helmet headers, `x-powered-by` disabled, 1 MB body limit. |
| Leaking internals | Production error pages show a generic message; stack traces only in logs. |

---

## Testing

```bash
npm test
```

| Suite | What it covers |
|---|---|
| `tests/unit/smartMatch.test.js` | Scoring weights, partial matches, budget bands, the 100-point cap |
| `tests/unit/dates.test.js` | Strict date parsing, leap years, night counts, overlap and same-day turnover |
| `tests/unit/security.test.js` | NoSQL operator stripping, open-redirect protection |
| `tests/integration/app.test.js` | Real HTTP requests against an in-memory MongoDB: signup/login, wrong password, NoSQL login injection, protected-page redirect and return, booking price, overlap rejection, back-to-back stays, past dates, self-booking, host-only confirmation, auto-completion, 404 page |
| `tests/integration/loginLimit.test.js` | Blocking an IP after 15 wrong passwords, also when signed in to another account, behind Render's proxies or with a forged IP header; successful logins and signups don't count |

Integration tests use [`mongodb-memory-server`](https://github.com/typegoose/mongodb-memory-server), so no database setup is needed. GitHub Actions runs everything on each push.

---

## Run it locally

**Prerequisites:** Node.js 20.19+ and MongoDB (local or a free Atlas cluster). Cloudinary and Mapbox free accounts are needed for photo uploads and maps.

```bash
git clone https://github.com/brinda410/STAYIO.git
cd STAYIO
npm install
cp .env.example .env        # then fill in your values
npm run seed                # optional: sample listings
npm run dev                 # http://localhost:8080
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URL` | yes | MongoDB connection string (defaults to `mongodb://127.0.0.1:27017/stayio`) |
| `SESSION_SECRET` | in production | Signs the session cookie |
| `COOKIE_SECRET` | in production | Signs other cookies |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | for uploads | Listing photos |
| `MAP_TOKEN` | for maps | Mapbox public token |
| `PORT`, `NODE_ENV` | no | Default `8080` / `development` |

See [`.env.example`](.env.example). Never commit your `.env`.

---

## Deployment

Deployed on **Render (free)** with **MongoDB Atlas (free M0)**, Cloudinary and Mapbox.

The repo includes a [`render.yaml`](render.yaml) blueprint (build `npm ci --omit=dev`, start `npm start`, health check `/healthz`). Set `MONGO_URL`, the Cloudinary keys and `MAP_TOKEN` in the Render dashboard.

---

## Project structure

```text
STAYIO/
├── app.js                 # Express app: middleware, routes, error handling, startup
├── middleware.js          # isLoggedIn, isOwner, isReviewAuthor
├── cloudConfig.js         # Cloudinary + Multer storage
├── models/                # listing, user, review, reservation, notification
├── routes/                # one router per feature
├── utils/                 # pure, tested logic: smartMatch, dates, sanitize, safeRedirect
├── views/                 # EJS pages (layouts, includes, listings, users, reservations, …)
├── public/                # CSS, favicon
├── init/                  # sample data seeding (npm run seed)
├── scripts/               # bulk seeding (npm run seed:100)
├── tests/                 # unit + integration tests (node:test)
├── .github/workflows/     # CI
├── render.yaml            # Render blueprint
└── .env.example
```

---

## Roadmap

- Atomic booking with a MongoDB transaction, so two simultaneous requests can't both be stored as Pending.
- Availability calendar on the property page.
- Email notifications (Resend / Brevo free tier).
- Personalised SmartMatch weights learned from wishlists and past bookings.

---

## License

[MIT](LICENSE) © Brindashree R
