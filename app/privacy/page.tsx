import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { LegalSection } from "../components/site/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What ManhaTools knows about you, and what it doesn't. Your files are never uploaded, visits are counted without cookies, and your data is not sold.",
};

export default function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy" updated="December 28, 2026"
      intro={<>Your privacy is our priority. Here&apos;s exactly how we handle your data.</>}
      summary={(
        <>
          <h2>Your Files Are Not Uploaded</h2>
          <p>ManhaTools works with your files <strong>in your browser</strong>. We do not upload, store, or transmit them to any server. The code that reads your files is served by this website, not by a third party.</p>
        </>
      )}
    >
      <LegalSection number={1} title="Information We Collect">
        <p>We collect minimal information necessary to provide our services:</p>
        <ul>
          <li><strong>Account Information:</strong> When you sign up via Clerk, we receive your email address and basic profile information (name, avatar). This is stored securely by Clerk.</li>
          <li><strong>Usage Data:</strong> We count the files you finish in Edit, Sign, Redact, Protect and PDF to Word to apply our free limits (25 files for guests, 50 for signed-in users). For your dashboard we also count how many files you save with each tool on each day. These counts never hold file names or contents. They are stored only in your browser, are not sent to us and are not shared between your devices. You can switch the dashboard counts off or delete them under Preferences.</li>
          <li><strong>Technical Data:</strong> We count visits with Vercel Web Analytics, without cookies. For each page view it records the time, the page, the website you came from, your approximate location, and your device type, operating system and browser. It never records your files, their names or their contents, and the figures are not linked to your account. Our hosting provider and Clerk may log technical details, such as IP address and browser type, when pages load or you sign in.</li>
        </ul>
      </LegalSection>
      <LegalSection number={2} title="How We Use Your Information">
        <p>We use the collected information solely to:</p>
        <ul>
          <li>Provide and maintain our tools</li>
          <li>Enforce usage limits and prevent abuse</li>
          <li>Authenticate your account</li>
          <li>See how many people visit and which pages they use</li>
        </ul>
      </LegalSection>
      <LegalSection number={3} title="Data Security">
        <p>We take security seriously. All tools work <strong>client-side</strong>, in your browser. This is also true for reading text in scans (OCR) and for video and sound. This means:</p>
        <ul>
          <li>Your files are never uploaded to our servers</li>
          <li>Passwords you type to lock or open files are never transmitted</li>
          <li>Signatures and annotations are embedded directly in your browser</li>
          <li>Authentication is handled securely by Clerk, a trusted third-party provider</li>
        </ul>
      </LegalSection>
      <LegalSection number={4} title="Cookies and Local Storage">
        <p>We use browser storage technologies to enhance your experience:</p>
        <ul>
          <li><strong>Local Storage:</strong> We store your free file count, your dashboard counts, your favorite tools and your choice of colors. This data is specific to your browser and device.</li>
          <li><strong>Clerk Cookies:</strong> Clerk uses secure cookies to maintain your authentication session. These are essential for the sign-in functionality.</li>
        </ul>
      </LegalSection>
      <LegalSection number={5} title="Third-Party Services">
        <p>We use the following third-party services:</p>
        <ul>
          <li><strong>Clerk:</strong> Handles user authentication and account management. Clerk has its own privacy policy at <a href="https://clerk.com/privacy" target="_blank" rel="noopener noreferrer">clerk.com/privacy</a>.</li>
          <li><strong>Vercel:</strong> Hosts our application and counts visits. Vercel may collect server logs for operational purposes. See <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">vercel.com/legal/privacy-policy</a>.</li>
        </ul>
        <p>We do <strong>not</strong> sell, trade, or rent your personal information to third parties.</p>
      </LegalSection>
      <LegalSection number={6} title="Your Rights">
        <p>You have the right to:</p>
        <ul>
          <li>Access the personal information we hold about you</li>
          <li>Request correction of inaccurate information</li>
          <li>Request deletion of your account and associated data</li>
          <li>Opt out of any non-essential communications</li>
          <li>Export your data in a portable format</li>
        </ul>
        <p>To exercise these rights, please contact us at <a href="mailto:support@manhatools.com">support@manhatools.com</a>.</p>
      </LegalSection>
      <LegalSection number={7} title="Children's Privacy">
        <p>ManhaTools is not intended for children under the age of 13. We do not knowingly collect personal information from children. If you believe we have collected information from a child, please contact us immediately.</p>
      </LegalSection>
      <LegalSection number={8} title="Changes to This Policy">
        <p>We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the &quot;Last updated&quot; date. Your continued use of ManhaTools after changes constitutes acceptance of the updated policy.</p>
      </LegalSection>
      <LegalSection number={9} title="Contact Us">
        <p>If you have any questions about this Privacy Policy, please contact us:</p>
        <p><strong>Email:</strong> <a href="mailto:support@manhatools.com">support@manhatools.com</a></p>
        <p><strong>Website:</strong> <Link href="/">ManhaTools</Link></p>
      </LegalSection>
    </LegalPage>
  );
}
