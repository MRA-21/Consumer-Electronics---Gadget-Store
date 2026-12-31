# NovaTech — E-Commerce & IT Solutions Website

A modern, mobile-responsive multi-page storefront and admin management portal built for **NovaTech**, a consumer electronics retailer and IT solutions company in Lekki Phase 1, Lagos, Nigeria.

---

## 1. Project Overview

NovaTech bridges authentic consumer electronics retail with business IT services across Lagos. This web application provides customers with a fast, responsive storefront to browse genuine devices, inspect detailed specifications, manage a persistent shopping cart in Nigerian Naira (`₦`), and place orders online or via WhatsApp—paired with a protected Admin Dashboard for live product and category CRUD management.

---

## 2. Features Implemented

- **Homepage (`index.html`)**
  - Promotional highlight banner (`End-of-Year Tech Sale – Up to 15% Off Accessories & Free Lagos Delivery`).
  - Asymmetric 65%/35% hero section with primary CTA linking to `products.html` and consultation CTA linking to `contact.html`.
  - **Featured Products** dynamically synced to the first 4 active products in `Store.getActiveProducts()`.
- **About Us (`about.html`)**
  - Company background story rooted in Lekki Phase 1, Lagos.
  - Asymmetric Bento grid for Mission, Vision, and 4 Core Values.
- **Services (`services.html`)**
  - Dedicated services page featuring Device Repairs & Diagnostics, Corporate IT Procurement, Software & Network Setup, and a consultation CTA.
- **Product Catalogue (`products.html` & `js/catalogue.js`)**
  - Real-time search across product names and descriptions.
  - Dynamic category filter buttons populated from `Store.getCategories()` (with an `All` option) and price sorting.
  - Renders only `active: true` products with Naira formatting, **View Details** links, **Add to Cart** actions (`"Added!"` feedback), and an empty-state message when no items match.
- **Product Details (`product-detail.html` & `js/product-detail.js`)**
  - Reads `?id=` via `URLSearchParams`.
  - Responsive 2-column layout displaying image, category badge, Naira price, full description, key specifications list, `-` / `+` quantity selector (`min="1"`), **Add to Cart**, and **Back to Catalogue** link.
  - Graceful `"Product not found"` fallback for missing, invalid, or deactivated product IDs.
- **Shopping Cart & Order Summary (`cart.html` & `js/cart-page.js`)**
  - Empty-cart state with CTA back to `products.html`.
  - 2-column layout: Cart item rows (thumbnail, unit price, `-`/`+` quantity controls, line subtotal, `× Remove`) and a sticky Order Summary & Checkout panel.
  - Calculates **Subtotal**, **Lagos Delivery Fee** (Free for orders `>= ₦200,000`, otherwise `₦5,000` flat fee), and **Grand Total**.
  - Validated Customer Delivery Form supporting two checkout paths:
    1. **Place Order**: Displays an Order Confirmation Receipt Modal with an `#NTG-XXXX` reference ID and clears the cart.
    2. **Complete Order via WhatsApp**: Opens `https://wa.me/...` in a new tab with a pre-filled itemized message and customer delivery details.
- **Admin Login & Protected Dashboard (`login.html`, `admin.html`, `js/admin.js`)**
  - Login form with inline validation, demo credentials notice, and `sessionStorage` route protection.
  - Quick stats (**Total Products**, **Active Products**, **Total Categories**), **Reset Demo Data** button, **View Storefront**, and **Logout**.
  - **Add / Edit Product Form**: Supports local image upload via `FileReader` (with a `500KB` warning guard), optional Image URL input, live thumbnail preview, specs input, and smooth-scroll Edit mode.
  - **Product Management Table**: Lists both active and deactivated products with **Edit**, **Activate / Deactivate** visibility toggle, and **Delete** (with `confirm()`).
  - **Category Management Panel**: Add unique categories and delete unused categories (blocks deletion if products still reference that category).
- **Contact Us (`contact.html` & `js/main.js`)**
  - Lekki Phase 1 address, phone (`+234 800 000 0000`), email (`hello@novatech.ng`), business hours, prominent **Chat with Us on WhatsApp** button, and client-side validated contact form.

---

## 3. Tech Stack & Architecture

### Why Vanilla HTML5, CSS3, and ES6 JavaScript?
- **Zero Build Step & Fast Load Times**: Runs natively in any browser or static host (GitHub Pages, Vercel, Netlify) without bundlers, transpilers, or external CDN dependencies.
- **Maintainability & Junior-Dev Clarity**: Each page's DOM logic lives in a focused, well-commented ES6 module backed by a single shared CSS design system and a central data store.
- **Reliable `file://` Compatibility**: Classic `<script>` execution in dependency order (`js/store.js` → `js/main.js` → page script) avoids CORS module restrictions when opened directly from disk.

### Folder Structure

```text
Consumer Electronics & Gadget Store/
├── index.html               # Homepage (Hero, Promo, Dynamic Featured Products)
├── about.html               # Company story, Mission, Vision, 4 Core Values Bento grid
├── services.html            # Device Repairs, Corporate IT Procurement & Network Setup
├── products.html            # Product Catalogue with live search & category filters
├── product-detail.html      # Single Product Details & Specifications page
├── cart.html                # Shopping Cart, Order Summary, Receipt Modal & WhatsApp Checkout
├── contact.html             # Lekki contact details, WhatsApp CTA & validated form
├── login.html               # Admin sign-in page
├── admin.html               # Protected Admin Dashboard (Products & Categories CRUD)
├── README.md                # Project documentation
├── css/
│   └── style.css            # Global design tokens, responsive Grid/Flexbox & components
└── js/
    ├── store.js             # Shared localStorage persistence layer & window.Store API
    ├── main.js              # Shared navbar toggle, active link highlight, cart badge & contact form
    ├── catalogue.js         # products.html filtering, search, sorting & add-to-cart
    ├── product-detail.js    # product-detail.html URL query lookup, specs & quantity selector
    ├── cart-page.js         # cart.html math, form validation, receipt modal & WhatsApp checkout
    └── admin.js             # login.html auth & admin.html FileReader + CRUD logic
```

---

## 4. How State Management & Authentication Work

### Client-Side Persistence (`js/store.js`)
- **`localStorage` Keys**:
  - `novatech_products` — Stores all product objects (`id`, `name`, `category`, `price`, `description`, `specs`, `image`, `active`).
  - `novatech_categories` — Stores category strings (`Smartphones`, `Laptops`, `Audio`, `Accessories`, plus any added in Admin).
  - `novatech_cart` — Stores `{ productId, quantity }[]`.
- On first load, `ensureSeedData()` seeds the 4 starter categories and 8 starter products.
- Both the storefront (`index.html`, `products.html`, `product-detail.html`, `cart.html`) and `admin.html` read and mutate state through `window.Store`, keeping prices, active/inactive visibility, categories, and `#cart-count` synchronized across every page.
- `Store.deleteProduct(id)` removes deleted products from both `novatech_products` and `novatech_cart` so no orphaned items remain in the cart.

### Image Uploads via `FileReader` (`js/admin.js`)
- When an admin picks a local image file via `<input type="file" accept="image/*">`, `js/admin.js` first checks `file.size <= 500 * 1024` (500KB) to protect `localStorage` quota limits.
- Valid files are read with `FileReader.readAsDataURL(file)`, converting the binary image into a Base64 Data URL string saved directly inside the product record in `novatech_products` and rendered immediately in the live preview box and storefront cards.

### Admin Route Protection (`sessionStorage`)
- On valid login in `login.html`, `js/admin.js` sets `sessionStorage.setItem('novatech_admin_auth', 'true')` and redirects to `admin.html`.
- `admin.html` runs an immediate inline check inside `<head>` before rendering the page body:
  ```js
  if (sessionStorage.getItem("novatech_admin_auth") !== "true") {
    window.location.replace("login.html");
  }
  ```
- Clicking **Logout** clears `novatech_admin_auth` from `sessionStorage` and redirects back to `login.html`.

---

## 5. How to Run Locally & Demo Admin Credentials

### Running Locally
1. Clone or download this project folder.
2. Open `index.html` directly in Chrome (or serve the folder using VS Code **Live Server** / `python -m http.server 8080`).
3. Browse the storefront, add items to your cart, test WhatsApp/Modal checkout, and explore the Admin Dashboard.

### Demo Admin Credentials
- **Login Page**: `login.html`
- **Email**: `admin@novatech.ng`
- **Password**: `Admin123`

*(If you ever delete all products during testing, click **Reset Demo Data** in the Admin Dashboard header to restore the 8 starter products and 4 categories.)*

---

## 6. Future Improvements

Because all data access is isolated inside `window.Store` (`js/store.js`), the application can transition cleanly to production infrastructure without rewriting page UI logic:
- **Backend API & Database**: Replace `localStorage` reads/writes inside `js/store.js` with `fetch()` calls to a REST or GraphQL backend (e.g., **Node.js / Express + PostgreSQL** or **Supabase**).
- **Real Authentication**: Replace `sessionStorage` demo credentials with server-issued JWT / HTTP-only session cookies and role-based access control.
- **Nigerian Payment Gateway**: Integrate **Paystack** or **Flutterwave** checkout callbacks on `cart.html` for instant card, USSD, and bank-transfer verification alongside Pay on Delivery.
- **Cloud Image Storage**: Upload product images to **Cloudinary** or **S3** instead of storing Base64 Data URLs in `localStorage`.
