import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdminServerAuthenticated } from "@/lib/admin-auth";
import AdminDashboardClient from "./AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Dashboard — Damru × Sannidhyam",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const authed = await isAdminServerAuthenticated();
  if (!authed) {
    redirect("/admin/login");
  }
  return <AdminDashboardClient />;
}
