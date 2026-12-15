import Link from "next/link";
import { FileText, Scissors, Image, RotateCw, Hash, Lock, ArrowRight, Droplets, Minimize, Pencil, FileType, AlertTriangle, PenLine, Unlock } from "lucide-react";
const tools = [
  {
    name: "Merge PDF",
    desc: "Combine multiple PDFs into one document.",
    href: "/merge",
    icon: FileText,
    color: "bg-blue-50 text-blue-600",
    badge: null,
  },
  {
    name: "Split PDF",
    desc: "Extract pages or split into multiple files.",
    href: "/split",
    icon: Scissors,
    color: "bg-green-50 text-green-600",
    badge: null,
  },
  {
    name: "Compress PDF",
    desc: "Reduce file size with 3 compression levels.",
    href: "/compress",
    icon: Minimize,
    color: "bg-purple-50 text-purple-600",
    badge: "Popular",
  },
  {
    name: "PDF to JPG",
    desc: "Convert PDF pages to high-quality images.",
    href: "/pdf-to-jpg",
    icon: Image,
    color: "bg-orange-50 text-orange-600",
    badge: null,
  },
  {
    name: "Images to PDF",
    desc: "Convert JPG/PNG images to PDF (combined or separate).",
    href: "/images-to-pdf",
    icon: FileType,
    color: "bg-pink-50 text-pink-600",
    badge: null,
  },
  {
    name: "Rotate PDF",
    desc: "Rotate pages to the correct orientation.",
    href: "/rotate",
    icon: RotateCw,
    color: "bg-yellow-50 text-yellow-600",
    badge: null,
  },
  {
    name: "Add Page Numbers",
    desc: "Insert page numbers with custom positioning.",
    href: "/page-numbers",
    icon: Hash,
    color: "bg-teal-50 text-teal-600",
    badge: null,
  },
  {
    name: "Watermark PDF",
    desc: "Add text or image watermarks to your PDF.",
    href: "/watermark",
    icon: Droplets,
    color: "bg-cyan-50 text-cyan-600",
    badge: null,
  },
  {
    name: "Edit PDF",
    desc: "Add text, images, shapes, draw, and whiteout.",
    href: "/edit-pdf",
    icon: Pencil,
    color: "bg-indigo-50 text-indigo-600",
    badge: "New",
  },
  {
    name: "PDF to Word",
    desc: "Convert PDF text into an editable Word document.",
    href: "/pdf-to-word",
    icon: FileText,
    color: "bg-blue-50 text-blue-600",
    badge: "New",
  },

    {
    name: "Redact PDF",
    desc: "Permanently destroy sensitive text and data. True sanitization.",
    href: "/redact-pdf",
    icon: AlertTriangle, // Make sure AlertTriangle is imported from lucide-react
    color: "bg-red-50 text-red-600",
    badge: "Secure",
  },

  {
  name: "Sign PDF",
  desc: "Draw, type, or upload a signature and stamp it on your PDF.",
  href: "/sign-pdf",
  icon: PenLine,
  color: "bg-emerald-50 text-emerald-600",
  badge: "Popular",
},

   {
     name: "Protect PDF",
     desc: "Password-protect your PDF or remove existing passwords.",
     href: "/protect-pdf",
     icon: Lock,
     color: "bg-rose-50 text-rose-600",
     badge: "Secure",
   },

];

export default function Home() {
  return (
    <div className="w-full">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            Every PDF Tool You Need.
            <br />
            <span className="text-indigo-200">100% Free & Private.</span>
          </h1>
          <p className="text-lg sm:text-xl text-indigo-100 max-w-3xl mx-auto mb-8">
            Merge, split, compress, convert, and edit PDFs directly in your browser. 
            No uploads, no servers, completely secure.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/merge" className="bg-white text-indigo-600 hover:bg-indigo-50 font-semibold py-3 px-8 rounded-lg transition-all shadow-lg hover:shadow-xl">
              Start Merging PDFs
            </Link>
            <Link href="/compress" className="bg-indigo-700 hover:bg-indigo-800 text-white font-semibold py-3 px-8 rounded-lg transition-all border border-indigo-500">
              Compress a PDF
            </Link>
          </div>
        </div>
      </div>

      {/* Tools Grid */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-800 mb-12">
            All PDF Tools
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {tools.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="group bg-white rounded-2xl p-6 border border-gray-200 hover:border-indigo-300 hover:shadow-xl transition-all duration-300 relative"
              >
                {tool.badge && (
                  <span className="absolute top-4 right-4 bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded-full">
                    {tool.badge}
                  </span>
                )}
                <div className={`w-12 h-12 ${tool.color} rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <tool.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-800 mb-2 group-hover:text-indigo-600 transition-colors">
                  {tool.name}
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  {tool.desc}
                </p>
                <div className="flex items-center text-indigo-600 text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Open Tool</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="bg-white border-t border-gray-200 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">100% Private</h3>
              <p className="text-gray-500">All processing happens in your browser. Files never leave your device.</p>
            </div>
            <div>
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Professional Quality</h3>
              <p className="text-gray-500">Enterprise-grade PDF tools with precise control over every detail.</p>
            </div>
            <div>
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ArrowRight className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Lightning Fast</h3>
              <p className="text-gray-500">No uploads, no waiting. Process PDFs instantly with browser power.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}