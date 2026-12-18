import { type BindingKind } from "../lib/bindingForm";
import { type KeyDirection } from "../lib/kobitokeyPhysicalLayout";
import type { ProjectFiles } from "../lib/projectFiles";
import { type TrackballSettings, updateBlockNumberSetting } from "../lib/trackballParser";
import { type DirectTrackballSettings, type StudioConnectionKind } from "../lib/zmkStudioWeb";
import { type DirectConnectionIssue } from "./types";

export type ComboFormValue = {
  binding: string;
  keyPositions: string;
  timeoutMs: number;
};

export type TrackballSettingKey = keyof Pick<
  TrackballSettings,
  | "leftCpi"
  | "rightCpi"
  | "pointerMinFactor"
  | "pointerMaxFactor"
  | "pointerSpeedThreshold"
  | "pointerAccelerationExponent"
  | "rightPointerMinFactor"
  | "rightPointerMaxFactor"
  | "rightPointerSpeedThreshold"
  | "rightPointerAccelerationExponent"
  | "gestureThreshold"
  | "tabThreshold"
  | "desktopThreshold"
>;
export type EditableTrackballSettings = Pick<TrackballSettings, TrackballSettingKey>;

export function updateOptionalBlockNumberSetting(
  source: string,
  blockName: string,
  propertyName: string,
  value: number | undefined,
): string {
  return typeof value === "number" ? updateBlockNumberSetting(source, blockName, propertyName, value) : source;
}

export function defaultDirectTrackballSettings(): DirectTrackballSettings {
  return {
    cpi: 800,
    cursorNumerator: 1,
    cursorDenominator: 1,
    scrollNumerator: 1,
    scrollDenominator: 1,
  };
}

export function scaleToNumber(numerator: number, denominator: number): number {
  return denominator > 0 ? numerator / denominator : 1;
}

export function numberToScale(value: number): { numerator: number; denominator: number } {
  const denominator = 100;
  const numerator = Math.max(1, Math.round(value * denominator));
  const divisor = gcd(numerator, denominator);
  return {
    numerator: numerator / divisor,
    denominator: denominator / divisor,
  };
}

export function gcd(a: number, b: number): number {
  let left = Math.abs(a);
  let right = Math.abs(b);
  while (right > 0) {
    const next = left % right;
    left = right;
    right = next;
  }
  return left || 1;
}

export const ARROW_KEY_DIRECTIONS: Record<string, KeyDirection | undefined> = {
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
};

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

export function isKeyboardNavigationTarget(target: EventTarget | null): boolean {
  return (
    target === document.body ||
    (target instanceof HTMLElement && Boolean(target.closest(".keyboard-viewport")))
  );
}

export function focusPhysicalKey(index: number, previousTarget: EventTarget | null) {
  if (!(previousTarget instanceof HTMLElement) || !previousTarget.classList.contains("physical-key")) {
    return;
  }
  document.querySelector<HTMLButtonElement>(`.physical-key[data-key-index="${index}"]`)?.focus();
}

export function sameFirmwareFiles(left: ProjectFiles | null, right: ProjectFiles | null): boolean {
  if (!left || !right) {
    return left === right;
  }
  return (
    left.keymap === right.keymap &&
    left.leftOverlay === right.leftOverlay &&
    left.rightOverlay === right.rightOverlay
  );
}

export function formatError(error: unknown): string {
  if (typeof error === "object" && error && "message" in error) {
    const message = String((error as { message: unknown }).message);
    if ("name" in error) {
      const name = String((error as { name: unknown }).name);
      return name && name !== "Error" ? `${name}: ${message}` : message;
    }
    return message;
  }
  return String(error);
}

export function formatDirectConnectionIssue({
  error,
  kind,
  prefix,
  runtime,
}: {
  error: unknown;
  kind: StudioConnectionKind;
  prefix: string;
  runtime: "desktop" | "web";
}): DirectConnectionIssue {
  const errorMessage = formatError(error);
  const rawMessage = `${prefix}: ${errorMessage}`;
  const normalized = rawMessage.toLowerCase();

  if (kind === "usb" && isUsbPortOpenFailure(normalized)) {
    return {
      summary: "USB port を開けませんでした",
      detail: "別のタブ、Chrome の前回接続、または他のアプリが KobitoKey を使用中の可能性があります。",
      actions: [
        "他の KobitoKey Studio タブを閉じる",
        "接続済み画面があれば「切断」を押す",
        "USB を抜き差しする",
        "まだ失敗する場合は Chrome を完全終了して再起動する",
      ],
      rawMessage,
    };
  }

  if (kind === "usb" && isNoUsbDeviceFailure(normalized)) {
    return {
      summary: "USB device が見つかりません",
      detail: "KobitoKey が data 通信できる USB 接続として見えていません。",
      actions: [
        "USB data cable で接続しているか確認する",
        "KobitoKey に ZMK Studio 対応 firmware が入っているか確認する",
        runtime === "desktop" ? "device 検出を押して USB デバイス一覧を更新する" : "Chrome / Edge で localhost または HTTPS から開き直す",
      ],
      rawMessage,
    };
  }

  if (isStudioUnlockFailure(normalized)) {
    return {
      summary: "ZMK Studio がロックされています",
      detail: "USB 接続は開けていますが、キーボード側が Studio 設定の読み取りを許可していません。",
      actions: [
        "KobitoKey の Studio Unlock キーを押す",
        "Unlock 後にもう一度 USB で接続する",
        "Studio Unlock key がない firmware の場合は Firmware Mode で配置して build / flash する",
      ],
      rawMessage,
    };
  }

  if (kind === "usb" && normalized.includes("failed to read studio keymap")) {
    return {
      summary: "ZMK Studio keymap を読み込めません",
      detail: "USB 接続は開けていますが、キーボードから keymap を取得できませんでした。",
      actions: [
        "KobitoKey に ZMK Studio 対応 firmware が入っているか確認する",
        "Studio Unlock キーを押してから再接続する",
        "USB を抜き差ししてもう一度接続する",
      ],
      rawMessage,
    };
  }

  if (kind === "usb" && normalized.includes("web serial is not available")) {
    return {
      summary: "Web Serial が使えません",
      detail: "ブラウザまたはページの開き方が Web Serial API の条件を満たしていません。",
      actions: [
        "PC の Chrome または Edge で開く",
        "localhost、127.0.0.1、または HTTPS から開く",
        "ブラウザのサイト設定で serial port permission を許可する",
      ],
      rawMessage,
    };
  }

  if (kind === "bluetooth") {
    return {
      summary: "Bluetooth 接続に失敗しました",
      detail: "Bluetooth Direct は実験的対応です。ZMK Studio 用 device が見えない場合は USB を使ってください。",
      actions: [
        "通常のキーボード接続ではなく ZMK Studio 用 device を選ぶ",
        "KobitoKey を Bluetooth 接続待ち状態にする",
        "安定して設定する場合は USB Direct を使う",
      ],
      rawMessage,
    };
  }

  return {
    summary: `${kind.toUpperCase()} 接続に失敗しました`,
    detail: "接続処理が途中で失敗しました。下の詳細を確認して、接続条件を見直してください。",
    actions: [
      "USB data cable と接続先 device を確認する",
      "ZMK Studio 対応 firmware が入っているか確認する",
      "一度切断してから再接続する",
    ],
    rawMessage,
  };
}

export function formatDirectConnectionStatus(issue: DirectConnectionIssue): string {
  return `${issue.summary}: ${issue.detail}`;
}

export function isUsbPortOpenFailure(message: string): boolean {
  return (
    message.includes("failed to open the serial port") ||
    message.includes("in use by another process") ||
    message.includes("resource busy") ||
    message.includes("permission denied") ||
    message.includes("access denied") ||
    message.includes("device or resource busy") ||
    message.includes("cannot open") ||
    message.includes("could not open")
  );
}

export function isNoUsbDeviceFailure(message: string): boolean {
  return (
    message.includes("studio device が見つかりません") ||
    message.includes("usb direct mode requires a serial port path") ||
    message.includes("usb trackball direct requires a serial port path") ||
    message.includes("missing_port") ||
    message.includes("no port selected") ||
    message.includes("notfounderror")
  );
}

export function isStudioUnlockFailure(message: string): boolean {
  return (
    message.includes("studio unlock") ||
    message.includes("did not allow reading behaviors") ||
    message.includes("getbehaviordetails")
  );
}

export const BINDING_KIND_OPTIONS: Array<{ value: BindingKind; label: string }> = [
  { value: "key", label: "通常キー" },
  { value: "layer-tap", label: "Tap/Hold Layer" },
  { value: "mod-tap", label: "Tap/Hold Mod" },
  { value: "momentary", label: "Layer 押下中" },
  { value: "to-layer", label: "Layer 移動" },
  { value: "mouse", label: "Mouse" },
  { value: "bluetooth", label: "Bluetooth" },
  { value: "raw", label: "ZMK 直接入力" },
];
