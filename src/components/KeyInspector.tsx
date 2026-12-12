import { kobitoKeyPhysicalLayout } from "../lib/kobitokeyPhysicalLayout";
import { BindingEditor } from "./binding/BindingEditor";

export function FirmwareKeyInspector({
  autoAdvance,
  binding,
  canEdit,
  keyIndex,
  onAutoAdvanceChange,
  onDraftChange,
  onApplyBinding,
  selectedBinding,
}: {
  autoAdvance: boolean;
  binding: string;
  canEdit: boolean;
  keyIndex: number;
  onAutoAdvanceChange: (value: boolean) => void;
  onDraftChange: (binding: string) => void;
  onApplyBinding: (binding: string) => void;
  selectedBinding: string;
}) {
  return (
    <section className="firmware-inspector firmware-key-inspector">
      <section>
        <KeyInspectorHeading
          autoAdvance={autoAdvance}
          keyIndex={keyIndex}
          onAutoAdvanceChange={onAutoAdvanceChange}
        />
        <BindingEditor
          actionLabel="選択キーに反映"
          applyOnPick
          binding={binding}
          committedBinding={selectedBinding}
          disabled={!canEdit}
          onApply={onApplyBinding}
          onDraftChange={onDraftChange}
        />
      </section>
    </section>
  );
}

export function KeyInspectorHeading({
  autoAdvance,
  keyIndex,
  onAutoAdvanceChange,
}: {
  autoAdvance: boolean;
  keyIndex: number;
  onAutoAdvanceChange: (value: boolean) => void;
}) {
  return (
    <div className="key-inspector-heading">
      <div>
        <h2>Key {keyIndex + 1}</h2>
        <p className="key-inspector-position">{physicalKeyPositionLabel(keyIndex)}</p>
      </div>
      <label className="auto-advance-toggle" title="通常キーを選んだら、右隣のキーへ自動で移動します">
        <input
          type="checkbox"
          checked={autoAdvance}
          onChange={(event) => onAutoAdvanceChange(event.target.checked)}
        />
        次のキーへ自動移動
      </label>
    </div>
  );
}

export const PHYSICAL_ROW_LABELS = ["上段", "中段", "下段", "最下段・親指"];

export function physicalKeyPositionLabel(keyIndex: number): string {
  const key = kobitoKeyPhysicalLayout.find((candidate) => candidate.index === keyIndex);
  if (!key) return "";
  const side = key.side === "left" ? "左手" : "右手";
  const row = key.kind === "thumb" ? "親指" : PHYSICAL_ROW_LABELS[Math.floor(keyIndex / 10)] ?? "";
  return `${side} ${row}`;
}
