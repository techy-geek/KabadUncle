# Kabad Uncle — Redesign Audit

Audit date: 31 December 2026.  
Scope: read-only inspection of `KabadUncle/`. No application files were modified. Secret values from `.env` and `.env.local` are not recorded; only variable names are listed.

The brief described a static HTML, CSS, and vanilla JavaScript frontend. The code that actually ships is a React SPA. The audit below describes the repository as it exists.

Product names in the repo are mixed: **KabadUncle** (folder, package, API service id), **Scrapwale Bhaiya** (page title, header, emails), and **Kabadi Bhaiya** (backend package description).

---

## 1. Complete project architecture

```text
KabadiUncle/                          workspace root
└── KabadUncle/
    ├── README.md
    ├── .gitignore
    ├── backend/                      Express API (ES modules)
    │   ├── package.json
    │   ├── .env.example
    │   └── src/
    │       ├── server.js             connects MongoDB, listens on PORT
    │       ├── app.js                helmet, CORS, JSON, rate limit, /api/v1
    │       ├── config/               env, db, firebase-admin, cloudinary, nodemailer
    │       ├── models/               User, Zone, RateCard, Booking, AdminQRCode
    │       ├── routes/               mounts under /api/v1
    │       ├── controllers/
    │       ├── middleware/           JWT, RBAC, rate limit, multer, errors
    │       ├── services/             settlement, receipt, Cloudinary, email
    │       ├── seeds/seed.js         Guwahati + Patna zones and sample rates
    │       └── utils/
    └── frontend/                     React 19 + Vite 6 + Tailwind CSS 4
        ├── index.html                single shell; title "Scrapwale Bhaiya"
        ├── vercel.json               SPA rewrite to /index.html
        ├── vite.config.js            dev server :5173, proxies /api → :5000
        ├── .env.example
        └── src/
            ├── main.jsx              mounts App, loads i18n + index.css
            ├── App.jsx               LIVE router
            ├── index.css             Tailwind v4 @theme tokens
            ├── pages/                LIVE screens (default exports)
            ├── components/           MainLayout, ProtectedRoute, ReceiptModal, AdminAnalyticsTab
            ├── context/AuthContext.jsx
            ├── lib/api.js            LIVE fetch client
            ├── lib/firebase.js
            ├── i18n/index.js         inline 5-language strings (mostly unused by live pages)
            ├── data/mockData.js      offline fallback zones and rates
            ├── routes/AppRoutes.jsx  DEAD alternate router
            ├── pages/{public,customer,partner,admin}/   DEAD stubs / older pages
            ├── components/common/Navbar.jsx             DEAD (not mounted)
            ├── context/CityContext.jsx                  DEAD (provider never mounted)
            ├── api/axiosClient.js                       used only by dead RateCardPage
            ├── utils/offlineQueue.js                    not imported by live partner UI
            └── utils/settlement.js                      not imported by live partner UI
            └── locales/{en,as,hi,bn,bho}/translation.json  not loaded by i18n/index.js
```

### Runtime

| Layer | What runs |
| --- | --- |
| Browser | Vite SPA. `main.jsx` renders `App.jsx` inside `BrowserRouter` + `AuthProvider`. |
| API | Node ESM. `npm run dev` is `node --watch src/server.js`. Default port **5000**. |
| Data | MongoDB via Mongoose 8. No SQL schema. Seed script upserts pilot zones and rate cards. |
| Identity | Firebase Auth in the browser (phone OTP `+91` and Google popup). Backend verifies the Firebase ID token and issues its own JWT access + refresh tokens. |
| Files | Multer memory storage (images only, 5 MB). Cloudinary folders `kabaduncle/appliances`, `scale-proofs`, `deductions`, `qr-codes`. |
| Email | Nodemailer on completion. Skips silently when SMTP host or password is unset. |
| Frontend host | `frontend/vercel.json` rewrites every path to `index.html` so client routes work. No backend host config is in the repo. |

### Request path

```text
React page
  → frontend/src/lib/api.js  (fetch, Bearer accessToken or Firebase ID token)
  → {VITE_API_BASE_URL}/...
  → Express /api  (200 req / 15 min)  then /api/v1
  → route middleware (authenticate, authorizeRoles, multer)
  → controller
  → Mongoose model
  → { success, statusCode, data, message }
```

`ApiResponse` wraps successful payloads as `{ success, statusCode, data, message }`. Errors are `{ success: false, message, errors, stack? }`. Stack traces are included when `NODE_ENV=development`.

There is no test suite, no CI workflow for the app, and no shared component library beyond Tailwind utility classes.

### Live vs unused frontend

`main.jsx` imports `App.jsx` only. `App.jsx` does **not** import `AppRoutes.jsx`.

| Live (mounted) | Unused (still in the tree) |
| --- | --- |
| `pages/Home.jsx`, `RateCard.jsx`, `Login.jsx`, `BookPickup.jsx`, `Dashboard.jsx`, `PartnerDashboard.jsx`, `AdminDashboard.jsx`, `LocalSeoPage.jsx` | `routes/AppRoutes.jsx` and `pages/public/*`, `pages/customer/*`, `pages/partner/*`, `pages/admin/*` |
| `components/layout/MainLayout.jsx` | `components/common/Navbar.jsx` |
| `context/AuthContext.jsx` | `context/CityContext.jsx` (no `CityProvider` in `App`) |
| `lib/api.js` | `api/axiosClient.js` except via the dead rate page |
| `i18n/index.js` is initialized, but live pages hard-code English | `locales/*/translation.json` is a second, smaller dictionary that nothing loads |
| — | `utils/offlineQueue.js`, `utils/settlement.js` |

`AppRoutes.jsx` also imports `{ ProtectedRoute }` as a named export. The component is a default export, so that file would fail if it were wired back in. Several dead pages (`LoginPage`, `BookPickupPage`, `CustomerDashboardPage`, `PartnerDashboardPage`, `AdminDashboardPage`) are placeholders. `HomePage` and `RateCardPage` are older implementations with different SEO URLs (`/scrap-buyer-*` instead of `/scrap-pickup-*`).

`@supabase/supabase-js` is a frontend dependency and is not imported anywhere.

---

## 2. Existing pages and functionality

All live routes sit inside `MainLayout` (sticky header, city `<select>` for Guwahati/Patna, role chip, logout, mobile drawer, footer). City is React state in the layout and is passed with `useOutletContext()`. It is **not** written to `localStorage` (the unused `CityContext` does persist `selectedCity`).

| Route | Guard | Screen | What it does |
| --- | --- | --- | --- |
| `/` | Public | `Home.jsx` | Marketing hero for the selected city, three-step explainer, zone cards from **mock** `SERVICE_ZONES` (not the API). Links to `/book` and `/rates`. |
| `/rates` | Public | `RateCard.jsx` | Loads `GET /rate-cards?city=`. Category chips, search, standard vs appliance sections, working / non-working toggle, out-of-service badge. CTA to `/book`. |
| `/login` | Public | `Login.jsx` | Indian mobile OTP (invisible reCAPTCHA, element id `recaptcha-container`) and Google popup. On success always navigates to `/dashboard`, including partner and admin users. |
| `/book` | `customer`, `admin` | `BookPickup.jsx` | 3-step wizard: quantities + up to 2 photos per appliance, pincode/zone/date/slot/address, review, `POST /bookings` as `multipart/form-data`. |
| `/dashboard` | `customer`, `admin` | `Dashboard.jsx` | Summary KPIs, active vs history lists, detail modal, cancel, reschedule, digital receipt modal. |
| `/partner` | `partner`, `admin` | `PartnerDashboard.jsx` | Assigned jobs, measured quantities, deductions, scale photo, deduction photos, settlement + admin QR modal after submit. |
| `/admin` | `admin` | `AdminDashboard.jsx` | Tabs: Orders, Zones, Rate Editor, UPI QR, Analytics. |
| `/scrap-pickup-bharalumukh` | Public | `LocalSeoPage` | Static SEO copy, pincodes, landmarks. Sets `document.title` and meta description. |
| `/scrap-pickup-kumarpara` | Public | same | Friday–Saturday Kumarpara copy. |
| `/scrap-pickup-patna` | Public | same | Patna copy. |
| `*` | Public | inline placeholder | “404 – Page Not Found”. |

Header links: Rate Card, Book Pickup, and one portal link chosen from role (`/admin`, `/partner`, or `/dashboard`). Unauthenticated users hitting a guarded route are sent to `/login` and the attempted path is stored in location state. Login does not read that state, so the user is not returned to the page they wanted.

### Scrap rates (customer)

- Public list is city-scoped. Backend hides `isAvailable: false` unless `includeUnavailable=true` (the public page does not pass that flag).
- Seeded categories: `Paper`, `Plastic`, `Metals`, `Appliances/E-Waste`. Units `kg` or `piece`. Conditions `standard`, `working`, `non-working`.
- Prices are city-specific rupee amounts (`fixedPrice`). Appliance working and non-working are **separate rate-card documents** that share `itemName.en` and differ by `condition`.
- The live UI expects flat fields `name`, `price`, `workingPrice`, `nonWorkingPrice`, `isAppliance`. The API returns `itemName.{en,as,hi,bn,bho}`, `fixedPrice`, `condition`, `category`. Mock mode in `fetchRateCards` reshapes data; the live path does not. With `VITE_API_BASE_URL` set, names render blank and prices fall back to `₹0` unless a field happens to match. Category chip `Metal` will not match backend category `Metals`.
- Home zone cards are mock data and include localities (Fancy Bazar, Kankarbagh, Rajendra Nagar) that the seed does not create.

### Pickup booking (customer)

Wizard steps:

1. Estimated quantity per rate-card row. Appliance rows accept up to 2 images, 5 MB each.
2. Pincode chosen from a **hard-coded** `CITY_PINCODES` list (not from `Zone.pincodes`). `GET /zones/lookup` resolves the zone. Date defaults to tomorrow (UTC date string). `GET /zones/:id/availability` fills slots. Name, 10-digit phone, address (min 8 chars), landmark (min 3).
3. Review and submit.

Submit body (multipart): `customerName`, `customerPhone` (10 digits, no `+91`), `pincode`, `zoneId`, `slotDate`, `slotWindow`, `address` (landmark is concatenated into the address string; the separate `landmark` field is not sent), `estimatedItems` JSON `[{ rateCardId, quantity }]`, repeated `appliancePhotos` files.

A `notes` textarea exists in the form and is **not** appended to the request. The booking schema has no notes field.

Server rules that the UI must keep working with:

- At least one item.
- At most **3** bookings in `Pending Verification`, `Confirmed`, `Assigned`, or `Picked Up`.
- Zone must exist, not be paused, and contain the pincode.
- Date must fall on a zone `activeDays` value. Slot window must match a zone `timeSlots.window`.
- Slot capacity: count of non-cancelled bookings for that zone, UTC day, and window must be below `maxCapacity`.
- Each `rateCardId` must be an available rate in the zone’s city. Prices are copied into `lockedRates` and `estimatedItems.lockedPrice` at create time. Later rate edits do not change that booking.
- Appliance photo count cannot exceed `2 × appliance quantity`. Zero appliances means zero photos.
- New status is always `Pending Verification`. Booking code format is `SB-YYMMDD-XXXX` (`generateBookingCode`).

### Customer dashboard

- `GET /bookings/my/summary`: active count, completed count, sum of positive `netAmount`, kg from completed `actualItems` where `unit === 'kg'`, estimated CO₂ = kg × 1.8.
- `GET /bookings/my?view=active|history`.
- `GET /bookings/:id` detail modal.
- Cancel and reschedule via `PATCH /bookings/:id/modify`.
- Receipt via `GET /bookings/:id/receipt` inside `ReceiptModal`, only meaningful after status `Completed`.

Reschedule UI offers fixed windows `10:00 AM - 1:00 PM`, `1:00 PM - 4:00 PM`, `4:00 PM - 7:00 PM`. Seeded zones use `10:00 AM - 1:00 PM` and `2:00 PM - 5:00 PM`. The afternoon and evening options will be rejected by the API. The client cutoff helper (`isWithinTwoHourCutoff`) parses `h:mm AM/PM` from the slot string in local time. The server computes slot start as UTC hours minus 330 minutes and blocks changes inside two hours, except when status is already `Reschedule Required`.

### Partner portal

- `GET /partner/pickups` for bookings where `partnerId` is the logged-in partner.
- UI splits `Assigned`/`Confirmed` (actionable) from `Picked Up`/`Completed`. The API only allows weight submit when status is `Assigned` or `Picked Up`, so a `Confirmed` card cannot be submitted.
- Submit: `POST /partner/pickups/:id/submit` with `actualItems` JSON, one `scaleProofPhoto`, and up to 5 `deductionPhotos`.
- Each measured line needs `rateCardId`, quantity &gt; 0. A deduction needs a reason and a photo.
- Settlement is computed on the server from **locked** prices: line = price × qty − deduction, gross = sum of lines, doorstep fee = zone `doorstepFee` when gross &lt; `minOrderValue` (seed defaults ₹150 / ₹50), net = gross − fee. If net is negative, `paymentMode` becomes `AdminQR` and the newest active QR is returned.
- Status moves to `Picked Up`. Completion and the customer receipt happen only after admin settlement.
- Completed jobs mask the customer phone to the last four digits.
- `utils/offlineQueue.js` can stash payloads in `localStorage` under `partner_offline_pickup_queue`, but the live partner page never calls it. There is no replay-on-reconnect.

### Admin dashboard

Tabs and actions:

| Tab | Behavior |
| --- | --- |
| Orders | Filter by status and zone. Verify call outcome, assign a partner, complete with payment mode `UPI` / `Cash` / `AdminQR` and a reference id. |
| Zones | Lists Guwahati and Patna zones. Pause (optional `rescheduleToDate`) and resume via `PATCH /zones/:id/pause`. |
| Rate Editor | Create and patch rate cards. Payload uses `name`, `price`, `workingPrice`, `nonWorkingPrice`, categories `Metal`, `E-Waste`, `Large Appliances`. The schema requires `itemName.en`, `fixedPrice`, and category enum `Paper \| Plastic \| Metals \| Appliances/E-Waste`. |
| UPI QR | Upload `label`, `upiId`, file field `qrImage`. Toggle active. Cap is 3 active codes. |
| Analytics | `GET /admin/analytics`. Status chips match `{ _id, count }`. Gross KPI reads `totalGross` / `grossAmount`, while the API sends `totalGrossPayout`, so that card stays ₹0. Zone bars read `count`, while the API sends `totalBookings`, so bar widths stay 0. Daily rows read `count`, while the API sends `totalPickups`. Net payout does fall back to `totalNetAmount`. Doorstep fees match `totalDoorstepFees`. |

`PATCH /admin/users/:userId/block` exists and is not called by the UI. There is no screen to create partners or change a user’s role. New Firebase logins are always stored as `customer`. Partner and admin accounts have to be promoted in MongoDB.

### Language

`i18n` is initialized in `main.jsx` with English, Assamese, Hindi, Bengali, and Bhojpuri strings for nav, hero, rates, booking, and dashboard. Live pages do not call `useTranslation`, and the header has no language control. The unused `Navbar` does. Rate-card documents store all five languages; the live UI would show English only even after a field-mapping fix, because it never reads `itemName[lang]`.

---

## 3. API endpoints

Base path: `/api/v1`. Health: `GET /api/v1/health` → `{ status, service: "kabaduncle-api", timestamp }`.  
Anything else outside this router returns HTTP 404 `{ success: false, message: "Route not found" }`.

Auth header for protected routes: `Authorization: Bearer <access JWT>`.  
Role source is the MongoDB user loaded from the token subject, not the role claim alone. Blocked users receive 403.

Global limiter: 200 requests / 15 minutes on `/api`. Auth limiter: 25 / 15 minutes on login and refresh.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Liveness |
| POST | `/auth/firebase-login` | Public + auth limiter | Body `{ idToken, name?, preferredLanguage? }`. Verifies Firebase token, finds or creates `User`, stores refresh token, returns user + `accessToken` + `refreshToken`. |
| POST | `/auth/refresh` | Public + auth limiter | Body `{ refreshToken }`. Rotates both tokens if the stored hash-equivalent string matches. |
| GET | `/auth/me` | Any logged-in user | Current user document (refresh token excluded). |
| PATCH | `/auth/me` | Any logged-in user | Updates `name`, `preferredLanguage`, `addresses`. |
| GET | `/zones` | Public | Query `city`, `pincode`. City match is a prefix regex. |
| GET | `/zones/lookup` | Public | Query `pincode` required. 404 if unknown. If the zone is paused, HTTP 200 with `serviceable: false`. |
| GET | `/zones/:zoneId/availability` | Public | Query `date` optional (`YYYY-MM-DD`). Returns slot windows with `bookedCount` and `available`. |
| POST | `/zones` | admin | Create zone from body. |
| PATCH | `/zones/:zoneId` | admin | Update zone. |
| PATCH | `/zones/:zoneId/pause` | admin | Body `{ isPaused, rescheduleToDate? }`. When pausing with a date, open bookings in that zone move to `Reschedule Required` and that date. |
| GET | `/rate-cards` | Public | Query `city`, `category`, `includeUnavailable=true`. |
| POST | `/rate-cards` | admin | Create from body. Schema validators apply. |
| PATCH | `/rate-cards/:rateId` | admin | Partial update. |
| POST | `/bookings` | customer or admin | Multipart create. Field `appliancePhotos`, max 6 files. |
| GET | `/bookings/my` | customer | Query `status` or `view=active\|history`. |
| GET | `/bookings/my/summary` | customer | Dashboard totals. |
| GET | `/bookings/:bookingId` | customer | Owner check. Admin role check inside the handler is unreachable because the route rejects non-customers first. |
| PATCH | `/bookings/:bookingId/modify` | customer | Body `{ action: "cancel" \| "reschedule", newSlotDate?, newSlotWindow? }`. |
| GET | `/bookings/:bookingId/receipt` | customer or admin | JSON receipt after `Completed`. |
| GET | `/partner/pickups` | partner | Assigned bookings. Phone masked when completed. |
| POST | `/partner/pickups/:bookingId/submit` | partner | Multipart `actualItems`, `scaleProofPhoto` (max 1), `deductionPhotos` (max 5). |
| GET | `/admin/bookings` | admin | Query `status`, `zoneId`. Populates customer, partner, zone. |
| PATCH | `/admin/bookings/:bookingId/verify` | admin | Body `{ outcome }`. See status bugs below. |
| PATCH | `/admin/bookings/:bookingId/assign` | admin | Body `{ partnerId }`. Partner must have role `partner`. |
| PATCH | `/admin/bookings/:bookingId/complete` | admin | Body `{ paymentMode, paymentRefId }`. Requires `Picked Up` and a scale photo. Emails the customer when SMTP is configured. |
| GET | `/admin/partners` | admin | Users with role `partner`. |
| PATCH | `/admin/users/:userId/block` | admin | Toggles `isBlocked`. |
| GET | `/admin/analytics` | admin | Status counts, financial totals, kg by category, daily pickups, zone demand. |
| GET | `/qr-codes` | admin or partner | All QR documents, newest first. |
| POST | `/qr-codes` | admin | Multipart `qrImage` or body `qrImageUrl`, plus `label`, `upiId`. |
| PATCH | `/qr-codes/:qrId/toggle` | admin | Flips `isActive`. Refuses a fourth active code. |

There is no delete route for users, bookings, zones, rates, or QR codes. There is no payment-gateway webhook. UPI is a manually typed reference.

### Booking status machine (intended)

```text
Pending Verification
  → Confirmed          (admin phone verification)
  → Assigned           (admin assigns partner)
  → Picked Up          (partner submits weights)
  → Completed          (admin confirms payment; receipt issued)
  → Cancelled          (customer, or admin verification)
  → Reschedule Required (zone pause, or intended admin outcome)
```

Customer cancel/reschedule is refused for `Picked Up`, `Completed`, and `Cancelled`. A successful reschedule clears `partnerId` and returns the booking to `Pending Verification`.

---

## 4. Database models and relationships

Database name comes from `MONGODB_URI` (example path `kabaduncle`). Five collections. Relationships are ObjectId references, not enforced foreign keys.

### User

| Field | Notes |
| --- | --- |
| `name` | Required |
| `phone` | Sparse index. Not unique. |
| `email` | Sparse index, lowercased. Not unique. |
| `firebaseUid` | Unique, sparse |
| `role` | `customer` (default), `partner`, `admin` |
| `preferredLanguage` | `en`, `as`, `hi`, `bn`, `bho` |
| `addresses[]` | `label`, `addressLine`, `landmark`, `pincode`, `zoneId → Zone` |
| `isBlocked` | Default false. Checked on login and on every authenticated request. |
| `refreshToken` | Stored in clear text, `select: false` |
| timestamps | `createdAt`, `updatedAt` |

### Zone

`city`, `zoneName`, unique `slug`, `pincodes[]`, `activeDays[]` (weekday names), `timeSlots[]` (`window`, `startHour`, `maxCapacity`), `isPaused`, `minOrderValue` (default 150), `doorstepFee` (default 50).

Seeded pilots:

| City | Zone | Slug | Pincodes | Days | Slots (capacity) |
| --- | --- | --- | --- | --- | --- |
| Guwahati | Bharalumukh | `scrap-buyer-bharalumukh-guwahati` | 781009 | Mon–Thu | 10:00 AM–1:00 PM (10), 2:00 PM–5:00 PM (10) |
| Guwahati | Kumarpara | `scrap-buyer-kumarpara` | 781001 | Fri–Sat | same windows, capacity 8 |
| Patna | Patna Pilot Zone | `scrap-buyer-patna` | 800001, 800002, 800013 | Mon–Sat | same windows, capacity 12 |

SEO pages and the booking pincode dropdown list extra pincodes (781005, 781024, 800020, 800025) that are **not** on these zones. Lookup for those codes returns not serviceable.

### RateCard

`city`, `category` enum, `itemName` `{ en, as, hi, bn, bho }`, `unit` `kg|piece`, `condition` `standard|working|non-working`, `fixedPrice`, `isAvailable`. Unique index on `(city, itemName.en, condition)`.

No foreign key to Zone. City string is the join key used when locking prices.

### Booking

| Field | Relation / meaning |
| --- | --- |
| `bookingCode` | Unique public id |
| `customerId` | → User |
| `partnerId` | → User, nullable |
| `zoneId` | → Zone |
| customer snapshot | `customerName`, `customerPhone`, `address`, `landmark`, `pincode` |
| schedule | `slotDate`, `slotWindow` |
| `estimatedItems[]` | Embedded copy: `rateCardId → RateCard`, name, category, unit, condition, `lockedPrice`, quantity, deductions, `lineTotal` |
| `lockedRates[]` | Price snapshot used at weigh-in |
| `actualItems[]` | Same shape, filled by the partner |
| `appliancePhotos[]`, `scaleProofPhoto` | Cloudinary URLs |
| money | `grossAmount`, `doorstepFeeApplied`, `netAmount` |
| payment | `paymentMode` `UPI \| Cash \| AdminQR \| null`, `paymentRefId` |
| verification | `phoneVerifiedAt`, `verifiedByAdminId → User` |
| `status` | enum listed above |
| `receiptUrl` | Set to `receipts/<bookingId>` on complete. Not a file URL. Receipt content is built in JSON by `buildDigitalReceipt`. |

### AdminQRCode

`label`, `upiId`, `qrImageUrl`, `isActive`. No owner reference. Partner submit returns the latest active document when the customer owes money (negative net).

### Relationship sketch

```text
User 1──* Booking.customerId
User 1──* Booking.partnerId
User 1──* Booking.verifiedByAdminId
Zone 1──* Booking.zoneId
Zone 1──* User.addresses.zoneId
RateCard 1──* Booking.estimatedItems.rateCardId
RateCard 1──* Booking.actualItems.rateCardId
RateCard 1──* Booking.lockedRates.rateCardId
AdminQRCode     referenced only at response time, not stored on Booking
```

---

## 5. Frontend-to-backend integration mapping

Live client: `frontend/src/lib/api.js`.  
Base URL: `VITE_API_BASE_URL`, normalized so it ends in `/api/v1`. If the variable is empty, zone lookup, availability, and rate cards fall back to `mockData.js`. Booking, dashboard, partner, and admin calls do not have mock fallbacks; they request a relative URL and fail.

| UI action | Client function | HTTP |
| --- | --- | --- |
| Firebase session established | `AuthContext` `POST /auth/firebase-login` | Stores `localStorage.accessToken` only. Refresh token is discarded. |
| Header logout | `signOut` + remove `accessToken` | No server logout. Old refresh token remains on the user until the next login overwrites it. |
| Home zones | none | `SERVICE_ZONES` mock |
| Rate page load | `fetchRateCards(city)` | `GET /rate-cards?city=` |
| Booking pincode | `lookupZoneByPincode` | `GET /zones/lookup?pincode=` |
| Booking slots | `fetchZoneAvailability` | `GET /zones/:zoneId/availability?date=` |
| Booking submit | `createBooking(FormData)` | `POST /bookings` |
| Dashboard lists | `fetchMyBookings`, `fetchMySummary`, `fetchBookingById` | `GET /bookings/my`, `/my/summary`, `/:id` |
| Cancel / reschedule | `modifyBooking` | `PATCH /bookings/:id/modify` |
| Receipt | `fetchBookingReceipt` | `GET /bookings/:id/receipt` |
| Partner list / submit | `fetchPartnerPickups`, `submitPartnerPickup` | `GET /partner/pickups`, `POST .../submit` |
| Admin orders | `fetchAdminBookings`, `verifyAdminBooking`, `assignPartner`, `completeAdminBooking` | admin booking routes |
| Admin zones | `fetchZones`, `pauseZone` | `GET /zones`, `PATCH /zones/:id/pause` |
| Admin rates | `fetchRateCards`, `createRateCard`, `updateRateCard` | rate-card routes |
| Admin QR | `fetchQrCodes`, `createQrCode`, `toggleQrCode` | `/qr-codes` |
| Analytics | `fetchAdminAnalytics` | `GET /admin/analytics` |
| Profile edit | none in the live UI | `PATCH /auth/me` is unused |
| Block user | none | `PATCH /admin/users/:id/block` is unused |
| Token refresh | none | `POST /auth/refresh` is unused |

`request()` sends `Content-Type: application/json` unless the body is `FormData`. On 401 it does not refresh the access token. If `accessToken` is missing it sends the Firebase ID token, which `jwt.verify` will reject.

`normalizeBooking` maps `_id → id`, `slotDate → date`, `slotWindow → slot`, `netAmount → finalPayout`. It reads `zoneId.name`, but zones expose `zoneName`, so the zone label on cards is often blank. Weight sums `item.weight || item.quantity`.

Axios client (`src/api/axiosClient.js`) attaches the same `accessToken` and is only used by the unmounted `RateCardPage`.

---

## 6. Features that must not break

Treat these as the behavioral contract for the redesign. Visual replacement is safe. Changing routes, status names, or settlement math is not, unless both sides change together.

1. **Public rate card by city**, including hiding unavailable items, and showing working vs non-working appliance prices as distinct locked prices.
2. **Price lock at booking time.** Partner settlement must use `lockedRates` / `lockedPrice`, not the rate card’s current price.
3. **Pincode serviceability** against `Zone.pincodes`, pause flag, operating weekdays, and slot windows.
4. **Slot capacity** counted per zone + calendar day + `slotWindow`, ignoring `Cancelled`.
5. **Three-active-booking cap** per customer.
6. **Appliance photo rule:** at most two images per appliance unit, images only, 5 MB, stored and returned as URLs.
7. **Status progression** `Pending Verification → Confirmed → Assigned → Picked Up → Completed`, plus `Cancelled` and `Reschedule Required`, including the two-hour customer cutoff and the zone-pause bulk reschedule.
8. **Partner weigh-in:** mandatory scale photo, deduction reason + photo, doorstep fee when gross is under `minOrderValue`, negative net surfacing an active admin UPI QR.
9. **Admin phone verify, partner assign, and complete.** Completion requires scale proof. UPI and AdminQR require a payment reference. Cash does not. Completion sends the receipt email when SMTP is configured.
10. **Digital receipt JSON** after completion: code, items, gross, fee, net, payment mode, reference, scale photo.
11. **Customer summary math:** earned money, kilograms, CO₂ factor 1.8.
12. **Role gates:** customer book + dashboard, partner jobs, admin panel. Blocked accounts cannot authenticate.
13. **Firebase phone OTP (+91) and Google sign-in**, then backend user upsert by `firebaseUid`, then phone, then email.
14. **Five language codes** on the user profile and on rate-card names (`en`, `as`, `hi`, `bn`, `bho`), even though the live chrome is English.
15. **SEO routes** `/scrap-pickup-bharalumukh`, `/scrap-pickup-kumarpara`, `/scrap-pickup-patna`, plus `/`, `/rates`, `/login`, `/book`, `/dashboard`, `/partner`, `/admin`.
16. **SPA fallback** in `frontend/vercel.json`.
17. **Pilot geography:** Guwahati (Bharalumukh, Kumarpara) and Patna, with the seeded pincodes and weekday schedules.
18. **QR active cap of 3.**
19. **Partner phone masking** on completed jobs.
20. **Health check** `GET /api/v1/health`.

---

## 7. Potential issues and technical debt

Ordered by how easily they break a redesign that “only” restyles the current screens.

### Contract mismatches (live UI vs API)

- Rate cards: UI reads `name` / `price` / `workingPrice`; API writes `itemName` / `fixedPrice` / `condition`. Admin create/update sends the UI shape, so new items fail validation (`itemName` required, category enum, unknown fields are stripped by Mongoose and `fixedPrice` is missing).
- Category vocabulary: UI `Metal`, `E-Waste`, `Large Appliances` vs schema `Metals`, `Appliances/E-Waste`.
- Zone label: UI `name` vs schema `zoneName`. Resume toast uses `zone.name`.
- Availability aggregate groups by `$timeSlot`. Bookings store `slotWindow`. `bookedCount` is therefore always 0 and the UI can offer a full slot. `createBooking` counts `slotWindow` correctly and returns 409, so the server still protects capacity, but the picker lies.
- Weekday check in availability uses `Date#getDay()` (server local). Booking create uses `getUTCDay()`. They diverge when the process timezone is behind UTC.
- Admin verify allows outcomes `Confirmed`, `Reschedule`, `Required`, `Cancelled`. The UI sends `Reschedule Required`, which is rejected. `Reschedule` and `Required` are not in the Booking status enum, so those outcomes cannot be saved. `assignPartner` allows statuses `Confirmed` and `Reschedule`, not `Reschedule Required`.
- `verifyBookingCall` uses `new ApiError('Booking not found')` with one argument, so the status code is the string and the message is the default. It also sets `verifiedByAdminId` from `req.user.id`. Mongoose documents expose `_id`, not `id`, unless a virtual is configured. It is not.
- `lookupZoneByPincode` returns `serviceable: false` for a paused zone, but the client only reads `data.zone` and still lets the user continue. Submit then fails.
- Booking pincode list and SEO copy include pincodes the seed does not serve.
- Dashboard reschedule slots do not match seeded windows.
- Analytics field names listed in section 2 understate gross, zone demand, and daily counts.
- `normalizeBooking` zone name and several admin save payloads will keep showing empty labels after a pure CSS redesign.

### Booking create bug

In `createBooking`, a missing rate does not abort the request. The branch that runs when `rate` is missing still falls through to `rate._id`. The quantity error string is a single-quoted literal (`${rate.itemName.en}` is not interpolated) and it dereferences `rate` when `rate` is null. An unknown `rateCardId` can 500 instead of returning 400.

### Auth and session

- Access JWT defaults to `dev_access_secret` / `dev_refresh_secret` when env vars are absent (`config/env.js`). Production must set real secrets.
- Refresh tokens are stored in clear text and are not used by the SPA. Access tokens expire (default 15 minutes) with no refresh interceptor, so long admin sessions will start failing.
- If `firebase-login` fails, `AuthContext` still sets a local user with `role: 'customer'` and no API JWT. The UI looks logged in; API calls do not.
- Login always opens `/dashboard`. Partners and admins must navigate themselves. The `from` location saved by `ProtectedRoute` is ignored.
- Every new account is `customer`. There is no invite or role endpoint.
- Phone numbers are stored as Firebase `+91…` on the user and as a 10-digit string on the booking. Lookup-by-phone on login will miss the booking phone format.
- CORS rejects unknown origins by throwing `new Error('Not allowed by CORS')`. That is not an `ApiError`, so it becomes a 500. `CLIENT_URL` may be a comma-separated list; the Vercel origin has to be in that list or the browser cannot call the API.
- No CSRF defense beyond Bearer tokens. No server-side session revocation short of rotating `refreshToken` or blocking the user.
- Logout does not invalidate the refresh token.

### Authorization gaps

- `GET /bookings/:id` is customer-only, so the in-handler admin bypass never runs. Admins use `GET /admin/bookings` instead.
- `GET /qr-codes` returns UPI ids and image URLs to every partner, including inactive codes.
- Rate-card and zone writes trust `req.body` with no allow-list. Admin-only, but a typo can overwrite `slug` or `pincodes`.
- `createQRCode` sets `isActive` with `req.body.isActive !== false || req.body.isActive !== 'false'`, which is always true. The 3-active cap still applies.

### Product logic gaps

- Home “service areas” are mock and disagree with the database.
- Customer notes are collected and dropped.
- `receiptUrl` is a path stub. The receipt is JSON, not a PDF or hosted file.
- Email HTML is a short paragraph, not the itemized receipt.
- Settlement can go negative (customer pays the doorstep fee). The UI must keep the QR step; it is easy to drop during a visual redesign.
- Partner offline queue and `computeNetSettlement` are unused. A redesign should not assume offline submit already works.
- `totalDeductions` inside `buildDigitalReceipt` is computed and never returned.
- No pagination on booking lists. Admin and partner screens load the full collection.
- No automated tests around capacity, price lock, fee threshold, or role checks.

### Frontend structure

- Two routers, two navbars, two i18n dictionaries, two HTTP clients, and a Supabase dependency that is never called. A redesign that edits the dead `pages/public` tree will not change the site.
- `App.jsx` route indentation is inconsistent; behavior is still the table in section 2.
- City selection in the live header resets on refresh.
- Live copy is English only, while SEO text promises Hindi and Bhojpuri in the app, and rate documents already have translations.
- Brand string is not centralized.
- Tailwind v4 tokens in `index.css` (`brand`, `surface`, `ink`, status colors, radii) are the live design system. Dead pages use raw `emerald-*` / `slate-*` classes instead.
- `index.html` sets `lang="en"` only.
- `frontend/dist` exists on disk. `.gitignore` ignores `dist/`, so it should not be treated as source.

### Deployment and configuration

Frontend deploy artifact is a Vite build plus `vercel.json` rewrites. Backend is a long-running Node process (`npm start` → `node src/server.js`) with MongoDB, Firebase Admin, Cloudinary, and SMTP. Nothing in the repo describes where that process is hosted. The Vite dev proxy does not exist in the production static build; production depends entirely on `VITE_API_BASE_URL`.

Variable names present in examples and/or local env files (values omitted):

Backend: `PORT`, `NODE_ENV`, `CLIENT_URL`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`.

Frontend example: `VITE_API_BASE_URL`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.

Frontend code also reads `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, and `VITE_FIREBASE_MEASUREMENT_ID`. Those three are not in `.env.example`. Local `.env.local` defines the full Firebase set. `VITE_API_BASE_URL` is declared twice in that file; dotenv-style loaders keep the first or the last depending on the tool, so the duplicate should be collapsed before a redesign deploy.

`.gitignore` excludes `.env`, `.env.local`, `node_modules`, and build output. Do not commit those files while redesigning.

---

## 8. Recommended redesign implementation order

Keep the API and the live route table stable until each screen has been compared against the contract above. Restyle on top of the current Tailwind tokens in `index.css` so status colors stay recognizable.

1. **Freeze the contract.** Write down the live routes, the status enum, settlement formula, and the JSON each screen actually receives (`itemName`, `fixedPrice`, `zoneName`, `slotWindow`, `totalGrossPayout`, `totalBookings`, `totalPickups`). Do this before new layouts, so components bind to real fields.
2. **Repair the seams that a new UI would otherwise copy.** Rate-card mapping (including working/non-working pairs), zone `zoneName`, availability grouped by `slotWindow`, verify outcome `Reschedule Required`, assign-from-`Reschedule Required`, booking create when a rate id is unknown, paused-zone `serviceable` flag, and analytics property names. These are behavior bugs, not visual work, and they block an honest redesign of rates, booking, and admin.
3. **Design system pass on the live shell only.** `MainLayout`, `index.css` tokens, buttons, cards, status pills, empty and error states, mobile header. One brand string. Persist the city the way `CityContext` intended, but mount it from `App.jsx` so Home, Rates, and Book share it.
4. **Public pages.** Home (zones from `GET /zones`, not mock), rate card (multilingual `itemName`, paired appliance conditions), three SEO landings. Keep the existing URLs.
5. **Auth and navigation.** OTP + Google, role-based landing (`customer → /dashboard`, `partner → /partner`, `admin → /admin`), honor the `from` redirect, surface blocked-account and Firebase-login failures instead of a fake customer session. Add refresh using the existing `/auth/refresh` route or document that the SPA will re-call `firebase-login` when the access token expires.
6. **Booking wizard.** Same three steps and the same multipart contract. Drive pincodes and slots from the zone document. Drop or actually submit notes. Keep the 3-booking cap and photo limits visible.
7. **Customer dashboard.** Summary, active/history, detail, cancel, reschedule against that zone’s real windows, receipt modal.
8. **Partner portal.** Assigned work, scale proof, deductions, settlement preview that matches `calculateSettlement`, QR when net is negative. Decide explicitly whether offline queue is in scope; today it is not wired.
9. **Admin.** Orders, zone pause, rate editor bound to `itemName` / `fixedPrice` / category enum, QR upload and the 3-active cap, analytics bound to the aggregate field names. Role management can stay manual unless a new endpoint is added on purpose.
10. **Language.** Either connect live pages to `i18n` (and load `itemName[lang]`) or stop advertising in-app Assamese, Hindi, Bengali, and Bhojpuri. Do not maintain `locales/*.json` and `i18n/index.js` as two sources.
11. **Delete unused UI only after parity.** `AppRoutes`, stub pages, unused Navbar, axios client, Supabase dependency. Do this last so a half-migrated router cannot become the one `main.jsx` mounts.
12. **Deploy check.** Production `VITE_API_BASE_URL` points at the hosted API. `CLIENT_URL` includes the Vercel origin. Firebase, Cloudinary, SMTP, and JWT secrets are set on the server. Exercise one booking through verify → assign → weigh-in → complete → receipt on the redesigned UI before calling the redesign done.

Suggested smoke path after each stage: anonymous rate card for Guwahati and Patna, OTP login, book one newspaper plus one appliance with a photo, admin confirm and assign, partner submit with a scale photo under and over the ₹150 threshold, admin complete with UPI reference, customer receipt download, pause a zone and confirm open bookings become `Reschedule Required`.
