import React from "react";
import { githubOAuthClientId } from "../app/firmwareHelpers";
import { formatError } from "../app/helpers";
import {
  hasGitHubOAuthScope,
  pollGitHubDeviceToken,
  requestGitHubDeviceCode,
} from "../lib/githubDeviceFlow";
import type { BrowserFirmwareOperation } from "./useBrowserFirmwareRelease";

type GitHubDeviceFlowOptions = {
  beginBrowserFirmwareOperation: (operation: BrowserFirmwareOperation) => boolean;
  endBrowserFirmwareOperation: (operation: BrowserFirmwareOperation) => void;
  setBuildStatus: (message: string) => void;
  setBrowserGithubToken: (token: string) => void;
  setBrowserGithubUserCode: (code: string) => void;
  setBrowserGithubVerificationUri: (uri: string) => void;
};

/**
 * GitHub OAuth device flow for the browser Build & Flash screen: owns the
 * in-flight AbortController so a newer connect, a cancel or a token clear
 * stops an older poll, and reports progress through the caller's status line.
 */
export function useGitHubDeviceFlow({
  beginBrowserFirmwareOperation,
  endBrowserFirmwareOperation,
  setBuildStatus,
  setBrowserGithubToken,
  setBrowserGithubUserCode,
  setBrowserGithubVerificationUri,
}: GitHubDeviceFlowOptions) {
  const githubDeviceFlowAbortRef = React.useRef<AbortController | null>(null);

  async function connectBrowserGithub() {
    if (!beginBrowserFirmwareOperation("oauth")) return;
    const clientId = githubOAuthClientId();
    if (!clientId) {
      setBuildStatus("GitHub OAuth client id が未設定です。VITE_GITHUB_OAUTH_CLIENT_ID を設定するか token を入力してください");
      endBrowserFirmwareOperation("oauth");
      return;
    }

    const previousController = githubDeviceFlowAbortRef.current;
    githubDeviceFlowAbortRef.current = null;
    previousController?.abort();
    setBrowserGithubUserCode("");
    setBrowserGithubVerificationUri("");
    const abortController = new AbortController();
    githubDeviceFlowAbortRef.current = abortController;

    try {
      const device = await requestGitHubDeviceCode({
        clientId,
        scope: "repo",
      });
      if (githubDeviceFlowAbortRef.current !== abortController) {
        return;
      }
      const verificationUri = device.verificationUriComplete ?? device.verificationUri;
      setBrowserGithubUserCode(device.userCode);
      setBrowserGithubVerificationUri(verificationUri);
      window.open(verificationUri, "_blank", "noopener,noreferrer");
      setBuildStatus(`GitHub の device 認証で ${device.userCode} を入力してください。開かない場合は画面上のリンクから認証を開けます`);
      const token = await pollGitHubDeviceToken({
        clientId,
        deviceCode: device.deviceCode,
        expiresIn: device.expiresIn,
        interval: device.interval,
        signal: abortController.signal,
      });
      if (githubDeviceFlowAbortRef.current !== abortController) {
        return;
      }
      if (!hasGitHubOAuthScope(token.scope, "repo")) {
        throw new Error("GitHub OAuth token に repo scope がありません。repository の読み書きと Actions 実行を許可して接続し直してください");
      }
      setBrowserGithubToken(token.accessToken);
      setBrowserGithubUserCode("");
      setBrowserGithubVerificationUri("");
      setBuildStatus(`GitHub 接続が完了しました: ${token.scope || "scope 未確認"}`);
    } catch (error) {
      if (githubDeviceFlowAbortRef.current !== abortController) {
        return;
      }
      if (abortController.signal.aborted) {
        setBuildStatus("GitHub 接続をキャンセルしました");
      } else {
        setBrowserGithubUserCode("");
        setBrowserGithubVerificationUri("");
        setBuildStatus(`GitHub 接続失敗: ${formatError(error)}`);
      }
    } finally {
      if (githubDeviceFlowAbortRef.current === abortController) {
        githubDeviceFlowAbortRef.current = null;
      }
      endBrowserFirmwareOperation("oauth");
    }
  }

  function cancelBrowserGithubConnection() {
    githubDeviceFlowAbortRef.current?.abort();
    githubDeviceFlowAbortRef.current = null;
    endBrowserFirmwareOperation("oauth");
    setBrowserGithubUserCode("");
    setBrowserGithubVerificationUri("");
  }

  function clearBrowserGithubToken() {
    githubDeviceFlowAbortRef.current?.abort();
    githubDeviceFlowAbortRef.current = null;
    setBrowserGithubToken("");
    setBrowserGithubUserCode("");
    setBrowserGithubVerificationUri("");
    setBuildStatus("GitHub token をメモリから消去しました");
  }

  return { connectBrowserGithub, cancelBrowserGithubConnection, clearBrowserGithubToken };
}
