"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
const footerLinks = {
  Organize: [
    { name: "Merge PDF", href: "/merge" },
    { name: "Split PDF", href: "/split" },
    { name: "Rotate PDF", href: "/rotate" },
    { name: "Page Numbers", href: "/page-numbers" },
  ],
  Optimize: [
    { name: "Compress PDF", href: "/compress" },
    { name: "Redact PDF", href: "/redact-pdf" },
    { name: "Protect PDF", href: "/protect-pdf" },
  ],
  Convert: [
    { name: "PDF to JPG", href: "/pdf-to-jpg" },
    { name: "Images to PDF", href: "/images-to-pdf" },
    { name: "PDF to Word", href: "/pdf-to-word" },
  ],
  Edit: [
    { name: "Edit PDF", href: "/edit-pdf" },
    { name: "Sign PDF", href: "/sign-pdf" },
    { name: "Watermark", href: "/watermark" },
  ],
  Company: [
    { name: "Home", href: "/" },
    { name: "Contact", href: "/contact" },
    { name: "Privacy Policy", href: "/privacy" },
    { name: "Terms of Service", href: "/terms" },
  ],
};

export default function Footer() {
  const [year, setYear] = useState("");

  useEffect(() => {
    setYear(new Date().getFullYear().toString());
  }, []);

  return (
    <footer className="w-full bg-slate-900 text-slate-300 mt-12">
      {/* Main Footer */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">
            {/* Brand Column */}
            <div className="col-span-2">
              <Link href="/" className="flex items-center space-x-2 mb-4">
                <div className="bg-indigo-600 text-white p-1.5 rounded-lg">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-xl font-bold text-white">
                  PDF<span className="text-indigo-400">Master</span>
                </span>
              </Link>
              <p className="text-sm text-slate-400 mb-4 max-w-xs">
                PDF tools that work in your browser. Your documents are not uploaded.
              </p>
            </div>

            {/* Link Columns */}
            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title}>
                <h4 className="text-white font-semibold text-sm mb-4">{title}</h4>
                <ul className="space-y-2">
                  {links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-slate-400 hover:text-indigo-400 transition-colors"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-slate-800 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-400">
              © {year || "2026"} PDFMaster. All rights reserved.
            </p>
            <p className="text-xs text-slate-400 flex items-center space-x-2">
              <span>🔒</span>
              <span>Your files are processed in your browser.</span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
