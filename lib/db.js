import fs from "fs";
import path from "path";
import catalog from "./catalog.json";
import { getSupabase, isSupabaseConfigured } from "./supabase";

const DEFAULT_DB = {
  users: [],
  admins: [],
  orders: [],
  newsletter: [],
  maxmartLogs: [],
  products: [],
  categories: [],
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

export function readLocalDb() {
  const file = getDbPath();
  try {
    if (!fs.existsSync(file)) return structuredClone(DEFAULT_DB);
    const raw = fs.readFileSync(file, "utf8");
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_DB),
      ...parsed,
      sync: { ...DEFAULT_DB.sync, ...(parsed.sync || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

export function writeLocalDb(db) {
  const file = getDbPath();
  fs.writeFileSync(file, JSON.stringify(db, null, 2), "utf8");
}

export async function getDatabaseStatus() {
  if (!isSupabaseConfigured()) {
    return {
      provider: "local-json-fallback",
      configured: false,
      connected: false,
      message: "Supabase not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    };
  }
  try {
    const sb = getSupabase();
    const { error } = await sb.from("categories").select("slug").limit(1);
    if (error) {
      return {
        provider: "supabase-postgresql",
        configured: true,
        connected: false,
        message: error.message,
      };
    }
    return {
      provider: "supabase-postgresql",
      configured: true,
      connected: true,
      message: "Connected to Supabase PostgreSQL.",
    };
  } catch (err) {
    return {
      provider: "supabase-postgresql",
      configured: true,
      connected: false,
      message: err.message,
    };
  }
}

// ---------- Mapping helpers ----------
function mapDbCustomer(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || "",
    passwordHash: row.password_hash,
    emailVerified: Boolean(row.email_verified),
    verificationTokenHash: row.verification_token_hash,
    verificationExpiresAt: row.verification_expires_at,
    resetTokenHash: row.reset_token_hash,
    resetTokenExpiresAt: row.reset_token_expires_at,
    addresses: Array.isArray(row.addresses) ? row.addresses : [],
    wishlist: Array.isArray(row.wishlist) ? row.wishlist : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDbOrder(row, items = [], history = []) {
  if (!row) return null;
  return {
    id: row.id,
    reference: row.reference,
    userId: row.customer_id || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email || "",
      city: row.customer_city,
      address: row.customer_address,
    },
    note: row.note || "",
    items: items.map((i) => ({
      id: i.product_id,
      sku: i.sku,
      name: i.name,
      image: i.image || "",
      quantity: i.quantity,
      unitPrice: i.unit_price,
      lineTotal: i.line_total,
    })),
    subtotal: row.subtotal,
    delivery: row.delivery_fee,
    cod_amount: row.total_amount,
    paymentMethod: row.payment_method || "COD",
    paymentStatus: row.payment_status || "pending",
    orderStatus: row.order_status || "Pending",
    history: history.map((h) => ({
      id: h.id,
      status: h.status,
      source: h.source,
      note: h.note,
      changedBy: h.changed_by,
      createdAt: h.created_at,
    })),
    maxum: {
      submitted: Boolean(row.maxmart_submitted),
      mode: row.maxmart_mode || null,
      order_number: row.maxmart_order_number || null,
      submissionStatus: row.maxmart_submission_status || "pending",
      status: row.maxmart_status || "pending_submission",
      advance: {
        required: row.maxmart_advance_required ?? 200,
        paid: Boolean(row.maxmart_advance_paid),
      },
      courier: row.maxmart_courier || null,
      tracking_number: row.maxmart_tracking_number || null,
      tracking_url: row.maxmart_tracking_url || null,
      last_error: row.maxmart_last_error || null,
      updated_at: row.updated_at,
    },
  };
}

// ---------- Customers ----------
export async function findUserByEmail(email) {
  const norm = String(email || "").trim().toLowerCase();
  if (!norm) return null;
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("customers")
      .select("*")
      .eq("email", norm)
      .maybeSingle();
    return mapDbCustomer(data);
  }
  return readLocalDb().users.find((u) => u.email === norm) || null;
}

export async function findUserById(id) {
  if (!id) return null;
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("customers")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return mapDbCustomer(data);
  }
  return readLocalDb().users.find((u) => u.id === id) || null;
}

export async function findUserByVerificationTokenHash(tokenHash) {
  if (!tokenHash) return null;
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("customers")
      .select("*")
      .eq("verification_token_hash", tokenHash)
      .maybeSingle();
    return mapDbCustomer(data);
  }
  return readLocalDb().users.find((u) => u.verificationTokenHash === tokenHash) || null;
}

export async function findUserByResetTokenHash(tokenHash) {
  if (!tokenHash) return null;
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("customers")
      .select("*")
      .eq("reset_token_hash", tokenHash)
      .maybeSingle();
    return mapDbCustomer(data);
  }
  return readLocalDb().users.find((u) => u.resetTokenHash === tokenHash) || null;
}

export async function upsertUser(user) {
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const row = { id: user.id };
    if (user.name !== undefined) row.name = user.name;
    if (user.email !== undefined) row.email = user.email;
    if (user.phone !== undefined) row.phone = user.phone;
    if (user.passwordHash !== undefined) row.password_hash = user.passwordHash;
    if (user.emailVerified !== undefined) row.email_verified = user.emailVerified;
    if (user.verificationTokenHash !== undefined) row.verification_token_hash = user.verificationTokenHash;
    if (user.verificationExpiresAt !== undefined) row.verification_expires_at = user.verificationExpiresAt;
    if (user.resetTokenHash !== undefined) row.reset_token_hash = user.resetTokenHash;
    if (user.resetTokenExpiresAt !== undefined) row.reset_token_expires_at = user.resetTokenExpiresAt;
    if (user.addresses !== undefined) row.addresses = user.addresses;
    if (user.wishlist !== undefined) row.wishlist = user.wishlist;
    if (user.createdAt !== undefined) row.created_at = user.createdAt;
    row.updated_at = new Date().toISOString();

    const { data, error } = await sb
      .from("customers")
      .upsert(row, { onConflict: "id" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapDbCustomer(data);
  }

  const db = readLocalDb();
  const idx = db.users.findIndex((u) => u.id === user.id);
  if (idx >= 0) db.users[idx] = { ...db.users[idx], ...user };
  else db.users.unshift(user);
  writeLocalDb(db);
  return db.users.find((u) => u.id === user.id);
}

export async function listCustomers() {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabase()
      .from("customers")
      .select("id,name,email,phone,email_verified,addresses,created_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      emailVerified: c.email_verified,
      addressCount: Array.isArray(c.addresses) ? c.addresses.length : 0,
      createdAt: c.created_at,
    }));
  }
  return readLocalDb().users.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    emailVerified: Boolean(c.emailVerified),
    addressCount: Array.isArray(c.addresses) ? c.addresses.length : 0,
    createdAt: c.createdAt,
  }));
}

// ---------- Admin Users ----------
export async function findAdminByEmail(email) {
  const norm = String(email || "").trim().toLowerCase();
  if (!norm) return null;
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("admin_users")
      .select("*")
      .eq("email", norm)
      .maybeSingle();
    return data || null;
  }
  return readLocalDb().admins.find((a) => a.email === norm) || null;
}

export async function findAdminById(id) {
  if (!id) return null;
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("admin_users")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return data || null;
  }
  return readLocalDb().admins.find((a) => a.id === id) || null;
}

export async function findAdminByResetTokenHash(tokenHash) {
  if (!tokenHash) return null;
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("admin_users")
      .select("*")
      .eq("reset_token_hash", tokenHash)
      .maybeSingle();
    return data || null;
  }
  return readLocalDb().admins.find((a) => a.reset_token_hash === tokenHash) || null;
}

export async function upsertAdmin(admin) {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabase()
      .from("admin_users")
      .upsert({ ...admin, updated_at: new Date().toISOString() }, { onConflict: "id" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
  const db = readLocalDb();
  const idx = db.admins.findIndex((a) => a.id === admin.id);
  if (idx >= 0) db.admins[idx] = { ...db.admins[idx], ...admin };
  else db.admins.unshift(admin);
  writeLocalDb(db);
  return db.admins.find((a) => a.id === admin.id);
}

// ---------- Orders & Status History ----------
export async function findOrderByReference(reference) {
  if (!reference) return null;
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data: row } = await sb
      .from("orders")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();
    if (!row) return null;
    const [{ data: items }, { data: history }] = await Promise.all([
      sb.from("order_items").select("*").eq("order_id", row.id),
      sb.from("order_status_history").select("*").eq("order_id", row.id).order("created_at", { ascending: false }),
    ]);
    return mapDbOrder(row, items || [], history || []);
  }
  return readLocalDb().orders.find((o) => o.reference === reference) || null;
}

export async function findOrdersByUserId(userId) {
  if (!userId) return [];
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data: rows } = await sb
      .from("orders")
      .select("*")
      .eq("customer_id", userId)
      .order("created_at", { ascending: false });
    if (!rows?.length) return [];
    const ids = rows.map((r) => r.id);
    const [{ data: items }, { data: history }] = await Promise.all([
      sb.from("order_items").select("*").in("order_id", ids),
      sb.from("order_status_history").select("*").in("order_id", ids).order("created_at", { ascending: false }),
    ]);
    return rows.map((r) =>
      mapDbOrder(
        r,
        (items || []).filter((i) => i.order_id === r.id),
        (history || []).filter((h) => h.order_id === r.id)
      )
    );
  }
  return readLocalDb().orders.filter((o) => o.userId === userId);
}

export async function listAllOrders() {
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data: rows, error } = await sb
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    if (!rows?.length) return [];
    const ids = rows.map((r) => r.id);
    const [{ data: items }, { data: history }] = await Promise.all([
      sb.from("order_items").select("*").in("order_id", ids),
      sb.from("order_status_history").select("*").in("order_id", ids).order("created_at", { ascending: false }),
    ]);
    return rows.map((r) =>
      mapDbOrder(
        r,
        (items || []).filter((i) => i.order_id === r.id),
        (history || []).filter((h) => h.order_id === r.id)
      )
    );
  }
  return readLocalDb().orders;
}

export async function upsertOrder(order) {
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const existing = await findOrderByReference(order.reference);
    const row = {
      reference: order.reference,
      customer_id: order.userId || null,
      customer_name: order.customer?.name || "",
      customer_phone: order.customer?.phone || "",
      customer_email: order.customer?.email || "",
      customer_city: order.customer?.city || "",
      customer_address: order.customer?.address || "",
      note: order.note || "",
      subtotal: order.subtotal ?? 0,
      delivery_fee: order.delivery ?? 0,
      total_amount: order.cod_amount ?? 0,
      payment_method: order.paymentMethod || "COD",
      payment_status: order.paymentStatus || "pending",
      order_status: order.orderStatus || "Pending",
      maxmart_submitted: Boolean(order.maxum?.submitted),
      maxmart_mode: order.maxum?.mode || null,
      maxmart_order_number: order.maxum?.order_number || null,
      maxmart_submission_status: order.maxum?.submissionStatus || (order.maxum?.submitted ? "submitted" : "pending"),
      maxmart_status: order.maxum?.status || null,
      maxmart_advance_required: order.maxum?.advance?.required ?? 200,
      maxmart_advance_paid: Boolean(order.maxum?.advance?.paid),
      maxmart_courier: order.maxum?.courier || null,
      maxmart_tracking_number: order.maxum?.tracking_number || null,
      maxmart_tracking_url: order.maxum?.tracking_url || null,
      maxmart_last_error: order.maxum?.last_error || null,
      updated_at: new Date().toISOString(),
    };

    const { data: saved, error } = await sb
      .from("orders")
      .upsert(row, { onConflict: "reference" })
      .select()
      .single();
    if (error) throw new Error(error.message);

    if (!existing && Array.isArray(order.items) && order.items.length) {
      const itemRows = order.items.map((i) => ({
        order_id: saved.id,
        product_id: i.id || null,
        sku: i.sku,
        name: i.name,
        image: i.image || "",
        quantity: i.quantity,
        unit_price: i.unitPrice,
        line_total: i.lineTotal,
      }));
      await sb.from("order_items").insert(itemRows);
      await sb.from("order_status_history").insert({
        order_id: saved.id,
        status: saved.order_status,
        source: "system",
        note: "Order placed via HomeEase checkout",
        changed_by: order.customer?.email || order.customer?.phone || "customer",
      });
    }
    return findOrderByReference(order.reference);
  }

  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => o.reference === order.reference);
  if (idx >= 0) {
    db.orders[idx] = { ...db.orders[idx], ...order, updatedAt: new Date().toISOString() };
  } else {
    db.orders.unshift({
      ...order,
      orderStatus: order.orderStatus || "Pending",
      paymentMethod: order.paymentMethod || "COD",
      paymentStatus: order.paymentStatus || "pending",
      history: order.history || [
        {
          status: order.orderStatus || "Pending",
          source: "system",
          note: "Order placed via HomeEase checkout",
          changedBy: order.customer?.email || "customer",
          createdAt: new Date().toISOString(),
        },
      ],
    });
  }
  writeLocalDb(db);
  return db.orders.find((o) => o.reference === order.reference);
}

export async function addOrderStatusHistory(reference, { status, source = "admin", note = "", changedBy = "admin", paymentStatus }) {
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data: ord } = await sb.from("orders").select("id").eq("reference", reference).maybeSingle();
    if (!ord) return null;
    const patch = { order_status: status, updated_at: new Date().toISOString() };
    if (paymentStatus) patch.payment_status = paymentStatus;
    await sb.from("orders").update(patch).eq("id", ord.id);
    await sb.from("order_status_history").insert({
      order_id: ord.id,
      status,
      source,
      note,
      changed_by: changedBy,
    });
    return findOrderByReference(reference);
  }

  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => o.reference === reference);
  if (idx < 0) return null;
  db.orders[idx].orderStatus = status;
  if (paymentStatus) db.orders[idx].paymentStatus = paymentStatus;
  db.orders[idx].updatedAt = new Date().toISOString();
  db.orders[idx].history = [
    { status, source, note, changedBy, createdAt: new Date().toISOString() },
    ...(db.orders[idx].history || []),
  ];
  writeLocalDb(db);
  return db.orders[idx];
}

// ---------- MaxMart Logs & Sync ----------
export async function logMaxMartCall(entry) {
  if (isSupabaseConfigured()) {
    await getSupabase().from("maxmart_logs").insert({
      order_reference: entry.order_reference || null,
      action: entry.action,
      request_payload: entry.request_payload || null,
      response_status: entry.response_status || null,
      response_body: entry.response_body || null,
      success: Boolean(entry.success),
      error_message: entry.error_message || null,
    });
    return;
  }
  const db = readLocalDb();
  db.maxmartLogs = [
    { id: Date.now(), ...entry, created_at: new Date().toISOString() },
    ...(db.maxmartLogs || []),
  ].slice(0, 100);
  writeLocalDb(db);
}

export async function listMaxMartLogs(limit = 50) {
  if (isSupabaseConfigured()) {
    const { data } = await getSupabase()
      .from("maxmart_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    return data || [];
  }
  return (readLocalDb().maxmartLogs || []).slice(0, limit);
}

export async function updateSyncState(syncPatch) {
  const db = readLocalDb();
  db.sync = { ...db.sync, ...syncPatch };
  writeLocalDb(db);
  return db.sync;
}

export async function getSyncState() {
  return readLocalDb().sync;
}

// ---------- Newsletter ----------
export async function listNewsletterSubscribers() {
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabase()
      .from("newsletter_subscribers")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  }
  return readLocalDb().newsletter || [];
}

export async function addNewsletterSubscriber(email) {
  const norm = String(email || "").trim().toLowerCase();
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data: existing } = await sb
      .from("newsletter_subscribers")
      .select("id")
      .eq("email", norm)
      .maybeSingle();
    if (existing) return { duplicate: true };
    const { data, error } = await sb
      .from("newsletter_subscribers")
      .insert({ email: norm, status: "subscribed" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { duplicate: false, subscriber: data };
  }
  const db = readLocalDb();
  if ((db.newsletter || []).some((s) => s.email === norm)) return { duplicate: true };
  const sub = { id: Date.now(), email: norm, status: "subscribed", created_at: new Date().toISOString() };
  db.newsletter = [sub, ...(db.newsletter || [])];
  writeLocalDb(db);
  return { duplicate: false, subscriber: sub };
}

export async function removeNewsletterSubscriber(id) {
  if (isSupabaseConfigured()) {
    await getSupabase().from("newsletter_subscribers").delete().eq("id", id);
    return true;
  }
  const db = readLocalDb();
  db.newsletter = (db.newsletter || []).filter((s) => String(s.id) !== String(id));
  writeLocalDb(db);
  return true;
}

// ---------- Products & Categories (Supabase + catalog.json) ----------
export async function seedCatalogToSupabase() {
  if (!isSupabaseConfigured()) return { seeded: false, reason: "Supabase not configured" };
  const sb = getSupabase();
  const catRows = catalog.categories.map((c, idx) => ({
    slug: c.slug,
    name: c.name,
    icon: c.icon,
    description: c.text,
    image: c.image,
    is_active: true,
    sort_order: idx,
  }));
  await sb.from("categories").upsert(catRows, { onConflict: "slug" });

  const prodRows = catalog.products.map((p) => ({
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    name: p.name,
    category_slug: p.category,
    price: p.price,
    old_price: p.oldPrice || null,
    icon: p.icon,
    summary: p.text,
    description_html: p.descriptionHtml || "",
    in_stock: Boolean(p.inStock),
    stock_qty: p.inStock ? 25 : 0,
    weight_grams: p.weightGrams || null,
    image: p.image || "",
    images: Array.isArray(p.images) ? p.images : p.image ? [p.image] : [],
    is_active: true,
  }));

  for (let i = 0; i < prodRows.length; i += 100) {
    const chunk = prodRows.slice(i, i + 100);
    const { error } = await sb.from("products").upsert(chunk, { onConflict: "sku" });
    if (error) throw new Error(error.message);
  }
  return { seeded: true, categories: catRows.length, products: prodRows.length };
}

export async function listCategoriesFromDb(includeInactive = false) {
  if (isSupabaseConfigured()) {
    let q = getSupabase().from("categories").select("*").order("sort_order", { ascending: true });
    if (!includeInactive) q = q.eq("is_active", true);
    const { data } = await q;
    if (data?.length) {
      return data.map((c) => ({
        slug: c.slug,
        name: c.name,
        icon: c.icon,
        text: c.description,
        image: c.image,
        isActive: c.is_active,
        sortOrder: c.sort_order,
      }));
    }
  }
  const localCats = readLocalDb().categories;
  const base = localCats?.length ? localCats : catalog.categories.map((c) => ({ ...c, isActive: true }));
  return includeInactive ? base : base.filter((c) => c.isActive !== false);
}

export async function listProductsFromDb(includeInactive = false) {
  if (isSupabaseConfigured()) {
    let q = getSupabase().from("products").select("*").order("id", { ascending: true });
    if (!includeInactive) q = q.eq("is_active", true);
    const { data } = await q;
    if (data?.length) {
      return data.map((p) => ({
        id: p.id,
        sku: p.sku,
        slug: p.slug,
        name: p.name,
        category: p.category_slug,
        price: p.price,
        oldPrice: p.old_price,
        wholesalePrice: p.wholesale_price,
        icon: p.icon,
        text: p.summary,
        descriptionHtml: p.description_html,
        inStock: p.in_stock,
        stockQty: p.stock_qty,
        weightGrams: p.weight_grams,
        image: p.image,
        images: Array.isArray(p.images) ? p.images : p.image ? [p.image] : [],
        isActive: p.is_active,
      }));
    }
  }
  const localProds = readLocalDb().products;
  const base = localProds?.length
    ? localProds
    : catalog.products.map((p) => ({
        ...p,
        images: Array.isArray(p.images) ? p.images : p.image ? [p.image] : [],
        isActive: true,
      }));
  return includeInactive ? base : base.filter((p) => p.isActive !== false);
}

export async function upsertProductInDb(product) {
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { count } = await sb.from("products").select("id", { count: "exact", head: true });
    if (!count) await seedCatalogToSupabase();

    const row = {
      sku: product.sku,
      slug: product.slug,
      name: product.name,
      category_slug: product.category,
      price: Number(product.price),
      old_price: product.oldPrice ? Number(product.oldPrice) : null,
      wholesale_price: product.wholesalePrice ? Number(product.wholesalePrice) : null,
      icon: product.icon || "📦",
      summary: product.text || "",
      description_html: product.descriptionHtml || "",
      in_stock: Boolean(product.inStock),
      stock_qty: Number(product.stockQty ?? (product.inStock ? 25 : 0)),
      weight_grams: product.weightGrams ? Number(product.weightGrams) : null,
      image: product.image || (product.images?.[0] || ""),
      images: Array.isArray(product.images) ? product.images : product.image ? [product.image] : [],
      is_active: product.isActive !== false,
      updated_at: new Date().toISOString(),
    };
    if (product.id) row.id = Number(product.id);
    const { data, error } = await sb.from("products").upsert(row, { onConflict: "sku" }).select().single();
    if (error) throw new Error(error.message);
    return data;
  }

  const db = readLocalDb();
  if (!db.products?.length) {
    db.products = catalog.products.map((p) => ({ ...p, isActive: true }));
  }
  const idx = db.products.findIndex((p) => p.sku === product.sku || (product.id && p.id === Number(product.id)));
  if (idx >= 0) {
    db.products[idx] = { ...db.products[idx], ...product };
  } else {
    const nextId = Math.max(0, ...db.products.map((p) => p.id || 0)) + 1;
    db.products.unshift({ ...product, id: nextId, isActive: product.isActive !== false });
  }
  writeLocalDb(db);
  return product;
}

export async function upsertCategoryInDb(cat) {
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { count } = await sb.from("categories").select("slug", { count: "exact", head: true });
    if (!count) await seedCatalogToSupabase();
    const { data, error } = await sb
      .from("categories")
      .upsert(
        {
          slug: cat.slug,
          name: cat.name,
          icon: cat.icon || "📦",
          description: cat.text || "",
          image: cat.image || "",
          is_active: cat.isActive !== false,
          sort_order: Number(cat.sortOrder ?? 99),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" }
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
  const db = readLocalDb();
  if (!db.categories?.length) {
    db.categories = catalog.categories.map((c) => ({ ...c, isActive: true }));
  }
  const idx = db.categories.findIndex((c) => c.slug === cat.slug);
  if (idx >= 0) db.categories[idx] = { ...db.categories[idx], ...cat };
  else db.categories.push({ ...cat, isActive: cat.isActive !== false });
  writeLocalDb(db);
  return cat;
}
