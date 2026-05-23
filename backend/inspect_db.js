const pool = require('./db');

async function inspect() {
  try {
    console.log("Connecting and fetching tables...");
    const tablesRes = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log("Tables in database:", tablesRes.rows.map(r => r.table_name));

    for (let table of tablesRes.rows.map(r => r.table_name)) {
      console.log(`\nColumns in table '${table}':`);
      const colsRes = await pool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = $1
      `, [table]);
      console.log(colsRes.rows.map(r => `${r.column_name} (${r.data_type})`));

      console.log(`\nRow count for '${table}':`);
      const countRes = await pool.query(`SELECT COUNT(*) FROM "${table}"`);
      console.log(countRes.rows[0].count);

      console.log(`\nSample rows from '${table}':`);
      const sampleRes = await pool.query(`SELECT * FROM "${table}" LIMIT 3`);
      console.log(sampleRes.rows);
    }
  } catch (err) {
    console.error("Error inspecting database:", err);
  } finally {
    await pool.end();
  }
}

inspect();
