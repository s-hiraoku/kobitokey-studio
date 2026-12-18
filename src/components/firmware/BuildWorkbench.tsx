import { AlertTriangle, CheckCircle2, UploadCloud } from "lucide-react";
import { formatUf2Name, sideLabel } from "../../app/firmwareHelpers";
import { type FirmwareBuildCheck, type FirmwareUf2Targets } from "../../app/types";
import { type FileDiff } from "../../hooks/useFirmwareProjectSnapshot";
import { type FlashSide } from "../../lib/firmwareReleaseFlow";
import { FirmwareFlowStepper, FlashWriteError } from "./ReleaseWorkbench";
import { BackToEditButton } from "./Workbench";

export function BuildWorkbench({
  bootloaderVolumes,
  buildCheck,
  buildStatus,
  flashError,
  flashSide,
  firmwareUf2Targets,
  firmwareRepoLabel,
  firmwareRepoUrl,
  onCheckBuildReady,
  onBack,
  onCopySelectedUf2,
  onDownloadArtifacts,
  onFlashSideChange,
  onFlashWizardCopy,
  onFirmwareRepoUrlChange,
  onRefreshBuildStatus,
  onRefreshFlashTargets,
  onSelectUf2,
  onSelectVolume,
  onSavePushBuild,
  onTriggerBuild,
  selectedUf2,
  selectedVolume,
  uf2Files,
}: {
  bootloaderVolumes: string[];
  buildCheck: FirmwareBuildCheck | null;
  buildStatus: string;
  flashError: string;
  flashSide: FlashSide;
  firmwareUf2Targets: FirmwareUf2Targets;
  firmwareRepoLabel: string;
  firmwareRepoUrl: string;
  onCheckBuildReady: () => void;
  onBack: () => void;
  onCopySelectedUf2: () => void;
  onDownloadArtifacts: () => void;
  onFlashSideChange: (side: FlashSide) => void;
  onFlashWizardCopy: (side: FlashSide) => void;
  onFirmwareRepoUrlChange: (value: string) => void;
  onRefreshBuildStatus: () => void;
  onRefreshFlashTargets: () => void;
  onSelectUf2: (value: string) => void;
  onSelectVolume: (value: string) => void;
  onSavePushBuild: () => void;
  onTriggerBuild: () => void;
  selectedUf2: string;
  selectedVolume: string;
  uf2Files: string[];
}) {
  return (
    <div className="workbench-grid build-workbench">
      <FirmwareFlowStepper current="build" />
      <section className="build-panel">
        <div className="build-panel-heading">
          <div>
            <p className="eyebrow">Build</p>
            <h2>GitHub Actions</h2>
          </div>
          <BackToEditButton onBack={onBack} />
        </div>
        <label className="build-repo-field" htmlFor="tauri-firmware-repository-url">
          <span>Firmware repository URL</span>
          <input
            id="tauri-firmware-repository-url"
            name="tauriFirmwareRepositoryUrl"
            type="url"
            placeholder="https://github.com/<owner>/<repo>"
            value={firmwareRepoUrl}
            onChange={(event) => onFirmwareRepoUrlChange(event.target.value)}
            spellCheck={false}
            autoComplete="off"
          />
          <small>build workflow を起動する repository ({firmwareRepoLabel})</small>
        </label>
        <ol>
          <li>Diff を確認して保存</li>
          <li>build workflow を起動</li>
          <li>最新 run のステータスを確認</li>
          <li>artifact から左右 UF2 を取得</li>
        </ol>
        <p className="build-status">{buildStatus}</p>
        <div className="build-actions">
          <button type="button" onClick={onCheckBuildReady}>
            <CheckCircle2 size={16} />
            <span className="button-label">接続確認</span>
          </button>
          <button type="button" className="primary" onClick={onSavePushBuild}>
            <UploadCloud size={16} />
            <span className="button-label">保存してBuild</span>
          </button>
          <button type="button" onClick={onTriggerBuild}>
            <UploadCloud size={16} />
            <span className="button-label">Build 起動</span>
          </button>
          <button type="button" onClick={onRefreshBuildStatus}>
            <span className="button-label">最新 run</span>
          </button>
          <button type="button" onClick={onDownloadArtifacts}>
            <span className="button-label">Artifact 取得</span>
          </button>
        </div>
        <BuildCheckList check={buildCheck} />
      </section>
      <section className="flash-panel">
        <div>
          <p className="eyebrow">Flash</p>
          <h2>UF2 → Bootloader</h2>
        </div>
        <FirmwareWriteGuide />
        <div className="flash-wizard">
          <div className="flash-wizard-header">
            <strong>{sideLabel(flashSide)} 側を書き込み</strong>
            <span>{formatUf2Name(firmwareUf2Targets[flashSide])}</span>
          </div>
          <FlashWriteError message={flashError} />
          <div className="flash-side-toggle" role="group" aria-label="Flash side">
            {(["left", "right"] as FlashSide[]).map((side) => (
              <button
                type="button"
                key={side}
                className={flashSide === side ? "active" : ""}
                onClick={() => onFlashSideChange(side)}
              >
                {sideLabel(side)}
              </button>
            ))}
          </div>
          <button type="button" className="wide-action" onClick={onRefreshFlashTargets}>
            UF2 / Volume を更新
          </button>
          <button
            type="button"
            className="primary wide-action"
            disabled={
              !firmwareUf2Targets[flashSide] ||
              bootloaderVolumes.length === 0 ||
              (bootloaderVolumes.length > 1 && !selectedVolume)
            }
            onClick={() => onFlashWizardCopy(flashSide)}
          >
            {sideLabel(flashSide)} UF2 を bootloader にコピー
          </button>
          <small>
            {bootloaderVolumes.length > 0
              ? `検出中: ${bootloaderVolumes.map((volume) => volume.split("/").pop()).join(", ")}`
              : `${sideLabel(flashSide)} 側を bootloader に入れてから更新してください`}
          </small>
        </div>
        <details className="flash-advanced">
          <summary>手動で UF2 / Bootloader を選ぶ</summary>
          <label>
            UF2
            <select name="manualUf2File" value={selectedUf2} onChange={(event) => onSelectUf2(event.target.value)}>
              <option value="">未選択</option>
              {uf2Files.map((file) => (
                <option key={file} value={file}>
                  {file.split("/").pop()}
                </option>
              ))}
            </select>
          </label>
          <label>
            Bootloader
            <select name="manualBootloaderVolume" value={selectedVolume} onChange={(event) => onSelectVolume(event.target.value)}>
              <option value="">未選択</option>
              {bootloaderVolumes.map((volume) => (
                <option key={volume} value={volume}>
                  {volume.split("/").pop()}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="primary wide-action" onClick={onCopySelectedUf2}>
            UF2 を bootloader にコピー
          </button>
        </details>
      </section>
    </div>
  );
}

export function BuildCheckList({ check }: { check: FirmwareBuildCheck | null }) {
  if (!check) {
    return null;
  }

  return (
    <div className={`build-check-list ${check.ok ? "ok" : "error"}`} aria-label="Build prerequisite checks">
      {check.items.map((item) => (
        <div className="build-check-item" key={item.label}>
          {item.ok ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
          <span>{item.label}</span>
          <em>{item.detail}</em>
        </div>
      ))}
    </div>
  );
}

export function FirmwareWriteGuide() {
  return (
    <div className="flash-guide">
      <strong>左右の書き込み</strong>
      <p>
        左右それぞれを USB で bootloader に入れて、UF2 を Chrome から直接コピーします。片側が終わったら USB を反対側へ差し替えます。
      </p>
    </div>
  );
}

export function DiffWorkbench({ diffs }: { diffs: FileDiff[] }) {
  return (
    <section className="diff-panel">
      <div className="panel-heading compact">
        <h3>保存前 diff</h3>
        <span>{diffs.length === 0 ? "変更なし" : `${diffs.length} ファイル`}</span>
      </div>
      {diffs.length === 0 ? (
        <p className="diff-empty">変更はまだありません</p>
      ) : (
        <div className="diff-viewer">
          {diffs.map((diff) => {
            const added = diff.lines.filter((line) => line.startsWith("+")).length;
            const removed = diff.lines.filter((line) => line.startsWith("-")).length;
            return (
              <article className="diff-file" key={diff.filename}>
                <header className="diff-file-header">
                  <span>{diff.filename}</span>
                  <span className="diff-file-counts">
                    <span className="added">+{added}</span>
                    <span className="removed">−{removed}</span>
                  </span>
                </header>
                <ol className="diff-lines">
                  {diff.lines.map((line, index) => {
                    const kind = classifyDiffLine(line);
                    const sign = kind === "add" ? "+" : kind === "del" ? "−" : kind === "elide" ? "…" : " ";
                    const body = kind === "elide" ? "(中略)" : line.slice(1);
                    return (
                      <li key={`${diff.filename}-${index}`} className={kind}>
                        <span className="sign">{sign}</span>
                        <span className="content">{body}</span>
                      </li>
                    );
                  })}
                </ol>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function classifyDiffLine(line: string): "add" | "del" | "elide" | "ctx" {
  if (line === "...") return "elide";
  if (line.startsWith("+")) return "add";
  if (line.startsWith("-")) return "del";
  return "ctx";
}
