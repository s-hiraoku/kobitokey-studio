import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FolderOpen,
  Loader2,
  RefreshCw,
  UploadCloud,
} from "lucide-react";
import { browserFirmwareOperationLabel, sideLabel } from "../../app/firmwareHelpers";
import { type BrowserFirmwareOperation } from "../../hooks/useBrowserFirmwareRelease";
import {
  type FirmwareReleaseReadiness,
  type FirmwareReleaseStep,
  type FlashSide,
} from "../../lib/firmwareReleaseFlow";
import { formatGitHubRepositoryRef, type GitHubRepositoryRef } from "../../lib/githubFirmware";
import { type GitHubFirmwareArtifacts } from "../../lib/githubFirmwareClient";
import { FirmwareWriteGuide } from "./BuildWorkbench";

export function BrowserFirmwareReleaseWorkbench({
  artifacts,
  branch,
  buildStatus,
  busyOperation,
  canDownloadArtifacts,
  commitSha,
  commitUrl,
  flashError,
  flashSide,
  githubOAuthAvailable,
  onBack,
  onBranchChange,
  onCancelGithubConnection,
  onClearToken,
  onCommitBuild,
  onConnectGithub,
  onCopyUf2,
  onDiffReviewed,
  onDownloadArtifacts,
  onImportArtifactFolder,
  onLoadProject,
  onRedoReset,
  onRefreshRun,
  onRepoUrlChange,
  onTokenChange,
  onTriggerBuild,
  readiness,
  resetDone,
  repoRef,
  repoUrl,
  runId,
  runUrl,
  token,
  userCode,
  verificationUri,
}: {
  artifacts: GitHubFirmwareArtifacts | null;
  branch: string;
  buildStatus: string;
  busyOperation: BrowserFirmwareOperation;
  canDownloadArtifacts: boolean;
  commitSha: string | null;
  commitUrl: string;
  flashError: string;
  flashSide: FlashSide;
  githubOAuthAvailable: boolean;
  onBack: () => void;
  onBranchChange: (value: string) => void;
  onCancelGithubConnection: () => void;
  onClearToken: () => void;
  onCommitBuild: () => void;
  onConnectGithub: () => void;
  onCopyUf2: (side: FlashSide) => void;
  onDiffReviewed: () => void;
  onDownloadArtifacts: () => void;
  onImportArtifactFolder: () => void;
  onLoadProject: () => void;
  onRedoReset: (side: FlashSide) => void;
  onRefreshRun: () => void;
  onRepoUrlChange: (value: string) => void;
  onTokenChange: (value: string) => void;
  onTriggerBuild: () => void;
  readiness: FirmwareReleaseReadiness;
  resetDone: Record<FlashSide, boolean>;
  repoRef: GitHubRepositoryRef | null;
  repoUrl: string;
  runId: number | null;
  runUrl: string;
  token: string;
  userCode: string;
  verificationUri: string;
}) {
  const isBusy = busyOperation !== "idle";
  const busyLabel = browserFirmwareOperationLabel(busyOperation);
  const flashTargetArtifactLabel = artifacts ? firmwareArtifactProvenanceLabel(artifacts, flashSide) : "";
  const visibleBuildStatus = isBusy ? `${busyLabel}: ${buildStatus}` : buildStatus;
  const buildStatusTone = classifyBuildStatusTone(visibleBuildStatus, isBusy);
  const BuildStatusIcon = buildStatusTone === "busy" ? Loader2 : buildStatusTone === "error" ? AlertTriangle : buildStatusTone === "success" ? CheckCircle2 : Clock;
  // The button for the step the user is on gets the primary style, so the next click is obvious.
  const currentAction =
    readiness.step === "load-files"
      ? "load"
      : readiness.step === "review-diff"
        ? "diff"
        : readiness.step === "commit"
          ? "commit"
          : readiness.step === "build"
            ? "build"
            : readiness.step === "download-artifact"
              ? "artifact"
              : readiness.step === "connect-github"
                ? "connect"
                : "";
  const actionClass = (action: string) => (currentAction === action ? "primary" : undefined);

  return (
    <div className="workbench-grid build-workbench browser-release-workbench" aria-busy={isBusy}>
      <BrowserFirmwareFlowGuide readiness={readiness} />
      <section className="build-panel">
        <div className="build-panel-heading">
          <div>
            <p className="eyebrow">Build</p>
            <h2>GitHub Commit & Build</h2>
          </div>
        </div>
        <div className="browser-release-meta">
          <div className="release-next-action" aria-label="次の操作">
            <span>次の操作</span>
            <strong>{releaseNextActionTitle(readiness)}</strong>
            <small>{releaseNextActionDescription(readiness)}</small>
          </div>
          {commitSha ? (
            <a href={commitUrl || undefined} target="_blank" rel="noreferrer">
              commit {commitSha.slice(0, 7)}
            </a>
          ) : null}
          {runId ? (
            <a href={runUrl || undefined} target="_blank" rel="noreferrer">
              run {runId}
            </a>
          ) : null}
        </div>
        <p className={`build-status ${buildStatusTone}`} role="status" aria-live="polite" aria-atomic="true">
          <BuildStatusIcon size={14} className={buildStatusTone === "busy" ? "spin" : undefined} />
          <span>{visibleBuildStatus}</span>
        </p>
        <fieldset className="build-connection">
          <legend>GitHub 接続</legend>
          <label className="build-repo-field" htmlFor="browser-firmware-repository">
            <span>Firmware repository</span>
            <input
              id="browser-firmware-repository"
              name="browserFirmwareRepository"
              type="text"
              placeholder="juichi50iii/KobitoKey_QWERTY"
              value={repoUrl}
              onChange={(event) => onRepoUrlChange(event.target.value)}
              disabled={isBusy}
              spellCheck={false}
              autoComplete="off"
              aria-describedby="browser-firmware-repository-help"
            />
            <small id="browser-firmware-repository-help">
              {repoRef ? `対象: ${formatGitHubRepositoryRef(repoRef)}。このブラウザに保存します。` : "owner/repo または GitHub URL を入力"}
            </small>
          </label>
          <div className="build-field-row">
            <label className="build-repo-field" htmlFor="browser-firmware-branch">
              <span>Branch</span>
              <input
                id="browser-firmware-branch"
                name="browserFirmwareBranch"
                type="text"
                value={branch}
                onChange={(event) => onBranchChange(event.target.value)}
                disabled={isBusy}
                spellCheck={false}
                autoComplete="off"
                aria-describedby="browser-firmware-branch-help"
              />
              <small id="browser-firmware-branch-help">commit と workflow dispatch に使います。このブラウザに保存します。</small>
            </label>
            <label className="build-repo-field" htmlFor="browser-firmware-token">
              <span>GitHub token</span>
              <input
                id="browser-firmware-token"
                name="browserFirmwareToken"
                type="password"
                value={token}
                onChange={(event) => onTokenChange(event.target.value)}
                disabled={isBusy}
                autoComplete="new-password"
                placeholder="fine-grained token / OAuth token"
                aria-describedby="browser-firmware-token-help"
              />
              <small id="browser-firmware-token-help">
                token はメモリ上だけで使います。fine-grained token は Contents write と Actions write を付けます。
              </small>
            </label>
          </div>
          <div className="build-actions build-connection-actions">
            <button
              type="button"
              className={githubOAuthAvailable ? actionClass("connect") : undefined}
              onClick={onConnectGithub}
              disabled={isBusy || !githubOAuthAvailable}
              aria-describedby={!githubOAuthAvailable ? "browser-firmware-oauth-help" : undefined}
            >
              <UploadCloud size={16} />
              <span className="button-label">GitHub で接続</span>
            </button>
            {userCode ? (
              <button type="button" onClick={onCancelGithubConnection}>
                <span className="button-label">認証をキャンセル</span>
              </button>
            ) : null}
            {token.trim() ? (
              <button type="button" onClick={onClearToken} disabled={isBusy && !userCode}>
                <span className="button-label">token を消去</span>
              </button>
            ) : null}
          </div>
          {!githubOAuthAvailable ? (
            <p className="build-note oauth-config-note" id="browser-firmware-oauth-help">
              GitHub OAuth はこの公開 build では未設定です。GitHub token を入力して読み込み、または公開管理者が OAuth client id
              を設定して再デプロイしてください。
            </p>
          ) : null}
          {userCode ? (
            <p className="build-note">
              GitHub device code: <strong>{userCode}</strong>
              {verificationUri ? (
                <>
                  {" / "}
                  <a href={verificationUri} target="_blank" rel="noreferrer">
                    GitHub 認証を開く
                  </a>
                </>
              ) : null}
            </p>
          ) : null}
        </fieldset>
        <div className="build-actions build-step-actions">
          <button
            type="button"
            className={actionClass("load")}
            onClick={onLoadProject}
            disabled={isBusy || !token.trim() || !repoRef || !branch.trim()}
          >
            <Download size={16} />
            <span className="button-label">GitHub から読み込み</span>
          </button>
          <button type="button" className={actionClass("diff")} onClick={onDiffReviewed} disabled={isBusy || readiness.step !== "review-diff"}>
            <CheckCircle2 size={16} />
            <span className="button-label">Diff 確認済み</span>
          </button>
          <button type="button" className={actionClass("commit")} onClick={onCommitBuild} disabled={isBusy || !readiness.canCommit}>
            <UploadCloud size={16} />
            <span className="button-label">Commit & Build</span>
          </button>
          <button type="button" className={actionClass("build")} onClick={onTriggerBuild} disabled={isBusy || !readiness.canBuild}>
            <UploadCloud size={16} />
            <span className="button-label">Build 起動</span>
          </button>
          <button
            type="button"
            className={actionClass("artifact")}
            onClick={onDownloadArtifacts}
            disabled={isBusy || !canDownloadArtifacts}
          >
            <Download size={16} />
            <span className="button-label">Artifact 取得</span>
          </button>
        </div>
        <div className="build-actions build-secondary-actions">
          <button type="button" onClick={onRefreshRun} disabled={isBusy || !readiness.canBuild}>
            <RefreshCw size={14} />
            <span className="button-label">最新 run</span>
          </button>
          <button type="button" onClick={onImportArtifactFolder} disabled={isBusy}>
            <FolderOpen size={14} />
            <span className="button-label">Artifact フォルダから再開</span>
          </button>
        </div>
        <BrowserReleaseGateList readiness={readiness} />
      </section>
      <section className="flash-panel">
        <div>
          <p className="eyebrow">Flash</p>
          <h2>UF2 → Bootloader</h2>
        </div>
        <FirmwareWriteGuide />
        <FlashSequenceGuide artifacts={artifacts} readiness={readiness} resetDone={resetDone} />
        <div className="flash-wizard">
          <div className="flash-wizard-header">
            <strong>{sideLabel(flashSide)} 側を書き込み</strong>
            <span>
              {artifacts?.targets[flashSide] ?? "UF2 未検出"}
              {flashTargetArtifactLabel ? ` / ${flashTargetArtifactLabel}` : ""}
            </span>
          </div>
          <FlashWriteError message={flashError} />
          <FlashCompletionStatus activeSide={flashSide} readiness={readiness} />
          <div className="flash-side-toggle" role="group" aria-label="Flash side">
            {(["left", "right"] as FlashSide[]).map((side) => (
              <button
                type="button"
                key={side}
                className={flashSide === side ? "active" : ""}
                disabled={isBusy || (side === "left" ? !readiness.canFlashLeft : !readiness.canFlashRight)}
                onClick={() => onCopyUf2(side)}
              >
                <span className="button-label">
                  {resetDone[side] ? `${sideLabel(side)} firmware を直接コピー` : `${sideLabel(side)} reset を直接コピー`}
                </span>
              </button>
            ))}
          </div>
          {resetDone[flashSide] || (flashSide === "left" ? readiness.leftFlashed : readiness.rightFlashed) ? (
            <button
              type="button"
              className="flash-redo-reset"
              disabled={isBusy}
              onClick={() => onRedoReset(flashSide)}
            >
              {sideLabel(flashSide)} を reset からやり直す
            </button>
          ) : null}
          <div className="flash-folder-guidance" aria-label="Bootloader コピー先の見分け方">
            <strong>コピー先の見分け方</strong>
            <span>
              {sideLabel(flashSide)} 側を bootloader に入れると出る <code>INFO_UF2.TXT</code> 入りの USB ドライブを選びます。
              先に reset UF2、次に firmware UF2 を Chrome から直接コピーします。
            </span>
          </div>
          <details className="flash-settings-reset-note" open>
            <summary>reset UF2 を先に書き込みます</summary>
            <p>
              artifact 内の reset UF2 で Direct Mode / ZMK Studio の保存設定を消してから、同じ側の firmware UF2 を書き込みます。
              reset コピー後は 5 秒ほど待って設定の消去を終わらせてから、もう一度 bootloader に入れて同じボタンを押してください。
              書き込み後にキーボードが動かない場合は「reset からやり直す」で reset から書き直してください。
            </p>
          </details>
          <small>
            {artifacts
              ? `${firmwareArtifactSideSummary(artifacts, "left")} / ${firmwareArtifactResetSummary(artifacts)} / ${firmwareArtifactSideSummary(artifacts, "right")}${
                  artifacts.manifestPath
                    ? ` / manifest ${artifacts.manifestPath}${firmwareManifestArtifactLabel(artifacts) ? ` (${firmwareManifestArtifactLabel(artifacts)})` : ""}`
                    : ""
                }`
              : "成功した build の artifact を取得すると左右 UF2 を分類します"}
          </small>
        </div>
        <div className="artifact-folder-import">
          <div>
            <strong>Artifact フォルダからFlash</strong>
            <span>GitHub以外で取得したartifactや、以前ダウンロードしたartifactフォルダから左右UF2を読み込めます。</span>
          </div>
          <button type="button" onClick={onImportArtifactFolder} disabled={isBusy}>
            <FolderOpen size={14} />
            <span className="button-label">フォルダを選択</span>
          </button>
        </div>
      </section>
    </div>
  );
}

export function firmwareArtifactSideSummary(artifacts: GitHubFirmwareArtifacts, side: FlashSide): string {
  if (!artifacts.targets[side]) {
    return `${side} 未検出`;
  }
  const provenance = firmwareArtifactProvenanceLabel(artifacts, side);
  return `${side} OK${provenance ? ` (${provenance})` : ""}`;
}

export function firmwareArtifactResetSummary(artifacts: GitHubFirmwareArtifacts): string {
  if (!artifacts.targets.reset) {
    return "reset 未検出";
  }
  const file = artifacts.files.find((candidate) => candidate.name === artifacts.targets.reset);
  const provenance = formatGitHubArtifactProvenance(file?.artifactName, file?.artifactId);
  return `reset OK${provenance ? ` (${provenance})` : ""}`;
}

export function firmwareArtifactProvenanceLabel(artifacts: GitHubFirmwareArtifacts, side: FlashSide): string {
  const targetName = artifacts.targets[side];
  const file = targetName ? artifacts.files.find((candidate) => candidate.name === targetName) : undefined;
  return formatGitHubArtifactProvenance(file?.artifactName, file?.artifactId);
}

export function firmwareManifestArtifactLabel(artifacts: GitHubFirmwareArtifacts): string {
  return formatGitHubArtifactProvenance(artifacts.manifestArtifactName, artifacts.manifestArtifactId);
}

export function formatGitHubArtifactProvenance(artifactName?: string, artifactId?: number): string {
  if (artifactName && artifactId) return `artifact ${artifactName} #${artifactId}`;
  if (artifactName) return `artifact ${artifactName}`;
  if (artifactId) return `artifact #${artifactId}`;
  return "";
}

export type BuildStatusTone = "neutral" | "busy" | "success" | "warning" | "error";
export type ReleaseGateState = "done" | "current" | "pending";
export type ReleaseFlowStep = {
  detail: string;
  label: string;
  state: ReleaseGateState;
};

/* A static, stateless "where am I" stepper for the overall edit → save → build →
   flash flow. Reuses the release-flow-steps visual so the desktop Build & Flash
   screen and the browser release path share one numbered-step affordance. The
   `current` step is highlighted; everything before it is marked done. */
export function FirmwareFlowStepper({ current }: { current: "build" | "flash" }) {
  const steps: Array<{ label: string; detail: string }> = [
    { label: "編集", detail: "keymap / overlay を編集" },
    { label: "保存", detail: "Diff を確認して保存" },
    { label: "Build", detail: "GitHub Actions で UF2 を生成" },
    { label: "Flash", detail: "UF2 を bootloader にコピー" },
  ];
  const currentIndex = current === "build" ? 2 : 3;
  return (
    <section className="release-flow-guide firmware-flow-stepper" aria-label="Build & Flash までの流れ">
      <div className="release-flow-heading">
        <h2>編集から Flash までの順番</h2>
      </div>
      <ol className="release-flow-steps">
        {steps.map((step, index) => {
          const state: ReleaseGateState = index < currentIndex ? "done" : index === currentIndex ? "current" : "pending";
          return (
            <li className={state} key={step.label} aria-current={state === "current" ? "step" : undefined} title={step.detail}>
              <span className="release-flow-index">{state === "done" ? <CheckCircle2 size={14} /> : index + 1}</span>
              <strong>{step.label}</strong>
            </li>
          );
        })}
      </ol>
      <p className="release-flow-current">{steps[currentIndex]?.detail}</p>
    </section>
  );
}

export function BrowserFirmwareFlowGuide({ readiness }: { readiness: FirmwareReleaseReadiness }) {
  const steps = releaseFlowSteps(readiness);
  const currentStep = steps.find((step) => step.state === "current");

  return (
    <section className="release-flow-guide" aria-label="Flash までの流れ">
      <div className="release-flow-heading">
        <h2>Flash までの順番</h2>
        <p>{releaseFlowSummary(readiness)}</p>
      </div>
      <ol className="release-flow-steps">
        {steps.map((step, index) => {
          const Icon = step.state === "done" ? CheckCircle2 : null;
          return (
            <li
              className={step.state}
              key={step.label}
              aria-current={step.state === "current" ? "step" : undefined}
              title={step.detail}
            >
              <span className="release-flow-index">{Icon ? <Icon size={14} /> : index + 1}</span>
              <strong>{step.label}</strong>
            </li>
          );
        })}
      </ol>
      {currentStep ? <p className="release-flow-current">{currentStep.detail}</p> : null}
    </section>
  );
}

export function FlashSequenceGuide({
  artifacts,
  readiness,
  resetDone,
}: {
  artifacts: GitHubFirmwareArtifacts | null;
  readiness: FirmwareReleaseReadiness;
  resetDone: Record<FlashSide, boolean>;
}) {
  const leftState = readiness.leftFlashed || readiness.complete ? "done" : readiness.canFlashLeft ? "current" : "pending";
  const rightState = readiness.rightFlashed || readiness.complete ? "done" : readiness.canFlashRight ? "current" : "pending";
  const artifactReady = Boolean(artifacts?.targets.left && artifacts.targets.reset && artifacts.targets.right);

  return (
    <div className="flash-sequence-guide" aria-label="左右の書き込み順">
      <div className="flash-sequence-intro">
        <strong>{artifactReady ? "reset / firmware UF2 は取得済みです" : "まず左の手順で Artifact 取得まで進めます"}</strong>
        <span>
          各側で reset UF2 を先に直接コピーし、もう一度 bootloader に入れて firmware UF2 を直接コピーします。
        </span>
      </div>
      <ol>
        <FlashSequenceItem
          detail={
            resetDone.left
              ? "Left reset は完了です。左側をもう一度 bootloader にして firmware UF2 を直接コピーします。"
              : "左側を USB bootloader にして、reset UF2 を直接コピーします。"
          }
          label="Left reset → firmware"
          state={leftState}
        />
        <FlashSequenceItem
          detail={
            resetDone.right
              ? "Right reset は完了です。右側をもう一度 bootloader にして firmware UF2 を直接コピーします。"
              : "右側を USB bootloader にして、reset UF2 を直接コピーします。"
          }
          label="Right reset → firmware"
          state={rightState}
        />
      </ol>
    </div>
  );
}

export function FlashCompletionStatus({
  activeSide,
  readiness,
}: {
  activeSide: FlashSide;
  readiness: FirmwareReleaseReadiness;
}) {
  const leftDone = readiness.leftFlashed || readiness.complete;
  const rightDone = readiness.rightFlashed || readiness.complete;
  const leftState = leftDone ? "done" : readiness.canFlashLeft ? "current" : "pending";
  const rightState = rightDone ? "done" : readiness.canFlashRight ? "current" : "pending";
  const nextInstruction = flashNextInstruction(readiness, activeSide);

  return (
    <div className="flash-completion-status" aria-label="Flash completion status">
      <div className="flash-completion-row" role="list">
        <FlashCompletionPill label="Left" state={leftState} />
        <FlashCompletionPill label="Right" state={rightState} />
      </div>
      <p>{nextInstruction}</p>
    </div>
  );
}

export function FlashWriteError({ message }: { message: string }) {
  if (!message) {
    return null;
  }

  return (
    <div className="flash-write-error" role="alert" aria-live="assertive">
      <AlertTriangle size={15} />
      <div>
        <strong>書き込みエラー</strong>
        <span>{message}</span>
      </div>
    </div>
  );
}

export function FlashCompletionPill({ label, state }: { label: string; state: ReleaseGateState }) {
  const Icon = state === "done" ? CheckCircle2 : state === "current" ? AlertTriangle : Clock;
  const text = state === "done" ? "完了" : state === "current" ? "書き込み待ち" : "待機";
  return (
    <span className={`flash-completion-pill ${state}`} role="listitem">
      <Icon size={13} />
      <strong>{label}</strong>
      <small>{text}</small>
    </span>
  );
}

export function flashNextInstruction(readiness: FirmwareReleaseReadiness, activeSide: FlashSide) {
  if (readiness.complete) {
    return "左右の書き込みが完了しています。";
  }
  if (readiness.leftFlashed && readiness.canFlashRight) {
    return "Left は完了です。USB を右側へ差し替え、右側を bootloader にして reset UF2 から直接コピーします。";
  }
  if (readiness.rightFlashed && readiness.canFlashLeft) {
    return "Right は完了です。USB を左側へ差し替え、左側を bootloader にして reset UF2 から直接コピーします。";
  }
  if (readiness.canFlashLeft && readiness.canFlashRight) {
    return `${sideLabel(activeSide)} 側を bootloader にして、reset UF2 から直接コピーします。左右どちらからでも書き込めます。`;
  }
  if (readiness.canFlashLeft) {
    return `${sideLabel(activeSide)} 側を bootloader にして、reset UF2 から直接コピーします。`;
  }
  return "Artifact 取得が完了すると、Left から順番に書き込めます。";
}

export function FlashSequenceItem({ detail, label, state }: { detail: string; label: string; state: ReleaseGateState }) {
  const Icon = state === "done" ? CheckCircle2 : state === "current" ? AlertTriangle : Clock;
  return (
    <li className={state}>
      <Icon size={14} />
      <div>
        <strong>{label}</strong>
        <span>{detail}</span>
      </div>
    </li>
  );
}

export function releaseFlowSteps(readiness: FirmwareReleaseReadiness): ReleaseFlowStep[] {
  const flashLeftState = readiness.leftFlashed || readiness.complete ? "done" : readiness.canFlashLeft ? "current" : "pending";
  const flashRightState = readiness.rightFlashed || readiness.complete ? "done" : readiness.canFlashRight ? "current" : "pending";

  return [
    {
      label: "GitHub 接続と読み込み",
      detail: "token / repository / branch を確認し、GitHub から firmware files を読み込みます。",
      state: releaseFlowGroupState(readiness, ["connect-github", "select-repository", "load-files"], "load-files"),
    },
    {
      label: "編集と Diff 確認",
      detail: "キー、Combo、Trackball を編集し、Diff 確認済みを押します。",
      state: releaseFlowGroupState(readiness, ["edit", "review-diff"], "review-diff", readiness.canCommit || readiness.canBuild),
    },
    {
      label: "Commit & Build",
      detail: "変更を commit して GitHub Actions build を起動します。",
      state: releaseFlowGroupState(
        readiness,
        ["commit", "build"],
        "build",
        readiness.canDownloadArtifact || readiness.canFlashLeft || readiness.canFlashRight || readiness.complete,
      ),
    },
    {
      label: "Artifact 取得",
      detail: "成功した build から left / right UF2 を取得します。",
      state: releaseFlowGroupState(readiness, ["download-artifact"], "download-artifact", readiness.canFlashLeft || readiness.canFlashRight || readiness.complete),
    },
    {
      label: "Left reset → firmware",
      detail: "左側を bootloader にして reset UF2、再度 bootloader にして Left firmware UF2 を直接コピーします。",
      state: flashLeftState,
    },
    {
      label: "Right reset → firmware",
      detail: "右側へ USB を差し替え、reset UF2、再度 bootloader、Right firmware UF2 の順で直接コピーします。",
      state: flashRightState,
    },
  ];
}

export function releaseFlowGroupState(
  readiness: FirmwareReleaseReadiness,
  currentSteps: FirmwareReleaseStep[],
  lastStep: FirmwareReleaseStep,
  doneOverride = false,
): ReleaseGateState {
  if (doneOverride || releaseStepIndex(readiness.step) > releaseStepIndex(lastStep)) return "done";
  if (currentSteps.includes(readiness.step)) return "current";
  return "pending";
}

export function releaseFlowSummary(readiness: FirmwareReleaseReadiness): string {
  if (readiness.complete) return "左右の書き込みが完了しています。";
  if (readiness.leftFlashed && readiness.canFlashRight) return "Left は完了済みです。右側で reset UF2 から直接コピーします。";
  if (readiness.rightFlashed && readiness.canFlashLeft) return "Right は完了済みです。左側で reset UF2 から直接コピーします。";
  if (readiness.canFlashLeft && readiness.canFlashRight) return "Artifact 取得済みです。左右どちらからでも reset UF2 から直接コピーできます。";
  if (readiness.canFlashLeft) return "Artifact 取得済みです。左側の reset UF2 から直接コピーします。";
  return "左から順に進めると、最後に左右 UF2 の書き込みまで到達できます。";
}

export function classifyBuildStatusTone(message: string, isBusy: boolean): BuildStatusTone {
  const normalized = message.toLowerCase();
  if (isBusy || /しています|中$|待っています/.test(message)) return "busy";
  if (/失敗|エラー|拒否|invalid|not found/.test(normalized)) return "error";
  if (/完了|読み込みました|取得しました|コピーしました|起動しました|記録しました|保存しました|戻しました|消去しました|接続が完了|ok/.test(normalized)) {
    return "success";
  }
  if (/未設定|未確認|未入力|未検出|キャンセル|条件|止めました|まだ|ありません|入力してください|確認してから|設定してください|作成後/.test(message)) {
    return "warning";
  }
  return "neutral";
}

export function releaseStepIndex(step: FirmwareReleaseStep): number {
  return [
    "connect-github",
    "select-repository",
    "load-files",
    "edit",
    "review-diff",
    "commit",
    "build",
    "download-artifact",
    "flash-left",
    "flash-right",
    "done",
  ].indexOf(step);
}

export function releaseGateState(readiness: FirmwareReleaseReadiness, step: FirmwareReleaseStep, done: boolean): ReleaseGateState {
  if (done) return "done";
  return readiness.step === step ? "current" : "pending";
}

export function releaseGateMessage(state: ReleaseGateState, readiness: FirmwareReleaseReadiness): string {
  if (state === "done") return "OK";
  if (state === "current") return readiness.blockers[0] ?? readiness.nextAction;
  return "待機中";
}

export function releaseNextActionTitle(readiness: FirmwareReleaseReadiness): string {
  if (readiness.step === "edit") return "キー / Combo / Trackball を編集";
  return readiness.nextAction;
}

export function releaseNextActionDescription(readiness: FirmwareReleaseReadiness): string {
  switch (readiness.step) {
    case "connect-github":
      return "GitHub token または OAuth で firmware repository に接続します。";
    case "select-repository":
      return "対象 repository と branch を確認します。";
    case "load-files":
      return "GitHub から keymap / overlay を読み込みます。";
    case "edit":
      return "変更がまだありません。編集後に Diff 確認、Commit & Build へ進めます。";
    case "review-diff":
      return "Diff で変更内容を確認してから commit します。";
    case "commit":
      return "確認済みの変更を firmware repository に commit します。";
    case "build":
      return "GitHub Actions の build run を起動または確認します。";
    case "download-artifact":
      return "成功した build artifact から left / reset / right UF2 を取得します。";
    case "flash-left":
      return "左側を bootloader にして reset UF2、次に left firmware UF2 を直接コピーします。";
    case "flash-right":
      return "右側を bootloader にして reset UF2、次に right firmware UF2 を直接コピーします。";
    case "done":
      return "左右の UF2 書き込みが完了しています。";
  }
}

export function BrowserReleaseGateList({ readiness }: { readiness: FirmwareReleaseReadiness }) {
  const currentIndex = releaseStepIndex(readiness.step);
  const gates = [
    { label: "GitHub", step: "connect-github", done: currentIndex > releaseStepIndex("connect-github") },
    { label: "Repository", step: "select-repository", done: currentIndex > releaseStepIndex("select-repository") },
    { label: "Files", step: "load-files", done: currentIndex > releaseStepIndex("load-files") },
    { label: "Diff", step: "review-diff", done: readiness.canCommit || readiness.canBuild || currentIndex > releaseStepIndex("review-diff") },
    { label: "Build", step: "build", done: readiness.canDownloadArtifact || readiness.canFlashLeft || readiness.canFlashRight || readiness.complete },
    { label: "Left", step: "flash-left", done: readiness.leftFlashed || readiness.complete },
    { label: "Right", step: "flash-right", done: readiness.rightFlashed || readiness.complete },
  ] satisfies Array<{ label: string; step: FirmwareReleaseStep; done: boolean }>;

  return (
    <div className="build-check-list" aria-label="Browser firmware release checks">
      {gates.map((gate) => {
        const state = releaseGateState(readiness, gate.step, gate.done);
        const Icon = state === "done" ? CheckCircle2 : state === "current" ? AlertTriangle : Clock;
        return (
        <div className={`build-check-item ${state}`} key={gate.label}>
          <Icon size={13} />
          <span>{gate.label}</span>
          <em>{releaseGateMessage(state, readiness)}</em>
        </div>
      );
      })}
    </div>
  );
}
