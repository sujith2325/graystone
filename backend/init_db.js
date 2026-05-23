const pool = require("./db");
const bcrypt = require("bcryptjs");

async function initDb() {
  try {
    console.log("Initializing database tables...");

    // Create users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100),
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'user'
      );
    `);
    console.log("Users table ready");

    // Create exceptions table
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
    console.log("Exceptions table ready");

    // Create settings table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS settings (
        key VARCHAR(100) PRIMARY KEY,
        value TEXT
      );
    `);
    console.log("Settings table ready");

    // Create notifications table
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
    console.log("Notifications table ready");

    // Seed users if empty
    const usersCount = await pool.query("SELECT COUNT(*) FROM users");
    if (parseInt(usersCount.rows[0].count) === 0) {
      console.log("Seeding default users...");
      const adminSeedPwd = process.env.ADMIN_SEED_PASSWORD;
      if (!adminSeedPwd) {
        console.warn('[WARN] ADMIN_SEED_PASSWORD not set in .env — using default fallback password. Change this before deploying.');
      }
      const adminPass = await bcrypt.hash(adminSeedPwd || 'Sujith@2', 10);
      const userPass = await bcrypt.hash('user', 10);
      const managerPass = await bcrypt.hash('manager', 10);

      await pool.query(`
        INSERT INTO users (name, email, password, role) VALUES
        ('System Admin', 'admin.graystone@gmail.com', $1, 'admin'),
        ('Demo User', 'user@graystone.com', $2, 'user'),
        ('Demo Manager', 'manager@graystone.com', $3, 'manager')
      `, [adminPass, userPass, managerPass]);
      console.log("Seeding default users completed");
    }

    // Seed settings if empty
    const settingsCount = await pool.query("SELECT COUNT(*) FROM settings");
    if (parseInt(settingsCount.rows[0].count) === 0) {
      console.log("Seeding default settings...");
      await pool.query(`
        INSERT INTO settings (key, value) VALUES
        ('autoReroute', 'true'),
        ('strictCustoms', 'false'),
        ('criticalDelay', '24'),
        ('warningDelay', '12'),
        ('integrations', '[{"id":"m","name":"Maersk Line","connected":true},{"id":"o","name":"Ocean Network Exp.","connected":true},{"id":"d","name":"Delta Cargo","connected":false}]')
      `);
      console.log("Seeding default settings completed");
    }

    // Seed notifications if empty
    const notifsCount = await pool.query("SELECT COUNT(*) FROM notifications");
    if (parseInt(notifsCount.rows[0].count) === 0) {
      console.log("Seeding default notifications...");
      await pool.query(`
        INSERT INTO notifications (title, message, time, type, dismissed) VALUES
        ('Critical Delay Detected', 'EX-1042 ETA pushed back 4 days due to port congestion.', '5m ago', 'danger', false),
        ('API Sync Complete', 'Maersk Line integration synchronized 142 records.', '1h ago', 'success', false),
        ('Weather Reroute', 'Automatic reroute triggered for EX-1045 to avoid hurricane.', '3h ago', 'warning', false),
        ('System Update', 'Graystone platform updated to version 2.4.1.', '1d ago', 'primary', false)
      `);
      console.log("Seeding default notifications completed");
    }

    // Seed exceptions if empty
    const exceptionsCount = await pool.query("SELECT COUNT(*) FROM exceptions");
    if (parseInt(exceptionsCount.rows[0].count) === 0) {
      console.log("Seeding 5000+ realistic exceptions. This might take a few seconds...");
      
      const baseExceptions = [
        { id: 'EX-1042', type: 'Delay', status: 'critical', origin: 'Shanghai', dest: 'Los Angeles', eta: 'Delayed 4 days', vehicle: 'Vessel Titan', delay_hours: 96 },
        { id: 'EX-1043', type: 'Reroute', status: 'warning', origin: 'Rotterdam', dest: 'New York', eta: 'On time', vehicle: 'Vessel Oceanus', delay_hours: 0 },
        { id: 'EX-1044', type: 'Customs', status: 'critical', origin: 'London', dest: 'Berlin', eta: 'Pending clearance', vehicle: 'Flight BA402', delay_hours: 36 },
        { id: 'EX-1045', type: 'Weather', status: 'warning', origin: 'Miami', dest: 'Atlanta', eta: 'Delayed 12 hours', vehicle: 'Truck Fleet A', delay_hours: 12 },
        { id: 'EX-1046', type: 'Clearance', status: 'success', origin: 'Tokyo', dest: 'Seattle', eta: 'Arrived', vehicle: 'Flight JL008', delay_hours: 0 },
        { id: 'EX-1047', type: 'Damage', status: 'critical', origin: 'Mumbai', dest: 'Dubai', eta: 'Stopped', vehicle: 'Vessel Alpha', delay_hours: 48 }
      ];

      // Prepare a batch helper
      const statuses = ['critical', 'warning', 'success'];
      const types = ['Delay', 'Reroute', 'Customs', 'Weather', 'Clearance', 'Damage', 'Lost'];

      // Add base exceptions first
      for (const exc of baseExceptions) {
        await pool.query(`
          INSERT INTO exceptions (id, type, status, origin, dest, eta, vehicle, delay_hours)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          ON CONFLICT (id) DO NOTHING
        `, [exc.id, exc.type, exc.status, exc.origin, exc.dest, exc.eta, exc.vehicle, exc.delay_hours]);
      }

      // Generate the other ~5,000 exceptions
      // We will insert in batches of 500 to keep it very fast and memory-efficient
      const batchSize = 500;
      const totalToGenerate = 5000;
      
      for (let batchStart = 1048; batchStart < 1048 + totalToGenerate; batchStart += batchSize) {
        const valueStrings = [];
        const valueParams = [];
        let paramIndex = 1;

        const currentBatchEnd = Math.min(batchStart + batchSize, 1048 + totalToGenerate);
        for (let i = batchStart; i < currentBatchEnd; i++) {
          const type = types[i % types.length];
          const status = statuses[i % statuses.length];
          const origin = `City ${i % 50}`;
          const dest = `Port ${i % 30}`;
          const delay_hours = i % 48 + 1;
          const eta = `+${delay_hours} hours`;
          const vehicle = `Fleet Alpha-${i % 100}`;
          const id = `EX-${i}`;

          valueStrings.push(`($${paramIndex}, $${paramIndex+1}, $${paramIndex+2}, $${paramIndex+3}, $${paramIndex+4}, $${paramIndex+5}, $${paramIndex+6}, $${paramIndex+7})`);
          valueParams.push(id, type, status, origin, dest, eta, vehicle, delay_hours);
          paramIndex += 8;
        }

        const query = `
          INSERT INTO exceptions (id, type, status, origin, dest, eta, vehicle, delay_hours)
          VALUES ${valueStrings.join(", ")}
          ON CONFLICT (id) DO NOTHING
        `;
        await pool.query(query, valueParams);
      }
      console.log("Seeding exceptions completed successfully");
    }

    console.log("Database initialized successfully!");
  } catch (err) {
    console.error("Database initialization failed:", err);
  } finally {
    await pool.end();
  }
}

initDb();
