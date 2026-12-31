import AccountDashboard from "@/components/account-dashboard";

export const metadata = {
  title: "My Account",
  description: "Manage your HomeEase account, orders, addresses, and shipment tracking.",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <>
      <h1 className="h2 !mt-0">My Account</h1>
      <AccountDashboard />
    </>
  );
}
