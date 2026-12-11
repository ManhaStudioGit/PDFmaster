"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import * as pdfjsLib from "pdfjs-dist";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { Upload, Download, Loader2, Image as ImageIcon, Archive } from "lucide-react";

// Use the same reliable CDN worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

type ImagePage = {
  id: number;
  dataUrl: string;
  fileName: string;
};

export default function PdfToJpg() {
  const [file, setFile] = useState<File | null>(null);
  const [images, setImages] = useState<ImagePage[]>([]);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const pdfFile = acceptedFiles[0];
      setFile(pdfFile);
      setImages([]);
      setIsProcessing(true);
      setProgress({ current: 0, total: 0 });

      try {
        const arrayBuffer = await pdfFile.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const totalPages = pdf.numPages;
        
        setProgress({ current: 0, total: totalPages });
        const newImages: ImagePage[] = [];

        // Render each page to a high-quality JPG
        for (let i = 1; i <= totalPages; i++) {
          const page = await pdf.getPage(i);
          // Scale 2.0 for high resolution (good quality for printing/screens)
          const viewport = page.getViewport({ scale: 2.0 });
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d")!;
          canvas.height = viewport.height;
          canvas.width = viewport.width;

          await page.render({ canvas, canvasContext: context, viewport }).promise;
          
          // Convert to high-quality JPEG
          const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
          
          newImages.push({
            id: i,
            dataUrl,
            fileName: `page-${i}.jpg`,
          });

          setProgress({ current: i, total: totalPages });
        }

        setImages(newImages);
      } catch (error) {
        console.error("Error converting PDF:", error);
        alert("Failed to convert PDF. Please try another file.");
      } finally {
        setIsProcessing(false);
      }
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  const downloadSingle = (img: ImagePage) => {
    const link = document.createElement("a");
    link.href = img.dataUrl;
    link.download = img.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadAllAsZip = async () => {
    if (images.length === 0) return;
    setIsZipping(true);
    
    const zip = new JSZip();
    images.forEach((img) => {
      // Remove the "data:image/jpeg;base64," prefix for JSZip
      const base64Data = img.dataUrl.split(",")[1];
      zip.file(img.fileName, base64Data, { base64: true });
    });

    const content = await zip.generateAsync({ type: "blob" });
    saveAs(content, "converted-images.zip");
    setIsZipping(false);
  };

  const reset = () => {
    setFile(null);
    setImages([]);
    setProgress({ current: 0, total: 0 });
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-center text-gray-800">PDF to JPG</h1>
      <p className="text-center text-gray-500">
        Convert each page of your PDF into a high-quality JPG image.
      </p>

      {/* Dropzone */}
      {!file && (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
            isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-blue-400"
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <p className="text-base font-medium text-gray-700">
            {isDragActive ? "Drop PDF here..." : "Drag & drop a PDF here, or click to select"}
          </p>
        </div>
      )}

      {/* Conversion Progress */}
      {isProcessing && (
        <div className="text-center space-y-2">
          <p className="text-sm text-gray-600">Converting pages... {progress.current} / {progress.total}</p>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden max-w-md mx-auto">
            <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${(progress.current / progress.total) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Results Grid */}
      {images.length > 0 && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-gray-50 p-4 rounded-lg border">
            <p className="text-sm font-medium text-gray-700">
              <ImageIcon className="w-4 h-4 inline mr-2" />
              {images.length} images generated
            </p>
            <div className="flex space-x-3">
              <button 
                onClick={reset}
                className="text-sm text-gray-600 hover:text-gray-800 font-medium"
              >
                Convert Another
              </button>
              <button
                onClick={downloadAllAsZip}
                disabled={isZipping}
                className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white text-sm font-semibold py-2 px-4 rounded-lg transition-all"
              >
                {isZipping ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Archive className="w-4 h-4" />
                )}
                <span>{isZipping ? "Zipping..." : "Download All (ZIP)"}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {images.map((img) => (
              <div key={img.id} className="bg-white border rounded-lg p-2 shadow-sm hover:shadow-md transition-shadow flex flex-col">
                <div className="aspect-[3/4] bg-gray-100 rounded overflow-hidden mb-2">
                  <img src={img.dataUrl} alt={`Page ${img.id}`} className="w-full h-full object-contain" />
                </div>
                <p className="text-xs text-gray-500 text-center mb-2">{img.fileName}</p>
                <button
                  onClick={() => downloadSingle(img)}
                  className="flex items-center justify-center space-x-1 w-full bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-medium py-2 rounded transition-colors"
                >
                  <Download className="w-3 h-3" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}