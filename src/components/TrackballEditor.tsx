import React from "react";
import { type EditableTrackballSettings, type TrackballSettingKey } from "../app/helpers";
import { type TrackballSettings } from "../lib/trackballParser";

export function TrackballPanel({ settings }: { settings: TrackballSettings }) {
  const groups = [
    {
      title: "Left",
      rows: [
        ["CPI", settings.leftCpi],
        ["Min factor", settings.pointerMinFactor],
        ["Max factor", settings.pointerMaxFactor],
        ["Speed threshold", settings.pointerSpeedThreshold],
        ["Accel exponent", settings.pointerAccelerationExponent],
      ],
    },
    {
      title: "Right",
      rows: [
        ["CPI", settings.rightCpi],
        ["Min factor", settings.rightPointerMinFactor],
        ["Max factor", settings.rightPointerMaxFactor],
        ["Speed threshold", settings.rightPointerSpeedThreshold],
        ["Accel exponent", settings.rightPointerAccelerationExponent],
      ],
    },
    {
      title: "Common",
      rows: [
        ["Gesture threshold", settings.gestureThreshold],
        ["Tab threshold", settings.tabThreshold],
        ["Desktop threshold", settings.desktopThreshold],
      ],
    },
  ];

  return (
    <section>
      <p className="eyebrow">Trackball</p>
      <h2>主要パラメータ</h2>
      <div className="trackball-setting-groups">
        {groups.map((group) => (
          <div className="trackball-setting-group" key={group.title}>
            <div className="trackball-setting-group-heading">
              <strong>{group.title}</strong>
            </div>
            <div className="settings-list">
              {group.rows.map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value ?? "-"}</strong>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function TrackballEditor({
  onApply,
  settings,
}: {
  onApply: (settings: EditableTrackballSettings) => void;
  settings: TrackballSettings;
}) {
  const [form, setForm] = React.useState<EditableTrackballSettings>(() => settings);

  React.useEffect(() => {
    setForm(settings);
  }, [settings]);

  const groups: Array<{
    title: string;
    fields: Array<[TrackballSettingKey, string]>;
  }> = [
    {
      title: "Left",
      fields: [
        ["leftCpi", "CPI"],
        ["pointerMinFactor", "Min factor"],
        ["pointerMaxFactor", "Max factor"],
        ["pointerSpeedThreshold", "Speed threshold"],
        ["pointerAccelerationExponent", "Accel exponent"],
      ],
    },
    {
      title: "Right",
      fields: [
        ["rightCpi", "CPI"],
        ["rightPointerMinFactor", "Min factor"],
        ["rightPointerMaxFactor", "Max factor"],
        ["rightPointerSpeedThreshold", "Speed threshold"],
        ["rightPointerAccelerationExponent", "Accel exponent"],
      ],
    },
    {
      title: "Common",
      fields: [
        ["gestureThreshold", "Gesture threshold"],
        ["tabThreshold", "Tab threshold"],
        ["desktopThreshold", "Desktop threshold"],
      ],
    },
  ];
  const editableGroups = groups
    .map((group) => ({
      ...group,
      fields: group.fields.filter(([key]) => form[key] !== undefined),
    }))
    .filter((group) => group.fields.length > 0);
  const hasEditableFields = editableGroups.length > 0;

  return (
    <section>
      <p className="eyebrow">Trackball Edit</p>
      <h2>トラックボール編集</h2>
      <div className="trackball-editor">
        <div className="trackball-editor-groups">
          {editableGroups.map((group) => (
            <fieldset className="trackball-setting-group trackball-editor-group" key={group.title}>
              <legend className="trackball-setting-group-heading">
                <strong>{group.title}</strong>
              </legend>
              <div className="trackball-editor-group-fields">
                {group.fields.map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      name={`trackball-${key}`}
                      min={0}
                      type="number"
                      value={form[key] ?? ""}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          [key]: Number(event.target.value),
                        }))
                      }
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        {!hasEditableFields ? <p className="empty-note">編集可能な trackball 項目が overlay にありません。</p> : null}
        <button type="button" className="primary" onClick={() => onApply(form)} disabled={!hasEditableFields}>
          トラックボール編集を保存
        </button>
      </div>
    </section>
  );
}
