import { products } from "./data";

const BASE_URL = "https://maxummart.com/api/v1";

function assertServer() {
  if (typeof window !== "undefined") {
    throw new Error("Maxum Mart API helper must only be used on the server.");
  }
}

export function getApiKey() {
  assertServer();
  const key = (process.env.MAXUMMART_API_KEY || "").trim();
  if (!key || key === "your_api_key_here") return null;
  return key;
}

export function isLiveMode() {
  return Boolean(getApiKey());
}

async function request(path, options = {}) {
  assertServer();
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("MAXUMMART_API_KEY is not configured.");
  }

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    Accept: "application/json",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Maxum Mart API error (${res.status})`);
    err.status = res.status;
    err.details = data?.details || [];
    err.data = data;
    throw err;
  }

  return data;
}

export async function ping() {
  if (!isLiveMode()) {
    return {
      ok: true,
      mode: "mock",
      connected: false,
      message: "Development mock mode active (MAXUMMART_API_KEY not set).",
      timestamp: new Date().toISOString(),
    };
  }
  const data = await request("/ping", { method: "GET" });
  return {
    ok: true,
    mode: "live",
    connected: true,
    message: data?.message || "Connected to Maxum Mart 3PL API.",
    data,
    timestamp: new Date().toISOString(),
  };
}

export async function listProducts({ page = 1, per_page = 100, q = "" } = {}) {
  if (!isLiveMode()) {
    const all = products.map((p) => {
      const approxWholesale = Math.max(100, Math.round(p.price / 1.21));
      return {
        sku: p.sku,
        title: p.name,
        price: approxWholesale,
        suggested_retail_price: p.price,
        in_stock: p.inStock,
        stock: p.inStock ? 25 : 0,
        weight_grams: p.weightGrams || 300,
        images: p.images || [],
        url: `https://maxummart.com/products/${p.slug}`,
      };
    });
    const filtered = q
      ? all.filter(
          (x) =>
            x.sku.toLowerCase().includes(q.toLowerCase()) ||
            x.title.toLowerCase().includes(q.toLowerCase())
        )
      : all;
    const start = (page - 1) * per_page;
    return {
      mode: "mock",
      page,
      per_page,
      total: filtered.length,
      products: filtered.slice(start, start + per_page),
    };
  }

  const params = new URLSearchParams({
    page: String(page),
    per_page: String(Math.min(100, per_page)),
  });
  if (q) params.set("q", q);
  const data = await request(`/products?${params.toString()}`, { method: "GET" });
  return { mode: "live", ...data };
}

export async function getProduct(sku) {
  if (!isLiveMode()) {
    const p = products.find((x) => x.sku === sku);
    if (!p) {
      const err = new Error("Product not found");
      err.status = 404;
      throw err;
    }
    return {
      mode: "mock",
      sku: p.sku,
      title: p.name,
      price: Math.max(100, Math.round(p.price / 1.21)),
      suggested_retail_price: p.price,
      in_stock: p.inStock,
      stock: p.inStock ? 25 : 0,
      weight_grams: p.weightGrams || 300,
      images: p.images || [],
    };
  }
  return request(`/products/${encodeURIComponent(sku)}`, { method: "GET" });
}

export async function createOrder(payload) {
  if (!isLiveMode()) {
    return {
      mode: "mock",
      order_number: `MOCK-${String(Date.now()).slice(-5)}`,
      reference: payload.reference,
      status: "awaiting_advance",
      cod_amount: payload.cod_amount,
      advance: { required: 200, paid: false },
      courier: null,
      tracking_number: null,
      tracking_url: null,
    };
  }
  const data = await request("/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return { mode: "live", ...(data?.order || data) };
}

export async function listOrders({ page = 1, status = "" } = {}) {
  if (!isLiveMode()) {
    return { mode: "mock", page, orders: [] };
  }
  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set("status", status);
  const data = await request(`/orders?${params.toString()}`, { method: "GET" });
  return { mode: "live", ...data };
}

export async function getOrder(numberOrRef) {
  if (!isLiveMode()) {
    return {
      mode: "mock",
      order_number: numberOrRef,
      status: "awaiting_advance",
      advance: { required: 200, paid: false },
      courier: null,
      tracking_number: null,
      tracking_url: null,
    };
  }
  const data = await request(`/orders/${encodeURIComponent(numberOrRef)}`, { method: "GET" });
  return { mode: "live", ...(data?.order || data) };
}

export async function cancelOrder(numberOrRef) {
  if (!isLiveMode()) {
    return {
      mode: "mock",
      order_number: numberOrRef,
      status: "cancelled",
    };
  }
  const data = await request(`/orders/${encodeURIComponent(numberOrRef)}/cancel`, {
    method: "POST",
  });
  return { mode: "live", ...(data?.order || data) };
}

export async function getBalance() {
  if (!isLiveMode()) {
    return {
      mode: "mock",
      payable_now: 0,
      pending_advances: 0,
      total_balance: 0,
      currency: "PKR",
      note: "Mock balance — add MAXUMMART_API_KEY in .env.local for live supplier balance.",
    };
  }
  const data = await request("/balance", { method: "GET" });
  return { mode: "live", ...data };
}
