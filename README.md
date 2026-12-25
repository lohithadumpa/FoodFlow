# FoodFlow — Full-Stack Food Delivery Platform

FoodFlow is a complete food-delivery platform with four roles — **Customer**, **Restaurant Owner**, **Delivery Partner**, and **Admin** — sharing one order management system.

- **Frontend:** React 19 + Vite 8 + JavaScript + React Router 7 + modular CSS3 (responsive)
- **Backend:** Java 21 + Spring Boot 4.1.2 + Spring Web + Spring Data JPA + Spring Security + JWT (HS256) + Bean Validation + Maven
- **Database:** MySQL 8.0 (14 normalized tables, 21 foreign keys, unique constraints, indexes, transactional order/cart operations)
- **API docs:** OpenAPI 3 + Swagger UI (springdoc)
- **Design:** orange primary, charcoal, white/neutral surfaces, green success states; loading / empty / error / success states; accessible dialogs and inline validation.

> All screens are driven by the REST APIs and MySQL. There are no hardcoded product/order/report arrays in the frontend.

---

## 1. Project Structure

```text
FoodFlow/
├─ backend/                         Spring Boot REST API (Maven)
│  ├─ pom.xml
│  └─ src/main/
│     ├─ java/com/foodflow/
│     │  ├─ config/                 SecurityConfig, OpenApiConfig, DataSeeder
│     │  ├─ controller/             Auth, User, Restaurant, Food, Category, Cart,
│     │  │                          Order, Address, Favorite, Owner, Delivery, Admin
│     │  ├─ service/                Business rules, ownership checks, reports, order lifecycle
│     │  ├─ repository/             Spring Data JPA repositories (locking, aggregations)
│     │  ├─ entity/                 User, Restaurant, FoodItem, Cart, Order, OrderItem,
│     │  │                          OrderStatusHistory, Payment, DeliveryAssignment, ...
│     │  ├─ dto/                    Request/response DTOs + Bean Validation
│     │  ├─ mapper/                 EntityMapper (entities → DTOs only)
│     │  ├─ security/               JwtService, JwtAuthenticationFilter, UserPrincipal
│     │  ├─ enums/                  Role, OrderStatus, PaymentMethod, PaymentStatus, ...
│     │  └─ exception/              GlobalExceptionHandler + typed exceptions
│     └─ resources/application.properties
├─ frontend/                        React + Vite single-page application
│  ├─ src/
│  │  ├─ pages/                     Customer, auth, restaurant owner, delivery, admin pages
│  │  ├─ components/                Shared UI (Navbar, Footer, Modals, OrderDetails, ...)
│  │  ├─ layouts/                   CustomerLayout, DashboardLayout (sidebar shell)
│  │  ├─ routes/                    AppRoutes, RoleRoute (auth/role guards)
│  │  ├─ context/                   AuthContext, CartContext, ToastContext
│  │  ├─ services/api.js            Fetch wrapper + full API client
│  │  ├─ hooks/                     useFetch, useFavorites
│  │  ├─ utils/format.js            Currency, dates, status metadata
│  │  └─ styles/                    tokens, components, customer, pages, orders,
│  │                                dashboard, auth, admin, responsive
│  ├─ vercel.json                   Vercel build settings + SPA rewrite for React Router
│  └─ vite.config.js                Dev/preview proxy /api → http://localhost:8080
├─ backend/Dockerfile               Multi-stage Java 21 image for separate backend hosting
├─ scripts/api-test.mjs             End-to-end API test (162 checks)
├─ docs/schema.sql                  Exported MySQL schema (tables, FKs, indexes)
├─ .gitignore                       Git exclusions (node_modules, dist, target, env, mysql-data)
└─ README.md                        Setup, deployment, API and troubleshooting guide
```

`mysql-data/` is the local development database directory and is git-ignored.

---

## 2. Features by Role

### Customer
- Home page with live restaurant/dishes from the API, search by restaurant/dish/cuisine/category, category chips, favorites, and a truthful platform-benefits section (no fake coupons or statistics).
- Browse approved restaurants (`/restaurants`) with search, restaurant-category filter, and sorting (top rated, delivery time, fee, name).
- Restaurant page with menu search + category chips, food cards, add-to-cart, favorite toggle, and live cart summary.
- DB-persisted cart per customer; single-restaurant rule; unavailable items and quantity validation; quantity stepper / remove / clear.
- Checkout: saved address or new address, contact details, COD or Online payment; totals calculated server-side (subtotal, delivery fee, 5% tax, total).
- Order confirmation, order tracking with status timeline/progress tracker, My Orders with cancel while `PENDING`/`CONFIRMED`, favorites page, profile + address management.

### Restaurant Owner
- Dashboard: overview stats, incoming pending orders with accept/reject, restaurant status alerts, recent orders.
- Orders: order queue, accept/reject with reason, advance status (`CONFIRMED → PREPARING → READY_FOR_PICKUP`), order details.
- Menu management: add/edit/delete dishes, image URL, availability toggle; dish preview.
- Reports: daily / weekly / monthly sales, order counts, top-selling items (DB aggregations).
- Restaurant profile: editable name, category, cuisine, address, delivery fee/time, description, image, phone, city.

### Delivery Partner
- Overview: active deliveries, available orders pool, today's delivered count, earnings.
- Available Orders: unassigned `READY_FOR_PICKUP` orders; first-come first-served accept; auto-refresh every 20 s.
- Active deliveries: pickup/drop details, call link, COD collection notice, status actions (`PICKED_UP`, `OUT_FOR_DELIVERY`, `DELIVERED`).
- History & Earnings: completed deliveries and breakdown (₹40 per delivered order, configurable).

### Admin
- Dashboard: aggregated platform stats, pending restaurant approvals, users, revenue/order overview, recent orders.
- Users: search/filter by role and status, activate/deactivate accounts.
- Restaurants: filter by approval status, search, approve, reject (with reason), suspend/reactivate.
- Delivery Partners: total/active/deactivated counts, activate/deactivate.
- Orders: all orders with status tabs and search, order details + timeline, assign a delivery partner to `READY_FOR_PICKUP` orders.
- Categories: create / rename / delete food categories and restaurant categories; deletion is blocked when still in use.

---

## 3. Demo Accounts

All accounts are seeded automatically on the first backend start (when the `users` table is empty).

| Role | Name | Email | Password |
|------|------|-------|----------|
| Admin | Platform Admin | `admin@foodflow.com` | `Admin@123` |
| Customer | Aarav Sharma | `customer@foodflow.com` | `Customer@123` |
| Customer | Priya Nair | `priya@foodflow.com` | `Customer@123` |
| Restaurant Owner | Rahul Mehta (Paradise Biryani House) | `owner@foodflow.com` | `Owner@123` |
| Restaurant Owner | Sofia Rossi (Bella Napoli Pizzeria) | `owner2@foodflow.com` | `Owner@123` |
| Restaurant Owner | Kabir Singh (Smash & Grill Burger Co.) | `owner3@foodflow.com` | `Owner@123` |
| Restaurant Owner | Meera Iyer (Madras Tiffin Express — PENDING) | `owner4@foodflow.com` | `Owner@123` |
| Delivery Partner | Ravi Kumar | `delivery@foodflow.com` | `Delivery@123` |
| Delivery Partner | Suresh Patil | `delivery2@foodflow.com` | `Delivery@123` |

The Login page also has one-click demo account buttons to fill the form. Public registration only allows `CUSTOMER`, `RESTAURANT_OWNER`, or `DELIVERY_PARTNER`; the Admin role cannot be self-registered.

---

## 4. Prerequisites

- **Java 21** (JDK)
- **Maven 3.10+** (this workspace used the cached Maven at
  `C:\Users\Lenovo\.m2\wrapper\dists\apache-maven-3.10.0\2aaba761688b1a6ea5a46e7e5f4d5406ed7a75ee8da95e5e3079863a23461c9b\bin\mvn.cmd`)
- **Node.js 20+** and npm
- **MySQL 8.0** (binaries in this environment: `C:\Program Files\MySQL\MySQL Server 8.0\bin`)

---

## 5. Database Setup (Local MySQL on Port 3307)

The project ships a local MySQL data directory (`mysql-data`) initialized with the `foodflow` database and user.

### Start the local MySQL instance

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" `
  --no-defaults `
  --basedir="C:\Program Files\MySQL\MySQL Server 8.0" `
  --datadir="C:\Users\Lenovo\FoodFlow\mysql-data" `
  --port=3307 `
  --bind-address=127.0.0.1 `
  --mysqlx=0 `
  --disable-log-bin
```

Keep it running in its own terminal (or start it in the background).

### Use your own MySQL server instead

Create an empty database and user, then point the backend at it with environment variables. Hibernate (`spring.jpa.hibernate.ddl-auto=update`) creates/updates the tables, and the seeder inserts demo data on first start.

```sql
CREATE DATABASE foodflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'foodflow'@'%' IDENTIFIED BY 'foodflow';
GRANT ALL PRIVILEGES ON foodflow.* TO 'foodflow'@'%';
FLUSH PRIVILEGES;
```

The exported schema is in [`docs/schema.sql`](docs/schema.sql): **14 tables**, **21 foreign keys**, **9 unique constraints**, **26 secondary indexes**.

---

## 6. Running the Backend (port 8080)

```powershell
cd C:\Users\Lenovo\FoodFlow\backend
mvn spring-boot:run
```

If `mvn` is not on PATH in this environment:

```powershell
cmd /c '"C:\Users\Lenovo\.m2\wrapper\dists\apache-maven-3.10.0\2aaba761688b1a6ea5a46e7e5f4d5406ed7a75ee8da95e5e3079863a23461c9b\bin\mvn.cmd" spring-boot:run'
```

Or build and run the executable JAR:

```powershell
cd C:\Users\Lenovo\FoodFlow\backend
mvn clean package
java -jar target\foodflow-backend-1.0.0.jar
```

Check it is up:

- `http://localhost:8080/api/restaurants` → `200`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

### Backend environment variables

Defaults are set in `backend/src/main/resources/application.properties`.

Default development values are in `application.properties`. Activating the `prod` profile (`SPRING_PROFILES_ACTIVE=prod`) loads `application-prod.properties`, where `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ORIGINS` and `ADMIN_PASSWORD` have **no defaults** and must be supplied as environment variables.

| Variable | Local dev default | Purpose |
|----------|-------------------|---------|
| `SERVER_PORT` | `8080` | HTTP port (overrides platform `PORT`) |
| `PORT` | `8080` | HTTP port fallback used by Render/Railway/etc. |
| `DB_URL` | `jdbc:mysql://localhost:3307/foodflow?...` | JDBC URL (required in prod profile) |
| `DB_USERNAME` | `foodflow` | DB user (required in prod profile) |
| `DB_PASSWORD` | `foodflow` | DB password (required in prod profile) |
| `JWT_SECRET` | dev placeholder | HS256 signing key, min 32 bytes (required in prod profile) |
| `JWT_EXPIRATION_MS` | `86400000` (24 h) | Token lifetime |
| `TAX_RATE` | `0.05` | Order tax rate |
| `DELIVERY_EARNING` | `40` | Earnings per delivered order (₹) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173` | Comma-separated allowed origins/patterns (required in prod profile); wildcards such as `https://*.vercel.app` are supported |
| `ADMIN_EMAIL` | `admin@foodflow.com` | Seeded admin email |
| `ADMIN_PASSWORD` | `Admin@123` | Seeded admin password (required in prod profile) |
| `SPRING_PROFILES_ACTIVE` | `dev` (implicit) | Set to `prod` in production |

A template listing all production variables is in `backend/.env.example`.

---

## 7. Running the Frontend (port 5173)

```powershell
cd C:\Users\Lenovo\FoodFlow\frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to `http://localhost:8080`, so both dev (`5173`) and preview (`4173`) work without CORS changes.

API configuration:

- **Local development:** `frontend/.env.development` is committed and sets `VITE_API_URL=http://localhost:8080/api`; `npm run dev` loads it automatically and calls the local backend directly (CORS allows `http://localhost:5173`). If that file is removed, requests fall back to `/api` and Vite proxies them to the backend.
- **Production / Vercel:** set `VITE_API_URL` in the Vercel dashboard to the deployed backend origin (for example `https://foodflow-api.onrender.com`) or its full `/api` URL (`https://foodflow-api.onrender.com/api`). The client normalizes both forms.
- `VITE_DEV_PROXY_TARGET` (optional) overrides the local Vite proxy target; it is not used in production builds.
- Do not commit `.env.local` or `.env.production`; use `frontend/.env.example` as a template. Never put secrets in `VITE_*` variables.

Production build / preview:

```powershell
npm run build       # outputs frontend/dist; embeds VITE_API_URL at build time
npm run preview     # serves dist on http://localhost:4173 with /api proxy
```

For a local production-style test against the local backend:

```powershell
$env:VITE_API_URL = "http://localhost:8080"
npm run build
```

Quality checks:

```powershell
npm run lint        # ESLint, currently 0 errors / 0 warnings
npm run build       # Vite production build
```

---

## 8. Frontend Routes

| Path | Access | Page |
|------|--------|------|
| `/` | Public | Home |
| `/restaurants`, `/restaurants/:id` | Public | Restaurants list, restaurant menu |
| `/login`, `/register` | Public | Auth |
| `/cart` | Public (empty state uses API) | Cart |
| `/checkout`, `/order-confirmation/:id`, `/my-orders`, `/track-order/:id`, `/favorites`, `/profile` | Customer | Checkout & account |
| `/restaurant/dashboard`, `/restaurant/orders`, `/restaurant/menu`, `/restaurant/reports`, `/restaurant/profile` | Restaurant Owner | Owner workspace |
| `/delivery/dashboard`, `/delivery/available`, `/delivery/history` | Delivery Partner | Delivery workspace |
| `/admin/dashboard`, `/admin/users`, `/admin/restaurants`, `/admin/delivery-partners`, `/admin/orders`, `/admin/categories` | Admin | Admin workspace |
| `/restaurant-dashboard`, `/delivery-dashboard`, `/admin-dashboard` | — | Redirects to new dashboard paths |
| `*` | Public | 404 page |

Role-protected routes are guarded by `RoleRoute`; logged-out users are sent to `/login`, and wrong-role users see a clear "no access" screen. The backend independently enforces every role and ownership rule.

---

## 9. API Overview

Base URL: `http://localhost:8080`

### Public
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/register` | Register `CUSTOMER`, `RESTAURANT_OWNER`, or `DELIVERY_PARTNER` |
| `POST` | `/api/auth/login` | Login, returns JWT + user |
| `GET` | `/api/restaurants` | Approved restaurants (`search`, `category`, `sort`) |
| `GET` | `/api/restaurants/{id}` | Approved restaurant details + menu |
| `GET` | `/api/foods` | Available foods (`search`, `category`, `restaurantId`) |
| `GET` | `/api/foods/{id}` | Food details |
| `GET` | `/api/categories/food`, `/api/categories/restaurant` | Category lists |

### Authenticated (any role)
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/auth/me`, `/api/users/me` | Current profile |
| `PUT` | `/api/users/me` | Update own profile |

### Customer (`CUSTOMER`)
| Method | Path | Description |
|--------|------|-------------|
| `GET/POST/PUT/DELETE` | `/api/cart`, `/api/cart/items`, `/api/cart/items/{id}` | DB-persisted cart |
| `POST` | `/api/orders` | Checkout (transactional, price snapshots, status history) |
| `GET` | `/api/orders`, `/api/orders/{id}` | Own orders / order details & timeline |
| `PATCH` | `/api/orders/{id}/cancel` | Cancel while `PENDING` / `CONFIRMED` |
| `GET/POST/PUT/DELETE` | `/api/addresses`, `/api/addresses/{id}` | Saved addresses |
| `GET/POST/DELETE` | `/api/favorites`, `/api/favorites/ids`, `/api/favorites/{foodId}` | Favorites |

### Restaurant Owner (`RESTAURANT_OWNER`)
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/restaurant/dashboard` | Overview stats + pending orders |
| `GET/PUT` | `/api/restaurant/profile` | Own restaurant profile |
| `GET/POST/PUT/PATCH/DELETE` | `/api/restaurant/menu`, `/api/restaurant/menu/{foodId}`, `/api/restaurant/menu/{foodId}/availability` | Own menu CRUD + availability |
| `GET` | `/api/restaurant/orders`, `/api/restaurant/orders/{id}` | Own restaurant orders |
| `PATCH` | `/api/restaurant/orders/{id}/accept`, `/reject`, `/status` | Accept, reject with reason, advance to `PREPARING` / `READY_FOR_PICKUP` |
| `GET` | `/api/restaurant/reports` | Daily / weekly / monthly sales + top items |

### Delivery Partner (`DELIVERY_PARTNER`)
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/delivery/dashboard` | Active deliveries, available pool, earnings, history |
| `POST` | `/api/delivery/orders/{id}/accept` | Accept an unassigned `READY_FOR_PICKUP` order |
| `PATCH` | `/api/delivery/orders/{id}/status` | Advance own delivery: `PICKED_UP`, `OUT_FOR_DELIVERY`, `DELIVERED` |

### Admin (`ADMIN`)
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/admin/dashboard` | Platform stats + pending approvals |
| `GET`, `PATCH /{id}/status` | `/api/admin/users` | List users; activate/deactivate |
| `GET`, `PATCH /approve`, `/reject`, `/status` | `/api/admin/restaurants` | Approve, reject (reason), suspend/reactivate |
| `GET` | `/api/admin/delivery-partners` | Delivery partners + counts |
| `GET` | `/api/admin/orders` | All orders (optional `status`) |
| `POST` | `/api/admin/orders/{id}/assign` | Assign delivery partner to `READY_FOR_PICKUP` order |
| `GET/POST/PUT/DELETE` | `/api/admin/categories/food...`, `/api/admin/categories/restaurant...` | Category CRUD |

Full request/response schemas are documented in Swagger UI at `http://localhost:8080/swagger-ui.html`.

Error responses use a consistent shape:

```json
{
  "timestamp": "...",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "fieldErrors": { "email": "Email must be valid" }
}
```

Security: stateless JWT (HS256) in the `Authorization: Bearer <token>` header, BCrypt password hashing, server-side role and ownership checks, DTO-only responses, JWT filter reloads the user from the DB so deactivated accounts are rejected immediately.

---

## 10. Business Rules & Order Lifecycle

```text
PENDING → CONFIRMED → PREPARING → READY_FOR_PICKUP → ASSIGNED_TO_DELIVERY
        → PICKED_UP → OUT_FOR_DELIVERY → DELIVERED
PENDING / CONFIRMED → CANCELLED (customer) or REJECTED (restaurant)
```

- Transitions are validated server-side; illegal transitions return `400`.
- Price snapshots (name, unit price, line total) are stored on order items, so later menu price edits never change past orders.
- Order accept/status/cancel/assign use transactional row locks (`findByIdForUpdate`) to prevent race conditions.
- Single restaurant per cart/order; unavailable foods cannot be added/ordered; cart items referencing unavailable foods block checkout with a clear message.
- Taxes (5%) and delivery fee are computed server-side from the restaurant's delivery fee.
- Payment: COD is marked `PAID` only when the order reaches `DELIVERED`; ONLINE orders are created with payment status `PENDING` because no payment gateway is integrated yet.
- Deleting a food item referenced by any order is blocked (`400`); deleting uses the restaurant menu and category deletion is blocked while categories are still assigned.
- Only `APPROVED` restaurants and their available foods are visible publicly; `PENDING`, `REJECTED`, and `SUSPENDED` restaurants are hidden from the storefront.
- Deactivated users cannot log in (`403`) and existing tokens stop working on the next request.

---

## 11. Testing Performed

| Verification | Result |
|--------------|--------|
| Backend Maven build & packaging | Passed (`backend/target/foodflow-backend-1.0.0.jar`) |
| Backend startup + MySQL connection (port 3307) | Passed |
| API E2E suite `node scripts/api-test.mjs` | **162 passed, 0 failed** |
| Frontend ESLint (`npm run lint`) | Passed, 0 errors / 0 warnings |
| Frontend Vite production build (`npm run build`) | Passed (83 modules) |
| Browser smoke tests (desktop/tablet widths) | Passed: login validation + login, add to cart, cart quantity, checkout COD, order confirmation, My Orders, cancel with reason, owner accept/prepare/ready, admin assign partner, delivery pickup/out-for-delivery/delivered, history & earnings, admin category create/delete, dashboard drawer, no horizontal page scroll |

`scripts/api-test.mjs` covers: public catalog & filters, auth/registration/role restrictions, restaurant approval visibility, role and ownership isolation (owner cannot touch another restaurant; partner cannot update others' deliveries; customer cannot read others' orders or admin APIs), cart single-restaurant rule, quantity/unavailable checks, order lifecycle happy path, invalid transitions, price-snapshot integrity, cancellation/rejection reasons, reports/revenue deltas, admin user/restaurant/partner/order/category management, favorites, profile, addresses, ONLINE-payment pending behavior, and deactivated-user access.

Run it yourself while the backend is running:

```powershell
cd C:\Users\Lenovo\FoodFlow
node scripts/api-test.mjs
```

> The script creates uniquely named test accounts per run. Data persists in the dev database, so repeated runs accumulate test records (demo accounts remain valid). Reset the `foodflow` database and restart the backend if you want a fresh seed.

---

## 12. Deployment (GitHub + Vercel + Separate Backend)

Vercel hosts the **Vite frontend only** at `https://food-flow-umber-seven.vercel.app`. Spring Boot and MySQL must run on separate hosting; the deployed frontend calls the backend directly using `VITE_API_URL`, and the backend allows the Vercel domain through `CORS_ORIGINS`.

> **Current deployment note:** the Vercel project must have `VITE_API_URL` set to a live Spring Boot backend, and that backend must be deployed before dishes can load in production. If `VITE_API_URL` is missing, Vercel's build guard now fails the build with an explicit message instead of publishing a frontend that calls its own `/api` path.

### 12.1 Recommended free architecture

| Component | Where to host | Notes |
|-----------|---------------|-------|
| React/Vite frontend | **Vercel** (Hobby/free) | Root Directory `frontend`, static `dist` output |
| Spring Boot backend | Render / Railway / Fly.io (Docker) or any Java 21 host | `backend/Dockerfile` is included; expose HTTP on the platform `PORT` |
| MySQL database | Aiven / Clever Cloud / Railway / TiDB Cloud / any MySQL 8 host | External managed MySQL; update `DB_URL` with the provider host, port and SSL parameters |

> Free backend tiers may sleep after inactivity. The first request after a cold start can take 30–60 seconds and may briefly fail; clicking **Try again** once the backend is awake loads the page. The Vercel frontend cannot run the Spring Boot backend or MySQL.

### 12.2 Deploy the backend + database first

1. Create an empty MySQL database and user on your MySQL provider. Hibernate creates the tables on first start and `DataSeeder` inserts the demo data when the database has no users.
2. Deploy the `backend` folder using `backend/Dockerfile` (Render: New → Web Service → Docker; Root Directory `backend`), or build and run the JAR on any Java 21 server.
3. Set these backend environment variables in the hosting dashboard (template: `backend/.env.example`):

| Variable | Required | Example / notes |
|----------|----------|-----------------|
| `SPRING_PROFILES_ACTIVE` | Yes | `prod` |
| `DB_URL` | Yes | `jdbc:mysql://HOST:PORT/foodflow?useSSL=true&requireSSL=true&serverTimezone=UTC&characterEncoding=utf8` |
| `DB_USERNAME` | Yes | Database user |
| `DB_PASSWORD` | Yes | Database password |
| `JWT_SECRET` | Yes | Random string of at least 32 characters |
| `CORS_ORIGINS` | Yes | `https://food-flow-umber-seven.vercel.app` (add `,https://*.vercel.app` only if you want preview deployments allowed) |
| `ADMIN_PASSWORD` | Yes | Strong password for the seeded admin account |
| `ADMIN_EMAIL` | No | Defaults to `admin@foodflow.com` |
| `SERVER_PORT` / `PORT` | No | Platform sets `PORT`; otherwise defaults to `8080` |

4. Confirm the backend is publicly reachable:
   - `https://YOUR_BACKEND/api/health` returns `{"status":"UP","database":"UP",...}` with `200`.
   - `https://YOUR_BACKEND/api/foods` returns a JSON array with `200`.
   - Swagger UI is at `/swagger-ui.html`.

### 12.3 Deploy the frontend on Vercel

1. Push the repository to GitHub (commands below).
2. In Vercel: **Add New → Project → Import Git Repository**.
3. Set project settings:
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`
   - **Install Command:** `npm install`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variable for **Production** and **Preview** (Vercel injects `VITE_*` values at build time):
   - `VITE_API_URL` = `https://YOUR_BACKEND` (or `https://YOUR_BACKEND/api`)
5. Click **Deploy**. `frontend/vercel.json` contains the build settings and the SPA rewrite to `/index.html` (excluding `/api/*`), so routes such as `/restaurants/1`, `/login`, `/checkout`, `/admin/dashboard` work on refresh and direct navigation.

After changing `VITE_API_URL`, trigger a **new deployment** because Vite embeds `VITE_*` values at build time. The Vercel build fails fast if `VITE_API_URL` is missing, localhost, or a placeholder URL. If the deployed frontend reports a CORS error, make sure the exact Vercel URL (and preview pattern if needed) is included in `CORS_ORIGINS`, then restart/redeploy the backend. CORS uses `allowCredentials(false)` because FoodFlow authenticates with a Bearer token in the `Authorization` header rather than cookies.

### 12.4 Upload to GitHub

```powershell
cd C:\Users\Lenovo\FoodFlow
git init
git add .
git commit -m "Prepare FoodFlow for deployment"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/foodflow.git
git push -u origin main
```

The root `.gitignore` excludes `node_modules`, `dist`, `target`, log files, secret `.env` files, Vercel metadata and the local `mysql-data` database. `package-lock.json`, `.env.example` templates, `frontend/.env.development` (local backend URL only, no secrets), `docs/schema.sql` and the Dockerfile are included.

---

## 13. Known Limitations

- **Online payments are not integrated.** `ONLINE` orders can be placed, but payment status stays `PENDING` and the UI clearly says the gateway is not connected; no card data is collected. COD is the fully supported flow.
- **No real-time push.** Tracking and order lists update on navigation/refresh (Available Orders also polls every 20 seconds); there are no WebSocket/SSE live updates.
- **No mapping/GPS.** Tracking shows order stages and delivery addresses, not a live rider map.
- **Images are external Unsplash URLs.** Any missing/broken image falls back to a branded placeholder (`SmartImage`), so the UI remains usable offline but product photos need network access.
- **Contact/footer details are placeholders** (`support@foodflow.com`, `+91 90000 00001`) for demo purposes.
- **Seeded data** is automatically inserted only when the users table is empty; the project-local MySQL data directory currently also contains records created during API/UI verification.
- **JWT secret and demo passwords** in `application.properties` are local-development defaults. The `prod` profile requires `JWT_SECRET` and `ADMIN_PASSWORD` from environment variables, but the other seeded demo accounts still use the documented demo passwords — change or remove them for a real production launch.
- **Database migrations:** schema is managed by Hibernate `ddl-auto=update`; there is no Flyway/Liquibase migration history. Use `docs/schema.sql` as the schema reference.
- No automated frontend unit/component test suite (verified via ESLint, production build, and browser smoke flows); backend verification is the API E2E script rather than JUnit tests.

---

## 14. Troubleshooting: Production Dishes Error / API HTML Instead of JSON

If the Vercel site loads but Popular Dishes shows an error such as `The FoodFlow API returned a web page instead of JSON` or `Production API URL is not configured`:

1. Open the deployed JS bundle or browser Network tab: requests to `https://food-flow-umber-seven.vercel.app/api/foods` returning `200 text/html` mean the frontend was built **without `VITE_API_URL`** and is hitting Vercel's SPA rewrite.
2. Deploy the Spring Boot backend + MySQL (Section 12.2) and confirm `https://YOUR_BACKEND/api/health` and `https://YOUR_BACKEND/api/foods` return JSON.
3. In Vercel → Project → Settings → Environment Variables, set `VITE_API_URL` for Production and Preview to `https://YOUR_BACKEND` (no trailing slash required; `/api` optional).
4. Trigger a **new deployment** (Deployments → Redeploy, or push a commit).
5. In the backend hosting dashboard, set `CORS_ORIGINS=https://food-flow-umber-seven.vercel.app` and restart/redeploy the backend.
6. Reload the Vercel site and confirm `/api/foods` in the browser Network tab now points to `YOUR_BACKEND` and returns `application/json`.

---

## 15. Troubleshooting: `HTTP 502` on the Home Page

A `502 Bad Gateway` from the Vite dev server (`/api/...`) means the frontend is running but the Vite proxy cannot reach the Spring Boot backend on `http://localhost:8080`. The usual root cause is that the backend (and often the project-local MySQL on port `3307` that it depends on) is not running.

Check the three services:

```powershell
Get-NetTCPConnection -LocalPort 3307,8080,5173 -State Listen -ErrorAction SilentlyContinue |
  Select-Object LocalPort, OwningProcess
```

If `3307` is missing, start MySQL (Section 5). If `8080` is missing, start the backend (Section 6). Vite on `5173` can stay running; once MySQL and the backend are up, click **Try again** or reload the page — no frontend rebuild is needed. You can confirm recovery with:

```powershell
Invoke-WebRequest http://localhost:8080/api/foods -UseBasicParsing | Select-Object StatusCode
Invoke-WebRequest http://localhost:5173/api/foods -UseBasicParsing | Select-Object StatusCode
```

Both should return `200`. If the backend fails to start, check `backend/server.log` / `backend/server.err.log`; a database connection error means MySQL on `3307` is not ready yet.

---

## 16. Stop / Restart Cheat Sheet (Windows PowerShell)

```powershell
# Stop listening processes on dev ports (if needed)
Get-NetTCPConnection -LocalPort 5173,8080 -State Listen -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force }

# Backend
cd C:\Users\Lenovo\FoodFlow\backend
java -jar target\foodflow-backend-1.0.0.jar

# Frontend (new terminal)
cd C:\Users\Lenovo\FoodFlow\frontend
npm run dev
```

To create a clean seed, drop and recreate the `foodflow` database, then start the backend; Hibernate recreates the schema and `DataSeeder` re-inserts demo users, restaurants, menus, categories, and addresses.
