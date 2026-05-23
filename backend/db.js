const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: {
    rejectUnauthorized: false,
  },
});

// Prevent unhandled errors on idle clients from crashing the process
pool.on("error", (err, client) => {
  console.error("Unexpected error on idle client:", err.message || err);
});

pool.query("SELECT 1")
  .then(() => console.log("PostgreSQL Connected"))
  .catch(err => console.error("Database connection error:", err));

module.exports = pool;