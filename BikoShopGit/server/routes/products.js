
import express from 'express';
import pool from '../config/postgres.js';

const router = express.Router();

// GET all products
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                p.product_id,
                p.product_name,
                p.description,
                p.unit_price,
                p.category_id,
                c.category_name
            FROM product p
            JOIN category c
                ON p.category_id = c.category_id
            ORDER BY p.product_id
        `);

        res.json(result.rows);
    } catch (error) {
        console.error('GET products error:', error);
        res.status(500).json({ message: 'Failed to retrieve products.' });
    }
});

// GET one product
router.get('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Invalid product ID.' });
    }

    try {
        const result = await pool.query(
            'SELECT * FROM product WHERE product_id = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Product not found.' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('GET product error:', error);
        res.status(500).json({ message: 'Failed to retrieve product.' });
    }
});

// ADD product
router.post('/', async (req, res) => {
    const { product_name, category_id, description, unit_price } = req.body;

    const name = typeof product_name === 'string' ? product_name.trim() : '';
    const category = Number(category_id);
    const price = Number(unit_price);

    if (
        !name ||
        name.length > 100 ||
        !Number.isInteger(category) ||
        category <= 0 ||
        unit_price === '' ||
        !Number.isFinite(price) ||
        price < 0 ||
        (description != null && typeof description !== 'string') ||
        (typeof description === 'string' && description.length > 255)
    ) {
        return res.status(400).json({ message: 'Please provide valid product details.' });
    }

    try {
        const result = await pool.query(
            `INSERT INTO product
                (product_name, category_id, description, unit_price)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [name, category, description?.trim() || null, price]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('ADD product error:', error);
        res.status(error.code === '23503' ? 400 : 500).json({
            message: error.code === '23503'
                ? 'Selected category does not exist.'
                : 'Failed to add product.'
        });
    }
});

// UPDATE product
router.put('/:id', async (req, res) => {
    const id = Number(req.params.id);
    const { product_name, category_id, description, unit_price } = req.body;

    const name = typeof product_name === 'string' ? product_name.trim() : '';
    const category = Number(category_id);
    const price = Number(unit_price);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Invalid product ID.' });
    }

    if (
        !name ||
        name.length > 100 ||
        !Number.isInteger(category) ||
        category <= 0 ||
        unit_price === '' ||
        !Number.isFinite(price) ||
        price < 0 ||
        (description != null && typeof description !== 'string') ||
        (typeof description === 'string' && description.length > 255)
    ) {
        return res.status(400).json({ message: 'Please provide valid product details.' });
    }

    try {
        const result = await pool.query(
            `UPDATE product
             SET product_name = $1,
                 category_id = $2,
                 description = $3,
                 unit_price = $4
             WHERE product_id = $5
             RETURNING *`,
            [name, category, description?.trim() || null, price, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Product not found.' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('UPDATE product error:', error);
        res.status(error.code === '23503' ? 400 : 500).json({
            message: error.code === '23503'
                ? 'Selected category does not exist.'
                : 'Failed to update product.'
        });
    }
});

// DELETE product
router.delete('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Invalid product ID.' });
    }

    try {
        const result = await pool.query(
            'DELETE FROM product WHERE product_id = $1 RETURNING product_id',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Product not found.' });
        }

        res.json({ message: 'Product deleted successfully.' });
    } catch (error) {
        console.error('DELETE product error:', error);
        res.status(500).json({ message: 'Failed to delete product.' });
    }
});

export default router;
