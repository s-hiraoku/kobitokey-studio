import { type WorkbenchTabId } from "../components/firmware/Workbench";
import { type EditorMode } from "./types";

export function downloadText(filename: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  revokeObjectUrlLater(url);
}

// Revoking synchronously after click() can cancel the download in Firefox and
// Safari before the browser has started reading the blob.
export function revokeObjectUrlLater(url: string) {
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && Boolean(window.__TAURI_INTERNALS__);
}

export function initialEditorMode(): EditorMode {
  if (typeof window === "undefined") {
    return "direct";
  }
  return new URLSearchParams(window.location.search).get("mode") === "firmware" ? "firmware" : "direct";
}

export function initialWorkbenchTab(): WorkbenchTabId {
  if (typeof window === "undefined") {
    return "combos";
  }
  const tab = new URLSearchParams(window.location.search).get("tab");
  return tab === "trackball" || tab === "build" || tab === "diff" ? tab : "combos";
}

export function getWebRuntimeDiagnostics(isDesktopRuntime: boolean): {
  bluetooth: boolean;
  secure: boolean;
  serial: boolean;
  url: string;
} {
  if (typeof window === "undefined" || typeof navigator === "undefined" || isDesktopRuntime) {
    return { bluetooth: false, secure: false, serial: false, url: "" };
  }

  return {
    bluetooth: "bluetooth" in navigator,
    secure: window.isSecureContext,
    serial: "serial" in navigator,
    url: window.location.href,
  };
}

export async function ensureWritablePermission(handle: FileSystemDirectoryHandle): Promise<void> {
  const h = handle as unknown as {
    queryPermission?: (opts: { mode: "read" | "readwrite" }) => Promise<PermissionState>;
    requestPermission?: (opts: { mode: "read" | "readwrite" }) => Promise<PermissionState>;
  };
  if (typeof h.queryPermission === "function") {
    const state = await h.queryPermission({ mode: "readwrite" });
    if (state === "granted") return;
  }
  if (typeof h.requestPermission === "function") {
    const next = await h.requestPermission({ mode: "readwrite" });
    if (next === "granted") return;
  }
  throw new Error("フォルダへの書き込み権限がありません");
}
