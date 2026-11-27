import { Pool, QueryResult, QueryResultRow } from "pg";

let globalPool: Pool | null = null;

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getPostgresPool(): Pool {
  if (!isPostgresConfigured()) {
    throw new Error("DATABASE_URL is not set; using pre-computed local graph snapshots.");
  }
  if (!globalPool) {
    const connStr = process.env.DATABASE_URL as string;
    const isAzure = connStr.includes("postgres.database.azure.com");
    const allowSelfSigned = process.env.PG_SSL_ALLOW_SELF_SIGNED === "true";
    globalPool = new Pool({
      connectionString: connStr,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      ssl: isAzure ? { rejectUnauthorized: !allowSelfSigned } : undefined,
    });
  }
  return globalPool;
}

export async function queryGraphDb<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  const pool = getPostgresPool();
  return pool.query<T>(sql, params);
}

export async function checkPostgresConnectivity(): Promise<{
  configured: boolean;
  connected: boolean;
  mode: "azure_postgresql_age_pgvector" | "precomputed_snapshot_fallback";
  latencyMs?: number;
  error?: string;
}> {
  if (!isPostgresConfigured()) {
    return {
      configured: false,
      connected: false,
      mode: "precomputed_snapshot_fallback",
    };
  }
  const start = Date.now();
  try {
    await queryGraphDb("SELECT 1 AS ok");
    return {
      configured: true,
      connected: true,
      mode: "azure_postgresql_age_pgvector",
      latencyMs: Date.now() - start,
    };
  } catch {
    return {
      configured: true,
      connected: false,
      mode: "precomputed_snapshot_fallback",
      error: "PostgreSQL connection unavailable",
    };
  }
}
