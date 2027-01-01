import AdminDashboard from "@/components/admin-dashboard";

export const metadata = {
  title: "HomeEase Admin Dashboard",
  description: "Private administrator dashboard for HomeEase orders, products, and MaxMart 3PL.",
  robots: { index: false },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
