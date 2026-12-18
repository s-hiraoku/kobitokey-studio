import { Plus, Trash2 } from "lucide-react";
import React from "react";
import {
  formatComboLayerScope,
  parseDisplayKeyPositions,
  toggleDisplayKeyPosition,
} from "../../app/directDrafts";
import { type ComboFormValue } from "../../app/helpers";
import { sameBinding } from "../../lib/directKeymap";
import { type KeymapCombo } from "../../lib/keymapParser";
import { BindingEditor, BindingSummary } from "../binding/BindingEditor";
import { BindingChip, bindingTone } from "../BindingChip";

export function ComboPanel({
  combos,
  onCreate,
  onDelete,
  onSelect,
  selectedComboId,
  selectedCombos,
}: {
  combos: KeymapCombo[];
  onCreate?: () => void;
  onDelete?: (combo: KeymapCombo) => void;
  onSelect?: (comboId: string) => void;
  selectedComboId: string | null;
  selectedCombos: KeymapCombo[];
}) {
  const relatedComboIds = React.useMemo(() => new Set(selectedCombos.map((combo) => combo.id)), [selectedCombos]);
  const selectedCombo = React.useMemo(
    () => combos.find((combo) => combo.id === selectedComboId),
    [combos, selectedComboId],
  );
  const hasActions = Boolean(onCreate || onDelete);

  return (
    <section className="combo-panel">
      <div className="section-title-row">
        <div>
          <p className="eyebrow">Combos</p>
          <h2>コンボ一覧</h2>
        </div>
        <span className="section-count">{combos.length}</span>
      </div>
      <div className={`combo-list-toolbar ${hasActions ? "with-actions" : ""}`}>
        <div className="combo-list-summary" aria-label="Combo list summary">
          <span>全 {combos.length}</span>
          <span>選択キー {selectedCombos.length}</span>
          <span>編集中 {selectedCombo ? "1" : "0"}</span>
        </div>
        {hasActions ? (
          <div className="combo-list-actions" aria-label="Combo actions">
            {onCreate ? (
              <button type="button" className="primary" onClick={onCreate}>
                <Plus size={14} />
                <span className="button-label">追加</span>
              </button>
            ) : null}
            {onDelete ? (
              <button
                type="button"
                className="danger"
                onClick={() => selectedCombo && onDelete(selectedCombo)}
                disabled={!selectedCombo}
              >
                <Trash2 size={14} />
                <span className="button-label">削除</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="combo-list">
        {combos.length === 0 ? (
          <p className="empty-note">combo がありません</p>
        ) : (
          combos.map((combo) => (
            <ComboRow
              combo={combo}
              key={combo.id}
              isRelated={relatedComboIds.has(combo.id)}
              isSelected={combo.id === selectedComboId}
              onSelect={onSelect}
            />
          ))
        )}
      </div>
    </section>
  );
}

export function ComboRow({
  combo,
  isRelated = false,
  isSelected = false,
  onSelect,
}: {
  combo: KeymapCombo;
  isRelated?: boolean;
  isSelected?: boolean;
  onSelect?: (comboId: string) => void;
}) {
  const tone = bindingTone(combo.binding);

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      className={`combo-row ${tone} ${isRelated ? "related" : ""} ${isSelected ? "selected" : ""}`}
      onClick={() => onSelect?.(combo.id)}
    >
      <span className="combo-row-keys">{combo.keyPositions.map((position) => position + 1).join(" + ")}</span>
	      <BindingChip binding={combo.binding} compact />
	      <span className="combo-row-flags">
	        <span className="combo-row-scope">{formatComboLayerScope(combo)}</span>
	        {isSelected ? <span className="combo-row-state">編集中</span> : null}
	        {isRelated ? <span className="combo-row-state">選択キー</span> : null}
	      </span>
      <em>{combo.timeoutMs}ms</em>
    </button>
  );
}

export function ComboEditor({
  combo,
  onPreview,
  onSave,
  onSelect,
  readOnly = false,
  saveLabel = "Combo の編集を保存",
}: {
  combo?: KeymapCombo;
  onPreview?: (combo: KeymapCombo, input: ComboFormValue, options?: { silent?: boolean }) => void;
  onSave: (combo: KeymapCombo, input: ComboFormValue) => void;
  onSelect: (comboId: string) => void;
  readOnly?: boolean;
  saveLabel?: string;
}) {
  const [form, setForm] = React.useState<ComboFormValue>(() => comboToFormValue(combo));
  const onPreviewRef = React.useRef(onPreview);

  React.useEffect(() => {
    onPreviewRef.current = onPreview;
  }, [onPreview]);

  React.useEffect(() => {
    if (!combo) {
      return;
    }

    setForm(comboToFormValue(combo));
  }, [combo]);

  React.useEffect(() => {
    if (!combo || !onPreviewRef.current) {
      return;
    }
    onPreviewRef.current(combo, form, { silent: true });
  }, [combo, form]);

  return (
    <section className="trackball-parameters">
      <div className="section-title-row">
        <div>
          <p className="eyebrow">Combo Edit</p>
          <h2>{combo?.id ?? "未選択"}</h2>
        </div>
      </div>
      {combo ? (
        <div className="combo-editor">
          <div className="combo-editor-summary" aria-label="Combo 編集対象">
            <div>
              <span>Keys</span>
              <strong>{combo.keyPositions.map((position) => position + 1).join(" + ")}</strong>
            </div>
	            <div>
	              <span>動作</span>
	              <BindingChip binding={combo.binding} compact />
	            </div>
	            <div>
	              <span>Layers</span>
	              <strong>{formatComboLayerScope(combo)}</strong>
	            </div>
	            <div>
	              <span>Timeout</span>
	              <strong>{combo.timeoutMs}ms</strong>
            </div>
          </div>
          <ComboKeyPicker
            value={form.keyPositions}
            onFocus={() => onSelect(combo.id)}
            onChange={(keyPositions) => setForm((current) => ({ ...current, keyPositions }))}
          />
          <BindingEditor
            actionLabel="Combo 動作を編集"
            applyOnChange
            binding={form.binding}
            currentBinding={combo.binding}
            onApply={(binding) => {
              onSelect(combo.id);
              setForm((current) => ({ ...current, binding }));
            }}
          />
          <div className="binding-review combo-binding-target" aria-label="Combo 動作の変更予定">
            <div className={sameBinding(combo.binding, form.binding) ? "" : "changed"}>
              <span>変更後の動作</span>
              <BindingSummary binding={form.binding} />
            </div>
          </div>
          <label>
            Timeout
            <input
              name={`combo-${combo.id}-timeout`}
              min={1}
              type="number"
              value={form.timeoutMs}
              onChange={(event) => setForm((current) => ({ ...current, timeoutMs: Number(event.target.value) }))}
              onFocus={() => onSelect(combo.id)}
            />
          </label>
          <div className="combo-editor-actions">
            <button type="button" className="primary" onClick={() => onSave(combo, form)} disabled={readOnly}>
              {saveLabel}
            </button>
          </div>
        </div>
      ) : (
        <p className="empty-note">編集対象が未選択です</p>
      )}
    </section>
  );
}

export function comboToFormValue(combo?: KeymapCombo): ComboFormValue {
  return {
    binding: combo?.binding ?? "",
    keyPositions: combo ? combo.keyPositions.map((position) => position + 1).join(" ") : "",
    timeoutMs: combo?.timeoutMs ?? 50,
  };
}

export function ComboKeyPicker({
  disabled = false,
  onChange,
  onFocus,
  value,
}: {
  disabled?: boolean;
  onChange: (value: string) => void;
  onFocus: () => void;
  value: string;
}) {
  const selectedPositions = parseDisplayKeyPositions(value);
  const selectedSet = new Set(selectedPositions);

  return (
    <div className="combo-key-picker">
      <div className="binding-preview">
        <span>Keys</span>
        <strong>{selectedPositions.map((position) => position + 1).join(" + ") || "未選択"}</strong>
      </div>
      <div className="combo-key-grid" onFocus={onFocus}>
        {Array.from({ length: 40 }, (_, index) => (
          <button
            type="button"
            key={index}
            className={selectedSet.has(index) ? "selected" : ""}
            disabled={disabled}
            onClick={() => {
              onFocus();
              onChange(toggleDisplayKeyPosition(selectedPositions, index));
            }}
          >
            <strong>{index + 1}</strong>
          </button>
        ))}
      </div>
    </div>
  );
}
