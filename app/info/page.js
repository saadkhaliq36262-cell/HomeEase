import Link from "next/link";
import { SITE } from "@/lib/data";

export const metadata = {
  title: "About, delivery and contact",
  description: "About HomeEase, delivery across Pakistan, returns, and customer support.",
  alternates: { canonical: "/info" },
};

export default function P() {
  return (
    <div className="max-w-2xl space-y-8">
      <section id="about">
        <h1 className="h2 !mt-0">About {SITE.name}</h1>
        <p>
          {SITE.name} is a Pakistani online store offering practical home, kitchen, personal care,
          wellness, lighting, and lifestyle essentials with Cash on Delivery nationwide.
        </p>
      </section>

      <section id="delivery">
        <h2 className="h2">Delivery and returns</h2>
        <p>
          Standard delivery fee is Rs {SITE.delivery}, with free delivery on orders over Rs{" "}
          {SITE.freeOver}. Cash on Delivery is available across Pakistan, and returns are accepted
          within 14 days of delivery for unused items in original packaging.
        </p>
      </section>

      <section id="contact">
        <h2 className="h2">Contact &amp; Customer Support</h2>
        <div className="space-y-2 rounded-2xl bg-sand p-5 text-sm">
          <p>
            <b>Email:</b>{" "}
            <a href={`mailto:${SITE.email}`} className="text-leaf underline">
              {SITE.email}
            </a>
          </p>
          <p>
            <b>Phone:</b>{" "}
            <a href={`tel:${SITE.phone}`} className="text-leaf underline">
              {SITE.phone}
            </a>
          </p>
          <p>
            <b>WhatsApp Support:</b>{" "}
            <a
              href={`https://wa.me/${SITE.whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="text-leaf underline"
            >
              Chat on WhatsApp ({SITE.phone})
            </a>
          </p>
        </div>
      </section>

      <section id="account">
        <h2 className="h2">Customer Accounts</h2>
        <p className="mb-4">
          Create a {SITE.name} account to save delivery addresses, manage your wishlist, view order
          history, and track your shipments in real time.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/account" className="btn">
            My Account
          </Link>
          <Link href="/login" className="btn alt">
            Login
          </Link>
          <Link href="/signup" className="btn alt">
            Sign Up
          </Link>
        </div>
      </section>
    </div>
  );
}
