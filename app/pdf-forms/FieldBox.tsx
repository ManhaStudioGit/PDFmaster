import type { FormField } from "../lib/formFields";

/** One field, exactly on top of its place on the page. */
export default function FieldBox({ field, scale, value, onChange }: {
  field: FormField;
  scale: number;
  value: string | string[];
  onChange: (value: string | string[]) => void;
}) {
  const { box, kind, label, readOnly, required, maxLength, options, stands, name } = field;
  const height = box.height * scale;
  const style: React.CSSProperties = {
    left: box.x * scale, top: box.y * scale, width: box.width * scale, height,
    fontSize: Math.max(6, field.fontSize ? field.fontSize * scale : Math.min(height * 0.62, 12 * scale)), fontFamily: "Helvetica, Arial, sans-serif",
  };
  const shared = {
    name, "aria-label": `${label}${required ? ", needed" : ""}`, title: label, disabled: readOnly, style,
    className: `absolute select-text rounded-[2px] border bg-[#e8f6f5] text-[#1a192e] ${required && value.length === 0 ? "border-[#a8172f]" : "border-[#0f5f62]"} disabled:border-transparent disabled:bg-transparent`,
  };

  if (kind === "check" || kind === "radio") {
    return (
      <input
        {...shared} type={kind === "check" ? "checkbox" : "radio"} checked={value === stands && value !== ""}
        aria-label={kind === "radio" ? `${label}: ${stands}` : shared["aria-label"]}
        onChange={(event) => onChange(event.target.checked ? stands ?? "" : "")}
        className="absolute cursor-pointer accent-[#0f5f62] outline-1 outline-[#0f5f62]"
      />
    );
  }
  if (kind === "choice") {
    const known = options.some((option) => option.value === value);
    return (
      <select {...shared} value={value} onChange={(event) => onChange(event.target.value)}>
        {!known && <option value={value}>{value}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    );
  }
  if (kind === "choices") {
    return (
      <select {...shared} multiple value={value as string[]} onChange={(event) => onChange([...event.target.selectedOptions].map((option) => option.value))}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    );
  }
  // The answer counts when the person leaves the field, so undo takes back whole answers.
  const typed = {
    ...shared, key: value as string, defaultValue: value as string, maxLength, autoComplete: "off",
    onBlur: (event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => event.target.value !== value && onChange(event.target.value),
  };
  const { key, ...rest } = typed;
  if (kind === "lines") return <textarea key={key} {...rest} className={`${shared.className} resize-none px-0.5 leading-[1.2]`} />;
  return <input key={key} {...rest} type={kind === "password" ? "password" : "text"} className={`${shared.className} px-0.5`} />;
}
