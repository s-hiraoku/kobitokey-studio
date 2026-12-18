import React from "react";
import { bindingDisplay } from "../lib/bindingDisplay";
import { type KeymapCombo, type KeymapLayer } from "../lib/keymapParser";
import {
  KEY_UNIT,
  kobitoKeyPhysicalLayout,
  LAYOUT_HEIGHT,
  LAYOUT_WIDTH,
  matrixBasePath,
  rightMirrorTransform,
  thumbBasePath,
  trackballBasePath,
  trackballs,
} from "../lib/kobitokeyPhysicalLayout";
import { bindingIntentSummary } from "./binding/BindingEditor";

export function KeyboardGrid({
  combos,
  draftKeyIndexes,
  layer,
  selectedComboId,
  selectedKeyIndex,
  onComboSelect,
  onSelect,
}: {
  combos: KeymapCombo[];
  draftKeyIndexes?: Set<number>;
  layer?: KeymapLayer;
  selectedComboId: string | null;
  selectedKeyIndex: number;
  onComboSelect: (comboId: string) => void;
  onSelect: (index: number) => void;
}) {
  return (
    <div
      className="keyboard-viewport"
      style={
        {
          "--layout-width": `${LAYOUT_WIDTH}px`,
          "--layout-height": `${LAYOUT_HEIGHT}px`,
        } as React.CSSProperties
      }
    >
      <div className="keyboard-scroll-content">
        <div className="keyboard-layout">
          <svg className="base-outline matrix-base-outline" viewBox={`0 0 ${LAYOUT_WIDTH} 540`} aria-hidden="true">
            <path d={matrixBasePath} />
            <path d={matrixBasePath} transform={rightMirrorTransform} />
          </svg>
          <svg className="base-outline thumb-base-outline" viewBox={`0 0 ${LAYOUT_WIDTH} 540`} aria-hidden="true">
            <path d={trackballBasePath} />
            <path d={thumbBasePath} />
            <path d={trackballBasePath} transform={rightMirrorTransform} />
            <path d={thumbBasePath} transform={rightMirrorTransform} />
          </svg>
          {trackballs.map((trackball) => (
            <div
              key={trackball.side}
              className={`trackball ${trackball.side}`}
              style={{
                left: trackball.x,
                top: trackball.y,
                transform: `rotate(${trackball.rotation}deg)`,
              }}
            >
              <i className="track-button" />
              <i className="track-led led-a" />
              <span />
            </div>
          ))}
          <ComboOverlay
            combos={combos}
            selectedComboId={selectedComboId}
            selectedKeyIndex={selectedKeyIndex}
            onSelect={onComboSelect}
          />
          {kobitoKeyPhysicalLayout.map((key) => (
            <PhysicalKeyButton
              key={`${key.side}-${key.index}`}
              binding={layer?.bindings[key.index] ?? ""}
              index={key.index}
              isDraft={draftKeyIndexes?.has(key.index) ?? false}
              isSelected={key.index === selectedKeyIndex}
              kind={key.kind}
              left={key.x}
              rotation={key.rotation ?? 0}
              side={key.side}
              top={key.y}
              width={key.width ?? KEY_UNIT}
              height={key.height ?? KEY_UNIT}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function PhysicalKeyButton({
  binding,
  height,
  index,
  isDraft,
  isSelected,
  kind,
  left,
  onSelect,
  rotation,
  side,
  top,
  width,
}: {
  binding: string;
  height: number;
  index: number;
  isDraft: boolean;
  isSelected: boolean;
  kind: string;
  left: number;
  onSelect: (index: number) => void;
  rotation: number;
  side: string;
  top: number;
  width: number;
}) {
  const display = bindingDisplay(binding);
  // Describe the key for screen readers: position + intent + state, so the
  // selected/draft state is conveyed by more than color alone.
  const stateLabel = [isSelected ? "選択中" : null, isDraft ? "書き込み予定" : null].filter(Boolean).join(", ");
  const ariaLabel = `キー ${index + 1}: ${bindingIntentSummary(binding)}${stateLabel ? `（${stateLabel}）` : ""}`;

  return (
    <button
      type="button"
      key={`${side}-${index}`}
      className={`physical-key ${side} ${kind} ${display.label.length > 3 ? "long-label" : ""} ${isDraft ? "draft" : ""} ${isSelected ? "selected" : ""}`}
      style={{
        left,
        top,
        width,
        height,
        transform: `rotate(${rotation}deg)`,
      }}
      title={binding}
      aria-label={ariaLabel}
      aria-pressed={isSelected}
      data-draft={isDraft ? "true" : undefined}
      data-key-index={index}
      onClick={() => onSelect(index)}
    >
      <span className="key-index">{index + 1}</span>
      <span className="key-content">
        {display.badge ? <em>{display.badge}</em> : null}
        <strong>{display.label}</strong>
      </span>
    </button>
  );
}

export function ComboOverlay({
  combos,
  onSelect,
  selectedComboId,
  selectedKeyIndex,
}: {
  combos: KeymapCombo[];
  onSelect: (comboId: string) => void;
  selectedComboId: string | null;
  selectedKeyIndex: number;
}) {
  const visibleCombos = React.useMemo(
    () =>
      combos
        .map((combo) => makeComboViz(combo))
        .filter((combo): combo is ComboViz => Boolean(combo)),
    [combos],
  );

  return (
    <svg
      className="combo-overlay"
      viewBox={`0 0 ${LAYOUT_WIDTH} ${LAYOUT_HEIGHT}`}
      aria-label="Combo map"
    >
      {visibleCombos.map((combo) => {
        const isSelected = combo.id === selectedComboId;
        const isRelated = combo.keyPositions.includes(selectedKeyIndex);
        return (
          <g
            key={combo.id}
            className={`combo-link ${isSelected ? "selected" : ""} ${isRelated ? "related" : ""}`}
          >
            {combo.segments.map((segment, index) => (
              <path key={index} d={segment} />
            ))}
            {combo.points.map((point, index) => (
              <circle key={index} cx={point.x} cy={point.y} r="3.4" />
            ))}
            <g
              className="combo-label"
              role="button"
              tabIndex={0}
              aria-label={`コンボ ${combo.label.text}`}
              aria-pressed={isSelected}
              onClick={() => onSelect(combo.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  onSelect(combo.id);
                }
                if (event.key === " ") {
                  event.preventDefault();
                }
              }}
              onKeyUp={(event) => {
                if (event.key === " ") {
                  event.preventDefault();
                  onSelect(combo.id);
                }
              }}
            >
              <rect
                x={combo.label.x - combo.label.width / 2}
                y={combo.label.y - 8}
                width={combo.label.width}
                height="16"
                rx="5"
                ry="5"
              />
              <text x={combo.label.x} y={combo.label.y}>
                {combo.label.text}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export type ComboViz = {
  id: string;
  keyPositions: number[];
  label: {
    text: string;
    width: number;
    x: number;
    y: number;
  };
  points: Array<{ x: number; y: number }>;
  segments: string[];
};

export const physicalKeyByIndex = new Map(kobitoKeyPhysicalLayout.map((key) => [key.index, key]));

// Combos are drawn along the bottom edge of their keys, with the label in the
// gap below, so the overlay never covers the key legends.
export function makeComboViz(combo: KeymapCombo): ComboViz | undefined {
  const points = combo.keyPositions
    .flatMap((position) => {
      const key = physicalKeyByIndex.get(position);
      return key
        ? [
            {
              x: key.x + key.width / 2,
              y: key.y + key.height,
            },
          ]
        : [];
    });

  if (points.length < 2) {
    return undefined;
  }

  const orderedPoints = [...points].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const center = {
    x: orderedPoints.reduce((total, point) => total + point.x, 0) / orderedPoints.length,
    y: orderedPoints.reduce((total, point) => total + point.y, 0) / orderedPoints.length,
  };
  const segments = orderedPoints.slice(1).map((point, index) => {
    const start = orderedPoints[index];
    return `M ${start.x} ${start.y} L ${point.x} ${point.y}`;
  });
  const display = bindingDisplay(combo.binding);
  const text = truncateComboLabel([display.badge, display.label].filter(Boolean).join(" "), 12);

  return {
    id: combo.id,
    keyPositions: combo.keyPositions,
    label: {
      text,
      width: Math.max(28, Math.min(76, text.length * 6 + 12)),
      x: center.x,
      y: Math.max(...orderedPoints.map((point) => point.y)) + 8,
    },
    points: orderedPoints,
    segments,
  };
}

export function truncateComboLabel(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength - 3)}...`;
}
