import { AlertCircle } from "lucide-react";

export default function ErrorNotice({ message, onReset }: { message: string | null; onReset?: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="max-w-3xl mx-auto w-full flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <AlertCircle className="w-5 h-5 flex-shrink-0" />
      <div className="space-y-2">
        <p>{message}</p>
        {onReset && (
          <button onClick={onReset} className="font-semibold underline">Choose another file</button>
        )}
      </div>
    </div>
  );
}
