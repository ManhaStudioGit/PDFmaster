import { Choices } from "../ui/Controls";
import type { OcrLanguage } from "../../lib/ocr";

const LANGUAGES: { value: OcrLanguage; label: string }[] = [
  { value: "eng", label: "English" }, { value: "ben", label: "Bangla" }, { value: "eng+ben", label: "Both" },
];

/** Which language to look for in a scan. */
export default function OcrLanguages({ value, onChange }: { value: OcrLanguage; onChange: (value: OcrLanguage) => void }) {
  return <Choices label="Language of the text" columns={3} value={value} onChange={onChange} options={LANGUAGES} />;
}
