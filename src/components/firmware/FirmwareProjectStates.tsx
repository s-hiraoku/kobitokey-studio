import { AlertTriangle, Loader2, UploadCloud } from "lucide-react";

export function FirmwareProjectLoadingState({ status }: { status: string }) {
  return (
    <section className="direct-welcome">
      <div className="direct-welcome-card">
        <div>
          <p className="eyebrow">Firmware Mode</p>
          <h2>Firmware ファイルを読み込み中</h2>
          <p>{status}</p>
        </div>
        <div className="runtime-warning">
          <Loader2 size={17} className="spin" />
          <span>同梱 fixture を確認しています。</span>
        </div>
      </div>
    </section>
  );
}

export function FirmwareProjectEmptyState({ onBuildFlash, status }: { onBuildFlash: () => void; status: string }) {
  return (
    <section className="direct-welcome">
      <div className="direct-welcome-card">
        <div>
          <p className="eyebrow">Firmware Mode</p>
          <h2>Firmware ファイルを読み込めませんでした</h2>
          <p>{status}</p>
        </div>
        <div className="runtime-warning">
          <AlertTriangle size={17} />
          <span>同梱 fixture が壊れているか、配信アセットから取得できません。</span>
        </div>
        <button type="button" className="primary wide-action" onClick={onBuildFlash}>
          <UploadCloud size={17} />
          Build & Flash
        </button>
      </div>
    </section>
  );
}
