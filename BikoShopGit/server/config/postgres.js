import 'dotenv/config';
import { Pool } from 'pg';

const pool = new Pool({
    host: process.env.host,
    port: Number(process.env.port),
    user: process.env.user,
    password: process.env.password,
    database: process.env.database,
    ssl: {
        rejectUnauthorized: false
    },
    connectionTimeoutMillis: 10000
});

pool.on('error', (error) => {
    console.error('Unexpected database error:', error);
});

export default pool;