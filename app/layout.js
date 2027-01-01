import "./globals.css";
import Link from "next/link";
import Header from "@/components/header";
import { Provider } from "@/components/store";
import NewsletterForm from "@/components/newsletter-form";
import { SITE } from "@/lib/data";

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "HomeEase | Home and kitchen store in Pakistan", template: "%s | HomeEase" },
  description: "Home and kitchen store in Pakistan with Cash on Delivery and prices in PKR.",
  icons: { icon: "/icon.svg", shortcut: "/brand/favicon.svg" },
  openGraph: { siteName: SITE.name, type: "website", locale: "en_PK" },
};

export default function Layout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500&family=Figtree:wght@400;600;700&display=swap"
        />
      </head>
      <body className="bg-paper font-body text-ink">
        <Provider>
          <Header />
          <main className="wrap min-h-[60vh] py-8">{children}</main>
          <footer className="mt-16 bg-ink py-10 text-white">
            <div className="wrap space-y-4">
              <h2 className="font-display text-2xl">Get home ideas and offers</h2>
              <NewsletterForm />
              <nav className="flex flex-wrap gap-4 text-sm">
                <Link href="/shop" className="hover:underline">Shop</Link>
                <Link href="/account" className="hover:underline">My Account</Link>
                <Link href="/account?tab=tracking" className="hover:underline">Track Order</Link>
                <Link href="/info#about" className="hover:underline">About</Link>
                <Link href="/info#delivery" className="hover:underline">Delivery and returns</Link>
                <Link href="/info#contact" className="hover:underline">Contact</Link>
                <Link href="/admin" className="hover:underline">3PL Admin</Link>
              </nav>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/90">
                <a href={`mailto:${SITE.email}`} className="underline hover:text-sage">
                  {SITE.email}
                </a>
                <a href={`tel:${SITE.phone}`} className="underline hover:text-sage">
                  {SITE.phone}
                </a>
                <a
                  href={`https://wa.me/${SITE.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-sage"
                >
                  WhatsApp: {SITE.phone}
                </a>
                <span>{SITE.name} Pakistan</span>
              </div>
            </div>
          </footer>
        </Provider>
      </body>
    </html>
  );
}
