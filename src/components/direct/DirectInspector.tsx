import { Clock, MousePointer, SlidersHorizontal, UploadCloud } from "lucide-react";
import React from "react";
import { formatComboLayerScope } from "../../app/directDrafts";
import { type ComboFormValue } from "../../app/helpers";
import {
  type DirectComboSource,
  type DirectKeyWriteFeedback,
  type StudioConnectionState,
} from "../../app/types";
import { type KeymapCombo } from "../../lib/keymapParser";
import { type TrackballSettings } from "../../lib/trackballParser";
import { BindingEditor } from "../binding/BindingEditor";
import { ComboPanel } from "../combo/ComboEditor";
import { KeyInspectorHeading } from "../KeyInspector";
import { TrackballPanel } from "../TrackballEditor";

export function DirectInspectorTabs({
  autoAdvance,
  binding,
  canOpenFirmwareMode,
  canWriteCombos,
  canEditKey,
  comboError,
  combos,
  comboSource,
  connectionState,
  keyIndex,
  keyWriteFeedback,
  maxCombos,
  onApply,
  onAutoAdvanceChange,
  onCreateCombo,
  onDeleteCombo,
  onFirmwareMode,
  onPreviewCombo,
  onRefreshCombos,
  onSaveCombo,
  onSelectCombo,
  selectedCombo,
  selectedCombos,
  selectedBinding,
  firmwareTrackball,
}: {
  autoAdvance: boolean;
  binding: string;
  canOpenFirmwareMode: boolean;
  canWriteCombos: boolean;
  canEditKey: boolean;
  comboError: string;
  combos: KeymapCombo[];
  comboSource: DirectComboSource;
  connectionState: StudioConnectionState;
  keyIndex: number;
  keyWriteFeedback: DirectKeyWriteFeedback;
  maxCombos: number;
  onApply: (binding: string) => void;
  onAutoAdvanceChange: (value: boolean) => void;
  onCreateCombo: () => void;
  onDeleteCombo: (combo: KeymapCombo) => void;
  onFirmwareMode: () => void;
  onPreviewCombo: (combo: KeymapCombo, input: ComboFormValue, options?: { silent?: boolean }) => void;
  onRefreshCombos: () => void;
  onSaveCombo: (combo: KeymapCombo, input: ComboFormValue) => void;
  onSelectCombo: (comboId: string) => void;
  selectedCombo?: KeymapCombo;
  selectedCombos: KeymapCombo[];
  selectedBinding: string;
  firmwareTrackball: TrackballSettings;
}) {
  const [activeTab, setActiveTab] = React.useState<"key" | "combo" | "trackball" | "timing">("key");
  const tabLabels: Array<{ id: "key" | "combo" | "trackball" | "timing"; icon: React.ReactNode; label: string }> = [
    { id: "key", icon: <SlidersHorizontal size={13} />, label: "Key Config" },
    { id: "combo", icon: <UploadCloud size={13} />, label: "Combos" },
    { id: "trackball", icon: <MousePointer size={13} />, label: "Trackball" },
    { id: "timing", icon: <Clock size={13} />, label: "Timing" },
  ];
  const activateTab = (tabId: "key" | "combo" | "trackball" | "timing") => {
    setActiveTab(tabId);
  };

  return (
    <section className="direct-inspector">
      <div className="direct-inspector-tabs" role="tablist" aria-label="Direct settings">
        {tabLabels.map((tab) => (
          <button
            type="button"
            key={tab.id}
            className={activeTab === tab.id ? "active" : ""}
            onClick={() => activateTab(tab.id)}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>
      {activeTab === "key" ? (
        <div className="direct-key-editor">
          <KeyInspectorHeading
            autoAdvance={autoAdvance}
            keyIndex={keyIndex}
            onAutoAdvanceChange={onAutoAdvanceChange}
          />
          <BindingEditor
            actionLabel={keyWriteFeedback.kind === "writing" ? "書き込み中..." : "書き込み予定に追加"}
            applyOnPick
            binding={binding}
            currentBinding={selectedBinding}
            disabled={!canEditKey || keyWriteFeedback.kind === "writing"}
            disabledReason={!canEditKey ? "KobitoKey に接続すると編集できます。" : undefined}
            onApply={onApply}
          />
        </div>
      ) : activeTab === "combo" ? (
        <DirectComboPanel
          canOpenFirmwareMode={canOpenFirmwareMode}
          combos={combos}
          onFirmwareMode={onFirmwareMode}
          onSelect={onSelectCombo}
          selectedCombo={selectedCombo}
          selectedCombos={selectedCombos}
        />
      ) : activeTab === "trackball" ? (
        <DirectTrackballPanel
          canOpenFirmwareMode={canOpenFirmwareMode}
          onFirmwareMode={onFirmwareMode}
          firmwareSettings={firmwareTrackball}
        />
      ) : (
        <DirectTimingPanel />
      )}
    </section>
  );
}

export function DirectTrackballPanel({
  canOpenFirmwareMode,
  onFirmwareMode,
  firmwareSettings,
}: {
  canOpenFirmwareMode: boolean;
  onFirmwareMode: () => void;
  firmwareSettings: TrackballSettings;
}) {
  return (
    <div className="direct-settings-panel direct-trackball-panel">
      {/* Consolidated reference notice replaces the former heading blurb +
          combo-write-warning + trailing duplicate button. */}
      <div className="runtime-notice direct-reference-notice">
        <strong>トラックボールは読み込み専用です</strong>
        <span>
          firmware overlay の値を表示しています。現在の firmware ではトラックボールを runtime 保存できないため、変更は
          {canOpenFirmwareMode ? " Firmware Mode" : " デスクトップ版の Firmware Mode"} で左右 overlay を編集し、build + flash で反映します。
        </span>
        {canOpenFirmwareMode ? (
          <button type="button" className="reference-notice-action" onClick={onFirmwareMode}>
            Firmware Mode で編集 →
          </button>
        ) : null}
      </div>

      <div className="trackball-reference-summary" aria-label="Trackball Direct Mode status">
        <div>
          <span>Direct write</span>
          <strong>未対応</strong>
        </div>
        <div>
          <span>表示元</span>
          <strong>Firmware overlay</strong>
        </div>
        <div>
          <span>反映方法</span>
          <strong>build + flash</strong>
        </div>
      </div>

      <div className="trackball-reference-mode">
        <TrackballPanel settings={firmwareSettings} />
      </div>
    </div>
  );
}

export function DirectComboPanel({
  canOpenFirmwareMode,
  combos,
  onFirmwareMode,
  onSelect,
  selectedCombo,
  selectedCombos,
}: {
  canOpenFirmwareMode: boolean;
  combos: KeymapCombo[];
  onFirmwareMode?: () => void;
  onSelect: (comboId: string) => void;
  selectedCombo?: KeymapCombo;
  selectedCombos: KeymapCombo[];
}) {
  const firmwareModeName = canOpenFirmwareMode ? "Firmware Mode" : "デスクトップ版の Firmware Mode";
  return (
    <div className="direct-combo-panel">
      {/* One consolidated, on-theme "read-only" notice replaces the former
          duplicated combo-write-warning blocks (connected / disconnected). */}
      <div className="runtime-notice direct-reference-notice">
        <strong>コンボは読み込み専用です</strong>
        <span>
          firmware keymap のコンボを表示しています（{combos.length} 件）。変更は
          {` ${firmwareModeName}`} で編集し、build + flash で反映します。
        </span>
        {onFirmwareMode && canOpenFirmwareMode ? (
          <button type="button" className="reference-notice-action" onClick={onFirmwareMode}>
            Firmware Mode で編集 →
          </button>
        ) : null}
      </div>
      <ComboPanel
        combos={combos}
        selectedComboId={selectedCombo?.id ?? null}
        selectedCombos={selectedCombos}
        onSelect={onSelect}
      />
      {selectedCombo ? <ComboReferencePanel combo={selectedCombo} /> : null}
    </div>
  );
}

export function ComboReferencePanel({ combo }: { combo?: KeymapCombo }) {
  return (
    <section className="combo-reference-panel">
      <div className="section-title-row">
        <div>
          <p className="eyebrow">Combo Detail</p>
          <h2>{combo?.id ?? "未選択"}</h2>
        </div>
      </div>
      {combo ? (
        <div className="combo-editor-summary" aria-label="Combo detail">
          <div>
            <span>Keys</span>
            <strong>{combo.keyPositions.map((position) => position + 1).join(" + ")}</strong>
          </div>
	          <div>
	            <span>動作</span>
	            <strong>{combo.binding}</strong>
	          </div>
	          <div>
	            <span>Layers</span>
	            <strong>{formatComboLayerScope(combo)}</strong>
	          </div>
	          <div>
	            <span>Timeout</span>
	            <strong>{combo.timeoutMs} ms</strong>
          </div>
        </div>
      ) : (
        <p className="empty-note">Combo を選択すると内容を確認できます。</p>
      )}
    </section>
  );
}

export function ScaleSlider({
  disabled = false,
  label,
  onChange,
  value,
}: {
  disabled?: boolean;
  label: string;
  onChange: (value: number) => void;
  value: number;
}) {
  const presets = [0.5, 0.75, 1, 1.5, 2];
  return (
    <div className="timing-field">
      <div>
        <span>{label}</span>
        <strong>{value.toFixed(2)}x</strong>
      </div>
      <input
        name={`timing-${label}`}
        aria-label={label}
        type="range"
        min={0.25}
        max={3}
        step={0.05}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <div className="timing-presets compact-presets">
        <div>
          {presets.map((preset) => (
            <button
              type="button"
              key={preset}
              className={Math.abs(value - preset) < 0.01 ? "active" : ""}
              disabled={disabled}
              onClick={() => onChange(preset)}
            >
              {preset}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DirectTimingPanel() {
  return (
    <div className="direct-settings-panel timing-panel">
      {/* Consolidated reference notice replaces the former heading blurb + warning. */}
      <div className="runtime-notice direct-reference-notice">
        <strong>Timing は Direct Mode 未対応です</strong>
        <span>
          現在の KobitoKey firmware は tapping term や hold-tap timing を runtime 保存できません。変更する場合は
          firmware 設定ファイルを編集し、build + flash で反映します。
        </span>
      </div>

      <div className="trackball-reference-summary" aria-label="Timing Direct Mode status">
        <div>
          <span>Direct write</span>
          <strong>未対応</strong>
        </div>
        <div>
          <span>表示元</span>
          <strong>なし</strong>
        </div>
        <div>
          <span>反映方法</span>
          <strong>build + flash</strong>
        </div>
      </div>
    </div>
  );
}

export function DirectModeNote({ onFirmwareMode }: { onFirmwareMode: () => void }) {
  return (
    <section className="direct-note">
      <p className="eyebrow">Direct Mode</p>
      <h2>実機 keymap 書き込み</h2>
      <p>
        キー動作は USB 接続した ZMK Studio 対応 device に直接保存されます。combo とトラックボール設定は
        Firmware Mode で編集して build / flash してください。
      </p>
      <button type="button" className="wide-action" onClick={onFirmwareMode}>
        Firmware Mode を開く
      </button>
    </section>
  );
}
