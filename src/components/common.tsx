import { AlertTriangle, CheckCircle2, Loader2, SlidersHorizontal } from "lucide-react";
import { type ToastMessage } from "../app/types";
import { type KeymapParseWarning } from "../lib/keymapParser";

export function ToastViewport({ onDismiss, toast }: { onDismiss: () => void; toast: ToastMessage | null }) {
  if (!toast) {
    return null;
  }

  const icon =
    toast.kind === "writing" ? (
      <Loader2 size={16} />
    ) : toast.kind === "success" ? (
      <CheckCircle2 size={16} />
    ) : toast.kind === "error" ? (
      <AlertTriangle size={16} />
    ) : (
      <SlidersHorizontal size={16} />
    );

  return (
    <div className="toast-viewport" role="status" aria-live={toast.kind === "error" ? "assertive" : "polite"}>
      <div className={`app-toast ${toast.kind}`}>
        {icon}
        <span>{toast.message}</span>
        <button type="button" onClick={onDismiss} aria-label="通知を閉じる">
          x
        </button>
      </div>
    </div>
  );
}

export function KeymapParseWarningPanel({ warnings }: { warnings: KeymapParseWarning[] }) {
  return (
    <div className="keymap-parse-warning" role="status" aria-live="polite" aria-atomic="true">
      <div className="keymap-parse-warning-heading">
        <AlertTriangle size={16} />
        <strong>読み込めなかったレイヤーがあります</strong>
      </div>
      <span>キー数が KobitoKey の 40 キー構成と一致しないレイヤーは、誤編集を避けるため編集対象から外しています。</span>
      <ul>
        {warnings.map((warning) => (
          <li key={`${warning.kind}-${warning.id}-${warning.blockStart}`}>
            <code>{warning.id}</code>
            <span>
              {warning.label}: {warning.actualBindings}/{warning.expectedBindings} keys
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
