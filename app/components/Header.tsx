"use client";

import Link from "next/link";
import {
  FileText, Menu, X, ChevronDown,
  Layers, Zap, RefreshCw, PenLine,
  Combine, Scissors, RotateCw, Hash,
  Minimize, Shield, Lock,
  Image, FileType, FileText as FileTextIcon,
  Pencil, Signature, Droplets,
} from "lucide-react";
import { SignInButton, SignUpButton, UserButton, useAuth } from "@clerk/nextjs";
import { useState, useRef, useEffect } from "react";
import UsageMeter from "./UsageMeter";
import UpgradeGate from "./UpgradeGate";

type NavItem = { name: string; href: string; desc: string; icon: any };
type NavCategory = { title: string; items: NavItem[]; icon: any };

const navCategories: NavCategory[] = [
  {
    title: "Organize",
    icon: Layers,
    items: [
      { name: "Merge PDF", href: "/merge", desc: "Combine multiple PDFs", icon: Combine },
      { name: "Split PDF", href: "/split", desc: "Keep the pages you need", icon: Scissors },
      { name: "Rotate PDF", href: "/rotate", desc: "Fix page orientation", icon: RotateCw },
      { name: "Page Numbers", href: "/page-numbers", desc: "Add page numbers", icon: Hash },
    ],
  },
  {
    title: "Optimize",
    icon: Zap,
    items: [
      { name: "Compress PDF", href: "/compress", desc: "Reduce file size", icon: Minimize },
      { name: "Redact PDF", href: "/redact-pdf", desc: "Remove marked areas", icon: Shield },
      { name: "Protect PDF", href: "/protect-pdf", desc: "Lock in an encrypted ZIP", icon: Lock },
    ],
  },
  {
    title: "Convert",
    icon: RefreshCw,
    items: [
      { name: "PDF to JPG", href: "/pdf-to-jpg", desc: "Pages to images", icon: Image },
      { name: "Images to PDF", href: "/images-to-pdf", desc: "JPG/PNG to PDF", icon: FileType },
      { name: "PDF to Word", href: "/pdf-to-word", desc: "Copy text to .docx", icon: FileTextIcon },
    ],
  },
  {
    title: "Edit",
    icon: PenLine,
    items: [
      { name: "Edit PDF", href: "/edit-pdf", desc: "Annotate & draw", icon: Pencil },
      { name: "Sign PDF", href: "/sign-pdf", desc: "Add signatures", icon: Signature },
      { name: "Watermark", href: "/watermark", desc: "Add a text watermark", icon: Droplets },
    ],
  },
];

export default function Header() {
  const { isSignedIn } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm w-full">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 group flex-shrink-0">
            <div className="bg-indigo-600 text-white p-1.5 rounded-lg group-hover:bg-indigo-700 transition-colors">
              <FileText className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-800">
              PDF<span className="text-indigo-600">Master</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div ref={navRef} className="hidden lg:flex items-center space-x-1">
            {navCategories.map((cat) => (
              <div key={cat.title} className="relative">
                <button
                  onClick={() => setOpenDropdown(openDropdown === cat.title ? null : cat.title)}
                  onMouseEnter={() => setOpenDropdown(cat.title)}
                  className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    openDropdown === cat.title
                      ? "text-indigo-600 bg-indigo-50"
                      : "text-slate-600 hover:text-indigo-600 hover:bg-slate-50"
                  }`}
                >
                  <cat.icon className="w-4 h-4" />
                  <span>{cat.title}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      openDropdown === cat.title ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* Dropdown */}
                {openDropdown === cat.title && (
                  <div
                    onMouseLeave={() => setOpenDropdown(null)}
                    className="absolute top-full left-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 py-2 animate-in fade-in slide-in-from-top-1 duration-150"
                  >
                    {cat.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpenDropdown(null)}
                        className="flex items-start space-x-3 px-4 py-3 hover:bg-slate-50 transition-colors group"
                      >
                        <div className="flex-shrink-0 w-9 h-9 bg-indigo-50 group-hover:bg-indigo-100 rounded-lg flex items-center justify-center transition-colors">
                          <item.icon className="w-4 h-4 text-indigo-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-slate-800 group-hover:text-indigo-600 transition-colors">
                            {item.name}
                          </div>
                          <div className="text-xs text-slate-500 truncate">{item.desc}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            <Link
              href="/contact"
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Contact
            </Link>
          </div>

          {/* Right side */}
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
            <div className="hidden lg:flex items-center space-x-3">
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
                  <Link href="/dashboard" className="text-slate-600 hover:text-indigo-600 font-medium text-sm transition-colors">
                    Dashboard
                  </Link>
                  <UserButton />
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-200 max-h-[80vh] overflow-y-auto">
            <div className="space-y-4">
              {navCategories.map((cat) => (
                <div key={cat.title}>
                  <div className="flex items-center space-x-2 px-3 mb-2">
                    <cat.icon className="w-4 h-4 text-indigo-600" />
                    <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                      {cat.title}
                    </h4>
                  </div>
                  <ul className="space-y-1">
                    {cat.items.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center space-x-3 px-3 py-2 hover:bg-slate-50 rounded-lg"
                        >
                          <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center flex-shrink-0">
                            <item.icon className="w-4 h-4 text-indigo-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-slate-700">{item.name}</div>
                            <div className="text-[11px] text-slate-400 truncate">{item.desc}</div>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="border-t border-slate-200 pt-3">
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg font-medium"
                >
                  Contact
                </Link>
              </div>

              {!isSignedIn ? (
                <div className="flex flex-col space-y-2 pt-3 border-t border-slate-200">
                  <SignInButton mode="modal">
                    <button className="text-slate-600 hover:text-slate-900 font-medium text-sm text-left px-3 py-2">
                      Sign In
                    </button>
                  </SignInButton>
                  <SignUpButton mode="modal">
                    <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium text-sm w-full mx-3">
                      Sign Up Free
                    </button>
                  </SignUpButton>
                </div>
              ) : (
                <div className="flex flex-col space-y-2 pt-3 border-t border-slate-200">
                  <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg font-medium">
                    Dashboard
                  </Link>
                  <div className="px-3"><UserButton /></div>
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
