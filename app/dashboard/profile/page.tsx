"use client";

import { SignInButton, SignOutButton, SignUpButton, useClerk, useUser } from "@clerk/nextjs";
import { LogOut, ShieldCheck } from "lucide-react";
import Button from "../../components/ui/Button";
import { Card, PageHead } from "../parts";

function Profile() {
  const { user, isLoaded } = useUser();
  const { openUserProfile } = useClerk();
  if (!isLoaded) return <p role="status" className="text-muted">Loading your account…</p>;
  if (!user) {
    return (
      <Card title="You're signed out" className="max-w-xl">
        <p className="text-muted">All tools work without an account. With a free one you get 50 files instead of 25.</p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <SignInButton mode="modal"><Button kind="primary">Sign in</Button></SignInButton>
          <SignUpButton mode="modal"><Button>Create account</Button></SignUpButton>
        </div>
      </Card>
    );
  }
  const facts = [
    { label: "Name", value: user.fullName || "Not set" },
    { label: "Email", value: user.primaryEmailAddress?.emailAddress ?? "Not set" },
    { label: "Member since", value: user.createdAt?.toLocaleDateString("en-GB", { dateStyle: "long" }) ?? "Not known" },
  ];
  return (
    <div className="grid items-start gap-5 lg:gap-7 xl:grid-cols-2">
      <Card title="Profile">
        <dl className="divide-y divide-line">
          {facts.map(({ label, value }) => (
            <div key={label} className="py-3"><dt className="text-sm text-muted">{label}</dt><dd className="mt-0.5 font-medium [overflow-wrap:anywhere]">{value}</dd></div>
          ))}
        </dl>
        <SignOutButton><Button icon={LogOut} className="mt-4 max-sm:w-full">Sign out</Button></SignOutButton>
      </Card>
      <Card title="Security">
        <p className="text-muted">Change your name, email or password, see where you are signed in, or delete your account. Clerk, our sign-in service, opens a window for this.</p>
        <Button icon={ShieldCheck} onClick={() => openUserProfile()} className="mt-5 max-sm:w-full">Manage account</Button>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageHead title="Profile and security" intro="Who you are, and how you sign in." />
      <Profile />
    </>
  );
}
