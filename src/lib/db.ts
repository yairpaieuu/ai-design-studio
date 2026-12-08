import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import {
  SEED_DESIGN_KNOWLEDGE,
  SEED_IDEA_VAULT,
  SEED_LEARNED_PREFERENCES,
  SEED_LOGOS,
  SEED_STARTER_PROJECT,
  SEED_TRAINED_FONTS,
  SEED_VISUAL_REFERENCES,
} from './seed-data';
import type {
  DesignKnowledgeItem,
  DesignProject,
  FontTrainingItem,
  IdeaVaultItem,
  LearnedPreferenceRule,
  LogoAsset,
  VisualReferenceItem,
} from './types';

export interface StudioDatabaseSnapshot {
  knowledge: DesignKnowledgeItem[];
  references: VisualReferenceItem[];
  fonts: FontTrainingItem[];
  ideas: IdeaVaultItem[];
  preferences: LearnedPreferenceRule[];
  logos: LogoAsset[];
  projects: DesignProject[];
}

type CollectionKey = keyof StudioDatabaseSnapshot;

const COLLECTIONS: CollectionKey[] = [
  'knowledge',
  'references',
  'fonts',
  'ideas',
  'preferences',
  'logos',
  'projects',
];

function createDefaultSnapshot(): StudioDatabaseSnapshot {
  return {
    knowledge: structuredClone(SEED_DESIGN_KNOWLEDGE),
    references: structuredClone(SEED_VISUAL_REFERENCES),
    fonts: structuredClone(SEED_TRAINED_FONTS),
    ideas: structuredClone(SEED_IDEA_VAULT),
    preferences: structuredClone(SEED_LEARNED_PREFERENCES),
    logos: structuredClone(SEED_LOGOS),
    projects: [structuredClone(SEED_STARTER_PROJECT)],
  };
}

// ==========================================
// HOSTINGER MYSQL ADAPTER (OPTIONAL VIA ENV)
// ==========================================
let mysqlPool: mysql.Pool | null = null;
let mysqlInitialized = false;

function getMysqlUrl(): string | null {
  const url = process.env.MYSQL_URL || process.env.DATABASE_URL || '';
  if (url.startsWith('mysql://') || url.startsWith('mysql2://')) {
    return url;
  }
  const host = process.env.DB_HOST;
  const name = process.env.DB_NAME;
  const user = process.env.DB_USER;
  const pass = process.env.DB_PASSWORD;
  const port = process.env.DB_PORT || '3306';
  if (host && name && user && pass !== undefined) {
    return `mysql://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}:${port}/${encodeURIComponent(name)}`;
  }
  return null;
}

async function getMysqlPool(): Promise<mysql.Pool> {
  const url = getMysqlUrl();
  if (!url) {
    throw new Error('MySQL URL is not configured');
  }
  if (!mysqlPool) {
    mysqlPool = mysql.createPool({
      uri: url,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
    });
  }
  if (!mysqlInitialized) {
    await mysqlPool.execute(`
      CREATE TABLE IF NOT EXISTS studio_records (
        collection VARCHAR(64) NOT NULL,
        id VARCHAR(128) NOT NULL,
        payload LONGTEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (collection, id),
        INDEX idx_collection (collection)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    const [rows] = await mysqlPool.query<mysql.RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM studio_records'
    );
    const count = Number(rows[0]?.cnt ?? 0);
    if (count === 0) {
      const seed = createDefaultSnapshot();
      for (const col of COLLECTIONS) {
        for (const item of seed[col]) {
          await mysqlPool.execute(
            'INSERT IGNORE INTO studio_records (collection, id, payload) VALUES (?, ?, ?)',
            [col, item.id, JSON.stringify(item)]
          );
        }
      }
    }
    mysqlInitialized = true;
  }
  return mysqlPool;
}

// ==========================================
// LOCAL JSON FILE ADAPTER (ZERO-CONFIG DEV)
// ==========================================
const LOCAL_DATA_DIR = path.join(process.cwd(), 'data');
const LOCAL_DB_FILE = path.join(LOCAL_DATA_DIR, 'studio-db.json');

function mergeSeedItems<T extends { id: string }>(existing: T[], seeds: T[]): T[] {
  const seen = new Set(existing.map((item) => item.id));
  const missing = seeds.filter((s) => !seen.has(s.id));
  return missing.length > 0 ? [...existing, ...missing] : existing;
}

async function readLocalSnapshot(): Promise<StudioDatabaseSnapshot> {
  try {
    const raw = await fs.readFile(LOCAL_DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StudioDatabaseSnapshot>;
    const defaults = createDefaultSnapshot();
    const merged: StudioDatabaseSnapshot = {
      knowledge: mergeSeedItems(parsed.knowledge ?? [], defaults.knowledge),
      references: mergeSeedItems(parsed.references ?? [], defaults.references),
      fonts: mergeSeedItems(parsed.fonts ?? [], defaults.fonts),
      ideas: mergeSeedItems(parsed.ideas ?? [], defaults.ideas),
      preferences: mergeSeedItems(parsed.preferences ?? [], defaults.preferences),
      logos: mergeSeedItems(parsed.logos ?? [], defaults.logos),
      projects: parsed.projects && parsed.projects.length > 0 ? parsed.projects : defaults.projects,
    };
    return merged;
  } catch {
    const seed = createDefaultSnapshot();
    await writeLocalSnapshot(seed);
    return seed;
  }
}

async function writeLocalSnapshot(snapshot: StudioDatabaseSnapshot): Promise<void> {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.writeFile(LOCAL_DB_FILE, JSON.stringify(snapshot, null, 2), 'utf8');
}

// ==========================================
// UNIFIED PUBLIC REPOSITORY API
// ==========================================
export function getActiveStorageMode(): {
  database: 'mysql' | 'local_json';
  objectStorage: 's3_r2' | 'local_public';
} {
  const hasMysql = Boolean(getMysqlUrl());
  const hasS3 = Boolean(
    process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
  );
  return {
    database: hasMysql ? 'mysql' : 'local_json',
    objectStorage: hasS3 ? 's3_r2' : 'local_public',
  };
}

export async function getStudioSnapshot(): Promise<StudioDatabaseSnapshot> {
  if (getMysqlUrl()) {
    const pool = await getMysqlPool();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      'SELECT collection, payload FROM studio_records ORDER BY updated_at DESC'
    );
    const result: StudioDatabaseSnapshot = {
      knowledge: [],
      references: [],
      fonts: [],
      ideas: [],
      preferences: [],
      logos: [],
      projects: [],
    };
    for (const row of rows) {
      const col = row.collection as CollectionKey;
      if (COLLECTIONS.includes(col)) {
        try {
          const parsed = JSON.parse(String(row.payload));
          (result[col] as unknown[]).push(parsed);
        } catch {
          // ignore malformed row
        }
      }
    }
    return result;
  }
  return readLocalSnapshot();
}

export async function listCollection<K extends CollectionKey>(
  collection: K
): Promise<StudioDatabaseSnapshot[K]> {
  if (getMysqlUrl()) {
    const pool = await getMysqlPool();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      'SELECT payload FROM studio_records WHERE collection = ? ORDER BY updated_at DESC',
      [collection]
    );
    return rows.map((r) => JSON.parse(String(r.payload))) as StudioDatabaseSnapshot[K];
  }
  const snap = await readLocalSnapshot();
  return snap[collection];
}

export async function upsertRecord<
  K extends CollectionKey,
  Item extends StudioDatabaseSnapshot[K][number],
>(collection: K, item: Item): Promise<Item> {
  if (getMysqlUrl()) {
    const pool = await getMysqlPool();
    await pool.execute(
      `INSERT INTO studio_records (collection, id, payload)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = CURRENT_TIMESTAMP`,
      [collection, item.id, JSON.stringify(item)]
    );
    return item;
  }

  const snap = await readLocalSnapshot();
  const list = snap[collection] as Item[];
  const idx = list.findIndex((existing) => existing.id === item.id);
  if (idx >= 0) {
    list[idx] = item;
  } else {
    list.unshift(item);
  }
  await writeLocalSnapshot(snap);
  return item;
}

export async function deleteRecord<K extends CollectionKey>(
  collection: K,
  id: string
): Promise<boolean> {
  if (getMysqlUrl()) {
    const pool = await getMysqlPool();
    const [res] = await pool.execute<mysql.ResultSetHeader>(
      'DELETE FROM studio_records WHERE collection = ? AND id = ?',
      [collection, id]
    );
    return res.affectedRows > 0;
  }

  const snap = await readLocalSnapshot();
  const prevLen = snap[collection].length;
  snap[collection] = snap[collection].filter((entry) => entry.id !== id) as StudioDatabaseSnapshot[K];
  await writeLocalSnapshot(snap);
  return snap[collection].length < prevLen;
}
