"use client";

import { useEffect, useState } from "react";
import { useUser, SignOutButton } from "@clerk/nextjs";
import { User, LogOut, Shield, FileText } from "lucide-react";
import Link from "next/link";

export default function Dashboard() {
  const { user, isLoaded } = useUser();
  const [memberSince, setMemberSince] = useState("");

  // Compute date on the client only → avoids the new Date() prerender error
  useEffect(() => {
    if (user?.createdAt) {
      setMemberSince(new Date(user.createdAt).toLocaleDateString());
    }
  }, [user]);

  if (!isLoaded) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-gray-500">Please sign in to view your dashboard.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="flex items-center space-x-4">
        <div className="bg-indigo-100 p-3 rounded-full">
          <User className="w-8 h-8 text-indigo-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-800">My Dashboard</h1>
          <p className="text-gray-500">Manage your account and preferences.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Card */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-gray-800 flex items-center space-x-2">
            <User className="w-5 h-5 text-indigo-600" />
            <span>Profile Information</span>
          </h2>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-gray-500">Full Name</p>
              <p className="font-medium text-gray-800">{user.fullName || "Not set"}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Email Address</p>
              <p className="font-medium text-gray-800">
                {user.primaryEmailAddress?.emailAddress}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Member Since</p>
              <p className="font-medium text-gray-800">{memberSince || "—"}</p>
            </div>
          </div>
        </div>

        {/* Actions Card */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-gray-800 flex items-center space-x-2">
            <Shield className="w-5 h-5 text-indigo-600" />
            <span>Account Actions</span>
          </h2>
          <div className="space-y-3">
            <Link
              href="/"
              className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <span className="flex items-center space-x-2 text-gray-700">
                <FileText className="w-4 h-4" />
                <span>Go to Tools</span>
              </span>
            </Link>
            <SignOutButton>
              <button className="w-full flex items-center justify-between p-3 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-colors">
                <span className="flex items-center space-x-2">
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </span>
              </button>
            </SignOutButton>
          </div>
        </div>
      </div>
    </div>
  );
}