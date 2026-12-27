import type { Metadata } from "next";
import SitePage from "../components/site/SitePage";
import Account from "./Account";

export const metadata: Metadata = { title: "Dashboard" };

export default function Dashboard() {
  return (
    <SitePage title="Dashboard" intro="Your account and your free files.">
      <Account />
    </SitePage>
  );
}
