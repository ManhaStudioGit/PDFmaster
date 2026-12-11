"use client";

import { Mail, MessageCircle, Briefcase, Send } from "lucide-react";
import Link from "next/link";

export default function Contact() {
  const email = "smartdesigner007@gmail.com";
  const whatsapp = "8801682651827"; // Format without + for the link

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-gray-800">Get in Touch</h1>
        <p className="text-gray-500">
          Have a question, found a bug, or want to discuss a business partnership? 
          I'd love to hear from you.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Email Card */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4 hover:shadow-md transition-shadow">
          <div className="bg-indigo-100 p-3 rounded-full w-fit">
            <Mail className="w-6 h-6 text-indigo-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-800">Email Support</h2>
          <p className="text-sm text-gray-500">
            Best for business inquiries, sponsorships, and detailed bug reports.
          </p>
          <a 
            href={`mailto:${email}?subject=PDFMaster Inquiry`}
            className="flex items-center justify-center space-x-2 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>Send Email</span>
          </a>
        </div>

        {/* WhatsApp Card */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4 hover:shadow-md transition-shadow">
          <div className="bg-green-100 p-3 rounded-full w-fit">
            <MessageCircle className="w-6 h-6 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-800">Quick Chat</h2>
          <p className="text-sm text-gray-500">
            Need a quick answer? Message me directly on WhatsApp.
          </p>
          <a 
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center space-x-2 w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Business Section */}
      <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex items-center space-x-2 text-slate-800">
          <Briefcase className="w-5 h-5" />
          <h3 className="text-lg font-bold">Business & Sponsorships</h3>
        </div>
        <p className="text-sm text-slate-600">
          PDFMaster is a free tool used by thousands. If you are interested in 
          sponsoring this project, placing ads, or partnering with us, please 
          email us directly with the subject line <strong>"Partnership Inquiry"</strong>.
        </p>
      </div>
    </div>
  );
}