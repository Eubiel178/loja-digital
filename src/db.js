const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgres://loja:loja@localhost:5432/loja' });

const query = (text, params) => pool.query(text, params);
const init = () => pool.query(fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8'));

module.exports = { pool, query, init };
