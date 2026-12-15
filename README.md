# Keto Cookies Backend

A beginner-friendly **Node.js + Express + MongoDB** REST API for a homemade baked goods store.

## Features
- **Public store browsing**: View all baked goods, search by keyword, filter by category/stock, and filter by **multiple dietary tags** (e.g. `keto`, `no sugar`, `gluten-free`, `low carb`).
- **Baker login (JWT authentication)**: Only the logged-in bakery owner can add, update, or delete products.
- **Local image uploads**: Upload product photos directly (`.jpg`, `.png`, `.webp` up to 5 MB) stored in `uploads/` and served at `/uploads/<filename>`.

---

## Folder Structure
- `server.js` — Entry point that loads `.env`, connects to MongoDB, and starts the HTTP server.
- `src/app.js` — Express setup (CORS, JSON parsing, static `/uploads`, routes, error handling).
- `src/config/db.js` — MongoDB connection helper using Mongoose.
- `src/models/User.js` — Bakery owner account schema + password hashing helpers.
- `src/models/Product.js` — Baked good schema (name, description, price, category, tags, imageUrl, inStock).
- `src/middleware/auth.js` — Verifies login tokens (`requireAuth`) and owner role (`requireAdmin`).
- `src/middleware/upload.js` — Configures `multer` for local image uploads and cleans up old images.
- `src/middleware/errorHandler.js` — Turns validation/upload/server errors into clean JSON responses.
- `src/routes/authRoutes.js` — Login, current user profile, and change-password routes.
- `src/routes/productRoutes.js` — Public product/tag endpoints + protected admin CRUD endpoints.
- `src/seed.js` — One-time script to create the baker login account and sample products.

---

## Setup Instructions (Step by Step)

### 1. Install Prerequisites
1. **Node.js (LTS)**: Download and install from [nodejs.org](https://nodejs.org/) (or via PowerShell: `winget install OpenJS.NodeJS.LTS`).
2. **MongoDB**: Either:
   - Create a free cloud database on [MongoDB Atlas](https://www.mongodb.com/atlas) and copy your connection string, **or**
   - Install MongoDB Community Server locally (`mongodb://127.0.0.1:27017/keto_cookies`).

### 2. Install Packages
Open a terminal in this folder (`keto_cookies`) and run:
```bash
npm install
```

### 3. Create Your `.env` File
Copy `.env.example` to a new file named `.env` in this folder, then edit it:
- Set `MONGODB_URI` to your local or MongoDB Atlas connection string.
- Set `JWT_SECRET` to any long random string.
- Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the baker's login.

### 4. Seed the Database
Create the baker account and sample products:
```bash
npm run seed
```

### 5. Start the Server
For development (auto-restarts when you save a file):
```bash
npm run dev
```
You should see:
```
MongoDB connected: ...
Server listening on http://localhost:5000
```

---

## API Reference & How to Test

You can test these endpoints using **Thunder Client** (VS Code extension), **Postman**, or **PowerShell** (`Invoke-RestMethod` / `curl`).

### 1. Health Check
- `GET /api/health`

### 2. Public Product & Tag Filtering
- `GET /api/products` — Get all products
- `GET /api/products/tags` — Get a list of all distinct tags (for frontend filter buttons)
- `GET /api/products?tags=keto,no sugar` — Products that have **both** `keto` AND `no sugar`
- `GET /api/products?tags=keto,dairy-free&match=any` — Products that have **either** `keto` OR `dairy-free`
- `GET /api/products?category=cookies&inStock=true&search=chocolate` — Combine category, stock, and keyword search
- `GET /api/products/:id` — Get one product by ID

### 3. Baker Authentication
- `POST /api/auth/login`
  - JSON body:
    ```json
    {
      "email": "baker@example.com",
      "password": "ChangeMe123!"
    }
    ```
  - Response includes `"token": "eyJ..."`. Copy this token for all admin requests below!
- `GET /api/auth/me`
  - Header: `Authorization: Bearer YOUR_TOKEN`
- `POST /api/auth/change-password`
  - Header: `Authorization: Bearer YOUR_TOKEN`
  - JSON body: `{ "currentPassword": "...", "newPassword": "..." }`

### 4. Protected Baker Routes (Require `Authorization: Bearer YOUR_TOKEN`)
- **Add a product (with an image file upload)**:
  - `POST /api/products`
  - Body type in Postman / Thunder Client: `multipart/form-data`
    - `name`: `Peanut Butter Keto Bites`
    - `description`: `Sugar-free almond and peanut butter cookies`
    - `price`: `15.50`
    - `category`: `cookies`
    - `tags`: `keto, no sugar, gluten-free`
    - `inStock`: `true`
    - `image`: *(select a `.jpg`, `.png`, or `.webp` file from your computer)*
  - *(You can also send plain JSON without a file if you don't have an image yet.)*
- **Update a product**:
  - `PUT /api/products/:id` or `PATCH /api/products/:id`
  - Send only the fields you want to change (JSON or `multipart/form-data`). Uploading a new `image` automatically deletes the old local image file.
- **Delete a product**:
  - `DELETE /api/products/:id`
