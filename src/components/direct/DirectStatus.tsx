import { Loader2, PencilLine, Save, Trash2, Undo2 } from "lucide-react";
import { type DirectConnectionIssue, type DirectKeyDraft } from "../../app/types";
import { formatBindingForDisplay } from "../../lib/bindingDisplay";

export function DirectPendingChangesBar({
  canWrite,
  changes,
  isWriting,
  onDiscardAll,
  onDiscardSelected,
  onWriteAll,
  onWriteSelected,
  selectedDraft,
}: {
  canWrite: boolean;
  changes: DirectKeyDraft[];
  isWriting: boolean;
  onDiscardAll: () => void;
  onDiscardSelected: () => void;
  onWriteAll: () => void;
  onWriteSelected: () => void;
  selectedDraft?: DirectKeyDraft;
}) {
  const hasChanges = changes.length > 0;

  if (!hasChanges) {
    return (
      <p className="direct-pending-hint">
        <PencilLine size={14} />
        キーを選んで右側で変更すると、ここに下書きがたまります。まとめて書き込むまで実機は変わりません。
      </p>
    );
  }

  return (
    <div className="direct-pending-bar has-changes" role="region" aria-label="未書き込みの変更">
      <div className="direct-pending-summary">
        <span className="direct-pending-count">{changes.length}</span>
        <div>
          <strong>
            {selectedDraft
              ? `未書き込み ${changes.length} keys · 選択中 Layer ${selectedDraft.layerIndex} / Key ${selectedDraft.keyIndex + 1}`
              : `未書き込み ${changes.length} keys`}
          </strong>
          <small>
            {changes
              .slice(0, 3)
              .map((change) => `L${change.layerIndex}/K${change.keyIndex + 1}: ${formatBindingForDisplay(change.to)}`)
              .join(" · ")}
            {changes.length > 3 ? ` · +${changes.length - 3}` : ""}
          </small>
        </div>
      </div>
      <div className="direct-pending-actions">
        {selectedDraft ? (
          <button
            type="button"
            className="ghost"
            disabled={isWriting}
            onClick={onDiscardSelected}
            title="選択中のキーの下書きを破棄します"
          >
            <Undo2 size={14} />
            選択を破棄
          </button>
        ) : null}
        <button
          type="button"
          className="danger-ghost"
          disabled={isWriting}
          onClick={onDiscardAll}
          title="すべての下書きを破棄します"
        >
          <Trash2 size={14} />
          すべて破棄
        </button>
        {selectedDraft ? (
          <button
            type="button"
            className="primary-ghost"
            disabled={!canWrite || isWriting}
            onClick={onWriteSelected}
            title="選択中のキーの下書きをキーボードへ書き込みます"
          >
            <Save size={14} />
            選択を書き込み
          </button>
        ) : null}
        <button
          type="button"
          className="primary"
          disabled={!canWrite || isWriting}
          onClick={onWriteAll}
          title="すべての下書きをキーボードへ書き込みます"
        >
          {isWriting ? <Loader2 size={15} /> : <Save size={15} />}
          すべて書き込み
        </button>
      </div>
    </div>
  );
}

export function DirectCapabilityStrip({
  compact = false,
  keyWritable = true,
}: {
  compact?: boolean;
  keyWritable?: boolean;
}) {
  return (
    <ul className={`direct-capability-strip ${compact ? "compact" : ""}`} aria-label="この環境でできること">
      <li>
        <span className="capability-label">キー割り当て</span>
        <span className={`capability-state ${keyWritable ? "ok" : "pending"}`}>
          {keyWritable ? "書込可" : "要接続"}
        </span>
      </li>
      <li>
        <span className="capability-label">レイヤー</span>
        <span className={`capability-state ${keyWritable ? "ok" : "pending"}`}>
          {keyWritable ? "名前・追加・並べ替え" : "要接続"}
        </span>
      </li>
      <li>
        <span className="capability-label">コンボ</span>
        <span className="capability-state read">読込のみ</span>
      </li>
      <li>
        <span className="capability-label">トラックボール</span>
        <span className="capability-state read">未対応</span>
      </li>
    </ul>
  );
}

export function DirectConnectionErrorPanel({ issue }: { issue: DirectConnectionIssue }) {
  return (
    <div className="runtime-warning">
      <strong>{issue.summary}</strong>
      <span>{issue.detail}</span>
      <ol className="runtime-actions">
        {issue.actions.map((action) => (
          <li key={action}>{action}</li>
        ))}
      </ol>
      <small>{issue.rawMessage}</small>
    </div>
  );
}
