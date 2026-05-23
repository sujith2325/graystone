const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const pool = require("./db");

const app = express();

// JWT Secret — fail loudly if not set in production
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('FATAL: JWT_SECRET environment variable is not set.');
    process.exit(1);
  } else {
    console.warn('[WARN] JWT_SECRET not set — using insecure development fallback. Set JWT_SECRET in .env before deploying.');
  }
}
const JWT_SECRET_EFFECTIVE = JWT_SECRET || 'graystone_dev_secret_do_not_use_in_prod';

app.use(cors());
app.use(express.json());

// Simple in-memory rate limiter for auth endpoints (no external dependency)
const authAttempts = new Map();
function authRateLimiter(req, res, next) {
  const key = req.ip;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxAttempts = 10;

  const record = authAttempts.get(key);
  if (record) {
    // Clean up old window
    record.attempts = record.attempts.filter(t => now - t < windowMs);
    if (record.attempts.length >= maxAttempts) {
      return res.status(429).json({
        error: `Too many login attempts. Please wait ${Math.ceil((record.attempts[0] + windowMs - now) / 1000 / 60)} minute(s) and try again.`
      });
    }
    record.attempts.push(now);
  } else {
    authAttempts.set(key, { attempts: [now] });
  }
  next();
}

// Global table creation at startup
async function initTables() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100),
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'user'
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exceptions (
        id VARCHAR(50) PRIMARY KEY,
        type VARCHAR(100),
        status VARCHAR(50),
        origin VARCHAR(100),
        dest VARCHAR(100),
        eta VARCHAR(100),
        vehicle VARCHAR(100),
        delay_hours INTEGER DEFAULT 0
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS settings (
        key VARCHAR(100) PRIMARY KEY,
        value TEXT
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255),
        message TEXT,
        time VARCHAR(100),
        type VARCHAR(50),
        dismissed BOOLEAN DEFAULT FALSE
      );
    `);
    console.log("Database tables verified/created successfully.");
  } catch (err) {
    console.error("Error creating tables at startup:", err);
  }
}
initTables();

// Token Verification Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  jwt.verify(token, JWT_SECRET_EFFECTIVE, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token" });
    }
    req.user = user;
    next();
  });
}

app.get("/", (req, res) => {
  res.send("Graystone Backend Running");
});

// AUTHENTICATION ROUTES
const registerHandler = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    // NOTE: 'role' is intentionally NOT accepted from the client body.
    // All self-registered users are assigned the 'user' role by default.
    // Role promotion must be done server-side by an admin.

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [name, email, hashedPassword, 'user']
    );

    const token = jwt.sign(
      {
        id: result.rows[0].id,
        email: result.rows[0].email,
        role: result.rows[0].role
      },
      JWT_SECRET_EFFECTIVE,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      token,
      user: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    if (err.code === "23505") {
      return res.status(400).json({ error: "Email already exists" });
    }
    res.status(500).json({ error: "Registration failed" });
  }
};

const loginHandler = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    const user = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (user.rows.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const validPassword = await bcrypt.compare(
      password,
      user.rows[0].password
    );

    if (!validPassword) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        id: user.rows[0].id,
        email: user.rows[0].email,
        role: user.rows[0].role
      },
      JWT_SECRET_EFFECTIVE,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email,
        role: user.rows[0].role
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
};

app.post("/register", authRateLimiter, registerHandler);
app.post("/api/register", authRateLimiter, registerHandler);

app.post("/login", authRateLimiter, loginHandler);
app.post("/api/login", authRateLimiter, loginHandler);

app.get("/api/me", authenticateToken, async (req, res) => {
  try {
    const userRes = await pool.query(
      "SELECT id, name, email, role FROM users WHERE id = $1",
      [req.user.id]
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json({ user: userRes.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// EXCEPTIONS CRUD ROUTES
app.get("/api/exceptions", authenticateToken, async (req, res) => {
  try {
    const { search, status } = req.query;
    let query = "SELECT * FROM exceptions";
    const params = [];
    const conditions = [];

    if (status && status !== "all") {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      const searchIndex = params.length;
      conditions.push(`(id ILIKE $${searchIndex} OR origin ILIKE $${searchIndex} OR dest ILIKE $${searchIndex} OR vehicle ILIKE $${searchIndex})`);
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    // Sort order
    query += " ORDER BY id DESC";

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch exceptions" });
  }
});

app.post("/api/exceptions", authenticateToken, async (req, res) => {
  try {
    const { id, type, status, origin, dest, eta, vehicle, delay_hours } = req.body;
    
    if (!id || !type || !status || !origin || !dest) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const result = await pool.query(
      `INSERT INTO exceptions (id, type, status, origin, dest, eta, vehicle, delay_hours)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [id, type, status, origin, dest, eta || "On time", vehicle || "N/A", parseInt(delay_hours) || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create exception" });
  }
});

app.put("/api/exceptions/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Authorization guard: only admin and manager roles can update exceptions
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ error: "Forbidden: Only admins and managers can update exceptions" });
    }

    const { type, status, origin, dest, eta, vehicle, delay_hours } = req.body;

    const result = await pool.query(
      `UPDATE exceptions 
       SET type = COALESCE($1, type), 
           status = COALESCE($2, status), 
           origin = COALESCE($3, origin), 
           dest = COALESCE($4, dest), 
           eta = COALESCE($5, eta), 
           vehicle = COALESCE($6, vehicle), 
           delay_hours = COALESCE($7, delay_hours)
       WHERE id = $8
       RETURNING *`,
      [
        type !== undefined ? type : null, 
        status !== undefined ? status : null, 
        origin !== undefined ? origin : null, 
        dest !== undefined ? dest : null, 
        eta !== undefined ? eta : null, 
        vehicle !== undefined ? vehicle : null, 
        delay_hours !== undefined ? parseInt(delay_hours) : null, 
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Exception not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update exception" });
  }
});

app.delete("/api/exceptions/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Forbidden: Only admins can delete exceptions" });
    }

    const result = await pool.query("DELETE FROM exceptions WHERE id = $1 RETURNING *", [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Exception not found" });
    }

    res.json({ message: "Exception deleted successfully", id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete exception" });
  }
});

// SETTINGS ROUTES
app.get("/api/settings", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM settings");
    const settingsObj = {};
    result.rows.forEach(row => {
      try {
        settingsObj[row.key] = JSON.parse(row.value);
      } catch {
        if (row.value === "true") settingsObj[row.key] = true;
        else if (row.value === "false") settingsObj[row.key] = false;
        else if (!isNaN(row.value)) settingsObj[row.key] = Number(row.value);
        else settingsObj[row.key] = row.value;
      }
    });
    res.json(settingsObj);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch settings" });
  }
});

app.put("/api/settings", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Forbidden: Only admins can modify settings" });
    }

    const settings = req.body;
    
    for (const [key, value] of Object.entries(settings)) {
      const valStr = typeof value === "object" ? JSON.stringify(value) : String(value);
      await pool.query(
        `INSERT INTO settings (key, value) VALUES ($1, $2)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [key, valStr]
      );
    }

    res.json({ message: "Settings updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update settings" });
  }
});

// NOTIFICATIONS ROUTES
app.get("/api/notifications", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM notifications WHERE dismissed = FALSE ORDER BY id DESC");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
});

app.put("/api/notifications/:id/dismiss", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "UPDATE notifications SET dismissed = TRUE WHERE id = $1 RETURNING *",
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Notification not found" });
    }
    res.json({ message: "Notification dismissed successfully", id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to dismiss notification" });
  }
});

app.delete("/api/notifications", authenticateToken, async (req, res) => {
  try {
    await pool.query("UPDATE notifications SET dismissed = TRUE");
    res.json({ message: "All notifications dismissed" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to clear notifications" });
  }
});

app.listen(process.env.PORT || 5000, () => {
  console.log(`Server running on port ${process.env.PORT || 5000}`);
});