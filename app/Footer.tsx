"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { FileText } from "lucide-react";

export default function Footer() {
  const [year, setYear] = useState("");

  useEffect(() => {
    setYear(new Date().getFullYear().toString());
  }, []);

  return (
    <footer className="bg-white border-t border-slate-200 py-8 mt-12 w-full">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Top Section */}
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0 mb-6">
            <div className="flex items-center space-x-2">
              <div className="bg-indigo-600 text-white p-1 rounded">
                <FileText className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-800">
                PDF<span className="text-indigo-600">Master</span>
              </span>
            </div>
            
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-600">
              <Link href="/" className="hover:text-indigo-600 transition-colors">Home</Link>
              <Link href="/merge" className="hover:text-indigo-600 transition-colors">Merge</Link>
              <Link href="/split" className="hover:text-indigo-600 transition-colors">Split</Link>
              <Link href="/compress" className="hover:text-indigo-600 transition-colors">Compress</Link>
              <Link href="/edit-pdf" className="hover:text-indigo-600 transition-colors">Edit</Link>
              <Link href="/contact" className="hover:text-indigo-600 transition-colors">Contact</Link>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-slate-100 pt-6 text-center">
            <p className="text-sm text-slate-500">
              © {year || "2026"} PDFMaster. All rights reserved.
            </p>
            <p className="mt-2 text-xs text-slate-400">
              🔒 100% Private & Secure. Files are processed locally in your browser and never uploaded to a server.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}