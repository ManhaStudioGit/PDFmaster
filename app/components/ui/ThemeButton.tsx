import { Moon, Sun } from "lucide-react";
import Button from "./Button";
import { useTheme } from "../../lib/useTheme";

export default function ThemeButton({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return <Button icon={dark ? Sun : Moon} onClick={toggle} className={className}>{dark ? "Use light colors" : "Use dark colors"}</Button>;
}
