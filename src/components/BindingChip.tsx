import { bindingDisplay, formatBindingForDisplay } from "../lib/bindingDisplay";

export type BindingTone = "default" | "transparent" | "none" | "unknown" | "custom";

export function BindingChip({ binding, compact = false }: { binding: string; compact?: boolean }) {
  const display = bindingDisplay(binding);
  const tone = bindingTone(binding);
  const label = displayBindingLabel(binding, display.label);
  return (
    <span className={`binding-chip ${tone} ${compact ? "compact" : ""}`} title={binding}>
      {display.badge ? <span className="binding-chip-badge">{display.badge}</span> : null}
      <strong>{label}</strong>
      {!compact ? <code>{formatBindingForDisplay(binding)}</code> : null}
    </span>
  );
}

export function bindingTone(binding: string): BindingTone {
  const behavior = binding.trim().split(/\s+/)[0] ?? "";
  if (behavior === "&trans") {
    return "transparent";
  }
  if (behavior === "&none") {
    return "none";
  }
  if (behavior === "&unknown") {
    return "unknown";
  }
  if (
    behavior &&
    ![
      "&bootloader",
      "&bt",
      "&caps_word",
      "&gresc",
      "&key_repeat",
      "&kp",
      "&kt",
      "&lt",
      "&mkp",
      "&mmv",
      "&mo",
      "&msc",
      "&mt",
      "&sk",
      "&sl",
      "&soft_off",
      "&studio_unlock",
      "&sys_reset",
      "&to",
      "&tog",
    ].includes(behavior)
  ) {
    return "custom";
  }
  return "default";
}

export function displayBindingLabel(binding: string, label: string): string {
  const behavior = binding.trim().split(/\s+/)[0] ?? "";
  if (behavior === "&trans") {
    return "透過";
  }
  if (behavior === "&none") {
    return "未割当";
  }
  if (behavior === "&unknown") {
    return "Unknown";
  }
  return label;
}
