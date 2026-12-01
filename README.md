# STAYIO

### Discover stays. Explore places. Feel at home.

A full-stack accommodation discovery and reservation management platform.

**LIVE APPLICATION**

### [https://stayio-ao47.onrender.com](https://stayio-ao47.onrender.com)

Built with Node.js, Express, MongoDB, Mongoose, EJS and modern web technologies.

</div>

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Product Screenshots](#product-screenshots)
3. [Features and Implementations](#features-and-implementations)
4. [System Architecture](#system-architecture)
5. [Technology Stack](#technology-stack)
6. [Application Workflows](#application-workflows)
7. [Security and Reliability](#security-and-reliability)
8. [Database Design](#database-design)
9. [Project Structure](#project-structure)
10. [Installation and Setup](#installation-and-setup)
11. [Environment Configuration](#environment-configuration)
12. [Deployment](#deployment)
13. [Future Enhancements](#future-enhancements)
14. [License](#license)

---

## Project Overview

STAYIO is a full-stack accommodation discovery and reservation management platform designed to simplify how travellers discover, evaluate, and book places to stay.

The platform combines property discovery, location-based exploration, personalized recommendations, property comparison, and reservation management into a unified application.

Beyond conventional accommodation listings, STAYIO incorporates decision-support features that help travellers identify properties matching their preferences while providing property owners with tools to manage listings and reservations.

### Key Highlights

- Accommodation discovery with search, filtering, sorting and pagination.
- SmartMatch preference-based recommendation engine.
- StayCompare property comparison functionality.
- Complete reservation lifecycle management.
- Host-side property and reservation management.
- Wishlist and recently viewed property tracking.
- Reviews, ratings and notification functionality.
- Cloud-based image storage and map integration.
- Persistent authentication and session management.
- Production deployment using Render and MongoDB Atlas.

### Design Identity

STAYIO follows a minimal, premium visual identity inspired by modern travel and hospitality platforms.

| Color | Hex Code | Usage |
|---|---|---|
| Cream | `#F3EEE3` | Primary background |
| Ink Black | `#111111` | Typography and interface elements |
| Burnt Orange | `#D9541E` | Accents and highlights |

---

## Product Screenshots

The following sections showcase the application's major interfaces and functionality.

Replace each placeholder with an actual screenshot captured from the running application.

### 1. Homepage

The main landing page featuring STAYIO branding, navigation, property discovery and featured accommodation.

<img width="958" height="502" alt="Screenshot 2026-12-02 001618" src="https://github.com/user-attachments/assets/851cc7e9-7995-45ce-a73b-0dc48c815ce7" />
<img width="959" height="563" alt="Screenshot 2026-12-02 002005" src="https://github.com/user-attachments/assets/fbde0322-97b3-48ed-a253-67f514c0728b" />
<img width="959" height="563" alt="Screenshot 2026-12-02 001941" src="https://github.com/user-attachments/assets/79f4ef79-e0e3-47bf-b00e-e24b0e60e973" />


<p align="center">
  <img src="screenshots/homepage.png" width="100%" alt="STAYIO Homepage"/>
</p>

### 2. Accommodation Discovery

Property listings with search, filtering, sorting and pagination.

<img width="959" height="564" alt="Screenshot 2026-12-02 002157" src="https://github.com/user-attachments/assets/dab34e46-1ff0-4282-be78-579546070774" />
<img width="959" height="562" alt="Screenshot 2026-12-02 002221" src="https://github.com/user-attachments/assets/d2a0231c-15bf-4323-87d3-cd40812f6be8" />


<p align="center">
  <img src="screenshots/discovery.png" width="100%" alt="Accommodation Discovery"/>
</p>

### 3. Property Details

Detailed accommodation information, image gallery, pricing, location and customer reviews.

<img width="948" height="562" alt="Screenshot 2026-12-02 002319" src="https://github.com/user-attachments/assets/ac48be81-203d-4d1b-bab2-2b8ee8b5f2e3" />
<img width="956" height="505" alt="Screenshot 2026-12-02 002335" src="https://github.com/user-attachments/assets/13c2fba9-e983-4c50-932f-deef38246980" />
<img width="959" height="562" alt="Screenshot 2026-12-02 002730" src="https://github.com/user-attachments/assets/2224a73b-d99b-4df9-bfaa-b11998f5ce9b" />
<img width="959" height="563" alt="Screenshot 2026-12-02 002740" src="https://github.com/user-attachments/assets/c8183fb8-d9d1-4a2e-8ba2-3b0b6ea036a0" />

<p align="center">
  <img src="screenshots/property-details.png" width="100%" alt="Property Details"/>
</p>

### 4. SmartMatch Recommendations

Preference-based property recommendations using weighted matching logic.

<img width="959" height="564" alt="Screenshot 2026-12-02 002949" src="https://github.com/user-attachments/assets/1dc2e305-bd3a-4193-a5d2-05716cccd9d9" />

<p align="center">
  <img src="screenshots/smartmatch.png" width="100%" alt="SmartMatch Recommendations"/>
</p>

### 5. StayCompare

Side-by-side comparison of shortlisted accommodation options.

<img width="959" height="563" alt="Screenshot 2026-12-02 003100" src="https://github.com/user-attachments/assets/b700e4a4-e205-4266-9c4f-c5f84435fdf9" />
<img width="959" height="565" alt="Screenshot 2026-12-02 003109" src="https://github.com/user-attachments/assets/b363b808-d32e-4e57-a87b-4c4f0a2c4272" />

<p align="center">
  <img src="screenshots/staycompare.png" width="100%" alt="StayCompare"/>
</p>

### 6. Reservation Management

Reservation dashboard showing booking information and lifecycle statuses.

<img width="959" height="565" alt="Screenshot 2026-12-02 003315" src="https://github.com/user-attachments/assets/e257f3ac-1f52-4f19-9898-9fc9dfd9508e" />
<img width="959" height="566" alt="Screenshot 2026-12-02 003358" src="https://github.com/user-attachments/assets/2dfbe3cb-a027-417c-bd5e-f3ffba333b81" />
<img width="959" height="567" alt="Screenshot 2026-12-02 003459" src="https://github.com/user-attachments/assets/6bb43b16-17ab-49fa-9621-192197413e9d" />
<img width="959" height="562" alt="Screenshot 2026-12-02 003622" src="https://github.com/user-attachments/assets/122c1994-7da3-4450-8b98-5d03a79e6883" />
<p align="center">
  <img src="screenshots/reservations.png" width="100%" alt="Reservation Management"/>
</p>

### 7. Wishlist

Personalized collection of saved accommodation.

<img width="959" height="562" alt="Screenshot 2026-12-02 003926" src="https://github.com/user-attachments/assets/bb7067a8-2969-4013-9d76-ad905b6418bb" />

<p align="center">
  <img src="screenshots/wishlist.png" width="100%" alt="Wishlist"/>
</p>

### 8. Host Management

<img width="950" height="563" alt="Screenshot 2026-12-02 004023" src="https://github.com/user-attachments/assets/3475d269-7fe4-4116-aa7f-61e664136320" />
<img width="959" height="560" alt="Screenshot 2026-12-02 004030" src="https://github.com/user-attachments/assets/1b136658-5a09-4d2b-b9e4-0bdbd78fb3ac" />
<img width="959" height="560" alt="Screenshot 2026-12-02 004036" src="https://github.com/user-attachments/assets/60bbd764-b629-4de4-88f9-721ac8991a85" />
<img width="959" height="563" alt="Screenshot 2026-12-02 003609" src="https://github.com/user-attachments/assets/81f281f0-3d03-40c4-b57f-af9d2af31e9b" />
<img width="959" height="562" alt="Screenshot 2026-12-02 003622" src="https://github.com/user-attachments/assets/424e26dc-8574-41bc-9fad-e56b71768982" />

<p align="center">
  <img src="screenshots/host-management.png" width="100%" alt="Host Management"/>
</p>

---

## Features and Implementations

### 1. Accommodation Discovery and Listing Management

A complete property discovery and management system supporting both travellers and property owners.

**Traveller functionality**
- Browse available accommodation.
- Explore detailed property information.
- View property photographs, descriptions and pricing.
- Discover properties through search and filtering.
- Navigate through paginated listing results.

**Host functionality**
- Create accommodation listings.
- Update existing property information.
- Delete owned listings.
- Upload and manage property photographs.
- Maintain property descriptions and details.

### 2. Search, Filtering and Sorting

Provides multiple ways to narrow down accommodation choices.

- Keyword-based property search.
- Location-based discovery.
- Property filtering.
- Sorting of search results.
- Paginated accommodation listings.

### 3. SmartMatch Recommendation Engine

SmartMatch is a preference-based recommendation system designed to reduce the effort involved in finding suitable accommodation.

**Implementation**
- Evaluates property attributes against user preferences.
- Applies weighted matching logic.
- Calculates relevance based on selected criteria.
- Ranks properties according to matching results.
- Presents relevant accommodation recommendations.

SmartMatch introduces a recommendation layer beyond conventional keyword-based property discovery.

*Implementation note: SmartMatch currently uses a weighted, rule-based recommendation algorithm rather than a trained machine-learning model.*

### 4. StayCompare

A property comparison feature that helps travellers evaluate multiple accommodation options before making a reservation decision.

**Implementation**
- Shortlist properties for comparison.
- Compare relevant property attributes.
- Display accommodation options side by side.
- Support more informed property selection.

### 5. Reservation Lifecycle Management

STAYIO implements a structured reservation workflow covering the major stages of a booking.

**Supported reservation statuses**

| Status | Description |
|---|---|
| Pending | Reservation request submitted |
| Confirmed | Reservation accepted |
| Rejected | Reservation declined |
| Cancellation Requested | Guest has requested cancellation |
| Cancelled | Reservation cancelled |
| Completed | Stay has been completed |

**Additional functionality**
- Reservation creation.
- Guest reservation tracking.
- Host reservation management.
- Reservation confirmation and rejection.
- Cancellation request handling.
- Automatic completion of eligible reservations.

The application periodically checks confirmed reservations and marks eligible reservations as completed after their checkout date.

### 6. Wishlist Management

A personalized property-saving experience.

- Save accommodation for future consideration.
- Maintain a collection of preferred properties.
- Remove properties from the wishlist.
- Revisit saved accommodation.

### 7. Recently Viewed Properties

Provides continuity during the property discovery process.

- Tracks recently viewed properties.
- Provides convenient access to previously explored accommodation.
- Reduces repeated search and navigation.

### 8. Reviews and Ratings

Enables users to share feedback about accommodation.

- Submit property reviews.
- Associate reviews with their authors and listings.
- Display customer feedback.
- Manage reviews through dedicated routes.

### 9. Notification System

A notification system supporting user-facing application updates.

- Persistent notification records.
- Recipient-specific notifications.
- Read and unread notification tracking.
- Unread notification count.
- Shared notification data across application templates.

### 10. Location and Map Integration

Integrates geographical context into accommodation discovery.

- Mapbox integration.
- Location-aware property exploration.
- Geographical representation of accommodation listings.

### 11. Cloud-Based Image Management

Property photographs are managed using Cloudinary rather than relying on the application's local filesystem.

- Multer-based file upload handling.
- Cloudinary storage integration.
- Support for common image formats.
- Image transformations for optimized delivery.
- Centralized cloud media storage.

### 12. Authentication and User Management

- User registration.
- Login and logout.
- Passport Local authentication.
- Persistent login sessions.
- User-specific functionality.
- Authentication-aware application workflows.

---

## System Architecture

STAYIO follows a modular, server-rendered architecture with an MVC-oriented application structure.

The application separates presentation, request processing, business functionality, database operations and external integrations.

### High-Level Architecture

```mermaid
flowchart TB

    USER["Traveller / Host"]

    subgraph PRESENTATION["PRESENTATION LAYER"]
        EJS["EJS Templates"]
        CSS["Bootstrap 5 / Custom CSS"]
        JS["Client-side JavaScript"]
    end

    subgraph APPLICATION["APPLICATION LAYER"]
        APP["Node.js + Express Application"]
        MW["Middleware Pipeline"]

        subgraph ROUTES["ROUTE MODULES"]
            AUTH["Authentication"]
            LIST["Listings"]
            REVIEW["Reviews"]
            WISH["Wishlist"]
            MATCH["SmartMatch"]
            COMPARE["StayCompare"]
            RES["Reservations"]
            RECENT["Recently Viewed"]
            NOTIFY["Notifications"]
        end

        LOGIC["Application and Business Logic"]
    end

    subgraph DATA["DATA ACCESS LAYER"]
        MODELS["Mongoose Models"]
        DB[("MongoDB Atlas")]
        SESSION[("MongoDB Session Store")]
    end

    subgraph EXTERNAL["EXTERNAL SERVICES"]
        CLOUD["Cloudinary<br/>Image Storage"]
        MAP["Mapbox<br/>Maps and Location"]
    end

    USER --> PRESENTATION
    PRESENTATION --> APP
    APP --> MW
    MW --> ROUTES
    ROUTES --> LOGIC
    LOGIC --> MODELS
    MODELS <--> DB
    APP <--> SESSION
    LOGIC <--> CLOUD
    LOGIC <--> MAP
```

### Architectural Components

| Layer | Responsibility |
|---|---|
| Presentation Layer | Renders dynamic pages and handles user interactions |
| Application Layer | Processes HTTP requests and coordinates application functionality |
| Routing Layer | Organizes functionality into dedicated route modules |
| Middleware Layer | Handles authentication, sessions, request validation and shared processing |
| Data Access Layer | Uses Mongoose models to interact with MongoDB |
| Database Layer | Persists users, listings, reservations, reviews, notifications and sessions |
| External Integrations | Provides cloud image storage and location services |

### Request Processing Flow

1. A user interacts with the STAYIO interface.
2. The request reaches the Express application.
3. Middleware processes the incoming request.
4. The appropriate route handles the requested functionality.
5. Application logic performs the required operations.
6. Mongoose communicates with MongoDB when database access is required.
7. External services are invoked when needed.
8. Express renders the appropriate EJS template and returns the response.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Runtime | Node.js |
| Backend Framework | Express.js 5 |
| Database | MongoDB |
| ODM | Mongoose |
| Frontend Rendering | EJS |
| Template Layouts | EJS-Mate |
| Styling | Bootstrap 5, CSS |
| Client-side Functionality | JavaScript |
| Authentication | Passport.js |
| Authentication Strategy | Passport Local |
| Session Management | Express Session |
| Persistent Sessions | Connect-Mongo |
| Image Uploads | Multer |
| Cloud Media Storage | Cloudinary |
| Maps | Mapbox |
| Validation | Joi |
| HTTP Method Handling | Method Override |
| Flash Messages | Connect-Flash |
| Security Headers | Helmet |
| Rate Limiting | Express Rate Limit |
| Cookie Management | Cookie Parser |
| Deployment | Render |
| Version Control | Git and GitHub |

---

## Application Workflows

### 1. Authentication Workflow

```mermaid
flowchart TD
    A["User visits STAYIO"] --> B{"Authenticated?"}

    B -->|No| C["Register / Login"]
    C --> D["Passport Local Authentication"]
    D --> E{"Credentials valid?"}

    E -->|No| F["Authentication Error"]
    E -->|Yes| G["Create Persistent Session"]

    B -->|Yes| H["Access Application"]
    G --> H
```

### 2. Property Discovery Workflow

```mermaid
flowchart TD
    A["Explore Accommodation"] --> B["Search and Filter"]
    B --> C["View Property Results"]
    C --> D["Open Property Details"]

    D --> E["Save to Wishlist"]
    D --> F["Add to StayCompare"]

    A --> G["SmartMatch"]
    G --> H["Evaluate Preferences"]
    H --> I["Weighted Matching"]
    I --> J["Rank Recommended Properties"]
```

### 3. Reservation Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending

    Pending --> Confirmed: Host accepts
    Pending --> Rejected: Host declines

    Confirmed --> CancellationRequested: Guest requests cancellation

    CancellationRequested --> Cancelled: Cancellation approved
    CancellationRequested --> Confirmed: Request not approved

    Confirmed --> Completed: Checkout date passed

    Rejected --> [*]
    Cancelled --> [*]
    Completed --> [*]
```

---

## Security and Reliability

STAYIO incorporates multiple application-level security and reliability mechanisms.

### Authentication and Session Security

- Passport Local authentication.
- MongoDB-backed persistent sessions.
- HTTP-only session cookies.
- Secure cookies in production.
- Configurable session expiration.
- Production session-secret validation.
- Proxy-aware production configuration.

### HTTP Security

- Helmet security headers.
- Disabled Express technology fingerprinting.
- Request body size limits.
- Production-aware configuration.
- Controlled session cookie settings.

### Request Rate Limiting

Express Rate Limit controls excessive requests.

| Request Category | Limit | Time Window |
|---|---:|---|
| General requests | 500 | 15 minutes |
| Authentication submissions | 15 | 15 minutes |

### NoSQL Input Sanitization

A custom recursive input-sanitization middleware filters MongoDB operator-style keys and dot-notation keys from incoming request bodies.

This provides an additional application-level protection layer against malicious MongoDB query input.

### Application Reliability

- Centralized error handling.
- MongoDB connection validation at startup.
- Persistent session storage.
- Automated reservation completion checks.
- Environment-based production configuration.

---

## Database Design

STAYIO uses MongoDB with Mongoose as its Object Data Modeling layer.

The database is organized around the application's primary entities and their relationships.

### Core Data Entities

| Entity | Responsibility |
|---|---|
| User | Stores user and authentication-related information |
| Listing | Stores accommodation information, ownership, images and property details |
| Review | Stores property feedback and author associations |
| Reservation | Stores guest reservations and booking lifecycle information |
| Notification | Stores user-specific application notifications |
| Session | Stores persistent Express session data |

### Data Relationships

- Users can own multiple accommodation listings.
- Listings can contain multiple reviews.
- Reviews are associated with their authors and listings.
- Users can create and manage reservations.
- Reservations reference accommodation and guest information.
- Notifications are associated with their recipients.
- Sessions are maintained through the MongoDB session store.

The Mongoose schemas define the precise field structures and document references.

---

## Project Structure

```text
STAYIO/
│
├── config/
│   └── Database and application configuration
│
├── init/
│   └── Database initialization utilities
│
├── models/
│   ├── listing.js
│   ├── user.js
│   ├── review.js
│   ├── reservation.js
│   └── notification.js
│
├── routes/
│   ├── listing.js
│   ├── review.js
│   ├── user.js
│   ├── wishlist.js
│   ├── smartMatch.js
│   ├── compare.js
│   ├── recentlyViewed.js
│   ├── reservation.js
│   └── notifications.js
│
├── public/
│   ├── css/
│   ├── js/
│   ├── images/
│   └── favicon.svg
│
├── views/
│   ├── layouts/
│   ├── listings/
│   ├── users/
│   └── Shared EJS templates
│
├── app.js
├── cloudConfig.js
├── middleware.js
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

### Important Files

| File | Responsibility |
|---|---|
| `app.js` | Application entry point, middleware configuration, database connection, route registration and server startup |
| `cloudConfig.js` | Cloudinary configuration and upload storage |
| `middleware.js` | Shared application middleware |
| `models/` | Mongoose schemas and database models |
| `routes/` | Application route modules |
| `views/` | Dynamic EJS pages |
| `public/` | Frontend assets |
| `init/` | Database initialization utilities |

---

## Installation and Setup

Follow these instructions to run STAYIO locally.

### Prerequisites

- Node.js 20.19.0 or later.
- npm.
- MongoDB local installation or MongoDB Atlas.
- Cloudinary account.
- Mapbox access token.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/brinda410/STAYIO.git
```

### 2. Navigate to the Project

```bash
cd STAYIO
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root and configure the required application credentials.

See the Environment Configuration section below.

### 5. Start the Development Server

```bash
npm run dev
```

### 6. Start the Application

```bash
npm start
```

### 7. Access the Application

```text
http://localhost:8080
```

---

## Environment Configuration

STAYIO uses environment variables to separate application configuration from source code.

Example configuration:

```env
NODE_ENV=development
PORT=8080

MONGO_URL=mongodb://127.0.0.1:27017/wanderlust

SESSION_SECRET=your_session_secret
COOKIE_SECRET=your_cookie_secret

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

MAP_TOKEN=your_mapbox_access_token
```

Replace the placeholder values with your own credentials and ensure the variable names match the application's configuration.

**Security:** Never commit `.env` files, database credentials, API keys or application secrets to version control.

---

## Deployment

STAYIO is deployed using Render with MongoDB Atlas for cloud database connectivity.

### Deployment Configuration

| Component | Platform |
|---|---|
| Application Hosting | Render |
| Application Runtime | Node.js |
| Database | MongoDB Atlas |
| Image Storage | Cloudinary |
| Maps | Mapbox |
| Source Control | GitHub |

### Render Configuration

| Setting | Value |
|---|---|
| Build Command | `npm install` |
| Start Command | `npm start` |
| Runtime | Node.js |

### Production Environment Variables

Configure the required environment variables in the Render dashboard.

- `NODE_ENV`
- `MONGO_URL`
- `SESSION_SECRET`
- `COOKIE_SECRET`
- Cloudinary credentials
- Mapbox access token

The production application uses a cloud-hosted MongoDB connection and persistent session storage.

### Live Application

**https://stayio-ao47.onrender.com**

The application is hosted on Render's free instance. Initial requests after inactivity may take longer because of service spin-up.

---

## Future Enhancements

Potential areas for further development include:

- Expanded automated testing and regression coverage.
- More advanced recommendation personalization.
- Improved performance monitoring and observability.
- Additional accessibility improvements.
- Enhanced property discovery capabilities.
- Further database and application performance optimization.
- Expanded security testing.

---

## License

This project is licensed under the MIT License.

---

<div align="center">

# STAYIO

**Discover better stays. Create better journeys.**

</div>
