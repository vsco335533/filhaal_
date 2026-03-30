import pkg from "pg";
import dotenv from "dotenv";

dotenv.config();
const { Pool } = pkg;

let pool;

function createPool() {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });

  pool.on("connect", () => {
    console.log("✅ Database connected successfully");
  });

  pool.on("error", (err) => {
    console.error("❌ Pool error, recreating pool:", err.message);
    recreatePool();
  });
}

function recreatePool() {
  try {
    pool?.end?.();
  } catch { }
  createPool();
}

// 🔥 CREATE POOL ON START
createPool();

export { pool };

// 🔥 SAFE QUERY FUNCTION
export async function query(text, params) {
  try {
    return await pool.query(text, params);
  } catch (err) {
    console.error("❌ Query failed:", err.message);

    // 🔥 DEAD CONNECTION → RECREATE POOL → WAIT 1s → RETRY ONCE
    recreatePool();
    await new Promise(resolve => setTimeout(resolve, 1000));
    return await pool.query(text, params);
  }
}

export default { query };

