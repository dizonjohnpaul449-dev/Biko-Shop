# Biko Shop

Biko Shop is a web app that helps biko vendors organize their business. Vendors can view, search, add, edit and delete their products, group them by category and keep prices up to date in one place.

Live URL: https://biko-shop-client.vercel.app/

## Team and Roles

| Member | Role | Contribution |
Dizon, John Paul P. | Frontend,Backend and Database Developer | 50%
Fullero, Jerald P. | Frontend Developer and Documentation | 50%

## Tech Stack

- **Client:** React with Vite
- **Server:** Node.js with Express
- **Database:** Supabase (PostgreSQL)
- **Hosting:** Vercel

## Database Structure

### category

| Column | Type | Rules |
| category_id | INTEGER (identity) | Primary key |
| category_name | VARCHAR(100) | Required, unique |

### product

| Column | Type | Rules |
| product_id | INTEGER (identity) | Primary key |
| category_id | INTEGER | Required, foreign key to category.category_id |
| product_name | VARCHAR(100) | Required |
| description | VARCHAR(255) | Optional |
| unit_price | DECIMAL(10,2) | Required, 0 or higher |

One category can have many products. Changing a category ID updates its products (`ON UPDATE CASCADE`). A category that still has products cannot be deleted (`ON DELETE RESTRICT`).

## API Routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/` | Check that the API is running |
| GET | `/api/test-db` | Test the database connection |
| GET | `/api/categories` | List all categories |
| GET | `/api/products` | List all products with category names |
| GET | `/api/products/:id` | Get one product |
| POST | `/api/products` | Add a product |
| PUT | `/api/products/:id` | Update a product |
| DELETE | `/api/products/:id` | Delete a product |

POST and PUT take `product_name`, `category_id`, `description` (optional) and `unit_price`.

## How to Run Locally

You need Node.js 22.12 or newer and a Supabase project.

1. Clone the repository:
   ```bash
   git clone https://github.com/dizonjohnpaul449-dev/Biko-Shop.git
   cd Biko-Shop/BikoShopGit
   ```
2. In the Supabase SQL Editor, run `database/supabase_schema.sql`.
3. In `server`, copy `.env.example` to `.env` and fill in your Supabase details.
4. Start the server:
   ```bash
   cd server
   npm install
   npm run dev
   ```
5. In a second terminal, from `BikoShopGit`, copy `client/.env.example` to `client/.env`, then start the client:
   ```bash
   cd client
   npm install
   npm run dev
   ```
6. Open http://localhost:5173.

## Environment Variables

`server/.env.example`

```
# Supabase database (Project > Connect > Transaction pooler)
DB_HOST=your-pooler-host.supabase.com
DB_PORT=6543
DB_USER=postgres.your-project-ref
DB_PASSWORD=your-database-password
DB_NAME=postgres

# Frontend address allowed by CORS
CLIENT_URL=http://localhost:5173

# Local server port
PORT=5000
```

`client/.env.example`

```
# Backend API address (keep /api at the end)
VITE_API_URL=http://localhost:5000/api
```

## Changes from the Database Project

| Change | Why ||---|---|
| [What changed] | [Reason] |
mostly on the server connection | for it to be successfully connected

## Screenshots
Sample Screenshots: 

### Product list
![Product list](https://github.com/dizonjohnpaul449-dev/Biko-Shop/blob/main/list.png?raw=true)

### Add product form
![Add product form](docs/form.png](https://github.com/dizonjohnpaul449-dev/Biko-Shop/blob/main/form.png?raw=true))

### Mobile view
![Mobile view](https://github.com/dizonjohnpaul449-dev/Biko-Shop/blob/main/mobile.png?raw=true)
