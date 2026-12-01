import express from 'express';
import pool from '../config/postgres.js';

const router = express.Router();

// GET all categories
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT category_id, category_name FROM category ORDER BY category_id'
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Failed to fetch categories.' });
    }
});

export default router;