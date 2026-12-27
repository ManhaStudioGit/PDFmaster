import Link from "next/link";
import { ArrowLeft, FileText, AlertCircle, Scale, Ban, CheckCircle2, Mail } from "lucide-react";

export default function TermsOfService() {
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
            <Scale className="w-10 h-10" />
            <h1 className="text-4xl font-bold">Terms of Service</h1>
          </div>
          <p className="text-indigo-100 text-lg">
            The rules and guidelines for using PDFMaster.
          </p>
          <p className="text-indigo-200 text-sm mt-4">Last updated: {lastUpdated}</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 space-y-8">
          {/* Important Notice */}
          <div className="bg-amber-50 border-l-4 border-amber-500 p-6 rounded-r-lg">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-amber-900 mb-2">⚠️ Please Read Carefully</h3>
                <p className="text-amber-800 text-sm">
                  By accessing or using PDFMaster, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our service.
                </p>
              </div>
            </div>
          </div>

          <Section
            icon={<FileText className="w-5 h-5" />}
            title="1. Acceptance of Terms"
          >
            <p className="text-gray-700">
              By accessing and using PDFMaster (&quot;the Service&quot;), you accept and agree to be bound by the terms and provisions of this agreement. These Terms apply to all visitors, users, and others who access or use the Service.
            </p>
          </Section>

          <Section
            icon={<CheckCircle2 className="w-5 h-5" />}
            title="2. Description of Service"
          >
            <p className="text-gray-700 mb-3">
              PDFMaster provides browser-based PDF manipulation tools including but not limited to:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Merging, splitting, and rotating PDF files</li>
              <li>Compressing PDFs</li>
              <li>Converting between PDF and other formats (JPG, Word)</li>
              <li>Editing, annotating, and signing PDFs</li>
              <li>Redacting sensitive information</li>
              <li>Locking PDFs inside password-protected ZIP files</li>
            </ul>
            <p className="text-gray-700 mt-4">
              All processing is performed <strong>client-side</strong> in your browser. We do not store or transmit your files to our servers.
            </p>
          </Section>

          <Section title="3. Usage Limits and Accounts">
            <div className="space-y-4 text-gray-700">
              <div className="bg-indigo-50 p-4 rounded-lg">
                <h4 className="font-bold text-indigo-900 mb-2">Free Tier (No Account Required)</h4>
                <p className="text-sm">
                  You may process up to <strong>25 files</strong> in total with Edit, Sign, Redact, Protect and PDF to Word without creating an account. The other tools have no limit. The count is kept in your browser&apos;s local storage.
                </p>
              </div>
              <div className="bg-indigo-50 p-4 rounded-lg">
                <h4 className="font-bold text-indigo-900 mb-2">Signed-In Users</h4>
                <p className="text-sm">
                  By creating a free account via Clerk, your allowance for those tools increases to <strong>50 files</strong>. The count is kept separately in each browser you use.
                </p>
              </div>
              <p>
                We reserve the right to modify these limits at any time. Continued use of the Service after changes constitutes acceptance of the new limits.
              </p>
            </div>
          </Section>

          <Section
            icon={<Ban className="w-5 h-5" />}
            title="4. Acceptable Use"
          >
            <p className="text-gray-700 mb-3">You agree NOT to use PDFMaster to:</p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Process or distribute illegal content</li>
              <li>Violate any applicable local, state, national, or international law</li>
              <li>Infringe upon the intellectual property rights of others</li>
              <li>Attempt to reverse-engineer, decompile, or disassemble the Service</li>
              <li>Use automated systems (bots, scrapers) to access the Service</li>
              <li>Attempt to bypass usage limits through technical means</li>
              <li>Distribute malware, viruses, or harmful code through the Service</li>
              <li>Use the Service for any unlawful or unauthorized purpose</li>
            </ul>
          </Section>

          <Section title="5. Intellectual Property">
            <p className="text-gray-700 mb-3">
              The Service and its original content, features, and functionality are and will remain the exclusive property of PDFMaster and its licensors. The Service is protected by copyright, trademark, and other laws.
            </p>
            <p className="text-gray-700">
              You retain all rights to the PDF files you process using our Service. We claim no ownership over your documents.
            </p>
          </Section>

          <Section title="6. Disclaimer of Warranties">
            <div className="bg-gray-50 p-4 rounded-lg text-gray-700 text-sm">
              <p className="mb-3">
                THE SERVICE IS PROVIDED ON AN &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; BASIS. PDFMASTER MAKES NO REPRESENTATIONS OR WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, REGARDING:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>The accuracy or reliability of the Service</li>
                <li>The quality of PDF processing results</li>
                <li>The compatibility with all PDF files or devices</li>
                <li>The uninterrupted or error-free operation of the Service</li>
              </ul>
              <p className="mt-3">
                We do not guarantee that the Service will meet your specific requirements or that all PDF files will be processed successfully.
              </p>
            </div>
          </Section>

          <Section title="7. Limitation of Liability">
            <p className="text-gray-700 mb-3">
              In no event shall PDFMaster, its directors, employees, partners, agents, suppliers, or affiliates be liable for any:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Indirect, incidental, special, consequential, or punitive damages</li>
              <li>Loss of profits, data, use, goodwill, or other intangible losses</li>
              <li>Damages resulting from your access to or use of (or inability to access or use) the Service</li>
              <li>Damages arising from the loss or corruption of your PDF files</li>
            </ul>
            <p className="text-gray-700 mt-4">
              Our total liability shall not exceed the amount you paid us (if any) in the 12 months preceding the claim.
            </p>
          </Section>

          <Section title="8. Indemnification">
            <p className="text-gray-700">
              You agree to defend, indemnify, and hold harmless PDFMaster from and against any claims, damages, obligations, losses, liabilities, costs, or debt arising from: (a) your use of the Service; (b) your violation of any term of these Terms; (c) your violation of any third-party right; or (d) any claim that your content caused damage to a third party.
            </p>
          </Section>

          <Section title="9. Termination">
            <p className="text-gray-700 mb-3">
              We may terminate or suspend your account and access to the Service immediately, without prior notice or liability, for any reason, including but not limited to a breach of the Terms.
            </p>
            <p className="text-gray-700">
              Upon termination, your right to use the Service will immediately cease. All provisions of the Terms which by their nature should survive termination shall survive.
            </p>
          </Section>

          <Section title="10. Governing Law">
            <p className="text-gray-700">
              These Terms shall be governed and construed in accordance with the laws of the jurisdiction in which PDFMaster operates, without regard to its conflict of law provisions.
            </p>
          </Section>

          <Section title="11. Changes to Terms">
            <p className="text-gray-700">
              We reserve the right to modify or replace these Terms at any time at our sole discretion. If a revision is material, we will provide at least 30 days&apos; notice prior to any new terms taking effect. Your continued use of the Service after changes constitutes acceptance.
            </p>
          </Section>

          <Section
            icon={<Mail className="w-5 h-5" />}
            title="12. Contact Us"
          >
            <p className="text-gray-700 mb-3">
              If you have any questions about these Terms, please contact us:
            </p>
            <div className="bg-gray-50 p-4 rounded-lg space-y-1">
              <p className="text-gray-700"><strong>Email:</strong> <a href="mailto:support@pdfmaster.app" className="text-indigo-600 hover:underline">support@pdfmaster.app</a></p>
              <p className="text-gray-700"><strong>Website:</strong> <Link href="/" className="text-indigo-600 hover:underline">PDFMaster</Link></p>
            </div>
          </Section>
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-8">
          <p className="text-gray-500 text-sm mb-4">
            Ready to get started with PDFMaster?
          </p>
          <Link
            href="/"
            className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-8 rounded-lg transition-colors shadow-md"
          >
            <span>Go to Homepage</span>
          </Link>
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
