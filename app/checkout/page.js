import CodCheckout from "@/components/cod-checkout";

export const metadata = {
  title: "Checkout",
  description: "Cash on Delivery checkout at HomeEase.",
  alternates: { canonical: "/checkout" },
  robots: { index: false },
};

export default function P() {
  return (
    <>
      <h1 className="h2 !mt-0">Checkout</h1>
      <CodCheckout />
    </>
  );
}
