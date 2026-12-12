import type { Colors } from "../models/vocabulary.ts";

interface ColorPickerProps {
  part: keyof Colors;
  value: string;
  onChange: (part: keyof Colors, value: string) => void;
}

export function ColorPicker({ part, value, onChange }: ColorPickerProps) {
  return (
    <label className="field">
      <span>{part === "head" ? "词头颜色" : "词尾颜色"}</span>
      <span className="color-control">
        <input type="color" id={`${part}-color`} value={value}
          onChange={event => onChange(part, event.currentTarget.value)} />
        <span>{value.toUpperCase()}</span>
      </span>
    </label>
  );
}
