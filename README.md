# ASHWATH Fresh — Online Fruit Shop, Payments & Live Delivery Tracking Platform

**ASHWATH Fresh** is a production-ready, full-stack fresh fruit e-commerce platform built with **React**, **Vite**, **TypeScript + Zod**, **Tailwind CSS**, **Firebase (Auth, Firestore, Storage, Cloud Functions, FCM)**, **Razorpay**, and **Google Maps Platform**.

---

## Brand & Store Details
- **Brand Name**: ASHWATH FRESH
- **Primary Focus**: Fresh Fruits, Fruit Delivery, Online Fruit Shopping
- **Special Product**: Ashwath Fresh Palakova (₹130 / 250 grams)
- **Phone / Helpline**: `9346763478`
- **Location**: Tadakanapally, Kurnool
- **Store Address**: Plot No. 32, H.No. 7-2-32/P, Road No. 5, Durga Nagar, Bairamalguda, Hyderabad – 500079
- **Minimum Order**: ₹200 (enforced on both frontend Cart/Checkout and backend Cloud Functions)
- **Payments**: Razorpay (UPI, Google Pay, PhonePe, Debit/Credit Cards, NetBanking) & Cash on Delivery (COD)

---

## Implemented Modules & Routes

### Customer Storefront
- `/` — Homepage (Hero slider, promotional offers, coupons, shop by category, trending fruits, best sellers, seasonal & imported fruits, Ashwath Fresh Palakova, recently viewed, customer reviews, newsletter)
- `/shop` & `/category/:slug` — Product catalog with search, category filter, stock filter, and sorting
- `/product/:slug` — Multi-image gallery, unit/weight variant selector (`Kg`, `500g`, `250g`, `Dozen`, `Piece`, `Box`, `Pack`), pincode availability check, ratings & reviews, wishlist, JSON-LD SEO
- `/cart` — Persistent cart (localStorage + Firestore `carts/{uid}`), coupon codes, delivery charges, ₹200 minimum order progress & enforcement
- `/checkout` — Auth-protected checkout with saved address book, GPS pin capture, Razorpay Checkout & Cash on Delivery
- `/payment/success` & `/payment/failed` — Payment verification confirmation & failure retry / switch to COD
- `/orders`, `/orders/:orderId`, `/track/:orderId` — Order history, printable invoice, cancellation/refund status, and Blinkit-style live GPS tracking on Google Maps
- `/wishlist`, `/addresses`, `/profile`, `/login` (Email + Phone OTP + Forgot Password), `/signup`, `/about`, `/contact`

### Admin Suite (`/admin/*`)
- `/admin/login` — Role-protected admin login
- `/admin/dashboard` — Revenue, order KPIs, best-selling products, low stock alerts, Recharts analytics
- `/admin/products` — Multi-image upload, MRP vs selling price, discount %, stock & featured/trending controls
- `/admin/categories` — Dynamic category CRUD
- `/admin/orders` — Filter by status/date, assign delivery partners, update lifecycle status, issue refunds
- `/admin/payments` — Payment & transaction ledger, failed/COD filters, refunds
- `/admin/sales` — Daily, Yesterday, Last 7 Days, Monthly, Custom Date sales reports
- `/admin/coupons` — Percentage/fixed coupon creation, expiry, min cart value & usage limits
- `/admin/delivery` — Delivery partner registry, order assignment & live map monitoring
- `/admin/customers`, `/admin/brand`, `/admin/settings`

### Delivery Partner App (`/delivery/*`)
- `/delivery/login` — Role-protected delivery partner login
- `/delivery/dashboard` — Active assignments & COD cash summary
- `/delivery/orders` — Accept/reject orders, Google Maps navigation, call customer
- `/delivery/track/:orderId` — Real-time browser GPS (`navigator.geolocation.watchPosition`) sharing to Firestore `liveLocations/{orderId}` (automatically stops when order is Delivered/Cancelled)
- `/delivery/history` — Completed deliveries

---

## Setup Instructions

### 1. Install Frontend Dependencies
```bash
cd ashwath-fresh
npm install
```

### 2. Environment Variables (`.env`)
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```
Variables:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_VAPID_KEY` (optional, for FCM Web Push)
- `VITE_FIREBASE_FUNCTIONS_REGION` (default: `asia-south1`)
- `VITE_RAZORPAY_KEY_ID` (Razorpay public Key ID — never put Key Secret in frontend)
- `VITE_GOOGLE_MAPS_API_KEY` (Google Maps JavaScript API + Directions API enabled)

### 3. Firebase Setup
1. Create a project in [Firebase Console](https://console.firebase.google.com/).
2. **Authentication**: Enable **Email/Password** and **Phone** providers. Add your domain under Authorized Domains.
3. **Firestore Database**: Create Firestore database and deploy `firestore.rules` and `firestore.indexes.json`:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
4. **Storage**: Enable Firebase Storage and deploy `storage.rules`:
   ```bash
   firebase deploy --only storage
   ```

### 4. Razorpay + Cloud Functions Deployment
Backend payment creation, HMAC-SHA256 signature verification, webhook handling, atomic stock transactions, and refunds live in `functions/index.js`.
1. Install function dependencies:
   ```bash
   cd functions
   npm install
   ```
2. Configure server secrets in `functions/.env` (see `functions/.env.example`):
   ```env
   RAZORPAY_KEY_ID=rzp_live_or_test_id
   RAZORPAY_KEY_SECRET=your_razorpay_secret
   RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
   ```
3. Deploy Cloud Functions:
   ```bash
   firebase deploy --only functions
   ```
4. In **Razorpay Dashboard -> Webhooks**, register your `razorpayWebhook` HTTPS URL for events `payment.captured`, `payment.failed`, and `refund.processed`.

### 5. Google Maps API Setup
1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Enable **Maps JavaScript API** and **Directions API**.
3. Create an API key restricted to your domain (HTTP referrers) and set `VITE_GOOGLE_MAPS_API_KEY` in `.env`.

### 6. Creating Admin & Delivery Partner Accounts
In Firestore `users/{uid}`:
- For **Admin**: set `role: "admin"`
- For **Delivery Partner**: set `role: "delivery"` (and add profile in `deliveryPartners` collection or via `/admin/delivery`)

Demo fallback credentials (when Firebase `.env` is not configured):
- Admin: `admin@ashwathfresh.com` / `admin123`
- Delivery Partner: `delivery@ashwathfresh.com` / `delivery123`

### 7. Build & Vercel Deployment
```bash
npm run build
```
1. Push repository to GitHub/GitLab.
2. Import into [Vercel](https://vercel.com/) with **Framework Preset: Vite**, **Build Command: `npm run build`**, **Output Directory: `dist`**.
3. Add all `VITE_*` variables from `.env.example` under **Vercel -> Project Settings -> Environment Variables**.
4. Deploy.
