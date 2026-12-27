import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { IconButton } from "./Button";

export default function PasswordField({ value, onChange, isNew = false, label = "Password" }: {
  value: string;
  onChange: (value: string) => void;
  /** True for a password that is being chosen, so the browser can suggest one. */
  isNew?: boolean;
  label?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      <div className="flex h-12 items-center rounded-[10px] border border-control pl-3.5 pr-0.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
        <input
          id={id} type={visible ? "text" : "password"} value={value} onChange={(event) => onChange(event.target.value)}
          autoComplete={isNew ? "new-password" : "off"} autoCapitalize="none" spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-base font-medium outline-none!"
        />
        <IconButton label={visible ? "Hide password" : "Show password"} icon={visible ? EyeOff : Eye} onClick={() => setVisible(!visible)} />
      </div>
    </div>
  );
}
