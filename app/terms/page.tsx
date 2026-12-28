import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { LegalSection } from "../components/site/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using ManhaTools: what you may do with the tools, the free limits, accounts, and who is responsible for what.",
};

export default function TermsOfService() {
  return (
    <LegalPage
      title="Terms of Service" updated="December 27, 2026"
      intro={<>The rules and guidelines for using ManhaTools.</>}
      summary={(
        <>
          <h2>Please Read Carefully</h2>
          <p>By accessing or using ManhaTools, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our service.</p>
        </>
      )}
    >
      <LegalSection number={1} title="Acceptance of Terms">
        <p>By accessing and using ManhaTools (&quot;the Service&quot;), you accept and agree to be bound by the terms and provisions of this agreement. These Terms apply to all visitors, users, and others who access or use the Service.</p>
      </LegalSection>
      <LegalSection number={2} title="Description of Service">
        <p>ManhaTools provides tools that run in your browser, including but not limited to:</p>
        <ul>
          <li>Merging, splitting, rotating and repairing PDF files</li>
          <li>Compressing PDFs</li>
          <li>Converting between PDF and other formats (JPG, Word, Excel, PowerPoint)</li>
          <li>Editing, annotating, and signing PDFs</li>
          <li>Redacting sensitive information</li>
          <li>Changing, resizing and converting pictures, video and sound</li>
          <li>Reading text in scans and photos (OCR), and comparing and converting documents</li>
          <li>Locking PDFs with a password, and unlocking PDFs whose password you know</li>
        </ul>
        <p>All processing is performed <strong>client-side</strong> in your browser. We do not store or transmit your files to our servers.</p>
      </LegalSection>
      <LegalSection number={3} title="Usage Limits and Accounts">
        <h3>Free Tier (No Account Required)</h3>
        <p>You may process up to <strong>25 files</strong> in total with Edit, Sign, Redact, Protect and PDF to Word without creating an account. The other tools have no limit. The count is kept in your browser&apos;s local storage.</p>
        <h3>Signed-In Users</h3>
        <p>By creating a free account via Clerk, your allowance for those tools increases to <strong>50 files</strong>. The count is kept separately in each browser you use.</p>
        <p>We reserve the right to modify these limits at any time. Continued use of the Service after changes constitutes acceptance of the new limits.</p>
      </LegalSection>
      <LegalSection number={4} title="Acceptable Use">
        <p>You agree NOT to use ManhaTools to:</p>
        <ul>
          <li>Process or distribute illegal content</li>
          <li>Violate any applicable local, state, national, or international law</li>
          <li>Infringe upon the intellectual property rights of others, for example with videos or recordings you have no permission to use</li>
          <li>Attempt to reverse-engineer, decompile, or disassemble the Service</li>
          <li>Use automated systems (bots, scrapers) to access the Service</li>
          <li>Attempt to bypass usage limits through technical means</li>
          <li>Distribute malware, viruses, or harmful code through the Service</li>
          <li>Use the Service for any unlawful or unauthorized purpose</li>
        </ul>
      </LegalSection>
      <LegalSection number={5} title="Intellectual Property">
        <p>The Service and its original content, features, and functionality are and will remain the exclusive property of ManhaTools and its licensors. The Service is protected by copyright, trademark, and other laws.</p>
        <p>You retain all rights to the files you process using our Service. We claim no ownership over your documents.</p>
      </LegalSection>
      <LegalSection number={6} title="Disclaimer of Warranties">
        <p>THE SERVICE IS PROVIDED ON AN &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; BASIS. MANHATOOLS MAKES NO REPRESENTATIONS OR WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, REGARDING:</p>
        <ul>
          <li>The accuracy or reliability of the Service</li>
          <li>The quality of the finished files, including text read by OCR</li>
          <li>The compatibility with all files or devices</li>
          <li>The uninterrupted or error-free operation of the Service</li>
        </ul>
        <p>We do not guarantee that the Service will meet your specific requirements or that all files will be processed successfully.</p>
      </LegalSection>
      <LegalSection number={7} title="Limitation of Liability">
        <p>In no event shall ManhaTools, its directors, employees, partners, agents, suppliers, or affiliates be liable for any:</p>
        <ul>
          <li>Indirect, incidental, special, consequential, or punitive damages</li>
          <li>Loss of profits, data, use, goodwill, or other intangible losses</li>
          <li>Damages resulting from your access to or use of (or inability to access or use) the Service</li>
          <li>Damages arising from the loss or corruption of your files</li>
        </ul>
        <p>Our total liability shall not exceed the amount you paid us (if any) in the 12 months preceding the claim.</p>
      </LegalSection>
      <LegalSection number={8} title="Indemnification">
        <p>You agree to defend, indemnify, and hold harmless ManhaTools from and against any claims, damages, obligations, losses, liabilities, costs, or debt arising from: (a) your use of the Service; (b) your violation of any term of these Terms; (c) your violation of any third-party right; or (d) any claim that your content caused damage to a third party.</p>
      </LegalSection>
      <LegalSection number={9} title="Termination">
        <p>We may terminate or suspend your account and access to the Service immediately, without prior notice or liability, for any reason, including but not limited to a breach of the Terms.</p>
        <p>Upon termination, your right to use the Service will immediately cease. All provisions of the Terms which by their nature should survive termination shall survive.</p>
      </LegalSection>
      <LegalSection number={10} title="Governing Law">
        <p>These Terms shall be governed and construed in accordance with the laws of the jurisdiction in which ManhaTools operates, without regard to its conflict of law provisions.</p>
      </LegalSection>
      <LegalSection number={11} title="Changes to Terms">
        <p>We reserve the right to modify or replace these Terms at any time at our sole discretion. If a revision is material, we will provide at least 30 days&apos; notice prior to any new terms taking effect. Your continued use of the Service after changes constitutes acceptance.</p>
      </LegalSection>
      <LegalSection number={12} title="Contact Us">
        <p>If you have any questions about these Terms, please contact us:</p>
        <p><strong>Email:</strong> <a href="mailto:support@manhatools.com">support@manhatools.com</a></p>
        <p><strong>Website:</strong> <Link href="/">ManhaTools</Link></p>
      </LegalSection>
    </LegalPage>
  );
}
