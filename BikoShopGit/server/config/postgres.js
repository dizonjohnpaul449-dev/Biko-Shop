import 'dotenv/config';
import { Pool } from 'pg';

console.log('DATABASE ENVIRONMENT CHECK:', {
    hostExists: !!process.env.DB_HOST,
    port: process.env.DB_PORT,
    userExists: !!process.env.DB_USER,
    passwordExists: !!process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 6543),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        rejectUnauthorized: false
    },
    connectionTimeoutMillis: 10000
});

pool.on('error', (error) => {
    console.error('Unexpected database error:', error);
});

export default pool;
