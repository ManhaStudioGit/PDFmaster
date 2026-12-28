import { FileText, ScanText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import SitePage from "../components/site/SitePage";
import { buttonClass } from "../components/ui/Button";

export const metadata: Metadata = {
  title: "বাংলা OCR: ছবি ও PDF থেকে লেখা বের করুন",
  description: "ছবি বা স্ক্যান করা PDF থেকে বাংলা ও ইংরেজি লেখা বের করুন বিনামূল্যে। লেখা কপি করুন বা Word ফাইলে সেভ করুন। কোনো ফাইল আপলোড হয় না।",
};

const WAYS = [
  { href: "/document-ocr", icon: FileText, title: "লেখা কপি করতে চান?", text: "ছবি, স্ক্যান বা PDF বেছে নিন। লেখাটি কপি করুন, অথবা Word, Markdown বা সাধারণ টেক্সট ফাইলে সেভ করুন।", button: "ছবি থেকে লেখা বের করুন" },
  { href: "/ocr-pdf", icon: ScanText, title: "PDF-এ লেখা খুঁজতে চান?", text: "স্ক্যান করা PDF-এর পাতা দেখতে একই থাকবে, কিন্তু এখন লেখা খোঁজা ও কপি করা যাবে।", button: "PDF সার্চযোগ্য করুন" },
];

const PARTS = [
  { title: "কীভাবে ব্যবহার করবেন", text: "টুলটি খুলুন এবং ভাষা হিসেবে বাংলা (Bangla) বেছে নিন। একই পাতায় বাংলা ও ইংরেজি দুটোই থাকলে দুটি ভাষাই বেছে নিন। তারপর ফাইল দিন, লেখা মিলিয়ে দেখুন এবং সেভ করুন।" },
  { title: "ফাইল কি আপলোড হয়?", text: "না। আপনার ব্রাউজারের ভেতরেই লেখা পড়া হয়, তাই ফাইল আপনার ডিভাইসেই থাকে। জাতীয় পরিচয়পত্র, চিঠি বা দলিলের মতো ব্যক্তিগত কাগজের জন্য এটি নিরাপদ।" },
  { title: "এটি কি বিনামূল্যে?", text: "হ্যাঁ। দুটি টুলই বিনামূল্যে, ফাইলের সংখ্যার কোনো সীমা নেই এবং অ্যাকাউন্ট খুলতে হয় না।" },
  { title: "ভালো ফল পেতে কী করবেন?", text: "সোজা, পরিষ্কার এবং সমান আলোতে তোলা ছবি ব্যবহার করুন। ছাপা লেখায় ফল ভালো হয়। হাতের লেখা বেশিরভাগ ক্ষেত্রে পড়া যায় না। নাম, টাকার অঙ্ক ও তারিখ সব সময় নিজে মিলিয়ে নিন।" },
];

export default function BanglaOcr() {
  return (
    <SitePage lang="bn" title="বাংলা OCR" intro="ছবি ও স্ক্যান করা PDF থেকে বাংলা লেখা বের করুন। বিনামূল্যে, এবং ফাইল আপলোড না করেই।">
      <ul className="grid gap-5 md:grid-cols-2 lg:gap-8">
        {WAYS.map(({ href, icon: Icon, title, text, button }) => (
          <li key={href} className="flex flex-col items-start rounded-2xl border border-line bg-surface p-7 lg:p-10">
            <span className="grid size-[52px] place-items-center rounded-[14px] bg-tint text-accent"><Icon aria-hidden className="size-[26px]" /></span>
            <h2 className="mt-8 font-heading text-[22px] font-bold leading-snug">{title}</h2>
            <p className="mb-9 mt-3 flex-1 text-base leading-relaxed text-muted">{text}</p>
            <Link href={href} className={buttonClass("primary", "max-sm:w-full")}>{button}</Link>
          </li>
        ))}
      </ul>
      <div className="mt-16 grid gap-12 border-t border-line pt-14 md:grid-cols-2 lg:mt-24 lg:gap-x-20 lg:pt-20">
        {PARTS.map(({ title, text }) => (
          <section key={title}>
            <h2 className="font-heading text-[22px] font-bold leading-snug">{title}</h2>
            <p className="mt-3 max-w-[60ch] text-[17px] leading-loose text-muted">{text}</p>
          </section>
        ))}
      </div>
    </SitePage>
  );
}
