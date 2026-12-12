import { Save, Undo2, UploadCloud } from "lucide-react";
import { directKeyDraftKey } from "../../app/directDrafts";
import { type DirectKeyDraft } from "../../app/types";
import {
  type DirectFirmwareComboDiff,
  type DirectFirmwareKeyDiff,
  type StudioKeymap,
} from "../../lib/directKeymap";
import { BindingChip } from "../BindingChip";

export function DirectFirmwareDiffPanel({
  diffs,
  onApplyFirmwareDiffs,
}: {
  diffs: DirectFirmwareKeyDiff[];
  onApplyFirmwareDiffs: (diffs?: DirectFirmwareKeyDiff[]) => void;
}) {
  return (
    <section className="direct-firmware-diff-panel">
      <div className="panel-heading compact">
        <div>
          <h3>Firmware との差分</h3>
          <span>{diffs.length === 0 ? "同期済み" : `${diffs.length} keys`}</span>
        </div>
        <button
          type="button"
          className="primary compact-action"
          disabled={diffs.length === 0}
          onClick={() => onApplyFirmwareDiffs(diffs)}
        >
          <UploadCloud size={15} />
          キー差分を Firmware に取り込む
        </button>
      </div>
      {diffs.length === 0 ? (
        <p className="diff-empty compact-empty">Direct keymap と firmware keymap のキー動作は一致しています。</p>
      ) : (
        <>
          <p className="direct-firmware-note">
            Direct 側のキー動作を firmware keymap に取り込みます。保存または書き出しは Firmware モードで実行します。
          </p>
          <div className="direct-firmware-diff-list">
            {diffs.map((diff) => (
              <article key={`${diff.layerIndex}-${diff.keyIndex}`}>
                <header>
                  <div>
                    <strong>
                      Layer {diff.layerIndex} / Key {diff.keyIndex + 1}
                    </strong>
                    <span>{diff.layerName}</span>
                  </div>
                  <button type="button" className="compact-action" onClick={() => onApplyFirmwareDiffs([diff])}>
                    <UploadCloud size={14} />
                    このキー差分を取り込む
                  </button>
                </header>
                <dl>
                  <BindingDiffValue label="Firmware" binding={diff.firmwareBinding} />
                  <BindingDiffValue label="Direct" binding={diff.directBinding} />
                </dl>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function DirectEditDiffPanel({
  canWrite,
  drafts,
  isWriting,
  keymap,
  onDiscard,
  onSelectKey,
  onWrite,
}: {
  canWrite: boolean;
  drafts: DirectKeyDraft[];
  isWriting: boolean;
  keymap: StudioKeymap;
  onDiscard: (drafts?: DirectKeyDraft[]) => void;
  onSelectKey: (layerIndex: number, keyIndex: number) => void;
  onWrite: (drafts?: DirectKeyDraft[]) => void;
}) {
  return (
    <section className="direct-firmware-diff-panel direct-edit-diff-panel">
      <div className="panel-heading compact">
        <div>
          <h3>実機との編集差分</h3>
          <span>{drafts.length === 0 ? "変更なし" : `未書き込み ${drafts.length} keys`}</span>
        </div>
        <button
          type="button"
          className="primary compact-action"
          disabled={drafts.length === 0 || !canWrite || isWriting}
          onClick={() => onWrite()}
        >
          <Save size={15} />
          すべて書き込み
        </button>
      </div>
      {drafts.length === 0 ? (
        <p className="diff-empty compact-empty">
          まだ編集していません。キーを選んで変更すると、接続時に読み込んだ実機の状態との違いがここに並びます。
        </p>
      ) : (
        <div className="direct-firmware-diff-list">
          {drafts.map((draft) => (
            <article key={directKeyDraftKey(draft.layerIndex, draft.keyIndex)}>
              <header>
                <button
                  type="button"
                  className="direct-edit-diff-target"
                  onClick={() => onSelectKey(draft.layerIndex, draft.keyIndex)}
                  title="このキーを選択します"
                >
                  <strong>
                    Layer {draft.layerIndex} / Key {draft.keyIndex + 1}
                  </strong>
                  <span>{keymap.layers[draft.layerIndex]?.name || `Layer ${draft.layerIndex}`}</span>
                </button>
                <div className="direct-edit-diff-actions">
                  <button type="button" className="compact-action ghost" disabled={isWriting} onClick={() => onDiscard([draft])}>
                    <Undo2 size={14} />
                    戻す
                  </button>
                  <button
                    type="button"
                    className="compact-action"
                    disabled={!canWrite || isWriting}
                    onClick={() => onWrite([draft])}
                  >
                    <Save size={14} />
                    書き込み
                  </button>
                </div>
              </header>
              <dl>
                <BindingDiffValue label="実機" binding={draft.from} />
                <BindingDiffValue label="編集後" binding={draft.to} />
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function DirectFirmwareComboDiffPanel({
  diffs,
  onApplyFirmwareComboDiffs,
}: {
  diffs: DirectFirmwareComboDiff[];
  onApplyFirmwareComboDiffs: (diffs?: DirectFirmwareComboDiff[]) => void;
}) {
  return (
    <section className="direct-firmware-diff-panel">
      <div className="panel-heading compact">
        <div>
          <h3>Firmware Combo との差分</h3>
          <span>{diffs.length === 0 ? "同期済み" : `${diffs.length} combos`}</span>
        </div>
        <button
          type="button"
          className="primary compact-action"
          disabled={diffs.length === 0}
          onClick={() => onApplyFirmwareComboDiffs(diffs)}
        >
          <UploadCloud size={15} />
          Combo 差分を Firmware に取り込む
        </button>
      </div>
      {diffs.length === 0 ? (
        <p className="diff-empty compact-empty">Direct Combo と firmware combo は一致しています。</p>
      ) : (
        <>
          <p className="direct-firmware-note">
            Direct 側の Combo を firmware keymap に取り込みます。既存 firmware combo の id は保持します。
          </p>
          <div className="direct-firmware-diff-list">
            {diffs.map((diff) => (
              <article key={`${diff.kind}-${diff.comboIndex}`}>
                <header>
                  <div>
                    <strong>
                      Combo {diff.comboIndex + 1} / {comboDiffKindLabel(diff.kind)}
                    </strong>
                    <span>{diff.directCombo?.id ?? diff.firmwareCombo?.id ?? "-"}</span>
                  </div>
                  <button type="button" className="compact-action" onClick={() => onApplyFirmwareComboDiffs([diff])}>
                    <UploadCloud size={14} />
                    この Combo 差分を取り込む
                  </button>
                </header>
                <dl>
                  <div>
                    <dt>Firmware</dt>
                    <dd>
                      <ComboSnapshotView combo={diff.firmwareCombo} />
                    </dd>
                  </div>
                  <div>
                    <dt>Direct</dt>
                    <dd>
                      <ComboSnapshotView combo={diff.directCombo} />
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function BindingDiffValue({ binding, label }: { binding: string; label: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <BindingChip binding={binding} />
      </dd>
    </div>
  );
}

export function comboDiffKindLabel(kind: DirectFirmwareComboDiff["kind"]): string {
  switch (kind) {
    case "added":
      return "追加";
    case "removed":
      return "削除";
    case "changed":
      return "変更";
  }
}

export function ComboSnapshotView({ combo }: { combo: DirectFirmwareComboDiff["directCombo"] }) {
  if (!combo) {
    return <span className="combo-snapshot-empty">-</span>;
  }
  return (
    <div className="combo-snapshot">
      <BindingChip binding={combo.binding} />
      <div className="combo-snapshot-meta">
        <span>keys {combo.keyPositions.map((position) => position + 1).join(" + ")}</span>
        <span>{combo.timeoutMs}ms</span>
      </div>
    </div>
  );
}
