import Link from "next/link";
import { ArrowLeft, Shield, Eye, Lock, Database, Cookie, Mail } from "lucide-react";

export default function PrivacyPolicy() {
  const lastUpdated = "December 27, 2026";

  return (
    <div className="w-full min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 text-white py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <Link href="/" className="inline-flex items-center space-x-2 text-indigo-200 hover:text-white mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-medium">Back to Home</span>
          </Link>
          <div className="flex items-center space-x-3 mb-4">
            <Shield className="w-10 h-10" />
            <h1 className="text-4xl font-bold">Privacy Policy</h1>
          </div>
          <p className="text-indigo-100 text-lg">
            Your privacy is our priority. Here&apos;s exactly how we handle your data.
          </p>
          <p className="text-indigo-200 text-sm mt-4">Last updated: {lastUpdated}</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 space-y-8">
          {/* Key Highlight */}
          <div className="bg-green-50 border-l-4 border-green-500 p-6 rounded-r-lg">
            <div className="flex items-start space-x-3">
              <Lock className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-green-900 mb-2">🔒 Your Documents Are Not Uploaded</h3>
                <p className="text-green-800 text-sm">
                  PDFMaster processes your documents <strong>in your browser</strong>. We do not upload, store, or transmit them to any server. The code that reads your PDFs is served by this website, not by a third party.
                </p>
              </div>
            </div>
          </div>

          <Section
            icon={<Eye className="w-5 h-5" />}
            title="1. Information We Collect"
          >
            <p className="text-gray-700 mb-4">
              We collect minimal information necessary to provide our services:
            </p>
            <ul className="space-y-3 text-gray-700">
              <li className="flex items-start space-x-2">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Account Information:</strong> When you sign up via Clerk, we receive your email address and basic profile information (name, avatar). This is stored securely by Clerk.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Usage Data:</strong> We count the files you finish in Edit, Sign, Redact, Protect and PDF to Word to apply our free limits (25 files for guests, 50 for signed-in users). This counter is stored only in your browser. It is not sent to us and is not shared between your devices.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Technical Data:</strong> We do not run analytics in the app. Our hosting provider and Clerk may log technical details, such as IP address and browser type, when pages load or you sign in.</span>
              </li>
            </ul>
          </Section>

          <Section
            icon={<Database className="w-5 h-5" />}
            title="2. How We Use Your Information"
          >
            <p className="text-gray-700 mb-3">We use the collected information solely to:</p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Provide and maintain our PDF tools</li>
              <li>Enforce usage limits and prevent abuse</li>
              <li>Authenticate your account</li>
            </ul>
          </Section>

          <Section
            icon={<Lock className="w-5 h-5" />}
            title="3. Data Security"
          >
            <p className="text-gray-700 mb-3">
              We take security seriously. All PDF processing happens <strong>client-side</strong> in your browser using JavaScript libraries (pdf-lib, pdf.js). This means:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Your PDF files are never uploaded to our servers</li>
              <li>Passwords you type to lock or open files are never transmitted</li>
              <li>Signatures and annotations are embedded directly in your browser</li>
              <li>Authentication is handled securely by Clerk, a trusted third-party provider</li>
            </ul>
          </Section>

          <Section
            icon={<Cookie className="w-5 h-5" />}
            title="4. Cookies and Local Storage"
          >
            <p className="text-gray-700 mb-3">
              We use browser storage technologies to enhance your experience:
            </p>
            <ul className="space-y-3 text-gray-700">
              <li className="flex items-start space-x-2">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Local Storage:</strong> We store your file usage counter locally to track your free tier allowance. This data is specific to your browser and device.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Clerk Cookies:</strong> Clerk uses secure cookies to maintain your authentication session. These are essential for the sign-in functionality.</span>
              </li>
            </ul>
          </Section>

          <Section
            icon={<Mail className="w-5 h-5" />}
            title="5. Third-Party Services"
          >
            <p className="text-gray-700 mb-3">
              We use the following third-party services:
            </p>
            <ul className="space-y-3 text-gray-700">
              <li className="flex items-start space-x-2">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Clerk:</strong> Handles user authentication and account management. Clerk has its own privacy policy at <a href="https://clerk.com/privacy" target="_blank" className="text-indigo-600 hover:underline">clerk.com/privacy</a>.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Vercel:</strong> Hosts our application. Vercel may collect server logs for operational purposes. See <a href="https://vercel.com/legal/privacy-policy" target="_blank" className="text-indigo-600 hover:underline">vercel.com/legal/privacy-policy</a>.</span>
              </li>
            </ul>
            <p className="text-gray-700 mt-4">
              We do <strong>not</strong> sell, trade, or rent your personal information to third parties.
            </p>
          </Section>

          <Section title="6. Your Rights">
            <p className="text-gray-700 mb-3">You have the right to:</p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Access the personal information we hold about you</li>
              <li>Request correction of inaccurate information</li>
              <li>Request deletion of your account and associated data</li>
              <li>Opt out of any non-essential communications</li>
              <li>Export your data in a portable format</li>
            </ul>
            <p className="text-gray-700 mt-4">
              To exercise these rights, please contact us at <a href="mailto:support@pdfmaster.app" className="text-indigo-600 hover:underline">support@pdfmaster.app</a>.
            </p>
          </Section>

          <Section title="7. Children's Privacy">
            <p className="text-gray-700">
              PDFMaster is not intended for children under the age of 13. We do not knowingly collect personal information from children. If you believe we have collected information from a child, please contact us immediately.
            </p>
          </Section>

          <Section title="8. Changes to This Policy">
            <p className="text-gray-700">
              We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the &quot;Last updated&quot; date. Your continued use of PDFMaster after changes constitutes acceptance of the updated policy.
            </p>
          </Section>

          <Section title="9. Contact Us">
            <p className="text-gray-700 mb-3">
              If you have any questions about this Privacy Policy, please contact us:
            </p>
            <div className="bg-gray-50 p-4 rounded-lg space-y-1">
              <p className="text-gray-700"><strong>Email:</strong> <a href="mailto:support@pdfmaster.app" className="text-indigo-600 hover:underline">support@pdfmaster.app</a></p>
              <p className="text-gray-700"><strong>Website:</strong> <Link href="/" className="text-indigo-600 hover:underline">PDFMaster</Link></p>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ icon, title, children }: { icon?: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-gray-100 pb-8 last:border-0 last:pb-0">
      <h2 className="flex items-center space-x-2 text-xl font-bold text-gray-900 mb-4">
        {icon && <span className="text-indigo-600">{icon}</span>}
        <span>{title}</span>
      </h2>
      {children}
    </section>
  );
}
