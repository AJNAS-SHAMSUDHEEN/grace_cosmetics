# 🌸 Grace Beauty Store (G.B.S) - Full Stack E-Commerce

Complete full-stack architecture for **Grace Beauty Store (@gracecosmetics._)**:
- **`backend/`**: High-performance async REST API built with **FastAPI**, **SQLAlchemy**, and **SQLite**, with JWT authentication, auto-generated Swagger OpenAPI interactive docs at `/docs`, and pre-seeded K-Beauty catalog.
- **`frontend/`**: Luxury international e-commerce UI built with **React 18**, **Vite**, **TypeScript**, **Tailwind CSS**, and **Framer Motion**.

---

## 📁 Monorepo Folder Structure

```text
Cosmetics store/
├── backend/                      # Python FastAPI Backend
│   ├── app/
│   │   ├── config.py             # Settings & Environment Variables
│   │   ├── database.py           # SQLAlchemy SQLite Engine & Session
│   │   ├── main.py               # FastAPI App, CORS, Lifespan Seeder
│   │   ├── models/               # SQLAlchemy DB Models (User, Product, Order, Coupon)
│   │   ├── routers/              # REST API Routes (auth, products, orders, coupons, analytics)
│   │   ├── schemas/              # Pydantic V2 Request/Response Schemas
│   │   └── services/             # JWT Auth, Bcrypt Passwords, Auto-Seeder
│   ├── grace_cosmetics.db        # SQLite Database (Single file, zero configuration)
│   ├── requirements.txt          # Python Dependencies
│   ├── run.py                    # Server Entrypoint (http://localhost:8000)
│   └── .env                      # Backend Configuration
│
├── frontend/                     # React Vite Tailwind Frontend
│   ├── src/
│   │   ├── components/           # UI Components (3D Showcase, Auth, Navbar, Cart, Drawers)
│   │   ├── context/              # Auth, Shop, Cart, and Wishlist React Contexts
│   │   ├── data/                 # 13 Authentic Korean Cosmetics Formulations
│   │   ├── pages/                # Catalog, ProductDetail, Checkout, Profile, Admin Dashboard
│   │   └── services/api.ts       # Type-safe API Client connecting to FastAPI backend
│   ├── package.json              # Frontend Dependencies
│   └── vite.config.ts            # Vite Configuration
│
└── package.json                  # Root Monorepo Scripts
```

---

## ⚡ Quick Start

### 1. Start the FastAPI Backend (Port 8000)
Open a terminal in the `backend/` directory:
```powershell
cd backend
python run.py
```
- 🌐 API Root: `http://localhost:8000`
- 📖 **Interactive Swagger UI Docs**: `http://localhost:8000/docs`
- 📑 ReDoc Alternative: `http://localhost:8000/redoc`

### 2. Start the React Frontend (Port 5173)
Open a second terminal in the `frontend/` directory:
```powershell
cd frontend
npm run dev
```
- 🛍️ Web Storefront: `http://localhost:5173`
- 👑 Admin Dashboard: `http://localhost:5173/admin`
- 👤 Customer Profile: `http://localhost:5173/profile`

---

## 🔐 Default Demo Accounts (Pre-Seeded)

| Role | Email | Password | Privileges |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@gracecosmetics.com` | `admin123` | Full Store Operations, Add/Edit Products, Manage Orders & Coupons |
| **Customer** | `aisha.sharma@example.com` | `customer123` | Order History, Saved Shipping Addresses, Wishlist |
