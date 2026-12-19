# Scrapwale Bhaiya / Kabadi Bhaiya — Online Scrap Collection Platform (MVP v1.0)

MERN stack web application connecting households (B2C) and offices/shops (B2B) with partnered local scrap dealers in **Guwahati (Bharalumukh, Kumarpara)** and **Patna**.

## Repository Structure

```text
KabadUncle/
├── backend/                 # Node.js + Express.js REST API (API-first for Web & Phase 2 Mobile)
│   ├── src/
│   │   ├── config/          # Env, MongoDB, Cloudinary, Firebase Admin, Nodemailer
│   │   ├── controllers/     # Auth, Zones, RateCards, Bookings, Partner, Admin, QRCodes
│   │   ├── middleware/      # JWT auth, RBAC, rate limiting, Multer upload, error handler
│   │   ├── models/          # Mongoose schemas (User, Zone, RateCard, Booking, AdminQRCode)
│   │   ├── routes/          # /api/v1/* endpoints
│   │   ├── seeds/           # Pilot zones & multilingual rate cards seed script
│   │   ├── services/        # Settlement formula, receipt builder, Cloudinary & email helpers
│   │   ├── utils/           # ApiError, ApiResponse, asyncHandler, bookingCode generator
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
└── frontend/                # React (Vite) + Tailwind CSS + react-i18next
    ├── src/
    │   ├── api/             # Axios client with JWT interceptor
    │   ├── components/      # Shared Navbar, ProtectedRoute
    │   ├── context/         # AuthContext, CityContext
    │   ├── i18n/            # 5-language setup (en, as, hi, bn, bho)
    │   ├── locales/         # Translation JSON files
    │   ├── pages/           # Public/SEO, Customer, Partner, and Admin portals
    │   ├── routes/          # AppRoutes with RBAC & locality SEO URLs
    │   └── utils/           # Partner offline queue (localStorage) & settlement preview
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## Quick Start

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed    # Seeds Guwahati & Patna pilot zones + sample rate cards
npm run dev     # Starts API on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev     # Starts Vite dev server on http://localhost:5173
```

