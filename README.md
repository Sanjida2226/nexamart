<div align="center">

# RS Smart Mart — a modern online store for Bangladesh

**Shop smart. Live better.** 450 products, Flash Sale, wishlist, quick view
and cash on delivery — with 20% off your first order with code `BLACK20`.

[![Firebase](https://img.shields.io/badge/Backend-Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://console.firebase.google.com/project/shopnest-76167/overview)
[![Made with](https://img.shields.io/badge/Made%20with-HTML%20%7C%20CSS%20%7C%20JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)]()
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)]()

</div>

---

## What is RS Smart Mart?

RS Smart Mart is a full Daraz/WooCommerce-style online store, built to work in
VS Code with no npm, no build step and no frameworks — just plain HTML,
plain CSS and vanilla JavaScript. Login, orders and Admin use Firebase
(project RS Collection Shop, free plan), exactly like RS Collection Shop. The shop still shows
products even if Firebase cannot be reached.

## Features

- **450 products, 15 categories** (30 each) with real Taka prices
- **Hero slider** with Festival Offer ribbon, round category tiles
- **Product tabs** — Featured / Best Sellers / New Arrivals
- **Wishlist** + wishlist page, **quick-view popup**, **cart drawer**
- **Colour/size variants** with variant pricing (clothing S/M/L/XL)
- **Buy Now**, coupons (**BLACK20** 20% off, **FREESHIP** free delivery over ৳2,000)
- **Recently Viewed** strip, pulsing 🔥 Hot badges, order-success confetti
- **Shop sidebar** — categories, min/max price filter, Top 5 by sales
- **Instagram-style photo strip**, About and Contact pages
- **Login-gated buying**, separate User / Admin login, Admin Dashboard
- **Order tracking** by SN- number: Placed → Processing → Shipped → Delivered
- **Profile page** — photo picker, dark mode, delete account
- Prices include 5% VAT note; payment COD / Nagad / bank transfer
- Works on phone, tablet and laptop (2 / 3 / 5 column grid, 44px tap targets)

## Tech Stack

| Part | Technology |
| --- | --- |
| Frontend | HTML, CSS, JavaScript (no framework, no build step) |
| Auth & Database | Firebase Auth (Email/Password) + Cloud Firestore |
| Images | Unsplash, lazy-loaded |

## How to open it (2 minutes)

1. Open this folder in VS Code.
2. Install the **Live Server** extension (one time only).
3. Right-click `index.html` → **Open with Live Server**.
4. The shop opens in your browser at `http://127.0.0.1:5500`.

Do NOT just double-click `index.html` — the pages load JavaScript as
modules, and that only works over Live Server (or any web server).

## What is inside

| File | What it does |
|---|---|
| `index.html` | The page shell: header, side menu, footer, login/cart/checkout boxes |
| `css/style.css` | All design + animations (teal/amber WooCommerce look, hero slider, round category tiles, tabs, banners, quick view, confetti) |
| `js/firebase.js` | Firebase project config + lazy loader (loads only when needed) |
| `js/data.js` | All 450 products, 15 categories (30 each) |
| `js/auth.js` | Login / Sign Up, User Login page, Admin Login page, welcome page |
| `js/cart.js` | Cart (colour/size variants), wishlist button data, BLACK20 coupon |
| `js/shop.js` | Home (slider, tabs, banners, Instagram strip, Recently Viewed), categories with shop sidebar, product page with colours/sizes, quick view, About + Contact |
| `js/checkout.js` | Checkout (VAT note, delivery settings), place order (SN- numbers), My Orders, Track Order, order-success confetti |
| `js/admin.js` | Admin dashboard, Seed products, orders (change status), customers |
| `js/profile.js` | Profile page, photo picker, dark mode, delete account |
| `js/main.js` | The starting point — wires everything together |
| `firestore.rules` | Safety rules for Firestore (paste into Firebase Console) |

## Where to change things

- **Prices / products:** `js/data.js` — find the product by its id
  (like `"headphones-01"`) and change its `"price"` number.
- **Coupon:** `js/cart.js` — search for `BLACK20` (20% off, minimum
  subtotal 1000৳). Change the code or the percent there.
- **Delivery charge:** `js/checkout.js` — search for `deliveryFor`
  (Dhaka 80৳, outside Dhaka 120৳).
- **Admin email:** `js/firebase.js` (`ADMIN_EMAIL`) AND the same
  email inside `firestore.rules`. Both must match.
- **Colours:** `css/style.css` — change the `--names` at the top
  (`--orange`, `--pink`, `--navy`, …).
- **Logo:** the header uses a text wordmark for now. When your logo
  image is ready, put the file next to `index.html` (for example
  `logo.png`) and replace the `.logo-text` part in `index.html`
  with `<img src="logo.png" alt="RS Smart Mart" />`.

## Login and Admin

- **Customers:** Sign up with any email + password (min 6 characters),
  or browse as a guest. Buying needs a login.
- **Admin:** only `mohendhroghoshrohit@gmail.com` can open the Admin
  Dashboard. Use the **Admin Login** page on the welcome screen.
  The admin account must exist in Firebase Auth — sign up once
  with that email, or create it in Firebase Console → Authentication.
- **Seed products:** in Admin, press **Seed 450 products to Firestore**.
  This copies the 450 local products into Firestore.
- **Orders:** every order gets an SN- number (like `SN-1234567890`),
  saved in Firestore under `orders`. Admin can change the status:
  Pending → Processing → Shipped → Delivered.

## Firestore rules

This store needs the rules in `firestore.rules` (same rules as
RS Collection Shop). In Firebase Console → Firestore Database → Rules, paste
the whole file and press **Publish**. Without this, Seed and orders
fail with "Missing or insufficient permissions".

## Notes

- Product photos come from Unsplash (direct image links — that is
  content, not a code library). No JavaScript or CSS library is
  loaded from anywhere: no Bootstrap, no Tailwind, no jQuery,
  no React. The only code loaded from outside is the Firebase SDK,
  and only when login, order or Admin is used.
- Works on phone, tablet and laptop: product grid is 2 columns on
  phones, 3 on tablets, 5 on laptops. Buttons are at least 44px
  tall on touch screens.
- If animations feel too much, your browser's "reduce motion"
  setting turns them off automatically.

## License

MIT — free to use, copy and change.
