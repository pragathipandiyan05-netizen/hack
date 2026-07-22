# Nalam AI - Backend

This is the **Node.js + Express + SQLite backend** for the Nalam AI Tamil Nadu Government Healthcare Portal.

## Structure
```
backend/
├── server.js       ← Express API server (entry point)
├── database.js     ← SQLite database setup and seed
├── nalam_ai.db     ← SQLite database file
├── package.json
└── node_modules/
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/register` | Citizen self-registration |
| GET | `/api/patient/:mobile` | Fetch patient by mobile |
| POST | `/api/book` | Book OP ticket |
| GET | `/api/ticket/:ticket_number` | Get ticket details |
| POST | `/api/admin/login` | Admin login |
| GET | `/api/admin/dashboard` | Admin stats (auth required) |
| GET | `/api/admin/bookings` | Bookings list with filters (auth required) |
| POST | `/api/admin/bookings/:id/status` | Update booking status (auth required) |

## Default Admin Credentials
- **Username:** `admin`
- **Password:** `admin123`

## How to Run

```bash
cd backend
npm install
node server.js
```

The server runs on **http://localhost:3000** and also serves the frontend from `../frontend/`.
