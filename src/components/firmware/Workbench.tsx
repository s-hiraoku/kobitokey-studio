import { Download, Redo2, RotateCcw, Save, Undo2, UploadCloud } from "lucide-react";
import React from "react";
import { type ComboFormValue, type EditableTrackballSettings } from "../../app/helpers";
import { type KeymapCombo } from "../../lib/keymapParser";
import { type TrackballSettings } from "../../lib/trackballParser";
import { ComboEditor, ComboPanel } from "../combo/ComboEditor";
import { TrackballEditor, TrackballPanel } from "../TrackballEditor";

export type WorkbenchTabId = "combos" | "trackball" | "build" | "diff";

export const WORKBENCH_TABS: Array<{ id: WorkbenchTabId; label: string }> = [
  { id: "combos", label: "Combos" },
  { id: "trackball", label: "Trackball" },
  { id: "diff", label: "Diff" },
];

export function FirmwareWorkbenchActions({
  activeTab,
  buildFlashHint,
  canRedo,
  canReset,
  canSaveProject,
  canUndo,
  diffCount,
  onBuildFlash,
  onRedo,
  onReset,
  onSaveProject,
  onUndo,
  projectSaveMode,
}: {
  activeTab: WorkbenchTabId;
  buildFlashHint?: string;
  canRedo: boolean;
  canReset: boolean;
  canSaveProject: boolean;
  canUndo: boolean;
  diffCount: number;
  onBuildFlash: () => void;
  onRedo: () => void;
  onReset: () => void;
  onSaveProject: () => void;
  onUndo: () => void;
  projectSaveMode: "save" | "export";
}) {
  const isBuildPanelOpen = activeTab === "build";
  const firmwareState = diffCount > 0 ? `未保存の変更 ${diffCount}` : "保存済み";
  const projectSaveLabel = projectSaveMode === "save" ? "Firmwareファイルを保存" : "Firmwareファイルをダウンロード";
  const modKey = isApplePlatform() ? "⌘" : "Ctrl+";

  return (
    <div
      className={`firmware-workbench-actions ${isBuildPanelOpen ? "build-open" : "edit-open"}`}
      role="group"
      aria-label="Firmware actions"
    >
      <span
        className={`firmware-action-state ${diffCount > 0 ? "changed" : "clean"}`}
        aria-live="polite"
        title={diffCount > 0 ? "Diff タブで変更内容を確認できます" : "読み込み時点から変更はありません"}
      >
        {firmwareState}
      </span>
      {!isBuildPanelOpen ? (
        <div className="firmware-history-actions" role="group" aria-label="編集履歴">
          <button
            type="button"
            className="icon-button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="元に戻す"
            title={`元に戻す（${modKey}Z）`}
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="やり直す"
            title={`やり直す（${modKey}Shift+Z）`}
          >
            <Redo2 size={16} />
          </button>
          <button
            type="button"
            className="icon-button danger-ghost reset-action"
            onClick={onReset}
            disabled={!canReset}
            title="保存済みの状態まですべての編集を破棄します"
          >
            <RotateCcw size={15} />
            <span className="button-label">編集をリセット</span>
          </button>
        </div>
      ) : null}
      <div className="firmware-main-actions">
        {!isBuildPanelOpen ? (
          <button
            type="button"
            className="project-save-action"
            onClick={onSaveProject}
            disabled={!canSaveProject}
            title={`${projectSaveMode === "save" ? "読み込んだ firmware ファイルへ保存" : "firmware ファイル一式をダウンロード"}（${modKey}S）`}
          >
            {projectSaveMode === "save" ? <Save size={16} /> : <Download size={16} />}
            <span className="button-label">{projectSaveLabel}</span>
          </button>
        ) : null}
        <button
          type="button"
          className={isBuildPanelOpen ? "primary active" : "primary build-flash-action"}
          onClick={onBuildFlash}
          title={isBuildPanelOpen ? "キー編集の画面に戻ります" : buildFlashHint}
        >
          {isBuildPanelOpen ? <Undo2 size={16} /> : <UploadCloud size={16} />}
          <span className="button-label">{isBuildPanelOpen ? "編集に戻る" : "Build & Flash"}</span>
        </button>
      </div>
    </div>
  );
}

export function isApplePlatform(): boolean {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
}

export function WorkbenchTabs({
  activeTab,
  children,
  comboCount,
  diffCount,
  onTabChange,
}: {
  activeTab: WorkbenchTabId;
  children: React.ReactNode;
  comboCount: number;
  diffCount: number;
  onTabChange: (tab: WorkbenchTabId) => void;
}) {
  const counts: Partial<Record<WorkbenchTabId, number>> = {
    combos: comboCount,
    diff: diffCount,
  };

  return (
    <section className="workbench-tabs">
      <div className="workbench-tablist" role="tablist">
        {WORKBENCH_TABS.map((tab) => {
          const count = counts[tab.id];
          return (
            <button
              type="button"
              key={tab.id}
              role="tab"
              aria-selected={tab.id === activeTab}
              className={tab.id === activeTab ? "active" : ""}
              onClick={() => onTabChange(tab.id)}
            >
              <span>{tab.label}</span>
              {typeof count === "number" ? <em>{count}</em> : null}
            </button>
          );
        })}
      </div>
      <div className="workbench-panel">{children}</div>
    </section>
  );
}

export function BackToEditButton({ onBack }: { onBack: () => void }) {
  const handlePointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button === 0) {
        onBack();
      }
    },
    [onBack],
  );

  return (
    <button type="button" onClick={onBack} onPointerDown={handlePointerDown}>
      <Undo2 size={15} />
      <span className="button-label">編集に戻る</span>
    </button>
  );
}

export function ComboWorkbench({
  combos,
  onCreate,
  onDelete,
  onSave,
  onSelect,
  selectedCombo,
  selectedCombos,
}: {
  combos: KeymapCombo[];
  onCreate: () => void;
  onDelete: (combo: KeymapCombo) => void;
  onSave: (combo: KeymapCombo, input: ComboFormValue) => void;
  onSelect: (comboId: string) => void;
  selectedCombo?: KeymapCombo;
  selectedCombos: KeymapCombo[];
}) {
  return (
    <div className="workbench-grid combo-workbench">
      <ComboPanel
        combos={combos}
        selectedComboId={selectedCombo?.id ?? null}
        selectedCombos={selectedCombos}
        onCreate={onCreate}
        onDelete={onDelete}
        onSelect={onSelect}
      />
      <ComboEditor
        combo={selectedCombo}
        key={selectedCombo?.id ?? "empty-combo-editor"}
        onSave={onSave}
        onSelect={onSelect}
      />
    </div>
  );
}

export function TrackballWorkbench({
  onApply,
  settings,
}: {
  onApply: (settings: EditableTrackballSettings) => void;
  settings: TrackballSettings;
}) {
  return (
    <div className="workbench-grid trackball-workbench">
      <TrackballPanel settings={settings} />
      <TrackballEditor settings={settings} onApply={onApply} />
    </div>
  );
}
