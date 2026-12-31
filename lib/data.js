import catalog from "./catalog.json";

export const SITE = {
  name: "HomeEase",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://homeease-ochre.vercel.app",
  email: "saadkhaliq36262@gmail.com",
  phone: "03485629326",
  whatsapp: "923485629326",
  delivery: 250,
  freeOver: 3000,
};

export const categories = catalog.categories;
export const products = catalog.products.map((p) => ({
  ...p,
  images: Array.isArray(p.images) ? p.images : p.images ? [p.images] : p.image ? [p.image] : [],
}));
export const money = (n) => "Rs " + n.toLocaleString("en-PK");
