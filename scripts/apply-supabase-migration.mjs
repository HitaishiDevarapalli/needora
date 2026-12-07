import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import nextEnvironment from '@next/env';
import { PrismaClient } from '@prisma/client';

// Prisma provides the PostgreSQL transport here. Application models are not used.
nextEnvironment.loadEnvConfig(process.cwd());

function splitStatements(sql) {
  const statements = [];
  let statement = '';
  let quote = null;
  let dollar = null;
  let lineComment = false;
  let blockDepth = 0;
  for (let index = 0; index < sql.length; index++) {
    const char = sql[index];
    const next = sql[index + 1];
    if (lineComment) {
      statement += char;
      if (char === '\n') lineComment = false;
      continue;
    }
    if (blockDepth) {
      statement += char;
      if (char === '/' && next === '*') { blockDepth++; statement += sql[++index]; }
      else if (char === '*' && next === '/') { blockDepth--; statement += sql[++index]; }
      continue;
    }
    if (dollar) {
      if (sql.startsWith(dollar, index)) {
        statement += dollar;
        index += dollar.length - 1;
        dollar = null;
      } else statement += char;
      continue;
    }
    if (quote) {
      statement += char;
      if (char === quote && next === quote) statement += sql[++index];
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '-' && next === '-') lineComment = true;
    else if (char === '/' && next === '*') blockDepth = 1;
    else if (char === "'" || char === '"') quote = char;
    else if (char === '$') {
      const delimiter = sql.slice(index).match(/^\$[A-Za-z_0-9]*\$/)?.[0];
      if (delimiter) {
        dollar = delimiter;
        statement += delimiter;
        index += delimiter.length - 1;
        continue;
      }
    } else if (char === ';') {
      if (statement.trim()) statements.push(statement);
      statement = '';
      continue;
    }
    statement += char;
  }
  if (quote || dollar || blockDepth) throw new Error('Unterminated SQL quote or comment.');
  if (statement.trim()) statements.push(statement);
  return statements;
}

async function main() {
  if (!process.argv[2]) throw new Error('Provide one SQL migration path under supabase/migrations.');
  if (!process.env.DIRECT_URL) throw new Error('DIRECT_URL is required for migrations.');
  const migrationRoot = await realpath('supabase/migrations');
  const migrationPath = await realpath(process.argv[2]);
  if (!migrationPath.startsWith(migrationRoot + path.sep) || !migrationPath.endsWith('.sql')) {
    throw new Error('The migration must be an SQL file inside supabase/migrations.');
  }
  const sql = await readFile(migrationPath, 'utf8');
  const filename = path.basename(migrationPath);
  const checksum = createHash('sha256').update(sql).digest('hex');
  const client = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });
  try {
    const applied = await client.$transaction(async transaction => {
      await transaction.$executeRawUnsafe("SELECT pg_advisory_xact_lock(hashtext('needora_schema_migrations'))");
      await transaction.$executeRawUnsafe('CREATE SCHEMA IF NOT EXISTS needora_internal');
      await transaction.$executeRawUnsafe('CREATE TABLE IF NOT EXISTS needora_internal.migrations (filename text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
      const existing = await transaction.$queryRawUnsafe('SELECT checksum FROM needora_internal.migrations WHERE filename=$1', filename);
      if (existing.length) {
        if (existing[0].checksum !== checksum) throw new Error('Applied migration contents have changed. Create a new migration.');
        return false;
      }
      for (const statement of splitStatements(sql)) await transaction.$executeRawUnsafe(statement);
      await transaction.$executeRawUnsafe('INSERT INTO needora_internal.migrations(filename,checksum) VALUES($1,$2)', filename, checksum);
      return true;
    }, { timeout: 120000, maxWait: 15000 });
    console.log(`${applied ? 'Applied' : 'Already applied'} ${filename}`);
  } finally {
    await client.$disconnect();
  }
}

main().catch(error => {
  console.error('Migration failed.', error.meta?.message || error.code || error.message);
  process.exitCode = 1;
});
