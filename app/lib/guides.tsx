import Link from "next/link";
import { findTool } from "./tools";

export type GuidePart = { title: string; text: React.ReactNode };
export type ToolGuide = {
  title: string;
  /** The kind of file it makes. */
  saves: string;
  parts: GuidePart[];
};

/** Change this only together with the words below. */
export const GUIDES_UPDATED = { date: "2027-01-02", words: "January 2, 2027" };

const to = (href: string) => <Link href={href}>{findTool(href).name}</Link>;

/** Longer help for the tools most people look for. Check every fact in the tool before writing it here. */
export const GUIDES: Record<string, ToolGuide> = {
  "/merge": {
    title: "Good to know about merging",
    saves: "One PDF",
    parts: [
      {
        title: "Merge PDFs without uploading them",
        text: "Most websites send your files to a server and join them there. This one doesn't. The joining happens inside your browser. You can check it yourself: open your files, switch off the internet, then press \"Merge and save\". You still get your PDF.",
      },
      {
        title: "Use only some pages of a file",
        text: "Press \"Sort single pages\" to see every page of every file. Move pages between files, or remove the ones you don't need. The pages are copied as they are, so text stays text and pictures keep their quality.",
      },
      {
        title: "Print each file on its own sheet",
        text: "Printing on both sides? Switch on \"Start each file on a new sheet\". A blank page is added after files with an odd number of pages, so the next file never starts on the back of the one before.",
      },
      { title: "Is the new file too large to email?", text: <>Joining doesn&apos;t make files smaller. Run {to("/compress")} on the result. It helps most when the pages hold photos or scans.</> },
    ],
  },
  "/split": {
    title: "Good to know about splitting",
    saves: "One PDF",
    parts: [
      { title: "Type the pages instead of pressing them", text: "For a long file, type numbers and ranges, such as 1-3, 6, 10-12. The pages are marked right away, so you can check them before you save." },
      { title: "Split, extract or remove?", text: <>Use this tool to keep some pages in one new file. {to("/extract-pages")} can also save each page as its own file. {to("/remove-pages")} is quicker when you want to keep nearly everything.</> },
      { title: "Safe to share", text: <>Pages you leave out are not in the new file, not even hidden. To hide only a name or a number on a page you keep, use {to("/redact-pdf")}.</> },
    ],
  },
  "/compress": {
    title: "Good to know about PDF size",
    saves: "PDF",
    parts: [
      { title: "What makes a PDF large", text: "Nearly always the pictures. Text takes very little space, so a contract with only text is small already and hardly gets smaller. Scans, photos and slides can shrink a lot." },
      { title: "Which setting to choose", text: "\"Balanced\" suits screens and email. \"Best quality\" is for printing. \"Smallest\" makes pictures softer. You see the real size of each choice for your own file, not a guess, and you can compare the pages before and after." },
      { title: "Your text stays text", text: "Only the pictures get lighter, so you can still search, copy and follow links. The switch \"Turn pages into pictures\" is the last resort. It can help when nothing else does, but the text can't be selected afterwards." },
      { title: "Still too large?", text: <>Send it in parts with {to("/split")}, or take out pages with {to("/remove-pages")}.</> },
    ],
  },
  "/pdf-to-word": {
    title: "Good to know about PDF to Word",
    saves: "DOCX",
    parts: [
      { title: "What moves over", text: "Text, headings, lists and pictures. Fonts, columns and tables do not, because a PDF stores where letters stand on the page, not what they belong to. You see each page next to its Word version before you save." },
      { title: "Best for", text: "Letters, reports, articles and contracts with one column of text. For a form or a leaflet with a complicated layout, count on tidying up in Word." },
      { title: "Scanned PDFs", text: <>A scan is a picture, so there is no text to move. Open it in {to("/document-ocr")} instead. It reads the words, in English and Bangla, and saves them for Word.</> },
      { title: "Tables", text: <>Use {to("/pdf-to-excel")}. It finds the columns and gives you numbers you can add up.</> },
    ],
  },
  "/pdf-to-jpg": {
    title: "Good to know about PDF to JPG",
    saves: "JPG, or a ZIP with several",
    parts: [
      { title: "How large the pictures are", text: "Each page is drawn at 144 pixels per inch. An A4 page becomes a picture of about 1190 by 1684 pixels, sharp enough for screens, chats and everyday printing." },
      { title: "JPG or PDF?", text: "A picture opens everywhere and fits in a chat or a post. A PDF keeps text you can search and copy, and prints sharper. Keep the PDF too if you still need the words." },
      { title: "Smaller or larger pictures", text: <>Open them in {to("/resize-images")} for an exact size in pixels or kilobytes, or in {to("/compress-images")} to make the files lighter.</> },
    ],
  },
  "/images-to-pdf": {
    title: "Good to know about pictures in a PDF",
    saves: "One PDF, or one for each picture",
    parts: [
      { title: "Which page size to choose", text: "Choose A4 for printing in most countries and US Letter for the United States. Choose \"Picture\" when the PDF is for reading on a screen. Each page is then as large as its picture, without white edges." },
      { title: "Full quality", text: <>JPG and PNG pictures go into the PDF with all their pixels. That also means the PDF is about as large as the pictures together. Use {to("/compress")} afterwards if you need it smaller.</> },
      { title: "Photos of paper", text: <>For receipts, notes and forms, {to("/scan-to-pdf")} is the better choice. It finds the paper in the photo and straightens it.</> },
    ],
  },
  "/edit-pdf": {
    title: "Good to know about editing",
    saves: "PDF",
    parts: [
      { title: "What you can change", text: "Add text, pictures, rectangles, circles and drawings. Cover parts of a page. Add, move or delete pages. The words that are already in the PDF can't be rewritten here, but you can cover them and write new ones on top." },
      { title: "Fix a typing mistake", text: "Choose \"Cover\" and drag across the wrong word. Then choose \"Text\", press on the same place and type the right one." },
      { title: "Don't hide private details this way", text: <>What you cover is still in the file and can be found. {to("/redact-pdf")} deletes it for good.</> },
      { title: "There may be a quicker tool", text: <>For a form with fields, use {to("/pdf-forms")}. For a signature, use {to("/sign-pdf")}.</> },
    ],
  },
  "/sign-pdf": {
    title: "Good to know about signing",
    saves: "PDF",
    parts: [
      { title: "Three ways to sign", text: "Draw with a finger, pen or mouse. Type your name in a handwriting style. Or use a photo of your signature. Drawing is easiest on a phone or tablet." },
      { title: "Is it a legal signature?", text: "This tool places a picture of your signature on the page. Many everyday agreements accept that, but the rules differ by country and by document. Some contracts need a certificate from a trust service, which this tool doesn't give. Ask the person who wants your signature if you are not sure." },
      { title: "Your signature is not stored", text: "It stays in this browser tab and is gone when you close it. Nobody can use it for another document, not even we." },
      { title: "After signing", text: <>Lock the file with a password in {to("/protect-pdf")} before you send it, if it holds private details.</> },
    ],
  },
  "/ocr-pdf": {
    title: "Good to know about OCR",
    saves: "PDF you can search",
    parts: [
      { title: "What OCR does", text: "OCR means that the computer reads the letters in a picture. This tool puts the words it finds invisibly behind your scan. The pages look the same, but now you can search them and copy the text." },
      { title: "Bangla and English", text: <>Choose Bangla, English or both. Choose both only when a page really mixes them, because one language is quicker to read. <Link href="/bangla-ocr" hrefLang="bn"><span lang="bn">বাংলায় পড়ুন</span></Link>.</> },
      { title: "How to get fewer mistakes", text: "Scan straight, sharp and in even light. Printed text works well. Handwriting is mostly not recognized. Always check names, sums and dates yourself." },
      { title: "Do you only need the text?", text: <>{to("/document-ocr")} gives you the words to copy, or to save for Word, as Markdown or as plain text. It also reads photos.</> },
    ],
  },
  "/protect-pdf": {
    title: "Good to know about passwords",
    saves: "Locked PDF, or locked ZIP",
    parts: [
      { title: "How strong it is", text: "The file is encrypted with AES-256. Without the password it can't be read, so the password is the weak point. A long one is best, for example four words that don't belong together." },
      { title: "Send the password another way", text: "Don't put it in the same email as the file. Tell it by phone or in a different app." },
      { title: "Nobody can recover it", text: "Your password never leaves your device, so we don't have it. Keep it somewhere safe, and keep your original file." },
      { title: "PDF or ZIP?", text: <>Choose the locked PDF. It opens in any modern PDF reader. The ZIP is for very old readers, or when you want to send an archive. To take a password off again, use {to("/unlock-pdf")}.</> },
    ],
  },
  "/compress-images": {
    title: "Good to know about picture size",
    saves: "JPG, PNG or WebP",
    parts: [
      { title: "Which setting to choose", text: "Start with \"Balanced\". Most people see no difference. \"Smallest\" is fine for small previews. You see the new picture and its real size before you save." },
      { title: "Photos that are PNG files", text: "PNG is made for drawings, logos and screenshots. A photo stored as PNG is often many times larger than it has to be. Switch on \"Save as WebP\" for those." },
      { title: "For websites", text: "Switch on \"Shrink very large pictures\" too. A phone photo has far more pixels than any page shows, and it slows the page down." },
      { title: "You need an exact file size?", text: <>{to("/resize-images")} can aim for a largest size, such as 100 KB. That helps with application forms that have a limit.</> },
    ],
  },
  "/image-to-webp": {
    title: "Good to know about WebP",
    saves: "WebP, or a ZIP with several",
    parts: [
      { title: "JPG to WebP", text: "WebP needs less space than JPG for the same look, so pages load faster. How much you save depends on the picture, and you see the real number for each one. A JPG that was made very small already may not get any smaller." },
      { title: "PNG to WebP", text: "Photos and screenshots stored as PNG shrink the most. See-through places stay see-through. Choose 100 percent when every pixel has to stay the same, for example in a logo." },
      { title: "Many pictures at once", text: "Add as many as you like. The quality counts for all of them. Press a small picture below the large one to check it, and save it alone or save all in a ZIP file." },
      { title: "Do you need the other way?", text: <>{to("/webp-converter")} turns WebP back into JPG or PNG. To change the width and height too, use {to("/resize-images")}.</> },
    ],
  },
  "/autocad-to-pdf": {
    title: "Good to know about AutoCAD drawings",
    saves: "PDF, JPG, or a ZIP with several",
    parts: [
      { title: "PDF or JPG?", text: "Choose PDF for printing and for sending plans. Its lines stay sharp however far you zoom in. Choose JPG for a chat, a website or a report. 300 dpi is right for most prints, and 600 for very fine lines." },
      { title: "Model and sheets", text: "The model is the drawing itself. Sheets, which AutoCAD calls layouts, are pages somebody set up for printing, often with a frame and a title. You can save one view, or all sheets together." },
      { title: "Many pages side by side", text: "Some drawings keep all their pages next to each other in one view. The tool finds them and saves each on its own, as pages of one PDF or as separate files. If a drawing was split and shouldn't be, switch off \"Separate the pages\"." },
      { title: "Print to scale", text: "Switch off \"Fit to page\" and choose a scale, such as 1:100. Then print the PDF at its actual size, without \"fit to paper\" in the print window." },
      { title: "Black only", text: "Lines and text turn black, which prints well on any printer. Filled areas turn gray, so you still see the lines on top of them." },
      { title: "What can look different", text: "Text is drawn in similar fonts, so words can be a little wider or narrower. Letters outside Latin, Greek and Cyrillic may be missing. 3D objects are shown from above, as lines. Pictures and drawings that are only linked are not in your file, so they can't be shown." },
      { title: "Files that end in .cad", text: "These don't come from AutoCAD. Programs such as BobCAD-CAM and QuickCAD use the ending, each in its own way. Export the drawing there as DXF, then open that file here." },
      { title: "About the names and the software", text: <>AutoCAD, DWG and DXF are names of Autodesk, which has nothing to do with this tool. It is built with <a href="/licenses/drawings.txt">open source software</a>.</> },
    ],
  },
  "/resize-images": {
    title: "Good to know about resizing",
    saves: "Same kind of picture, or a ZIP",
    parts: [
      { title: "Get a photo under 100 KB or 200 KB", text: "Many application forms only take small photos. Choose \"File size\", type the limit in kilobytes, and the tool finds the best quality that fits." },
      { title: "When the shape is different", text: "Making a wide photo square needs a choice. \"Cut the edges\" fills the new shape. \"Add empty edges\" shows all of the picture. \"Stretch\" changes how things look, so it is rarely what you want." },
      { title: "Larger is not sharper", text: "You can make a picture larger, but no new details appear. Start from the largest version you have and make it smaller." },
    ],
  },
  "/compress-video": {
    title: "Good to know about video size",
    saves: "MP4",
    parts: [
      { title: "What helps most", text: "Fewer pixels. For a chat or a phone, 720p looks fine. 480p is enough when only the message matters. 1080p suits a large screen." },
      { title: "No waiting for an upload", text: "Sending a large video to a website often takes longer than making it smaller. Here nothing is sent. Your own device does the work, so a newer computer is faster than an old phone. Count on about the length of the video." },
      { title: "Keep only the good part", text: <>Half the length is about half the size. Cut the video with {to("/trim-video")} first, then make it smaller.</> },
    ],
  },
  "/video-to-mp3": {
    title: "Good to know about video to MP3",
    saves: "MP3, or a ZIP with several",
    parts: [
      { title: "How large the MP3 gets", text: "At 96 kbps, one minute takes about 0.7 MB. At 192 kbps it is about 1.4 MB, and at 320 kbps about 2.4 MB. Talking sounds clear at 96. Choose 192 or more for music." },
      { title: "Only your own files", text: "Choose a video that is on your device. The tool doesn't download from video sites. Please use only sound that you may copy." },
      { title: "Do you need another format?", text: <>{to("/extract-audio")} also saves other kinds of sound files. To cut the result, open it in {to("/trim-audio")}.</> },
    ],
  },
  "/document-ocr": {
    title: "Good to know about reading text in pictures",
    saves: "TXT, DOCX or Markdown",
    parts: [
      { title: "From photo to Word", text: "Choose a photo or a scan, check the text beside it, then save it as a Word file. You can also copy it straight into an email or a chat." },
      { title: "Bangla and English", text: <>Choose Bangla, English or both before you open the picture. Other languages are not ready yet. <Link href="/bangla-ocr" hrefLang="bn"><span lang="bn">বাংলায় পড়ুন</span></Link>.</> },
      { title: "How to take a good photo", text: "Hold the phone right above the paper, in even light and without your own shadow. Fill the picture with the text. Handwriting is mostly not recognized." },
      { title: "Private papers", text: "Identity cards, letters and invoices are things you may not want to send to a website. Here the picture is read on your own device and is not uploaded." },
    ],
  },
};
