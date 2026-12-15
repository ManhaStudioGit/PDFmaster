"use client";

import Link from "next/link";
import { FileText, Menu, X } from "lucide-react";
import { SignInButton, SignUpButton, UserButton, useAuth } from "@clerk/nextjs";
import { useState } from "react";
import UsageMeter from "./UsageMeter";
import UpgradeGate from "./UpgradeGate";

export default function Header() {
  const { isSignedIn } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm w-full">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2 group">
              <div className="bg-indigo-600 text-white p-1.5 rounded-lg group-hover:bg-indigo-700 transition-colors">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-800">
                PDF<span className="text-indigo-600">Master</span>
              </span>
            </Link>
            
            {/* Desktop Nav */}
            <div className="hidden lg:flex ml-10 space-x-6">
              <Link href="/merge" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Merge</Link>
              <Link href="/split" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Split</Link>
              <Link href="/compress" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Compress</Link>
              <Link href="/edit-pdf" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Edit</Link>
              <Link href="/contact" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Contact</Link>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <UsageMeter />
            
            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden text-slate-600 hover:text-slate-900"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            {/* Desktop Auth */}
            <div className="hidden lg:flex items-center space-x-4">
              {!isSignedIn ? (
                <>
                  <SignInButton mode="modal">
                    <button className="text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors">Sign In</button>
                  </SignInButton>
                  <SignUpButton mode="modal">
                    <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors shadow-sm">Sign Up Free</button>
                  </SignUpButton>
                </>
              ) : (
                <>
                  <Link href="/dashboard" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Dashboard</Link>
                  <UserButton />
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-200">
            <div className="flex flex-col space-y-3">
              <Link href="/merge" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Merge</Link>
              <Link href="/split" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Split</Link>
              <Link href="/compress" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Compress</Link>
              <Link href="/edit-pdf" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Edit</Link>
              <Link href="/contact" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Contact</Link>
              
              {!isSignedIn ? (
                <div className="flex flex-col space-y-2 pt-3 border-t border-slate-200">
                  <SignInButton mode="modal">
                    <button className="text-slate-600 hover:text-slate-900 font-medium text-sm transition-colors text-left">Sign In</button>
                  </SignInButton>
                  <SignUpButton mode="modal">
                    <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors shadow-sm w-full">Sign Up Free</button>
                  </SignUpButton>
                </div>
              ) : (
                <div className="flex flex-col space-y-2 pt-3 border-t border-slate-200">
                  <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">Dashboard</Link>
                  <UserButton />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <UpgradeGate />
    </nav>
  );
}