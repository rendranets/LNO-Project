const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'db',
    user: process.env.DB_USER || 'handover_user',
    password: process.env.DB_PASSWORD || 'handover_pass',
    database: process.env.DB_NAME || 'handover_db',
    port: parseInt(process.env.DB_PORT || '3306'),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function initDB() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Connected to MySQL Database successfully from wa-bot');
        connection.release();
    } catch (err) {
        console.error('⚠️ MySQL Connection Error (wa-bot):', err.message);
    }
}

initDB();

module.exports = pool;
