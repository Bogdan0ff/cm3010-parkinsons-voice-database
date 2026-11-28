// Database connection pool for parkinsons_db.
// Credentials are read from environment variables (see ../.env.example).
// Defaults match a local MySQL install with no password (e.g. a lab sandbox); set DB_PASSWORD for anything else.
// Export the variables in your shell before `npm start`, e.g.:
//   export DB_USER=parkinsons_app DB_PASSWORD='...'

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'parkinsons_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool;
