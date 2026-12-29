# EventFlow — Full-Stack Event Booking System

EventFlow is a clean, secure **MERN Stack** Event Booking System where users can browse upcoming events, reserve seats in real time, and cancel bookings anytime — while guaranteeing **zero overbooking** even when multiple users book the last seat at the same time.

---

## Real-World Use Cases

- **Conferences & Tech Meetups:** Manage limited auditorium seats with live availability counts.
- **Workshops & Bootcamps:** Let attendees book and cancel slots without manual spreadsheets.
- **Concerts & College Events:** Handle traffic spikes safely so two people never get the same last seat.
- **Internal Company Sessions:** Admins create/update events and track live occupancy; employees book their own seats.

---

## Key Features

### For Users (Attendees)
- Register and log in securely with **JWT + bcrypt** password hashing.
- Browse upcoming events in **Grid or List view**, search by title, and filter by availability (`All`, `Available`, `Selling fast`).
- Open full **Event Details** (`/events/:id`) with live seat counts, venue info, and shareable links.
- Book a seat with a clear confirmation modal — **no duplicate active bookings** allowed.
- View **My Bookings** dashboard with active/cancelled filters, booking reference IDs, and one-click cancellation (which frees the seat immediately).

### For Admins
- Dedicated **Admin Dashboard** (`/admin`) with live KPIs (total events, upcoming count, booked seats, occupancy rate).
- Create and edit events with strict validation (future dates, positive integer seats).
- Cannot reduce `totalSeats` below already booked seats or manually edit `bookedSeats`.

### Backend Reliability
- **Zero Overbooking:** Uses atomic MongoDB updates + multi-document **transactions**.
- **Safe Rebooking:** A unique partial index allows one active booking per user per event, while still letting users book again after cancelling.
- **Role-Based Security:** Backend enforces `admin` vs `user` permissions on every protected route.

---

## Tech Stack

- **Frontend:** React 18, Vite, JavaScript, React Router v6, Axios, Tailwind CSS
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT, `bcryptjs`, `express-validator`, `helmet`, `cors`
- **Testing:** Jest, Supertest, `mongodb-memory-server` (replica set mode)

---

## Frontend Pages

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page with live upcoming event preview |
| `/events` | Public | Search, filter, paginate, and switch Grid/List views |
| `/events/:id` | Public | Full event details, occupancy meter, share link & booking modal |
| `/login` | Public | Sign in with inline validation and password toggle |
| `/register` | Public | Create a standard `user` account |
| `/my-bookings` | Logged-in | View booking history, filter by status, cancel or rebook |
| `/admin` | Admin only | Manage events, capacity, and live seat occupancy |

---

## How Overbooking Is Prevented (Simple Explanation)

Normally, if two users check seats at the same time, both see `1 seat left` and both book it — causing overbooking.

EventFlow fixes this in **3 simple steps**:

1. **Atomic Seat Check & Increment:** MongoDB checks `bookedSeats < totalSeats` and adds `+1` in **one single atomic step**. Two requests cannot win the same seat.
2. **MongoDB Transaction:** Reserving the seat and creating the booking record happen together. If either step fails, MongoDB rolls everything back automatically.
3. **Unique Active Booking Index:** A database index on `{ user, event }` (only where `status: "active"`) blocks duplicate bookings from the same user — even if they double-click. After cancelling, they can book again cleanly.

---

## Folder Structure

```text
booking/
├── backend/
│   ├── scripts/seedAdmin.js      # Creates admin account from .env
│   ├── src/
│   │   ├── config/               # DB & env setup
│   │   ├── controllers/          # Request/response handlers
│   │   ├── middleware/           # JWT auth, role checks, error handler
│   │   ├── models/               # User, Event, Booking schemas & indexes
│   │   ├── routes/               # Express API routes
│   │   ├── services/             # Business logic & transactions
│   │   ├── utils/                # Helpers (JWT, errors, responses)
│   │   ├── validators/           # Input validation rules
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/api.test.js         # Automated API & concurrency tests
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/           # Reusable UI, modals, navbar, cards
│   │   ├── context/              # Auth & toast state
│   │   ├── hooks/                # Custom React hooks
│   │   ├── pages/                # All app pages
│   │   ├── services/             # Axios API layer
│   │   └── utils/                # Date formatting helpers
│   └── .env.example
├── postman/
│   └── EventBooking.postman_collection.json
├── docker-compose.yml            # Local MongoDB replica set (for transactions)
└── README.md
```

---

## Quick Setup Guide

### Prerequisites
- **Node.js** 18+
- **MongoDB Replica Set** (required for transactions):
  - Easiest: **Docker Desktop** with `docker compose up -d`
  - Or **MongoDB Atlas** (free tier works out of the box)

### 1. Start MongoDB (Replica Set)

If using Docker:

```bash
docker compose up -d
```

Connection string to use:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/event-booking?replicaSet=rs0
```

> Using local `mongod` instead of Docker? Start it with `mongod --replSet rs0 --dbpath /your/data/path`, then run `mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]})"` once.

### 2. Setup & Run Backend

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your values:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/event-booking?replicaSet=rs0
JWT_SECRET=your_random_secret_min_32_characters
JWT_EXPIRES_IN=7d
ADMIN_NAME=System Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe123!
CORS_ORIGIN=http://localhost:5173
NODE_ENV=development
```

Seed the admin account (safe to re-run — skips duplicates):

```bash
npm run seed:admin
```

Start the API server (`http://localhost:5000`):

```bash
npm run dev
```

### 3. Setup & Run Frontend

In a new terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## API Endpoints

All responses use a consistent JSON format:

```json
{ "success": true, "message": "...", "data": {} }
{ "success": false, "message": "..." }
```

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/register` | Public | Register user (always gets `user` role) |
| `POST` | `/api/auth/login` | Public | Log in and get JWT token |
| `GET` | `/api/auth/me` | Auth | Get current logged-in user |
| `GET` | `/api/events` | Public | List upcoming events (`page`, `limit`, `search`, `includePast`) |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/:id` | Admin | Update event (`bookedSeats` protected) |
| `POST` | `/api/events/:id/book` | Auth | Atomically reserve 1 seat |
| `GET` | `/api/bookings/my` | Auth | Get logged-in user's bookings |
| `PATCH` | `/api/bookings/:id/cancel` | Owner | Cancel booking and release seat |

---

## Running Automated Tests

Tests use **Jest**, **Supertest**, and an in-memory MongoDB replica set (`mongodb-memory-server`), covering auth, roles, validation, booking, cancellation, rebooking, and **concurrent race conditions** (10 users competing for 1 seat → only 1 succeeds):

```bash
cd backend
npm test
```

---

## Postman Collection

1. Open Postman → **Import** → select `postman/EventBooking.postman_collection.json`.
2. Ensure `baseUrl` is `http://localhost:5000`.
3. Run **Login Admin** or **Register/Login User** — tokens (`adminToken`, `userToken`), `eventId`, and `bookingId` are saved automatically.

---

## Security Notes

- Never commit `.env` files or real secrets.
- Passwords are always hashed with `bcryptjs` and never returned in API responses.
- Registration always forces `role: "user"` (client-sent roles are ignored).
- Frontend route guards are only for UX — all permissions are strictly enforced by the backend.
