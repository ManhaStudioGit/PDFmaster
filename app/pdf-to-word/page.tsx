"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Document, Packer, Paragraph, TextRun, PageBreak } from "docx";
import { Upload, Download, Loader2, FileText, CheckCircle2 } from "lucide-react";
import { useUsage } from "../components/UsageProvider";
import ErrorNotice from "../components/ErrorNotice";
import { NOT_A_PDF, SAVE_FAILED, describeError } from "../lib/pdfErrors";
import { openPdf } from "../lib/pdfjs";
import { useDownload } from "../lib/useDownload";
import { useHandedFiles } from "../lib/handedFiles";

export default function PDFToWord() {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pagesWithoutText, setPagesWithoutText] = useState<number[]>([]);
  const [downloadUrl, setDownload] = useDownload();
  const { enforce, consume } = useUsage();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError(null);
      setDownload(null);
      setProgress(0);
    }
  }, [setDownload]);

  useHandedFiles(onDrop);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected: () => setError(NOT_A_PDF),
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  const handleConvert = async () => {
    if (!file) return;
    if (!enforce(1)) return;

    setIsProcessing(true);
    setProgress(0);
    setError(null);
    setDownload(null);

    try {
      const pdf = await openPdf(file);
      const numPages = pdf.numPages;
      const emptyPages: number[] = [];
      const paragraphs: Paragraph[] = [];

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const items = textContent.items;

        const lines: string[] = [];
        let currentLineItems: string[] = [];
        let currentY: number | null = null;

        for (const item of items) {
          if (!("str" in item)) continue;
          const itemY = item.transform[5];
          const text = item.str;

          if (currentY === null) {
            currentY = itemY;
            currentLineItems.push(text);
          } else if (Math.abs(itemY - currentY) < 5) {
            currentLineItems.push(text);
          } else {
            lines.push(currentLineItems.join(" "));
            currentLineItems = [text];
            currentY = itemY;
          }
        }
        if (currentLineItems.length > 0) {
          lines.push(currentLineItems.join(" "));
        }

        if (lines.every((line) => line.trim() === "")) emptyPages.push(i);

        for (const line of lines) {
          if (line.trim() !== "") {
            paragraphs.push(
              new Paragraph({
                children: [new TextRun(line)],
                spacing: { after: 120 },
              })
            );
          }
        }

        if (i < numPages) {
          paragraphs.push(new Paragraph({ children: [new PageBreak()] }));
        }

        setProgress(Math.round((i / numPages) * 100));
      }

      await pdf.loadingTask.destroy();
      if (emptyPages.length === numPages) {
        setError("No text was found. This PDF looks like a scan, and this tool can't read text from pictures. It did not count toward your free files.");
        return;
      }
      setPagesWithoutText(emptyPages);

      const doc = new Document({
        sections: [{ children: paragraphs }],
      });

      const blob = await Packer.toBlob(doc);
      setDownload(blob);
      consume(1); 
    } catch (err) {
      setError(describeError(err, SAVE_FAILED));
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setError(null);
    setDownload(null);
    setProgress(0);
  };

  if (downloadUrl) {
    return (
      <div className="max-w-md mx-auto p-6 mt-10">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Word Document Ready!</h2>
          <p className="text-sm text-gray-500">The text was copied into a .docx file. Fonts, layout and pictures are not included.</p>
          {pagesWithoutText.length > 0 && (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
              No text was found on {pagesWithoutText.length === 1 ? "page" : "pages"} {pagesWithoutText.join(", ")}. They may be scans.
            </p>
          )}
          <div className="flex flex-col space-y-3 pt-2">
            <a href={downloadUrl} download={`converted-${file?.name.replace('.pdf', '') || "document"}.docx`}
               className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-all shadow-md">
              <Download className="w-5 h-5" /><span>Download Word File</span>
            </a>
            <button onClick={reset} className="flex items-center justify-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg transition-all">
              <Upload className="w-5 h-5" /><span>Convert Another</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">PDF to Word</h1>
      <p className="text-center text-gray-500">Copy the text from your PDF into an editable Word document. Layout and pictures are not kept.</p>
      <ErrorNotice message={error} onReset={file ? reset : undefined} />

      {!file && (
        <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${isDragActive ? "border-indigo-500 bg-indigo-50" : "border-gray-300 hover:border-indigo-400"}`}>
          <input {...getInputProps()} />
          <FileText className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <p className="text-base font-medium text-gray-700">{isDragActive ? "Drop PDF here..." : "Drag & drop a PDF here, or click to select"}</p>
        </div>
      )}

      {file && (
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6 text-center">
          <div className="flex items-center justify-center space-x-2 text-gray-700 bg-gray-50 p-3 rounded-lg">
            <FileText className="w-5 h-5" />
            <span className="font-medium truncate">{file.name}</span>
          </div>

          {isProcessing && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-gray-600"><span>Extracting text...</span><span>{progress}%</span></div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden"><div className="bg-indigo-600 h-3 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} /></div>
            </div>
          )}

          <div className="flex justify-center pt-2">
            <button onClick={handleConvert} disabled={isProcessing}
              className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 px-8 rounded-lg transition-all shadow-md">
              {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
              <span>{isProcessing ? "Converting..." : "Convert to Word"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
