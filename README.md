# EventFlow — Full-Stack Event Booking System

A complete, production-minded Event Booking System built with the **MERN stack** (MongoDB, Express.js, React, Node.js). Designed with strict concurrency safety, MongoDB transactions, atomic seat reservation, JWT authentication, role-based access control, comprehensive validation, and automated API tests.

---

## Features

- **JWT Authentication & Authorization**: Registration (always forces `user` role), login with `bcryptjs` password hashing, `verifyToken` & `authorizeRoles` middleware, graceful expired-token handling on the frontend.
- **Admin Seeding**: Environment-variable-driven admin seed script with duplicate prevention and no hardcoded credentials.
- **Event Management**: Admin-only event creation and updates with strict validation (future dates, positive integer seats, immutable `bookedSeats`, `totalSeats >= bookedSeats` enforced atomically).
- **Public Event Discovery**: Paginated event listings with case-insensitive title search, real-time available seat counts, and automatic exclusion of past events (`includePast=true` supported for admin views).
- **Concurrency-Safe Bookings**: Atomic MongoDB conditional `findOneAndUpdate` combined with **MongoDB transactions** guarantees seats can never be overbooked under concurrent load.
- **Duplicate Active Booking Prevention**: Unique compound partial index on `{ user: 1, event: 1 }` filtered to `{ status: "active" }` allows users to cancel and rebook cleanly while prohibiting duplicate active bookings.
- **Atomic Booking Cancellation**: Owner-only cancellation inside a MongoDB transaction updates booking status to `cancelled` and atomically decrements `bookedSeats`.
- **Modern React Frontend**: Clean SaaS-style responsive UI with Tailwind CSS, search debouncing, pagination, toast notifications, protected routes, confirmation modals, and loading/error/empty states.
- **Automated Testing**: Jest + Supertest suite backed by `MongoMemoryReplSet` covering authentication, authorization, validation, cancellation, rebooking, and concurrent race conditions.
- **Postman Collection**: Ready-to-import collection with pre-configured variables, Bearer auth, auto-token capture scripts, and example responses.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js, Express.js, MongoDB, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `dotenv` |
| **Frontend** | React 18, Vite, JavaScript, Axios, React Router v6, Tailwind CSS |
| **Testing** | Jest, Supertest, `mongodb-memory-server` (replica set mode) |

---

## Folder Structure

```text
.
├── backend/
│   ├── scripts/
│   │   └── seedAdmin.js          # Idempotent admin seed script (env-driven)
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js             # MongoDB connection management
│   │   │   └── env.js            # Environment loading & validation
│   │   ├── controllers/          # Thin HTTP controllers
│   │   ├── middleware/           # Auth (JWT/roles), validation, error handler
│   │   ├── models/               # Mongoose schemas & indexes (User, Event, Booking)
│   │   ├── routes/               # Express route definitions
│   │   ├── services/             # Core business logic & transactions
│   │   ├── utils/                # AppError, API response helpers, JWT, regex escape
│   │   ├── validators/           # express-validator rules
│   │   ├── app.js                # Express app configuration
│   │   └── server.js             # Server bootstrap & index initialization
│   ├── tests/
│   │   └── api.test.js           # Automated API & concurrency test suite
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/           # Navbar, EventCard, EventFormModal, Pagination, etc.
│   │   ├── context/              # AuthContext, ToastContext
│   │   ├── hooks/                # useAuth, useToast, useDebounce
│   │   ├── pages/                # Events, Login, Register, MyBookings, AdminDashboard
│   │   ├── services/             # Axios instance & API wrappers
│   │   ├── App.jsx               # Router & layout
│   │   ├── index.css             # Tailwind CSS entry
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── postman/
│   └── EventBooking.postman_collection.json
├── docker-compose.yml            # Single-node MongoDB 7 replica set helper
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** >= 18 (tested on v24)
- **npm** >= 9
- **MongoDB configured as a Replica Set** (required for multi-document transactions)
  - Recommended: Docker Desktop, local MongoDB Community Server configured with `--replSet rs0`, or MongoDB Atlas (replica set enabled by default).

---

## MongoDB Replica Set Setup

MongoDB transactions require a **replica set** (even a single-node replica set). Choose one of the options below:

### Option 1: Docker Compose (Easiest)

From the project root:

```bash
docker compose up -d
```

Wait a few seconds for the healthcheck to initiate `rs0`, then verify:

```bash
docker exec -it event-booking-mongo mongosh --eval "rs.status().ok"
```

Use this connection string in `backend/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/event-booking?replicaSet=rs0
```

### Option 2: Local `mongod` Single-Node Replica Set

1. Start `mongod` with `--replSet rs0`:

   ```bash
   mongod --replSet rs0 --dbpath /path/to/data/db --port 27017
   ```

2. In a second terminal, initialize the replica set once using `mongosh`:

   ```bash
   mongosh --eval "rs.initiate({_id: 'rs0', members: [{_id: 0, host: '127.0.0.1:27017'}]})"
   ```

3. Use `MONGODB_URI=mongodb://127.0.0.1:27017/event-booking?replicaSet=rs0`.

### Option 3: MongoDB Atlas

Create a free cluster on MongoDB Atlas (replica set is enabled automatically) and copy your SRV connection string into `MONGODB_URI`.

---

## Installation & Setup

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your real values:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/event-booking?replicaSet=rs0
JWT_SECRET=your_random_secret_at_least_32_characters_long
JWT_EXPIRES_IN=7d
ADMIN_NAME=System Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe123!
CORS_ORIGIN=http://localhost:5173
NODE_ENV=development
```

> **Security Note:** Never commit `.env` files or real credentials to Git.

### 2. Seed the Admin Account

Once MongoDB is running and `backend/.env` is configured:

```bash
cd backend
npm run seed:admin
```

The script reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from environment variables, hashes the password using `bcryptjs`, prevents duplicate admin creation, and refuses to overwrite an existing non-admin account.

### 3. Run the Backend Server

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

The API will run at `http://localhost:5000`. Health check: `GET http://localhost:5000/api/health`.

### 4. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` requests to `http://localhost:5000` in development.

---

## API Endpoints

All responses follow a consistent JSON envelope:

```json
// Success
{
  "success": true,
  "message": "Event created successfully",
  "data": {}
}

// Error
{
  "success": false,
  "message": "No seats available for this event"
}
```

### Auth

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new account (always `role: "user"`) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT + safe user info |
| `GET` | `/api/auth/me` | Authenticated | Retrieve current authenticated user profile |

### Events

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events?page=1&limit=10&search=concert` | Public | Paginated list of upcoming events with search and `availableSeats`. Supports `includePast=true`. |
| `POST` | `/api/events` | Admin | Create a new future event |
| `PUT` | `/api/events/:id` | Admin | Update event fields (`bookedSeats` rejected; `totalSeats < bookedSeats` rejected) |

### Bookings

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically reserve 1 seat inside a MongoDB transaction |
| `GET` | `/api/bookings/my` | Authenticated | List logged-in user's bookings with populated event details |
| `PATCH` | `/api/bookings/:id/cancel` | Authenticated (Owner) | Atomically cancel booking and release the seat |

---

## Sample API Requests

### Register
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@example.com","password":"Password123!"}'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"Password123!"}'
```

### Create Event (Admin)
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_JWT>" \
  -d '{
    "title": "Tech Summit 2027",
    "description": "Annual engineering conference",
    "date": "2027-06-15T18:00:00.000Z",
    "venue": "Grand Hall",
    "totalSeats": 50
  }'
```

### Book a Seat
```bash
curl -X POST http://localhost:5000/api/events/<EVENT_ID>/book \
  -H "Authorization: Bearer <USER_JWT>"
```

### Cancel a Booking
```bash
curl -X PATCH http://localhost:5000/api/bookings/<BOOKING_ID>/cancel \
  -H "Authorization: Bearer <USER_JWT>"
```

---

## Authentication Explanation

1. On registration (`POST /api/auth/register`), passwords are hashed with `bcryptjs` (salt rounds: 12) in a Mongoose `pre('save')` hook. The role is hardcoded to `'user'`; any client-supplied `role` field is ignored.
2. On login (`POST /api/auth/login`), credentials are verified with `bcrypt.compare`. A signed HS256 JWT containing `{ sub: userId, role }` is returned alongside safe user fields (password hash is excluded via `select: false` and `toJSON` transforms).
3. Protected endpoints apply `verifyToken`, which validates the `Authorization: Bearer <token>` header, distinguishes expired vs. malformed tokens, and loads the live user record from MongoDB.
4. Admin endpoints additionally apply `authorizeRoles('admin')`, returning `403 Forbidden` to non-admin users. Frontend route guards improve UX only; security is strictly enforced on the backend.

---

## How Overbooking Is Prevented

A naive "read seats → check → increment" flow breaks under concurrent requests because multiple requests can read `bookedSeats = 0` simultaneously and both increment past `totalSeats`.

This system guarantees **zero overbooking** using three layered safeguards:

1. **Atomic Conditional Update (`Event.findOneAndUpdate`)**:
   ```js
   const reservedEvent = await Event.findOneAndUpdate(
     {
       _id: eventId,
       date: { $gt: now },
       $expr: { $lt: ['$bookedSeats', '$totalSeats'] },
     },
     { $inc: { bookedSeats: 1 } },
     { new: true, session }
   );
   ```
   MongoDB evaluates the predicate and increments `bookedSeats` atomically under a document write lock.

2. **MongoDB Multi-Document Transactions (`session.withTransaction`)**:
   Both the seat increment and `Booking.create(...)` execute inside a single ACID transaction. If booking creation fails (e.g., duplicate active booking), MongoDB **rolls back** the seat increment automatically. Transient write conflicts from competing requests are automatically retried against a fresh snapshot — losers immediately see `bookedSeats === totalSeats` and receive `409 Conflict`.

3. **Unique Compound Partial Index on Bookings**:
   ```js
   bookingSchema.index(
     { user: 1, event: 1 },
     {
       unique: true,
       partialFilterExpression: { status: 'active' },
     }
   );
   ```
   Enforces at the database level that a single user cannot hold multiple `active` bookings for the same event, while preserving cancelled history and allowing users to book again after cancelling.

4. **Atomic Seat Updates on Admin Edit & Cancellation**:
   - Admin `totalSeats` reduction uses `{ _id: eventId, bookedSeats: { $lte: updates.totalSeats } }`.
   - Cancellation checks `{ _id: bookingId, user: userId, status: 'active' }` and decrements `bookedSeats` with `{ bookedSeats: { $gt: 0 } }` inside a transaction.

---

## Running Automated Tests

The backend test suite uses **Jest**, **Supertest**, and **`mongodb-memory-server`** configured as a single-node WiredTiger replica set so transactions run identically to production:

```bash
cd backend
npm test
```

Test coverage includes:
- User registration, password hashing, forced `user` role, duplicate email (`409`), and field validation
- Login success/failure and invalid/expired JWT handling (`401`)
- Admin vs. user authorization (`403`) on event create/update
- Past-date, invalid seat count, direct `bookedSeats`, and `totalSeats < bookedSeats` rejection
- Public listing pagination, search, `availableSeats`, and past-event exclusion/identification
- Booking creation, duplicate active booking prevention (`409`), past event (`400`), full event (`409`), non-existent event (`404`), and invalid ObjectId (`400`)
- Booking ownership enforcement (`403`), double-cancel prevention (`409`), seat release, and rebooking after cancellation
- **Concurrency tests**:
  - 10 simultaneous users racing for 1 seat → exactly 1 succeeds, 9 get `409`
  - 12 simultaneous users racing for 3 seats → exactly 3 succeed, `bookedSeats === 3`
  - 5 simultaneous requests from the same user → exactly 1 succeeds, `bookedSeats === 1`

---

## Importing the Postman Collection

1. Open Postman.
2. Click **Import** → select `postman/EventBooking.postman_collection.json`.
3. Verify the collection variable `baseUrl` is set to `http://localhost:5000`.
4. Run **Auth → Login Admin** (after seeding admin) and **Auth → Register User** / **Login User** — test scripts automatically store `adminToken`, `userToken`, `eventId`, and `bookingId` in collection variables for subsequent requests.

---

## Screenshots

> Replace the placeholders below with screenshots captured from your running application.

- **Upcoming Events & Search:** `![Events Page](docs/screenshots/events-page.png)`
- **Login & Registration:** `![Auth Pages](docs/screenshots/login-page.png)`
- **My Bookings & Cancellation:** `![My Bookings Page](docs/screenshots/my-bookings.png)`
- **Admin Dashboard & Event Editor:** `![Admin Dashboard](docs/screenshots/admin-dashboard.png)`
