import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { neon } from "@neondatabase/serverless";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd());

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  console.error("Migration failed: DATABASE_URL is missing.");
  console.error("Add it to .env.local or the deployment secret manager.");
  process.exit(1);
}

function splitSqlStatements(source) {
  const statements = [];
  let current = "";
  let mode = "normal";
  let dollarTag = "";

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    const next = source[index + 1];

    if (mode === "line-comment") {
      current += character;
      if (character === "\n") mode = "normal";
      continue;
    }

    if (mode === "block-comment") {
      current += character;
      if (character === "*" && next === "/") {
        current += next;
        index += 1;
        mode = "normal";
      }
      continue;
    }

    if (mode === "single-quote") {
      current += character;
      if (character === "'" && next === "'") {
        current += next;
        index += 1;
      } else if (character === "'") {
        mode = "normal";
      }
      continue;
    }

    if (mode === "double-quote") {
      current += character;
      if (character === '"' && next === '"') {
        current += next;
        index += 1;
      } else if (character === '"') {
        mode = "normal";
      }
      continue;
    }

    if (mode === "dollar-quote") {
      if (source.startsWith(dollarTag, index)) {
        current += dollarTag;
        index += dollarTag.length - 1;
        mode = "normal";
      } else {
        current += character;
      }
      continue;
    }

    if (character === "-" && next === "-") {
      current += "--";
      index += 1;
      mode = "line-comment";
      continue;
    }

    if (character === "/" && next === "*") {
      current += "/*";
      index += 1;
      mode = "block-comment";
      continue;
    }

    if (character === "'") {
      current += character;
      mode = "single-quote";
      continue;
    }

    if (character === '"') {
      current += character;
      mode = "double-quote";
      continue;
    }

    if (character === "$") {
      const match = source.slice(index).match(/^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/);
      if (match) {
        dollarTag = match[0];
        current += dollarTag;
        index += dollarTag.length - 1;
        mode = "dollar-quote";
        continue;
      }
    }

    if (character === ";") {
      const statement = current.trim();
      if (statement && !/^(BEGIN|COMMIT)$/i.test(statement)) {
        statements.push(statement);
      }
      current = "";
      continue;
    }

    current += character;
  }

  if (mode !== "normal" && mode !== "line-comment") {
    throw new Error(`Unterminated ${mode.replaceAll("-", " ")} in migration.`);
  }

  const finalStatement = current.trim();
  if (finalStatement && !/^(BEGIN|COMMIT)$/i.test(finalStatement)) {
    statements.push(finalStatement);
  }

  return statements;
}

async function migrate() {
  const sql = neon(databaseUrl);
  const migrationsDirectory = path.join(process.cwd(), "db", "migrations");
  const filenames = (await readdir(migrationsDirectory))
    .filter((filename) => /^\d+.*\.sql$/.test(filename))
    .sort();

  await sql`
    CREATE TABLE IF NOT EXISTS speakeasy_schema_migrations (
      version TEXT PRIMARY KEY,
      checksum TEXT NOT NULL CHECK (checksum ~ '^[0-9a-f]{64}$'),
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  for (const filename of filenames) {
    const source = await readFile(path.join(migrationsDirectory, filename), "utf8");
    const checksum = createHash("sha256").update(source).digest("hex");
    const existing = await sql`
      SELECT checksum
      FROM speakeasy_schema_migrations
      WHERE version = ${filename}
    `;

    if (existing[0]) {
      if (existing[0].checksum !== checksum) {
        throw new Error(
          `Migration ${filename} changed after it was applied. Create a new migration instead.`,
        );
      }
      console.log(`Already applied: ${filename}`);
      continue;
    }

    const statements = splitSqlStatements(source);
    await sql.transaction((transaction) => [
      ...statements.map((statement) => transaction.query(statement)),
      transaction`
        INSERT INTO speakeasy_schema_migrations (version, checksum)
        VALUES (${filename}, ${checksum})
      `,
    ]);
    console.log(`Applied: ${filename}`);
  }

  console.log("Database migrations are up to date.");
}

migrate().catch((error) => {
  console.error("Migration failed:");
  console.error(error instanceof Error ? error.message : "Unknown migration error");
  process.exit(1);
});
