import catalog from "./catalog.json";

export const SITE = {
  name: "HomeEase",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  email: "hello@example.com",
  phone: "0300 0000000",
  delivery: 250,
  freeOver: 3000,
};

export const categories = catalog.categories;
export const products = catalog.products.map((p) => ({
  ...p,
  images: Array.isArray(p.images) ? p.images : p.images ? [p.images] : p.image ? [p.image] : [],
}));
export const money = (n) => "Rs " + n.toLocaleString("en-PK");
