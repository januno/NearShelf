# NearShelf

A bilingual (**English & Telugu**) Progressive Web App (PWA) connecting neighborhood retail stores—including Kirana/Grocery, Medical/Pharmacy, Stationery, General Stores, and Others—with local buyers.

## Features

* **Role-Based Access:**
  * **Customer:** Browse nearby stores (with optional GPS distance sorting or area/pincode/category search), add items to cart, place Doorstep Delivery or Store Pickup orders, track order status, check pending Khata dues by phone number, and suggest new products.
  * **Merchant (Owner):** Full store management—add/edit/delete products (with bilingual names, prices, quantities, and units), accept or dismiss customer orders, track Khata dues, manage restock checklists, handle bulk orders, configure store GPS/radius/fulfillment mode, and migrate Store IDs.
  * **Staff (View Only):** Read-only operational dashboard for checking incoming orders, catalog, dues, restock lists, and bulk orders without edit permissions.
* **Bilingual UI & Voice Support:**
  * Instant one-tap toggle between **English** and **Telugu (`తెలుగు`)**.
  * **Text-to-Speech (`Speak`):** Reads product prices, units, fulfillment modes, dues, and order statuses aloud in English or Telugu.
  * **Voice Input (`microphone.png`):** Web Speech API dictation on search bars and forms for hands-free English or Telugu entry.
* **Offline-First & Live Sync:**
  * Uses **Firebase Firestore** (`kirana` and `kirana_customers` collections) for real-time updates across devices, backed by `localStorage` and a Service Worker (`sw.js`) for offline reliability.

## Project Structure

```text
├── index.html        # App shell, sticky topbar, navigation drawer, and root container
├── styles.css        # Responsive layout, modal, drawer, badge, and mic button styles
├── app.js            # Core application state, Firestore sync, auth, and bilingual rendering
├── manifest.json     # PWA manifest (standalone display, theme colors, app icons)
├── sw.js             # Service worker (network-first app shell, cache-first static assets)
├── microphone.png    # Microphone icon used in voice-enabled input fields
├── icon-192.png      # PWA home screen icon (192x192)
└── icon-512.png      # PWA splash/install icon (512x512)
```

## Setup & Local Development

1. **Serve over HTTP/HTTPS:** Because the app uses ES modules (`type="module"`), Service Workers, Geolocation, and Web Speech APIs, open it via a local web server rather than `file://`.
   * Using VS Code **Live Server**, or:

     ```bash
     npx serve .
     ```
2. **Verify Assets:** Ensure `microphone.png`, `icon-192.png`, and `icon-512.png` are placed in the root directory alongside `index.html`.
3. **Firebase Configuration:** Update `FIREBASE_CONFIG` in `app.js` if pointing to a different Firebase project, and ensure Firestore read/write rules allow access to the `kirana` and `kirana_customers` collections.

## Usage Notes

* **Direct Store Link:** Open the app with `?store=<store_id>` (or use **Share Store Link** from the Merchant dashboard) to pre-fill or open a specific store directly.
* **Default PINs on New Store Registration:** Merchants set their own Owner PIN and optional Staff PIN (defaults to `0000` if left blank) during store creation and can update them anytime under **Shop Settings**.
* **Service Worker Cache Updates:** Whenever you modify `index.html`, `styles.css`, `app.js`, or static icons, increment `CACHE_NAME` in `sw.js` (e.g., `nearshelf-v8` -> `nearshelf-v9`) so returning clients fetch the latest files.