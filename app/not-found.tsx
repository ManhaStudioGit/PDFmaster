import Link from "next/link";
import SitePage from "./components/site/SitePage";
import { buttonClass } from "./components/ui/Button";

export default function NotFound() {
  return (
    <SitePage title="This page doesn't exist" intro="The address may be mistyped, or the page has moved.">
      <Link href="/" className={buttonClass("primary")}>See all tools</Link>
    </SitePage>
  );
}
