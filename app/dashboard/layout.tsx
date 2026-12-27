import type { Metadata } from "next";
import DashboardFrame from "./DashboardFrame";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s | ManhaTools" }, robots: { index: false } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardFrame>{children}</DashboardFrame>;
}
