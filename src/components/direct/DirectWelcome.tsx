import { Bluetooth, RefreshCw, Usb } from "lucide-react";
import React from "react";
import { getWebRuntimeDiagnostics } from "../../app/runtime";
import {
  type DirectConnectionIssue,
  type StudioBluetoothDevice,
  type StudioConnectionState,
  type StudioPort,
} from "../../app/types";
import { type StudioConnectionKind } from "../../lib/zmkStudioWeb";
import { DirectCapabilityStrip, DirectConnectionErrorPanel } from "./DirectStatus";

export function DirectWelcome({
  bluetoothDevices,
  canUseWebBluetooth,
  canUseWebUsb,
  connectionError,
  connectionKind,
  connectionState,
  isDesktopRuntime,
  onBluetoothDeviceChange,
  onConnect,
  onPortChange,
  onRefresh,
  onTransportChange,
  ports,
  selectedBluetoothDevice,
  selectedPort,
}: {
  bluetoothDevices: StudioBluetoothDevice[];
  canUseWebBluetooth: boolean;
  canUseWebUsb: boolean;
  connectionError: DirectConnectionIssue | null;
  connectionKind: StudioConnectionKind;
  connectionState: StudioConnectionState;
  isDesktopRuntime: boolean;
  onBluetoothDeviceChange: (deviceId: string) => void;
  onConnect: (kind: StudioConnectionKind) => void;
  onPortChange: (port: string) => void;
  onRefresh: () => void;
  onTransportChange: (kind: StudioConnectionKind) => void;
  ports: StudioPort[];
  selectedBluetoothDevice: string;
  selectedPort: string;
}) {
  const canUseAnyWebConnection = canUseWebUsb || canUseWebBluetooth;
  const isConnecting = connectionState === "connecting";
  const webDiagnostics = getWebRuntimeDiagnostics(isDesktopRuntime);
  const selectedTransportAvailable = isDesktopRuntime || (connectionKind === "usb" ? canUseWebUsb : canUseWebBluetooth);
  const connectDisabled = isConnecting || !selectedTransportAvailable;

  const transportOptions: Array<{
    kind: StudioConnectionKind;
    label: string;
    detail: string;
    available: boolean;
    icon: React.ReactNode;
  }> = [
    { kind: "usb", label: "USB", detail: "推奨・データ転送用ケーブル", available: isDesktopRuntime || canUseWebUsb, icon: <Usb size={18} /> },
    {
      kind: "bluetooth",
      label: "Bluetooth",
      detail: "実験的・ZMK Studio 用デバイスのみ",
      available: isDesktopRuntime || canUseWebBluetooth,
      icon: <Bluetooth size={18} />,
    },
  ];

  return (
    <section className="direct-welcome">
      <div className="direct-welcome-card">
        <div className="direct-welcome-intro">
          <p className="eyebrow">Direct Mode</p>
          <h2>キーボードを接続</h2>
          <p>
            KobitoKey をつなぐと、実機の keymap をそのまま編集できます。変更は下書きとしてたまり、まとめて書き込むまで実機は変わりません。
          </p>
        </div>
        <ol className="direct-connect-steps">
          <li>
            <strong>1</strong>
            <span>USB でつなぐ</span>
          </li>
          <li>
            <strong>2</strong>
            <span>{isDesktopRuntime ? "デバイスを選んで接続" : "接続して KobitoKey を選ぶ"}</span>
          </li>
          <li>
            <strong>3</strong>
            <span>キーを変えてまとめて書き込む</span>
          </li>
        </ol>
        <div className="direct-connect-controls">
          {!isDesktopRuntime && !canUseAnyWebConnection ? (
            <div className="runtime-warning">
              <strong>Web device API が見えていません</strong>
              <span>Chrome/Edgeで、localhost または HTTPS から開いてください。ブラウザ版では事前一覧検出ではなく、Connectボタンで接続ダイアログを開きます。</span>
            </div>
          ) : null}
          {connectionState === "error" && connectionError ? (
            <DirectConnectionErrorPanel issue={connectionError} />
          ) : null}
          <div className="direct-transport-picker" role="radiogroup" aria-label="接続方法">
            {transportOptions.map((option) => (
              <button
                type="button"
                key={option.kind}
                role="radio"
                aria-checked={connectionKind === option.kind}
                className={connectionKind === option.kind ? "active" : ""}
                disabled={isConnecting}
                onClick={() => onTransportChange(option.kind)}
              >
                {option.icon}
                <span>
                  <strong>{option.label}</strong>
                  <small>{option.available ? option.detail : "このブラウザでは使えません"}</small>
                </span>
              </button>
            ))}
          </div>
          {isDesktopRuntime && connectionKind === "usb" ? (
            <label className="direct-device-field">
              <span>USB デバイス</span>
              <select
                id="direct-usb-device"
                name="directUsbDevice"
                value={selectedPort}
                onChange={(event) => onPortChange(event.target.value)}
              >
                <option value="">USB device 未選択</option>
                {ports.map((port) => (
                  <option key={port.path} value={port.path}>
                    {port.label} ({port.path})
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {isDesktopRuntime && connectionKind === "bluetooth" ? (
            <label className="direct-device-field">
              <span>Bluetooth デバイス</span>
              <select
                id="direct-bluetooth-device"
                name="directBluetoothDevice"
                value={selectedBluetoothDevice}
                onChange={(event) => onBluetoothDeviceChange(event.target.value)}
              >
                <option value="">Bluetooth device 未選択</option>
                {bluetoothDevices.map((device) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {!selectedTransportAvailable ? (
            <div className="runtime-warning">
              <strong>{connectionKind === "usb" ? "Web Serial" : "Web Bluetooth"} が使えません</strong>
              <span>Chrome/Edge と localhost/HTTPS の条件を確認し、利用できる接続方法を選んでください。</span>
            </div>
          ) : null}
          <div className="direct-connect-actions">
            <button
              type="button"
              className={`primary connect-action ${connectionKind === "bluetooth" ? "bluetooth-action" : ""}`}
              disabled={connectDisabled}
              onClick={() => onConnect(connectionKind)}
            >
              {connectionKind === "bluetooth" ? <Bluetooth size={17} /> : <Usb size={17} />}
              {isConnecting
                ? `${connectionKind === "bluetooth" ? "Bluetooth" : "USB"} 接続中…`
                : `${connectionKind === "bluetooth" ? "Bluetooth" : "USB"} で接続`}
            </button>
            {isDesktopRuntime ? (
              <button type="button" className="connect-secondary" disabled={isConnecting} onClick={onRefresh}>
                <RefreshCw size={17} />
                device 検出
              </button>
            ) : null}
          </div>
        </div>
        <div className="direct-welcome-capabilities">
          <p className="eyebrow">接続するとできること</p>
          <DirectCapabilityStrip keyWritable={selectedTransportAvailable} />
        </div>
        {!isDesktopRuntime ? (
          <details className="direct-welcome-help">
            <summary>うまく接続できないとき</summary>
            <p>
              Chrome か Edge で、HTTPS（または localhost）のページから開いてください。Bluetooth は通常のキーボード接続ではなく、ZMK Studio
              用として表示されるデバイスが見つかる場合だけ使えます。見つからない場合は USB を選んでください。
            </p>
            <div className="runtime-diagnostics" aria-label="Web runtime diagnostics">
              <span>secure: {webDiagnostics.secure ? "yes" : "no"}</span>
              <span>serial: {webDiagnostics.serial ? "yes" : "no"}</span>
              <span>bluetooth: {webDiagnostics.bluetooth ? "yes" : "no"}</span>
              <span>url: {webDiagnostics.url}</span>
            </div>
          </details>
        ) : null}
      </div>
    </section>
  );
}
