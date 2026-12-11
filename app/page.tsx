import Link from "next/link";
import { FileText, Scissors, Image, RotateCw, Hash, Lock, ArrowRight, Droplets, Minimize } from "lucide-react";
export const metadata = {
  title: "Home - Free PDF Tools",
  description: "Access all free PDF tools: Merge, Split, Convert, and more.",
};

const tools = [
  {
    name: "Merge PDF",
    desc: "Combine multiple PDFs into one unified document.",
    href: "/merge",
    icon: FileText,
    color: "bg-red-50 text-red-600",
    badge: "Popular",
  },
  {
    name: "Split PDF",
    desc: "Extract specific pages or split into multiple files.",
    href: "/split",
    icon: Scissors,
    color: "bg-purple-50 text-purple-600",
    badge: null,
  },
  {
    name: "PDF to JPG",
    desc: "Convert each page into a high-quality image.",
    href: "/pdf-to-jpg",
    icon: Image,
    color: "bg-blue-50 text-blue-600",
    badge: null,
  },
  {
    name: "Rotate PDF",
    desc: "Rotate your PDF pages permanently.",
    href: "/rotate",
    icon: RotateCw,
    color: "bg-green-50 text-green-600",
    badge: "New",
  },
  {
    name: "Add Page Numbers",
    desc: "Insert page numbers into your document easily.",
    href: "/page-numbers",
    icon: Hash,
    color: "bg-orange-50 text-orange-600",
    badge: "New",
  },
  {
    name: "Watermark PDF",
    desc: "Stamp text or images over your PDF pages.",
    href: "/watermark",
    icon: Droplets, // Make sure to import Droplets from lucide-react at the top!
    color: "bg-slate-100 text-slate-600",
    badge: null,
  },

    {
    name: "Images to PDF",
    desc: "Convert JPG and PNG images into a single PDF.",
    href: "/images-to-pdf",
    icon: Image, // Make sure 'Image' is imported from lucide-react at the top!
    color: "bg-pink-50 text-pink-600",
    badge: "Popular",
  },


    {
    name: "Compress PDF",
    desc: "Reduce file size while optimizing for quality.",
    href: "/compress",
    icon: Minimize, // Add Minimize to your lucide-react imports!
    color: "bg-green-50 text-green-600",
    badge: null,
  },
  
];

export default function Home() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200 py-20 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center space-x-2 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide">
            <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></span>
            <span>100% Private & Secure</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-slate-900">
            Every tool you need to work with <span className="text-indigo-600">PDFs</span>
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Merge, split, compress, convert, rotate, unlock and watermark PDFs with just a few clicks. All processing happens directly in your browser.
          </p>
        </div>
      </section>

      {/* Tools Grid */}
      <section className="max-w-6xl mx-auto px-6 py-16 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tools.map((tool) => (
            <Link 
              key={tool.name} 
              href={tool.href}
              className="group bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
            >
              {/* Subtle background glow on hover */}
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              
              <div className="relative z-10 flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl ${tool.color}`}>
                  <tool.icon className="w-6 h-6" />
                </div>
                {tool.badge && (
                  <span className="bg-slate-900 text-white text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider">
                    {tool.badge}
                  </span>
                )}
              </div>
              
              <h2 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                {tool.name}
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed mb-4">
                {tool.desc}
              </p>
              
              <div className="flex items-center text-sm font-semibold text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity">
                Open Tool <ArrowRight className="w-4 h-4 ml-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}