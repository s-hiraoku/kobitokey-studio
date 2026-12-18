import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Download,
  GitCompare,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import React from "react";
import { type DirectKeyDraft } from "../../app/types";
import {
  type DirectFirmwareComboDiff,
  type DirectFirmwareKeyDiff,
  type StudioKeymap,
} from "../../lib/directKeymap";
import { type StudioConnectionKind } from "../../lib/zmkStudioWeb";
import {
  DirectEditDiffPanel,
  DirectFirmwareComboDiffPanel,
  DirectFirmwareDiffPanel,
} from "./DirectDiffPanels";
import { DirectCapabilityStrip } from "./DirectStatus";

export function DirectSummaryPanel({
  busyOperation,
  canLock,
  canWriteDrafts,
  connectionKind,
  draftWriting,
  drafts,
  firmwareComboDiffs,
  firmwareDiffs,
  firmwareIsSample,
  keymap,
  onApplyFirmwareComboDiffs,
  onApplyFirmwareDiffs,
  onDiscardDrafts,
  onExportBackup,
  onLock,
  onReset,
  onRestoreBackup,
  onSelectKey,
  onWriteDrafts,
  portPath,
}: {
  busyOperation: string;
  canLock: boolean;
  canWriteDrafts: boolean;
  connectionKind: StudioConnectionKind;
  draftWriting: boolean;
  drafts: DirectKeyDraft[];
  firmwareComboDiffs: DirectFirmwareComboDiff[];
  firmwareDiffs: DirectFirmwareKeyDiff[];
  firmwareIsSample: boolean;
  keymap: StudioKeymap | null;
  onApplyFirmwareComboDiffs: (diffs?: DirectFirmwareComboDiff[]) => void;
  onApplyFirmwareDiffs: (diffs?: DirectFirmwareKeyDiff[]) => void;
  onDiscardDrafts: (drafts?: DirectKeyDraft[]) => void;
  onExportBackup: () => void;
  onLock: () => void;
  onReset: () => void;
  onRestoreBackup: (file: File) => void;
  onSelectKey: (layerIndex: number, keyIndex: number) => void;
  onWriteDrafts: (drafts?: DirectKeyDraft[]) => void;
  portPath: string;
}) {
  const [syncTab, setSyncTab] = React.useState<"summary" | "edits" | "device">("summary");
  const [comparingKeymap, setComparingKeymap] = React.useState(false);

  if (!keymap) {
    return (
      <section className="direct-summary">
        <div className="panel-heading compact">
          <h3>Direct モード</h3>
          <span>未接続</span>
        </div>
        <p>上部の Direct で device を検出して読み込むと、実機の keymap がここに表示されます。</p>
      </section>
    );
  }

  // "編集差分" is what this session changed on top of the device. Comparing
  // with a keymap file is opt-in, and only offered once the user's own keymap
  // is loaded: the bundled sample is not what the device runs.
  const syncTabs: Array<{ id: typeof syncTab; label: string; count?: number }> = [
    { id: "summary", label: "概要" },
    { id: "edits", label: "編集差分", count: drafts.length },
    { id: "device", label: "バックアップ" },
  ];
  const showKeymapComparison = comparingKeymap && !firmwareIsSample;

  return (
    <section className="direct-summary">
      {/* Segmented "Sync" region: Summary / Key diff / Combo diff share one panel
          so only the active region renders instead of stacking all three. */}
      <div className="workbench-tablist direct-sync-tablist" role="tablist" aria-label="Direct sync">
        {syncTabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            role="tab"
            aria-selected={tab.id === syncTab}
            className={tab.id === syncTab ? "active" : ""}
            onClick={() => setSyncTab(tab.id)}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" ? <em>{tab.count}</em> : null}
          </button>
        ))}
      </div>

      {syncTab === "summary" ? (
        <div className="direct-overview">
          <dl>
            <div>
              <dt>デバイス</dt>
              <dd>{keymap.deviceName || "不明な ZMK デバイス"}</dd>
            </div>
            <div>
              <dt>{connectionKind === "usb" ? "ポート" : "接続先"}</dt>
              <dd>{portPath || "-"}</dd>
            </div>
            <div>
              <dt>ロック</dt>
              <dd>{keymap.lockState}</dd>
            </div>
            <div>
              <dt>保存状態</dt>
              <dd>{keymap.hasUnsavedChanges ? "未保存あり" : "保存済み"}</dd>
            </div>
            {typeof keymap.availableLayers === "number" ? (
              <div>
                <dt>レイヤー空き</dt>
                <dd>{keymap.availableLayers === 0 ? "なし" : `あと ${keymap.availableLayers} layers`}</dd>
              </div>
            ) : null}
            <div>
              <dt>編集差分</dt>
              <dd>{drafts.length === 0 ? "なし" : `未書き込み ${drafts.length} keys`}</dd>
            </div>
          </dl>
          <DirectCapabilityStrip compact />
        </div>
      ) : null}
      {syncTab === "edits" ? (
        <>
          <DirectEditDiffPanel
            canWrite={canWriteDrafts}
            drafts={drafts}
            isWriting={draftWriting}
            keymap={keymap}
            onDiscard={onDiscardDrafts}
            onSelectKey={onSelectKey}
            onWrite={onWriteDrafts}
          />
          {firmwareIsSample ? null : (
            <div className="direct-keymap-compare">
              <button
                type="button"
                className="ghost compact-action"
                aria-expanded={showKeymapComparison}
                onClick={() => setComparingKeymap((current) => !current)}
                title="実機の keymap を、Firmware モードで読み込んだ keymap ファイルと比べます"
              >
                <GitCompare size={14} />
                {showKeymapComparison ? "keymap との比較を閉じる" : "keymap と比較"}
              </button>
              <small>実機で変えた内容を keymap ファイルに書き戻してからビルドしたいときに使います。</small>
            </div>
          )}
          {showKeymapComparison ? (
            <>
              <DirectFirmwareDiffPanel diffs={firmwareDiffs} onApplyFirmwareDiffs={onApplyFirmwareDiffs} />
              <DirectFirmwareComboDiffPanel
                diffs={firmwareComboDiffs}
                onApplyFirmwareComboDiffs={onApplyFirmwareComboDiffs}
              />
            </>
          ) : null}
        </>
      ) : null}
      {syncTab === "device" ? (
        <DirectDeviceToolsPanel
          busyOperation={busyOperation}
          canLock={canLock}
          lockState={keymap.lockState}
          onExportBackup={onExportBackup}
          onLock={onLock}
          onReset={onReset}
          onRestoreBackup={onRestoreBackup}
        />
      ) : null}
    </section>
  );
}

export function DirectDeviceToolsPanel({
  busyOperation,
  canLock,
  lockState,
  onExportBackup,
  onLock,
  onReset,
  onRestoreBackup,
}: {
  busyOperation: string;
  canLock: boolean;
  lockState: string;
  onExportBackup: () => void;
  onLock: () => void;
  onReset: () => void;
  onRestoreBackup: (file: File) => void;
}) {
  const restoreInputRef = React.useRef<HTMLInputElement>(null);
  const busy = Boolean(busyOperation);

  return (
    <div className="direct-device-tools">
      <section>
        <h4>バックアップ</h4>
        <p>実機の keymap（全 layer の名前とキー割り当て）を JSON に保存し、あとで同じ状態に戻せます。</p>
        <div className="direct-device-tools-actions">
          <button type="button" onClick={onExportBackup} disabled={busy}>
            <Download size={14} />
            バックアップを保存
          </button>
          <button type="button" onClick={() => restoreInputRef.current?.click()} disabled={busy}>
            <Upload size={14} />
            バックアップから復元
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) {
                onRestoreBackup(file);
              }
              event.currentTarget.value = "";
            }}
          />
        </div>
      </section>
      {canLock ? (
        <section>
          <h4>ロック</h4>
          <p>
            作業を終えたら実機をロックすると、Studio Unlock キーを押すまで設定を変えられなくなります。
            ファームウェアでロックが無効になっている場合は、押しても変わりません。現在: {lockState}
          </p>
          <div className="direct-device-tools-actions">
            <button type="button" onClick={onLock} disabled={busy || lockState === "LOCKED"}>
              <Lock size={14} />
              実機をロック
            </button>
          </div>
        </section>
      ) : null}
      <section>
        <h4>初期化</h4>
        <p>Direct Mode で書き込んだ変更をすべて消して、ファームウェアの keymap に戻します。元に戻せないので、先にバックアップを保存してください。</p>
        <div className="direct-device-tools-actions">
          <ConfirmButton
            confirmLabel="もう一度押すと初期化します"
            disabled={busy}
            icon={<RotateCcw size={14} />}
            label="実機の設定を初期化"
            onConfirm={onReset}
          />
        </div>
      </section>
      {busyOperation ? <p className="direct-device-tools-busy">{busyOperation}中です…</p> : null}
    </div>
  );
}

/** A destructive button that needs a second click within a few seconds. */
export function ConfirmButton({
  confirmLabel,
  disabled,
  icon,
  label,
  onConfirm,
  title,
}: {
  confirmLabel: string;
  disabled?: boolean;
  icon?: React.ReactNode;
  label: string;
  onConfirm: () => void;
  title?: string;
}) {
  const [armed, setArmed] = React.useState(false);

  React.useEffect(() => {
    if (!armed) return undefined;
    const timer = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      className={armed ? "danger" : "danger-ghost"}
      disabled={disabled}
      title={title}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
    >
      {icon}
      {armed ? confirmLabel : label}
    </button>
  );
}

export function DirectDeviceUnsavedBanner({ onDiscard, onSave }: { onDiscard: () => void; onSave: () => void }) {
  return (
    <div className="direct-device-unsaved" role="status">
      <AlertTriangle size={16} />
      <span>
        実機に保存されていない変更があります。このまま電源を切ると消えます。
      </span>
      <button type="button" className="danger-ghost" onClick={onDiscard}>
        破棄
      </button>
      <button type="button" className="primary" onClick={onSave}>
        <Save size={14} />
        保存
      </button>
    </div>
  );
}

export function DirectLayerToolbar({
  activeLayerIndex,
  availableLayers,
  blockReason,
  deleteBlockReason,
  moveDownBlockReason,
  moveUpBlockReason,
  onAdd,
  onDelete,
  onMove,
  onRename,
}: {
  activeLayerIndex: number;
  availableLayers?: number;
  blockReason: string;
  deleteBlockReason: string;
  moveDownBlockReason: string;
  moveUpBlockReason: string;
  onAdd: () => void;
  onDelete: () => void;
  onMove: (offset: -1 | 1) => void;
  onRename: () => void;
}) {
  const addBlockReason =
    blockReason ||
    (availableLayers === undefined
      ? "このバージョンでは layer の空きを確認できません"
      : availableLayers === 0
        ? "ファームウェアに layer の空きがありません"
        : "");

  return (
    <div className="layer-toolbar" role="group" aria-label="Layer controls">
      <button
        type="button"
        onClick={onRename}
        disabled={Boolean(blockReason)}
        title={blockReason || "選択中の layer の名前を変更"}
        aria-label="選択中の layer の名前を変更"
      >
        <Pencil size={15} />
      </button>
      <button
        type="button"
        onClick={() => onMove(-1)}
        disabled={Boolean(blockReason || moveUpBlockReason)}
        title={blockReason || moveUpBlockReason || `Layer ${activeLayerIndex} を上へ移動`}
        aria-label="選択中の layer を上へ移動"
      >
        <ArrowUp size={15} />
      </button>
      <button
        type="button"
        onClick={() => onMove(1)}
        disabled={Boolean(blockReason || moveDownBlockReason)}
        title={blockReason || moveDownBlockReason || `Layer ${activeLayerIndex} を下へ移動`}
        aria-label="選択中の layer を下へ移動"
      >
        <ArrowDown size={15} />
      </button>
      <button
        type="button"
        onClick={onAdd}
        disabled={Boolean(addBlockReason)}
        title={addBlockReason || `実機の末尾に layer を追加（空き ${availableLayers}）`}
        aria-label="Layer を追加"
      >
        <Plus size={15} />
      </button>
      <button
        type="button"
        className="danger"
        onClick={onDelete}
        disabled={Boolean(blockReason || deleteBlockReason)}
        title={blockReason || deleteBlockReason || "選択中の layer を実機から削除"}
        aria-label="選択中の layer を削除"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

export function DirectLayerRenameForm({
  busy,
  initialName,
  layerIndex,
  maxLength,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  initialName: string;
  layerIndex: number;
  maxLength?: number;
  onCancel: () => void;
  onSubmit: (name: string) => void;
}) {
  const [name, setName] = React.useState(initialName);

  return (
    <form
      className="direct-layer-rename"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(name);
      }}
    >
      <label>
        <span>Layer {layerIndex} の名前</span>
        <input
          autoFocus
          maxLength={maxLength}
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") onCancel();
          }}
        />
      </label>
      <div>
        <button type="button" onClick={onCancel} disabled={busy}>
          キャンセル
        </button>
        <button type="submit" className="primary" disabled={busy || !name.trim()}>
          変更
        </button>
      </div>
    </form>
  );
}
