import AdminDashboard from "@/components/admin-dashboard";

export const metadata = {
  title: "Maxum Mart 3PL Admin",
  description: "Maxum Mart 3PL integration dashboard for HomeEase.",
  robots: { index: false },
};

export default function AdminPage() {
  return (
    <>
      <h1 className="h2 !mt-0">Maxum Mart 3PL Integration</h1>
      <AdminDashboard />
    </>
  );
}
