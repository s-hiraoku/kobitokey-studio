import { type BrowserFirmwareOperation } from "../hooks/useBrowserFirmwareRelease";
import { type FirmwareBuildStatus, type FlashSide } from "../lib/firmwareReleaseFlow";
import { type FirmwareFlashTargets, type FirmwareUf2Targets } from "./types";

export function validateProjectRoot(projectRoot: string): string | undefined {
  if (!projectRoot.trim()) {
    return "KobitoKey_QWERTY のパスを入力してください";
  }
  if (!projectRoot.includes("KobitoKey_QWERTY")) {
    return "KobitoKey_QWERTY リポジトリのパスを指定してください";
  }
  return undefined;
}

export function formatFirmwareRepoLabel(repoUrl: string): string {
  const value = repoUrl
    .trim()
    .replace(/\/$/, "")
    .replace(/\.git$/, "")
    .replace(/^https?:\/\/github\.com\//, "")
    .replace(/^git@github\.com:/, "");
  return value || "ローカル git repository";
}

export function classifyFirmwareUf2Targets(files: string[]): FirmwareUf2Targets {
  const targets: FirmwareUf2Targets = { unknown: [] };

  for (const file of files) {
    const name = (file.split("/").pop() ?? file).toLowerCase();
    if (isLeftUf2Name(name) && !targets.left) {
      targets.left = file;
    } else if (isRightUf2Name(name) && !targets.right) {
      targets.right = file;
    } else {
      targets.unknown.push(file);
    }
  }

  return targets;
}

export function firmwareTargetsFromResolved(targets: FirmwareFlashTargets): FirmwareUf2Targets {
  return {
    left: targets.leftUf2,
    right: targets.rightUf2,
    unknown: targets.unknownUf2,
    manifestPath: targets.manifestPath,
  };
}

export function isLeftUf2Name(name: string): boolean {
  return /(^|[_\-.])left([_\-.]|$)/.test(name) || /(^|[_\-.])l([_\-.]|$)/.test(name);
}

export function isRightUf2Name(name: string): boolean {
  return /(^|[_\-.])right([_\-.]|$)/.test(name) || /(^|[_\-.])r([_\-.]|$)/.test(name);
}

export function sideLabel(side: FlashSide): string {
  return side === "left" ? "Left" : "Right";
}

export function browserFirmwareOperationLabel(operation: BrowserFirmwareOperation): string {
  switch (operation) {
    case "oauth":
      return "GitHub 接続";
    case "load":
      return "GitHub 読み込み";
    case "commit-build":
      return "Commit & Build";
    case "build":
      return "Build 起動";
    case "refresh-run":
      return "最新 run 確認";
    case "download-artifact":
      return "Artifact 取得";
    case "import-artifact":
      return "Artifact フォルダ読み込み";
    case "flash":
      return "UF2 書き込み";
    case "idle":
      return "待機";
  }
}

export function formatUf2Name(path: string | undefined): string {
  return path?.split("/").pop() ?? "UF2 未検出";
}

export function formatRunStatus(output: string): string {
  try {
    const runs = JSON.parse(output) as Array<{
      conclusion?: string;
      createdAt?: string;
      headBranch?: string;
      status?: string;
      url?: string;
    }>;
    const run = runs[0];
    if (!run) {
      return "GitHub Actions run が見つかりません";
    }
    return `${run.status ?? "unknown"} / ${run.conclusion ?? "pending"} / ${run.headBranch ?? "-"} / ${run.createdAt ?? ""}`;
  } catch {
    return output || "GitHub Actions run が見つかりません";
  }
}

export function mapGitHubRunStatus(status: string, conclusion: string | null): FirmwareBuildStatus {
  if (status === "queued") return "queued";
  if (status === "in_progress" || status === "waiting" || status === "requested") return "in_progress";
  if (status !== "completed") return "unknown";
  if (conclusion === "success") return "success";
  if (conclusion === "cancelled" || conclusion === "skipped") return "cancelled";
  return "failure";
}

export function githubOAuthClientId(): string {
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  return env?.VITE_GITHUB_OAUTH_CLIENT_ID?.trim() ?? "";
}
