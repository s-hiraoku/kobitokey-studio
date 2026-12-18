import React from "react";
import { BINDING_KIND_OPTIONS } from "../../app/helpers";
import { bindingDisplay, formatBindingForDisplay } from "../../lib/bindingDisplay";
import {
  type BindingForm,
  type BindingKind,
  buildBindingFromForm,
  parseBindingForm,
} from "../../lib/bindingForm";
import { sameBinding } from "../../lib/directKeymap";
import {
  BLUETOOTH_ACTION_CHOICES,
  BLUETOOTH_PROFILE_CHOICES,
  KEY_CHOICE_GROUPS,
  type KeyChoice,
  type KeyChoiceGroup,
  LAYER_CHOICES,
  MODIFIER_CHOICES,
  MOUSE_CHOICES,
  SPECIAL_BINDING_CHOICES,
} from "../../lib/keycodeCatalog";

export function BindingEditor({
  actionLabel,
  applyOnChange = false,
  applyOnPick = false,
  binding,
  committedBinding,
  currentBinding,
  disabled = false,
  disabledReason,
  onApply,
  onDraftChange,
  showApplyButton = true,
}: {
  actionLabel: string;
  applyOnChange?: boolean;
  /** Apply as soon as a value is picked from the palette; the apply button only appears for pending edits. */
  applyOnPick?: boolean;
  binding: string;
  /** The binding already applied to the key, used with applyOnPick to detect pending edits. */
  committedBinding?: string;
  currentBinding?: string;
  disabled?: boolean;
  disabledReason?: string;
  onApply: (binding: string) => void | Promise<void>;
  onDraftChange?: (binding: string) => void;
  showApplyButton?: boolean;
}) {
  const [form, setForm] = React.useState<BindingForm>(() => parseBindingForm(binding));
  const builtBinding = React.useMemo(() => buildBindingFromForm(form), [form]);
  const onApplyRef = React.useRef(onApply);

  React.useEffect(() => {
    onApplyRef.current = onApply;
  }, [onApply]);

  React.useEffect(() => {
    setForm(parseBindingForm(binding));
  }, [binding]);

  // Drafts are reported from updateForm only; reporting them here would echo a
  // stale form back to the parent before it syncs to a newly loaded binding.
  React.useEffect(() => {
    if (applyOnChange) {
      void onApplyRef.current(builtBinding);
    }
  }, [applyOnChange, builtBinding]);

  function updateForm(nextForm: BindingForm) {
    setForm(nextForm);
    onDraftChange?.(buildBindingFromForm(nextForm));
  }

  function pickValue(nextForm: BindingForm) {
    updateForm(nextForm);
    if (applyOnPick && !disabled) {
      void onApply(buildBindingFromForm(nextForm));
    }
  }

  const hasPendingEdit = !sameBinding(builtBinding, committedBinding ?? binding);
  const showApply = showApplyButton && !applyOnChange && (!applyOnPick || hasPendingEdit);

  return (
    <div className="binding-editor">
      {currentBinding !== undefined ? (
        <div className="binding-review" aria-label="動作の変更プレビュー">
          <div>
            <span>現在の動作</span>
            <BindingSummary binding={currentBinding} />
          </div>
          <div className={sameBinding(currentBinding, builtBinding) ? "" : "changed"}>
            <span>変更後の動作</span>
            <BindingSummary binding={builtBinding} />
          </div>
        </div>
      ) : (
        <div className={`binding-preview ${hasPendingEdit ? "changed" : ""}`}>
          <span>{hasPendingEdit ? "反映前の動作" : "割り当て中の動作"}</span>
          <BindingSummary binding={builtBinding} />
        </div>
      )}

      <ChoiceStrip
        label="動作タイプ"
        choices={BINDING_KIND_OPTIONS}
        selectedValue={form.kind}
        onSelect={(kind) => updateForm(withBindingKindDefaults(form, kind as BindingKind))}
      />

      <BindingValuePicker form={form} onChange={pickValue} />

      <details className="advanced-binding">
        <summary>ZMK 詳細編集</summary>
        <label>
          ZMK 構文
          <input
            name="zmkBinding"
            value={form.raw || builtBinding}
            onChange={(event) => updateForm(parseBindingForm(event.target.value))}
          />
        </label>
      </details>

      {disabledReason ? <p className="empty-note">{disabledReason}</p> : null}
      {showApply ? (
        <button type="button" className="primary wide-action" disabled={disabled} onClick={() => onApply(builtBinding)}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function BindingSummary({ binding }: { binding: string }) {
  return (
    <div className="binding-summary">
      <strong>{bindingIntentSummary(binding)}</strong>
      <code>ZMK {formatBindingForDisplay(binding)}</code>
    </div>
  );
}

export function bindingIntentSummary(binding: string): string {
  const parts = formatBindingForDisplay(binding).trim().split(/\s+/);
  switch (parts[0]) {
    case "&kp":
      return `Tap ${bindingKeyLabel(parts.slice(1).join(" "))}`;
    case "&lt":
      return `Tap ${bindingKeyLabel(parts.slice(2).join(" "))} / Hold L${parts[1] ?? "?"}`;
    case "&mt":
      return `Tap ${bindingKeyLabel(parts.slice(2).join(" "))} / Hold ${bindingKeyLabel(parts[1] ?? "?")}`;
    case "&mo":
      return `Hold L${parts[1] ?? "?"}`;
    case "&to":
      return `Switch to L${parts[1] ?? "?"}`;
    case "&mkp":
      return `Mouse ${parts[1] ?? "button"}`;
    case "&bt":
      return `Bluetooth ${parts.slice(1).join(" ")}`;
    case "&trans":
      return "Transparent";
    case "&none":
      return "Unassigned";
    default: {
      const display = bindingDisplay(binding);
      return display.badge ? `${display.badge} ${display.label}` : display.label;
    }
  }
}

export function bindingKeyLabel(key: string): string {
  return bindingDisplay(`&kp ${key}`).label || key || "?";
}

export function BindingValuePicker({
  form,
  onChange,
}: {
  form: BindingForm;
  onChange: (form: BindingForm) => void;
}) {
  switch (form.kind) {
    case "key":
      return (
        <KeyPalette
          label="キー"
          selectedValue={form.primary}
          onSelect={(primary) => onChange({ ...form, primary })}
        />
      );
    case "layer-tap":
      return (
        <>
          <KeyPalette
            label="Tap"
            selectedValue={form.secondary}
            onSelect={(secondary) => onChange({ ...form, secondary })}
          />
          <ChoiceStrip
            label="Hold layer"
            choices={LAYER_CHOICES}
            selectedValue={form.primary}
            onSelect={(primary) => onChange({ ...form, primary })}
          />
        </>
      );
    case "mod-tap":
      return (
        <>
          <KeyPalette
            label="Tap"
            selectedValue={form.secondary}
            onSelect={(secondary) => onChange({ ...form, secondary })}
          />
          <ChoiceStrip
            label="Hold modifier"
            choices={MODIFIER_CHOICES}
            selectedValue={form.primary}
            onSelect={(primary) => onChange({ ...form, primary })}
          />
        </>
      );
    case "momentary":
    case "to-layer":
      return (
        <ChoiceStrip
          label="Layer"
          choices={LAYER_CHOICES}
          selectedValue={form.primary}
          onSelect={(primary) => onChange({ ...form, primary })}
        />
      );
    case "mouse":
      return (
        <ChoiceStrip
          label="Mouse button"
          choices={MOUSE_CHOICES}
          selectedValue={form.primary}
          onSelect={(primary) => onChange({ ...form, primary })}
        />
      );
    case "bluetooth":
      return (
        <>
          <ChoiceStrip
            label="操作"
            choices={BLUETOOTH_ACTION_CHOICES}
            selectedValue={form.primary}
            onSelect={(primary) =>
              onChange({
                ...form,
                primary,
                secondary: primary === "BT_SEL" || primary === "BT_CLR" ? form.secondary || "0" : "",
              })
            }
          />
          {form.primary === "BT_SEL" || form.primary === "BT_CLR" ? (
            <ChoiceStrip
              label="Profile"
              choices={BLUETOOTH_PROFILE_CHOICES}
              selectedValue={form.secondary}
              onSelect={(secondary) => onChange({ ...form, secondary })}
            />
          ) : null}
        </>
      );
    case "raw":
      return (
        <ChoiceStrip
          label="特殊動作"
          choices={SPECIAL_BINDING_CHOICES}
          selectedValue={form.raw}
          onSelect={(raw) => onChange({ ...form, raw })}
        />
      );
  }
}

export function KeyPalette({
  label,
  onSelect,
  selectedValue,
}: {
  label: string;
  onSelect: (value: string) => void;
  selectedValue: string;
}) {
  const [groupId, setGroupId] = React.useState(KEY_CHOICE_GROUPS[0]?.id ?? "");
  const activeGroup = KEY_CHOICE_GROUPS.find((group) => group.id === groupId) ?? KEY_CHOICE_GROUPS[0];

  React.useEffect(() => {
    const ownerGroup = KEY_CHOICE_GROUPS.find((group) =>
      group.choices.some((choice) => choice.value === selectedValue),
    );
    if (ownerGroup) {
      setGroupId(ownerGroup.id);
    }
  }, [selectedValue]);

  return (
    <div className="key-palette">
      <ChoiceStrip
        label={label}
        choices={KEY_CHOICE_GROUPS.map((group) => ({ value: group.id, label: group.label }))}
        selectedValue={activeGroup.id}
        onSelect={setGroupId}
      />
      <ChoiceGrid choices={activeGroup.choices} selectedValue={selectedValue} onSelect={onSelect} />
    </div>
  );
}

export function ChoiceStrip({
  choices,
  label,
  onSelect,
  selectedValue,
}: {
  choices: KeyChoice[];
  label: string;
  onSelect: (value: string) => void;
  selectedValue: string;
}) {
  return (
    <div className={`choice-strip${label === "動作タイプ" || label.toLowerCase() === "type" ? " binding-type-strip" : ""}`}>
      <span>{label}</span>
      <div>
        {choices.map((choice) => (
          <button
            type="button"
            key={choice.value}
            className={choice.value === selectedValue ? "selected" : ""}
            onClick={() => onSelect(choice.value)}
            title={choice.value}
          >
            {choice.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ChoiceGrid({
  choices,
  onSelect,
  selectedValue,
}: {
  choices: KeyChoice[];
  onSelect: (value: string) => void;
  selectedValue: string;
}) {
  return (
    <div className="choice-grid">
      {choices.map((choice) => (
        <button
          type="button"
          key={choice.value}
          className={choice.value === selectedValue ? "selected" : ""}
          onClick={() => onSelect(choice.value)}
          title={choice.value}
        >
          <strong>{choice.label}</strong>
          <span>{choice.value}</span>
        </button>
      ))}
    </div>
  );
}

export function withBindingKindDefaults(form: BindingForm, kind: BindingKind): BindingForm {
  if (kind === form.kind) {
    return form;
  }

  switch (kind) {
    case "key":
      return { ...form, kind, primary: form.primary || "A", secondary: "", raw: "" };
    case "layer-tap":
      return { ...form, kind, primary: layerValue(form.primary, "1"), secondary: keyValue(form.secondary, "SPACE"), raw: "" };
    case "mod-tap":
      return { ...form, kind, primary: modifierValue(form.primary, "LCTRL"), secondary: keyValue(form.secondary, "A"), raw: "" };
    case "momentary":
      return { ...form, kind, primary: layerValue(form.primary, "1"), secondary: "", raw: "" };
    case "to-layer":
      return { ...form, kind, primary: layerValue(form.primary, "0"), secondary: "", raw: "" };
    case "mouse":
      return { ...form, kind, primary: mouseValue(form.primary, "MB1"), secondary: "", raw: "" };
    case "bluetooth":
      return { ...form, kind, primary: "BT_SEL", secondary: "0", raw: "" };
    case "raw":
      return { ...form, kind, primary: "", secondary: "", raw: form.raw || "&trans" };
  }
}

export function keyValue(value: string, fallback: string): string {
  return KEY_CHOICE_GROUPS.some((group: KeyChoiceGroup) => group.choices.some((choice) => choice.value === value))
    ? value
    : fallback;
}

export function layerValue(value: string, fallback: string): string {
  return LAYER_CHOICES.some((choice) => choice.value === value) ? value : fallback;
}

export function modifierValue(value: string, fallback: string): string {
  return MODIFIER_CHOICES.some((choice) => choice.value === value) ? value : fallback;
}

export function mouseValue(value: string, fallback: string): string {
  return MOUSE_CHOICES.some((choice) => choice.value === value) ? value : fallback;
}
