import { redirect } from "next/navigation";

export default function SignInPage() {
  // Redirect to home since we use modals now
  redirect("/");
}