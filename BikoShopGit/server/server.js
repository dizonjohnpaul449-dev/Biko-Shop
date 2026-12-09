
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
    'http://localhost:5173'
].filter(Boolean).map(o => o.replace(/\/$/, '')); // strip trailing slashes

const corsOptions = {
    origin: (origin, callback) => {
        // allow tools like curl/Postman (no origin), listed origins, and your Vercel previews
        if (
            !origin ||
            allowedOrigins.includes(origin) ||
            /^https:\/\/bikoshop-[a-z0-9-]+-dizonjohnpaul449-dev\.vercel\.app$/.test(origin)
        ) {
            return callback(null, true);
        }
        return callback(new Error(`CORS blocked: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // make sure preflights always get the headers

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
