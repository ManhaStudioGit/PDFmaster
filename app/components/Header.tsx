"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import {
  SignInButton,
  SignUpButton,
  UserButton,
  useAuth,
} from "@clerk/nextjs";

export default function Header() {
  const { isSignedIn } = useAuth();

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          
          {/* Left: Logo & Nav Links */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2 group">
              <div className="bg-indigo-600 text-white p-1.5 rounded-lg group-hover:bg-indigo-700 transition-colors">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-800">
                PDF<span className="text-indigo-600">Master</span>
              </span>
            </Link>
            
            <div className="hidden md:flex ml-10 space-x-8">
              <Link href="/merge" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Merge</Link>
              <Link href="/split" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Split</Link>
              <Link href="/pdf-to-jpg" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Convert</Link>
              <Link href="/watermark" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Watermark</Link>
            </div>
          </div>

          {/* Right: Clerk Auth Buttons */}
          <div className="flex items-center space-x-4">
            {!isSignedIn ? (
              <>
                <SignInButton mode="modal">
                  <button className="text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors">
                    Sign In
                  </button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors shadow-sm">
                    Sign Up Free
                  </button>
                </SignUpButton>
              </>
            ) : (
              <>
                {/* NEW: Dashboard Link for logged-in users */}
                   <Link href="/contact" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Contact</Link>
                <Link href="/dashboard" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">
                  Dashboard
                </Link>
                
                <UserButton afterSignOutUrl="/" />
              </>
            )}
          </div>

        </div>
      </div>
    </nav>
  );
}