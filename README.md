# Keto Cookies — Backend API

Backend REST API for a homemade baked goods store with dietary tag filtering, baker/admin authentication, and product image uploads.

Built with **Node.js (CommonJS)**, **Express**, **MongoDB + Mongoose**, **JWT**, **bcryptjs**, and **Multer**.

---

## Features

- **Public Product Catalog**: List, search, and filter baked goods by dietary tags (`match=all` or `match=any`), category, and stock status.
- **Distinct Tags Endpoint**: Fetch all dietary tags currently in use for frontend filter buttons.
- **Baker/Admin Authentication**: JWT-based login, profile lookup (`/api/auth/me`), and password updates.
- **Product Management**: Create, update (`PUT`/`PATCH`), and delete products (protected by auth + admin role).
- **Image Uploads**: Local disk uploads via Multer (`.jpg`, `.png`, `.webp`, up to 5 MB) served statically at `/uploads/...`, with automatic cleanup when images are replaced, deleted, or fail validation.
- **Database Seed Script**: Quickly populate an initial baker account and 5 sample baked goods.

---

## Project Structure

```text
keto_cookies/
├── server.js                    # Loads .env, connects to MongoDB, starts HTTP server
├── src/
│   ├── app.js                   # Express setup (CORS, JSON, /uploads, routes, 404, errors)
│   ├── seed.js                  # Database seed script (npm run seed)
│   ├── config/
│   │   └── db.js                # MongoDB connection helper
│   ├── models/
│   │   ├── User.js              # Baker/admin user schema & bcrypt password helpers
│   │   └── Product.js           # Baked good schema (name, price, category, tags, etc.)
│   ├── middleware/
│   │   ├── auth.js              # requireAuth (JWT) & requireAdmin (role === 'admin')
│   │   ├── upload.js            # Multer config & local image cleanup helper
│   │   └── errorHandler.js      # Central JSON error formatter + orphan file cleanup
│   └── routes/
│       ├── authRoutes.js        # /api/auth endpoints
│       └── productRoutes.js     # /api/products endpoints
├── uploads/                     # Uploaded product images (ignored by git except .gitkeep)
├── .env.example                 # Template for environment variables
└── package.json
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB**: either a local MongoDB server (`mongodb://127.0.0.1:27017`) or a free **MongoDB Atlas** cluster

---

## Setup & Running Locally

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd keto_cookies
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env`:

- **macOS / Linux / Git Bash:**
  ```bash
  cp .env.example .env
  ```
- **Windows PowerShell:**
  ```powershell
  Copy-Item .env.example .env
  ```

Open `.env` and update the values for your environment:

| Variable | Description | Example / Default |
| --- | --- | --- |
| `PORT` | Port the API listens on | `5000` |
| `MONGODB_URI` | MongoDB connection string (local or Atlas) | `mongodb://127.0.0.1:27017/keto_cookies` |
| `JWT_SECRET` | Secret string used to sign JWT login tokens (**change this**) | `change-this-to-a-long-random-secret-string` |
| `JWT_EXPIRES_IN` | How long login tokens remain valid | `7d` |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS | `http://localhost:5173` |
| `ADMIN_NAME` | Initial baker account display name | `Bakery Owner` |
| `ADMIN_EMAIL` | Initial baker login email | `baker@example.com` |
| `ADMIN_PASSWORD` | Initial baker login password | `ChangeMe123!` |

### 3. Seed the database (optional, recommended)

Creates the initial baker admin account (from `ADMIN_*` in `.env`) and inserts 5 sample baked goods if the products collection is empty:

```bash
npm run seed
```

### 4. Start the server

- **Development mode** (auto-restarts on file changes with `nodemon`):
  ```bash
  npm run dev
  ```
- **Standard / Production mode**:
  ```bash
  npm start
  ```

When running, you should see:

```text
MongoDB connected: 127.0.0.1
Server listening on http://localhost:5000
```

---

## API Endpoints Overview

Base URL: `http://localhost:5000`

### Health Check

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Verify the API server is running |

### Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Log in with email & password; returns JWT `token` |
| `GET` | `/api/auth/me` | Protected | Get the currently logged-in user profile |
| `POST` | `/api/auth/change-password` | Protected | Update password (min 6 characters) |

### Products (`/api/products`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/products` | Public | List products with optional filters |
| `GET` | `/api/products/tags` | Public | Get sorted list of all distinct tags |
| `GET` | `/api/products/:id` | Public | Get a single product by MongoDB ID |
| `POST` | `/api/products` | Admin | Create a product (JSON or `multipart/form-data`) |
| `PUT` | `/api/products/:id` | Admin | Update a product (JSON or `multipart/form-data`) |
| `PATCH` | `/api/products/:id` | Admin | Partial update (JSON or `multipart/form-data`) |
| `DELETE` | `/api/products/:id` | Admin | Delete a product and its local uploaded image |

---

## Testing the API

You can test every endpoint using **curl**, **Postman**, **Thunder Client** (VS Code extension), or PowerShell.

### 1. Health check

```bash
curl http://localhost:5000/api/health
```

Expected response:

```json
{
  "status": "ok",
  "message": "Keto Cookies API is running"
}
```

### 2. Browse & filter products (public)

```bash
# Get all products
curl http://localhost:5000/api/products

# Get all distinct dietary tags
curl http://localhost:5000/api/products/tags

# Filter by multiple tags (match=all is the default: must have BOTH tags)
curl "http://localhost:5000/api/products?tags=keto,no%20sugar"

# Filter by any matching tag (match=any: has keto OR dairy-free)
curl "http://localhost:5000/api/products?tags=keto,dairy-free&match=any"

# Combine category, stock status, and keyword search
curl "http://localhost:5000/api/products?category=cookies&inStock=true&search=chocolate"

# Get a single product by ID
curl http://localhost:5000/api/products/<PRODUCT_ID>
```

### 3. Log in as the baker (get your JWT token)

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"baker@example.com","password":"ChangeMe123!"}'
```

Copy the `token` from the JSON response. For all protected routes below, include it in the header:

```text
Authorization: Bearer <YOUR_TOKEN>
```

Verify your token works:

```bash
curl http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

### 4. Create a product (Admin)

**Option A — JSON body (no file upload):**

```bash
curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Peanut Butter Keto Cookies",
    "description": "Soft almond and peanut butter cookies with zero added sugar.",
    "price": 15.5,
    "category": "cookies",
    "tags": ["keto", "no sugar", "gluten-free"],
    "inStock": true
  }'
```

**Option B — With an image upload (`multipart/form-data`):**

Allowed image types: `.jpg`, `.png`, `.webp` (max 5 MB).

```bash
curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -F "name=Almond Biscotti" \
  -F "description=Crunchy low-carb biscotti." \
  -F "price=17.00" \
  -F "category=cookies" \
  -F "tags=keto,low carb,gluten-free" \
  -F "inStock=true" \
  -F "image=@/path/to/cookie.jpg"
```

When an image is uploaded, the response returns an `imageUrl` like `/uploads/product-1700000000000-123456.jpg`, which you can view in your browser at `http://localhost:5000/uploads/<filename>`.

### 5. Update a product (Admin)

Use `PATCH` (or `PUT`) with either JSON or `multipart/form-data`. Uploading a new `image` automatically deletes the previous local image file:

```bash
curl -X PATCH http://localhost:5000/api/products/<PRODUCT_ID> \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"price": 16.00, "inStock": false}'
```

### 6. Delete a product (Admin)

Deletes the product from MongoDB and removes its local image file from `uploads/`:

```bash
curl -X DELETE http://localhost:5000/api/products/<PRODUCT_ID> \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

### 7. Change baker password (Protected)

```bash
curl -X POST http://localhost:5000/api/auth/change-password \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"currentPassword":"ChangeMe123!","newPassword":"NewStrongPassword123!"}'
```

---

## Notes Before Pushing to GitHub

The repository's `.gitignore` already excludes:
- `node_modules/`
- `.env` (keeps your database URI, `JWT_SECRET`, and admin password private)
- `uploads/*` (keeps `uploads/.gitkeep` so the folder exists when cloned, without committing test images)
