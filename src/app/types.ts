import { type StudioKeymap } from "../lib/directKeymap";
import { type FlashSide } from "../lib/firmwareReleaseFlow";
import { type KeymapCombo } from "../lib/keymapParser";
import { type StudioConnectionKind } from "../lib/zmkStudioWeb";

export type FirmwareBuildStart = {
  committed: boolean;
  commitOutput?: string;
  pushOutput?: string;
  buildOutput: string;
};

export type FirmwareBuildCheck = {
  ok: boolean;
  items: FirmwareBuildCheckItem[];
};

export type FirmwareBuildCheckItem = {
  label: string;
  ok: boolean;
  detail: string;
};

export type FirmwareUf2Targets = {
  left?: string;
  right?: string;
  unknown: string[];
  manifestPath?: string;
};

export type FirmwareFlashTargets = {
  uf2Files: string[];
  bootloaderVolumes: string[];
  leftUf2?: string;
  rightUf2?: string;
  unknownUf2: string[];
  manifestPath?: string;
};

export type StudioPort = {
  path: string;
  label: string;
  manufacturer?: string;
  product?: string;
  serialNumber?: string;
  portKind: string;
};

export type StudioBluetoothDevice = {
  deviceId: string;
  localName?: string;
  label: string;
};

export type DirectCombo = KeymapCombo & {
  index: number;
  requirePriorIdleMs: number;
  layerMask: number;
  slowRelease: boolean;
};

export type DirectComboSource = "none" | "device" | "firmware";

export type EditorMode = "firmware" | "direct";
export type FlashConfirmationKind = "write";
export type FlashConfirmationRequest = {
  id: number;
  side: FlashSide;
  kind: FlashConfirmationKind;
  uf2Name: string;
  volumeName?: string;
};
export type StudioConnectionState = "disconnected" | "connecting" | "connected" | "error";
export type DirectConnectionIssue = {
  summary: string;
  detail: string;
  actions: string[];
  rawMessage: string;
};
export type DirectKeyWriteFeedback = {
  kind: "idle" | "writing" | "success" | "error";
  message: string;
  binding?: string;
};
export type ToastKind = "info" | "writing" | "success" | "error";
export type ToastMessage = {
  id: number;
  kind: ToastKind;
  message: string;
};
export type ColorSchemePreference = "system" | "dark" | "light";
export type DirectKeyDraft = {
  layerIndex: number;
  keyIndex: number;
  from: string;
  to: string;
};
export type StudioConnectionSession = {
  kind: StudioConnectionKind;
  label: string;
  deviceName: string;
  serialNumber: string;
  lockState: string;
  keymap: StudioKeymap;
};
export type DesktopStudioConnection = {
  kind: StudioConnectionKind;
  transport: string;
  portPath?: string;
  keymap: StudioKeymap;
};

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
    showDirectoryPicker?: (options?: {
      mode?: "read" | "readwrite";
      startIn?: FileSystemDirectoryHandle | "desktop" | "documents" | "downloads" | "music" | "pictures" | "videos";
    }) => Promise<FileSystemDirectoryHandle>;
  }
}
