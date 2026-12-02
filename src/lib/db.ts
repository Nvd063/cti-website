import "server-only";

import mysql from "mysql2/promise";

const globalForDb = globalThis as unknown as {
  mysqlPool: mysql.Pool | undefined;
};

export const db =
  globalForDb.mysqlPool ??
  mysql.createPool({
    uri: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: true,
    },
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 20,
    connectTimeout: 10000,
    enableKeepAlive: true,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.mysqlPool = db;
}