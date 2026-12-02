import "server-only";

import mysql from "mysql2/promise";

const databaseUrl = new URL(process.env.DATABASE_URL!);

databaseUrl.searchParams.delete("sslaccept");

const globalForDb = globalThis as unknown as {
  mysqlPool: mysql.Pool | undefined;
};

export const db =
  globalForDb.mysqlPool ??
  mysql.createPool({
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

if (process.env.NODE_ENV !== "production") {
  globalForDb.mysqlPool = db;
}