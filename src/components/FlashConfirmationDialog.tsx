import { AlertTriangle } from "lucide-react";
import React from "react";
import { sideLabel } from "../app/firmwareHelpers";
import { type FlashConfirmationRequest } from "../app/types";

export function FlashConfirmationDialog({
  request,
  onResolve,
}: {
  request: FlashConfirmationRequest | null;
  onResolve: (confirmed: boolean) => void;
}) {
  const dialogRef = React.useRef<HTMLDialogElement | null>(null);
  const [keyboardHalfChecked, setKeyboardHalfChecked] = React.useState(false);

  React.useEffect(() => {
    setKeyboardHalfChecked(false);
    const dialog = dialogRef.current;
    if (!request || !dialog) {
      return;
    }
    if (!dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [request]);

  if (!request) {
    return null;
  }

  const side = sideLabel(request.side);
  const titleId = `flash-confirm-title-${request.id}`;
  const descriptionId = `flash-confirm-description-${request.id}`;

  return (
    <dialog
      ref={dialogRef}
      className="flash-confirm-dialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onResolve(false);
      }}
    >
      <div className="flash-confirm-icon" aria-hidden="true">
        <AlertTriangle size={20} />
      </div>
      <div className="flash-confirm-body">
        <p className="eyebrow">UF2 Flash Confirmation</p>
        <h2 id={titleId}>{side} 側の書き込み確認</h2>
        <p id={descriptionId}>
          {request.uf2Name} を {request.volumeName ?? `${side} 側の bootloader volume`} にコピーします。接続中の half とコピー先が正しいことを確認してください。
        </p>
        {request.volumeName ? (
          <dl className="flash-confirm-targets">
            <div>
              <dt>UF2</dt>
              <dd>{request.uf2Name}</dd>
            </div>
            <div>
              <dt>Volume</dt>
              <dd>{request.volumeName}</dd>
            </div>
          </dl>
        ) : null}
        <label className="flash-confirm-check">
          <input
            type="checkbox"
            checked={keyboardHalfChecked}
            onChange={(event) => setKeyboardHalfChecked(event.target.checked)}
            autoFocus
          />
          <span>接続中の keyboard half が {side} 側で、コピー先として正しいことを確認しました</span>
        </label>
        <div className="flash-confirm-actions">
          <button type="button" onClick={() => onResolve(false)}>
            キャンセル
          </button>
          <button type="button" className="primary" disabled={!keyboardHalfChecked} onClick={() => onResolve(true)}>
            コピーを開始
          </button>
        </div>
      </div>
    </dialog>
  );
}
