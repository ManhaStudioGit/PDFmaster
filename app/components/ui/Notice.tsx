import { CircleAlert, X } from "lucide-react";
import { IconButton } from "./Button";

/** Says what went wrong and what to do next. */
export default function Notice({ messages, onClose }: { messages: string[]; onClose?: () => void }) {
  if (messages.length === 0) return null;
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl bg-danger-tint py-2 pl-4 pr-2 text-danger">
      <CircleAlert aria-hidden className="mt-3 size-5 flex-none" />
      <ul className="flex-1 space-y-1 py-2.5 text-[15px]">
        {messages.map((message, index) => <li key={index}>{message}</li>)}
      </ul>
      {onClose && <IconButton label="Close message" icon={X} onClick={onClose} className="hover:bg-surface" />}
    </div>
  );
}
