# Project Context — Keto Cookies (Homemade Baked Goods Store)

## Overview
- **Goal**: Full-stack class project for a family member's homemade baked goods website.
- **Current Focus**: **Backend only** (frontend and purchasing/orders will come later).
- **Developer Level**: Beginner to full-stack — keep code clean, well-commented, and explanations clear and step-by-step.

## Tech Stack
- **Runtime & Framework**: Node.js (CommonJS) + Express (`express`)
- **Database**: MongoDB + Mongoose (`mongoose`)
- **Authentication**: JWT (`jsonwebtoken`) + password hashing (`bcryptjs`)
- **Image Uploads**: Local disk uploads via `multer` into `uploads/` (served statically at `/uploads/...`)
- **Config & Utilities**: `dotenv`, `cors`, `nodemon` (dev)

## What Is Already Built
- **Entry & App Setup**:
  - `server.js` — Loads `.env`, connects to MongoDB, and starts the server.
  - `src/app.js` — Configures CORS, JSON body parsing, `/uploads` static serving, `/api/health`, API routes, 404 handler, and central error handler.
  - `src/config/db.js` — Connects to MongoDB via `MONGODB_URI`.
- **Database Models**:
  - `src/models/User.js` — Baker/admin user (`name`, `email`, `passwordHash`, `role: 'admin'`) with password hashing/comparison helpers.
  - `src/models/Product.js` — Baked good (`name`, `description`, `price`, `category`, indexed lowercase `tags`, `imageUrl`, `inStock`, `createdBy`).
- **Middleware**:
  - `src/middleware/auth.js` — `requireAuth` (verifies `Authorization: Bearer <token>`) and `requireAdmin` (checks `role === 'admin'`).
  - `src/middleware/upload.js` — `uploadProductImage` (allows `.jpg`, `.png`, `.webp` up to 5 MB) and `deleteLocalImageIfExists` (cleans up old/orphan local uploads).
  - `src/middleware/errorHandler.js` — Formats Multer, Mongoose, and custom errors into JSON and removes orphan uploaded files on failure.
- **API Routes**:
  - `src/routes/authRoutes.js`:
    - `POST /api/auth/login` — Baker login, returns JWT token + user.
    - `GET /api/auth/me` — Get current logged-in user (protected).
    - `POST /api/auth/change-password` — Update baker password (protected).
  - `src/routes/productRoutes.js`:
    - `GET /api/products` — Public list with filtering: `?tags=keto,no sugar` (`match=all` default or `match=any`), `?category=...`, `?inStock=true|false`, `?search=...`.
    - `GET /api/products/tags` — Public distinct list of all tags used across products.
    - `GET /api/products/:id` — Public single product lookup.
    - `POST /api/products` — Protected baker route; accepts JSON or `multipart/form-data` (with `image` file).
    - `PUT /api/products/:id` & `PATCH /api/products/:id` — Protected baker routes; partial or full updates + replaces/deletes old local image if a new one is uploaded.
    - `DELETE /api/products/:id` — Protected baker route; deletes product and its local uploaded image.
- **Seed & Docs**:
  - `src/seed.js` (`npm run seed`) — Creates initial baker admin account from `.env` and inserts 5 sample baked goods if the database is empty.
  - `README.md` — Setup and endpoint testing guide.

## Current Status & Next Steps
1. **Local Setup & Testing (Completed)**:
   - Node.js (`v24.15.0`) and local MongoDB (`127.0.0.1:27017`) verified.
   - `.env` created from `.env.example` with local `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
   - `npm install` and `npm run seed` succeeded (baker account `baker@example.com` + 5 sample products).
   - Verified `/api/health`, login/auth, tag filtering (`match=all` & `match=any`), combined filters, image upload/static serving, product update, and delete/image cleanup.
2. **Next / Future Features (Not built yet)**:
   - Customer orders / checkout API so visitors can purchase baked goods online.
   - Frontend (storefront with dietary tag filters + baker login/admin dashboard to add/edit/delete products).

## Working Guidelines for Antigravity
- Explain new concepts briefly in plain English without overwhelming jargon.
- Keep CommonJS style (`require` / `module.exports`) unless the user asks to migrate.
- Update `README.md` whenever endpoints, environment variables, or scripts change.
