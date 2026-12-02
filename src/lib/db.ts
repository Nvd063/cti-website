import "server-only";

import mysql from "mysql2/promise";

let pool: mysql.Pool | undefined;

export function getDb(): mysql.Pool {
  if (pool) {
    return pool;
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const databaseUrl = new URL(connectionString);

  databaseUrl.searchParams.delete("sslaccept");

  pool = mysql.createPool({
    uri: databaseUrl.toString(),
    ssl: {
      rejectUnauthorized: true,
    },
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 20,
    connectTimeout: 10000,
    enableKeepAlive: true,
  });

  return pool;
}