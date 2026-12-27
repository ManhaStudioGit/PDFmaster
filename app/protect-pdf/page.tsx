"use client";

import { useState, useCallback, useMemo } from "react";
import { useDropzone } from "react-dropzone";
import type { Accept } from "react-dropzone";
import * as zip from "@zip.js/zip.js";
import { Upload, Download, Loader2, CheckCircle2, Lock, Unlock, Shield, AlertCircle } from "lucide-react";
import { useUsage } from "../components/UsageProvider";
import ErrorNotice from "../components/ErrorNotice";
import { useDownload } from "../lib/useDownload";
import { useHandedFiles } from "../lib/handedFiles";

type Mode = "protect" | "unlock";

// Force zip.js to run in the main thread (avoids worker errors in Next.js)
zip.configure({ useWebWorkers: false });

export default function ProtectPDF() {
  const [mode, setMode] = useState<Mode>("protect");
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownload] = useDownload();
  const [error, setError] = useState<string | null>(null);
  const { enforce, consume } = useUsage();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setDownload(null);
      setError(null);
    }
  }, [setDownload]);

  // ✅ FIX: Use useMemo so the dropzone re-creates when mode changes
 const acceptedTypes = useMemo(
  () =>
    (mode === "protect"
      ? { "application/pdf": [".pdf"] }
      : { "application/zip": [".zip"] }) as Accept,
  [mode]
);

  useHandedFiles((files) => {
    setMode("protect");
    onDrop(files);
  });

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected: () => setError(mode === "protect"
      ? "That file isn't a PDF."
      : "Only ZIP files made with this tool can be opened here. It can't remove the password from a PDF."),
    maxFiles: 1,
    accept: acceptedTypes,
  });

  // ---------- PROTECT: PDF -> password-protected ZIP ----------
  const handleProtect = async () => {
    if (!file) return;
    if (!enforce(1)) return;
    if (!password) { setError("Please enter a password."); return; }

    setIsProcessing(true); setError(null);
    try {
      const blobWriter = new zip.BlobWriter("application/zip");
      const writer = new zip.ZipWriter(blobWriter, {
        password,
        // ✅ FIX: DEFLATE is the default — just omit this line to avoid the type error
      });
      await writer.add(file.name, new zip.BlobReader(file));
      const zipBlob = await writer.close();

      setDownload(zipBlob);
      consume(1);
    } catch (err) {
      console.error(err);
      setError("The ZIP file couldn't be created. Your original is unchanged.");
    } finally {
      setIsProcessing(false);
    }
  };

  // ---------- UNLOCK: password-protected ZIP -> PDF ----------
  const handleUnlock = async () => {
    if (!file) return;
    if (!enforce(1)) return;
    if (!password) { setError("Enter the password to unlock."); return; }

    setIsProcessing(true); setError(null);
    try {
      const reader = new zip.ZipReader(new zip.BlobReader(file));
      const entries = await reader.getEntries();

      const fileEntries = entries.filter((e) => !e.directory);

      if (fileEntries.length === 0) throw new Error("No file inside the archive.");

      const entry = fileEntries[0];
      if (entry.directory) throw new Error("No file inside the archive.");
      const pdfBlob = await entry.getData(new zip.BlobWriter("application/pdf"), { password });
      await reader.close();

      setDownload(pdfBlob);
      consume(1);
    } catch (err) {
      console.error(err);
      setError("That password doesn't open this file, or the ZIP is damaged.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => { setFile(null); setDownload(null); setError(null); setPassword(""); };

  if (downloadUrl) {
    return (
      <div className="max-w-md mx-auto p-6 mt-10">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">{mode === "protect" ? "Your encrypted ZIP is ready" : "Your PDF is ready"}</h2>
          <p className="text-sm text-gray-500">
            {mode === "protect"
              ? "Your PDF is inside a password-protected ZIP file. To open it, people need the password and an unzip app that supports AES encryption. Share the password separately."
              : "The password was correct. This is the PDF from the ZIP file."}
          </p>
          <div className="flex flex-col space-y-3 pt-2">
            <a href={downloadUrl}
               download={mode === "protect" ? `${file?.name.replace(/\.pdf$/i, "")}.zip` : `${file?.name.replace(/\.zip$/i, "")}.pdf`}
               className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg">
              <Download className="w-5 h-5" /><span>Download</span>
            </a>
            <button onClick={reset} className="flex items-center justify-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg">
              <Upload className="w-5 h-5" /><span>Process Another</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-800">Protect PDF in a ZIP</h1>
        <p className="text-gray-500 max-w-2xl mx-auto">
          Put your PDF inside an encrypted ZIP file (AES-256), or open one you made here. The PDF itself does not get a password, and its file name can still be seen in the ZIP.
        </p>
      </div>

      <div className="flex justify-center">
        <div className="bg-white p-1 rounded-xl border border-gray-200 shadow-sm inline-flex">
          <button onClick={() => { setMode("protect"); reset(); }}
            className={`flex items-center space-x-2 px-6 py-2 rounded-lg text-sm font-medium transition-all ${mode === "protect" ? "bg-indigo-600 text-white shadow-md" : "text-gray-600 hover:bg-gray-50"}`}>
            <Lock className="w-4 h-4" /><span>Protect</span>
          </button>
          <button onClick={() => { setMode("unlock"); reset(); }}
            className={`flex items-center space-x-2 px-6 py-2 rounded-lg text-sm font-medium transition-all ${mode === "unlock" ? "bg-indigo-600 text-white shadow-md" : "text-gray-600 hover:bg-gray-50"}`}>
            <Unlock className="w-4 h-4" /><span>Open a locked ZIP</span>
          </button>
        </div>
      </div>

      <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors max-w-3xl mx-auto ${isDragActive ? "border-indigo-500 bg-indigo-50" : "border-gray-300 hover:border-indigo-400"}`}>
        <input {...getInputProps()} />
        <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
        <p className="text-base font-medium text-gray-700">
          {isDragActive ? "Drop here..." : `Drag & drop a ${mode === "protect" ? "PDF" : "locked .zip"} here, or click to select`}
        </p>
      </div>

      {!file && <ErrorNotice message={error} />}

      {file && (
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3 overflow-hidden">
                <div className="bg-red-100 p-2 rounded-lg"><Shield className="w-5 h-5 text-red-600" /></div>
                <span className="font-medium text-gray-700 truncate">{file.name}</span>
              </div>
              <button onClick={reset} aria-label="Remove file" className="text-gray-400 hover:text-red-500">
                <AlertCircle className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Enter password" />
            </div>
            {error && (
              <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-center space-x-2">
                <AlertCircle className="w-4 h-4" /><span>{error}</span>
              </div>
            )}
            <button onClick={mode === "protect" ? handleProtect : handleUnlock} disabled={isProcessing}
              className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-lg">
              {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : (mode === "protect" ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5" />)}
              <span>{isProcessing ? "Working..." : (mode === "protect" ? "Create encrypted ZIP" : "Open ZIP")}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
