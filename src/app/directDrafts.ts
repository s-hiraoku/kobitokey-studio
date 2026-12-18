import { sameBinding, type StudioKeymap } from "../lib/directKeymap";
import { type KeymapCombo, type LayerReferenceSite } from "../lib/keymapParser";
import { type DirectCombo, type DirectKeyDraft } from "./types";

export function parseDisplayKeyPositions(value: string): number[] {
  const positions = value
    .split(/[\s,]+/)
    .map((item) => Number(item.trim()))
    .filter((number) => Number.isFinite(number) && number >= 1 && number <= 40)
    .map((number) => number - 1);
  return [...new Set(positions)];
}

export function directKeyDraftKey(layerIndex: number, keyIndex: number): string {
  return `${layerIndex}:${keyIndex}`;
}

export function formatLayerReferenceSummary(references: LayerReferenceSite[]): string {
  const preview = references.slice(0, 3).map((reference) => {
    if (reference.kind === "combo-binding" || reference.kind === "combo-layers") {
      return `Combo ${reference.comboId}`;
    }
    if (reference.kind === "overlay-temp-layer") {
      return `${reference.overlay} overlay / ${reference.processor}`;
    }

    return `Layer ${reference.layerIndex} / Key ${reference.keyIndex + 1}`;
  });
  const remaining = references.length - preview.length;
  return remaining > 0 ? `${preview.join(", ")} ほか ${remaining} 件` : preview.join(", ");
}

export function formatComboLayerScope(combo: KeymapCombo): string {
  const explicitLayers = combo.layers && combo.layers.length > 0 ? combo.layers : comboLayerMaskScope(combo);
  if (!explicitLayers || explicitLayers.length === 0) {
    return "全 layer";
  }
  return uniqueSortedLayerIndexes(explicitLayers).map((layer) => `L${layer}`).join(", ");
}

export function comboLayerMaskScope(combo: KeymapCombo): number[] | null {
  const layerMask = "layerMask" in combo && typeof combo.layerMask === "number" ? combo.layerMask >>> 0 : 0xffffffff;
  if (layerMask === 0xffffffff) {
    return null;
  }
  const layers: number[] = [];
  for (let layer = 0; layer < 32; layer += 1) {
    if ((layerMask & (1 << layer)) !== 0) {
      layers.push(layer);
    }
  }
  return layers;
}

export function uniqueSortedLayerIndexes(values: number[]): number[] {
  return [...new Set(values.filter((value) => Number.isInteger(value) && value >= 0))].sort((left, right) => left - right);
}

export function applyDirectKeyDraftsToKeymap(keymap: StudioKeymap, drafts: Record<string, DirectKeyDraft>): StudioKeymap {
  const draftList = Object.values(drafts);
  if (draftList.length === 0) {
    return keymap;
  }

  const layers = keymap.layers.map((layer, layerIndex) => {
    const layerDrafts = draftList.filter((draft) => draft.layerIndex === layerIndex);
    if (layerDrafts.length === 0) {
      return layer;
    }
    const bindings = [...layer.bindings];
    for (const draft of layerDrafts) {
      bindings[draft.keyIndex] = draft.to;
    }
    return { ...layer, bindings };
  });

  return { ...keymap, layers };
}

export function applyDirectComboDrafts(combos: DirectCombo[], drafts: Record<string, DirectCombo>): DirectCombo[] {
  if (Object.keys(drafts).length === 0) {
    return combos;
  }
  return combos.map((combo) => drafts[combo.id] ?? combo);
}

export function sameDirectComboDraft(left: DirectCombo, right: DirectCombo): boolean {
  return (
    sameBinding(left.binding, right.binding) &&
    left.keyPositions.join(" ") === right.keyPositions.join(" ") &&
    left.timeoutMs === right.timeoutMs
  );
}

export function toggleDisplayKeyPosition(currentPositions: number[], position: number): string {
  const nextPositions = currentPositions.includes(position)
    ? currentPositions.filter((currentPosition) => currentPosition !== position)
    : [...currentPositions, position];
  return nextPositions
    .sort((left, right) => left - right)
    .map((currentPosition) => currentPosition + 1)
    .join(" ");
}

export function defaultComboKeyPositions(selectedKeyIndex: number): number[] {
  return selectedKeyIndex >= 39 ? [38, 39] : [selectedKeyIndex, selectedKeyIndex + 1];
}

export function nextComboId(combos: KeymapCombo[]): string {
  const existing = new Set(combos.map((combo) => combo.id));
  let index = combos.length + 1;
  while (existing.has(`combo_custom_${index}`)) {
    index += 1;
  }
  return `combo_custom_${index}`;
}
