import express from 'express';
import cors from 'cors';
import 'dotenv/config';

import pool from './config/postgres.js';
import productRoutes from './routes/products.js';
import categoryRoutes from './routes/categories.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
const allowedOrigins = [
    process.env.CLIENT_URL,
    'https://bikoshop.vercel.app',
    'https://biko-shop-client.vercel.app',
    'http://localhost:5173'
]
    .filter(Boolean)
    .map((origin) => origin.trim().replace(/\/$/, '')); // drop trailing slashes

// Also allow your frontend's Vercel deployment URLs (they change on every deploy),
// e.g. biko-shop-client-7krpoc99a-dizonjohnpaul449-dev.vercel.app or bikoshop-xxxx-dizonjohnpaul449-dev.vercel.app
const previewPattern = /^https:\/\/biko-?shop[a-z0-9-]*-dizonjohnpaul449-dev\.vercel\.app$/;

app.use(cors({
    origin: (origin, callback) => {
        // no origin = curl/Postman/server-to-server, allow it
        if (!origin || allowedOrigins.includes(origin) || previewPattern.test(origin)) {
            return callback(null, true);
        }
        // Don't throw: just leave the CORS headers off so the browser blocks it
        return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204
}));
// cors() above already answers OPTIONS preflights, so no app.options('*') is needed
// (and '*' crashes on Express 5).

app.use(express.json());

// API routes
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);

// API health check
app.get('/', (req, res) => {
    res.json({
        message: 'Biko Shop API is running!'
    });
});

// Database connection test
app.get('/api/test-db', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT product_id, product_name, unit_price FROM product ORDER BY product_id'
        );

        res.json({
            message: 'Supabase database connected successfully!',
            products: result.rows
        });

    } catch (error) {
        console.error('Database error:', error);

        res.status(500).json({
            message: 'Database connection failed.'
        });
    }
});

// Run locally, but let Vercel manage the server in production
if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
}

export default app;
