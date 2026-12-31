import fs from "fs";
import path from "path";

const DEFAULT_DB = {
  users: [],
  orders: [],
  sync: {
    lastSyncedAt: null,
    mode: null,
    matchedCount: 0,
    unmatchedCount: 0,
    productsBySku: {},
  },
};

function getDbPath() {
  const localDir = path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
    const testFile = path.join(localDir, ".write-test");
    fs.writeFileSync(testFile, "1");
    fs.unlinkSync(testFile);
    return path.join(localDir, "homeease-db.json");
  } catch {
    return path.join("/tmp", "homeease-db.json");
  }
}

export function readDb() {
  const file = getDbPath();
  try {
    if (!fs.existsSync(file)) return structuredClone(DEFAULT_DB);
    const raw = fs.readFileSync(file, "utf8");
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      sync: { ...DEFAULT_DB.sync, ...(parsed.sync || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

export function writeDb(db) {
  const file = getDbPath();
  fs.writeFileSync(file, JSON.stringify(db, null, 2), "utf8");
}

export function findUserByEmail(email) {
  const norm = String(email || "").trim().toLowerCase();
  if (!norm) return null;
  return readDb().users.find((u) => u.email === norm) || null;
}

export function findUserById(id) {
  if (!id) return null;
  return readDb().users.find((u) => u.id === id) || null;
}

export function findUserByVerificationTokenHash(tokenHash) {
  if (!tokenHash) return null;
  return readDb().users.find((u) => u.verificationTokenHash === tokenHash) || null;
}

export function findUserByResetTokenHash(tokenHash) {
  if (!tokenHash) return null;
  return readDb().users.find((u) => u.resetTokenHash === tokenHash) || null;
}

export function upsertUser(user) {
  const db = readDb();
  const idx = db.users.findIndex((u) => u.id === user.id);
  if (idx >= 0) {
    db.users[idx] = { ...db.users[idx], ...user };
  } else {
    db.users.unshift(user);
  }
  writeDb(db);
  return db.users.find((u) => u.id === user.id);
}

export function findOrderByReference(reference) {
  const db = readDb();
  return db.orders.find((o) => o.reference === reference) || null;
}

export function findOrdersByUserId(userId) {
  if (!userId) return [];
  return readDb().orders.filter((o) => o.userId === userId);
}

export function upsertOrder(order) {
  const db = readDb();
  const idx = db.orders.findIndex((o) => o.reference === order.reference);
  if (idx >= 0) {
    db.orders[idx] = { ...db.orders[idx], ...order };
  } else {
    db.orders.unshift(order);
  }
  writeDb(db);
  return order;
}

export function updateSyncState(syncPatch) {
  const db = readDb();
  db.sync = { ...db.sync, ...syncPatch };
  writeDb(db);
  return db.sync;
}
