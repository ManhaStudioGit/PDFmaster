import type { Progress } from "../lib/pdfjs";

export default function LoadingPages({ progress }: { progress: Progress | null }) {
  if (!progress) return null;
  const { current, total } = progress;
  return (
    <div role="status" className="text-center space-y-2">
      <p className="text-sm text-gray-600">{total ? `Opening page ${current} of ${total}` : "Opening your PDF..."}</p>
      <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden max-w-md mx-auto">
        <div className="bg-indigo-500 h-2 rounded-full transition-all" style={{ width: `${total ? (current / total) * 100 : 0}%` }} />
      </div>
    </div>
  );
}
