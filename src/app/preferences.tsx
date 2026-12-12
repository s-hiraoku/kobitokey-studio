import {
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Smartphone,
  Sun,
} from "lucide-react";
import React from "react";
import {
  COLOR_SCHEME_STORAGE_KEY,
  DARK_THEME_COLOR,
  DOCK_HEIGHT_STORAGE_KEY,
  DOCK_KEYBOARD_RESERVE,
  DOCK_MIN_HEIGHT,
  LIGHT_THEME_COLOR,
  MOBILE_UNSUPPORTED_QUERY,
} from "./constants";
import { type ColorSchemePreference } from "./types";

// Accessing window.localStorage throws a SecurityError when site data is
// blocked (e.g. Safari private browsing, disabled cookies), so every use goes
// through this guard instead of crashing the whole app.
export function browserLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const AUTO_ADVANCE_STORAGE_KEY = "kobitokey-studio.auto-advance-key";

export function readAutoAdvancePreference(): boolean {
  try {
    return browserLocalStorage()?.getItem(AUTO_ADVANCE_STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

export function readColorSchemePreference(): ColorSchemePreference {
  let stored: string | null = null;
  try {
    stored = browserLocalStorage()?.getItem(COLOR_SCHEME_STORAGE_KEY) ?? null;
  } catch {
    // Fall back to the system preference when storage is unavailable.
  }
  return stored === "dark" || stored === "light" ? stored : "system";
}

export function applyColorSchemePreference(preference: ColorSchemePreference) {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  // Flip every colour in one frame; transitions resume two frames later.
  root.classList.add("theme-switching");
  window.requestAnimationFrame(() =>
    window.requestAnimationFrame(() => root.classList.remove("theme-switching")),
  );
  const colorSchemeMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

  if (preference === "system") {
    delete root.dataset.colorScheme;
    if (colorSchemeMeta) colorSchemeMeta.content = "light dark";
  } else {
    root.dataset.colorScheme = preference;
    if (colorSchemeMeta) colorSchemeMeta.content = preference;
  }

  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const effectiveScheme = preference === "system" ? (prefersDark ? "dark" : "light") : preference;
  if (themeColorMeta) themeColorMeta.content = effectiveScheme === "dark" ? DARK_THEME_COLOR : LIGHT_THEME_COLOR;
}

export function useColorSchemePreference() {
  const [preference, setPreferenceState] = React.useState<ColorSchemePreference>(() => readColorSchemePreference());

  React.useEffect(() => {
    applyColorSchemePreference(preference);
  }, [preference]);

  React.useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => applyColorSchemePreference(preference);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [preference]);

  const setPreference = React.useCallback((nextPreference: ColorSchemePreference) => {
    setPreferenceState(nextPreference);
    try {
      const storage = browserLocalStorage();
      if (nextPreference === "system") {
        storage?.removeItem(COLOR_SCHEME_STORAGE_KEY);
      } else {
        storage?.setItem(COLOR_SCHEME_STORAGE_KEY, nextPreference);
      }
    } catch {
      // The preference still applies for this tab when storage is unavailable.
    }
  }, []);

  return [preference, setPreference] as const;
}

export const COLOR_SCHEME_CYCLE: Record<ColorSchemePreference, { next: ColorSchemePreference; label: string }> = {
  system: { next: "dark", label: "システム設定に合わせる" },
  dark: { next: "light", label: "Dark テーマに固定" },
  light: { next: "system", label: "Light テーマに固定" },
};

export function ColorSchemeButton({
  onChange,
  preference,
}: {
  onChange: (preference: ColorSchemePreference) => void;
  preference: ColorSchemePreference;
}) {
  const { label, next } = COLOR_SCHEME_CYCLE[preference];
  const Icon = preference === "dark" ? Moon : preference === "light" ? Sun : Monitor;

  return (
    <button
      type="button"
      className="icon-link theme-cycle"
      onClick={() => onChange(next)}
      aria-label={`カラーテーマ: ${label}`}
      title={`カラーテーマ: ${label}（クリックで「${COLOR_SCHEME_CYCLE[next].label}」）`}
    >
      <Icon size={16} />
    </button>
  );
}

export function readDockHeightPreference(): number | null {
  try {
    const stored = Number(browserLocalStorage()?.getItem(DOCK_HEIGHT_STORAGE_KEY));
    return Number.isFinite(stored) && stored >= DOCK_MIN_HEIGHT ? stored : null;
  } catch {
    return null;
  }
}

/** Height of the bottom dock in px, or null for the default size. Remembered per browser. */
export function useDockHeight() {
  const [height, setHeightState] = React.useState<number | null>(() => readDockHeightPreference());

  const setHeight = React.useCallback((nextHeight: number | null) => {
    setHeightState(nextHeight);
    try {
      const storage = browserLocalStorage();
      if (nextHeight === null) {
        storage?.removeItem(DOCK_HEIGHT_STORAGE_KEY);
      } else {
        storage?.setItem(DOCK_HEIGHT_STORAGE_KEY, String(Math.round(nextHeight)));
      }
    } catch {
      // The size still applies for this tab when storage is unavailable.
    }
  }, []);

  return [height, setHeight] as const;
}

export const SIDEBAR_COLLAPSED_STORAGE_KEY = "kobitokey-sidebar-collapsed";
export const INSPECTOR_COLLAPSED_STORAGE_KEY = "kobitokey-inspector-collapsed";

/** A side drawer's open/closed state, remembered per browser. */
export function useDrawerCollapsed(storageKey: string) {
  const [collapsed, setCollapsedState] = React.useState(() => {
    try {
      return browserLocalStorage()?.getItem(storageKey) === "collapsed";
    } catch {
      return false;
    }
  });

  const setCollapsed = React.useCallback(
    (next: boolean) => {
      setCollapsedState(next);
      try {
        const storage = browserLocalStorage();
        if (next) {
          storage?.setItem(storageKey, "collapsed");
        } else {
          storage?.removeItem(storageKey);
        }
      } catch {
        // The drawer still toggles for this tab when storage is unavailable.
      }
    },
    [storageKey],
  );

  return [collapsed, setCollapsed] as const;
}

/**
 * How the next drawer change moves: the [ / ] shortcuts snap, the buttons
 * slide, and a drawer opened from a button briefly fades its contents in.
 */
export type DrawerMotion = "instant" | "slide" | "reveal-sidebar" | "reveal-inspector";

export function useDrawerMotion() {
  const [motion, setMotion] = React.useState<DrawerMotion>("instant");

  React.useEffect(() => {
    if (motion !== "reveal-sidebar" && motion !== "reveal-inspector") return;
    // Only the opening itself fades; content that mounts later appears as usual.
    const timer = window.setTimeout(() => setMotion("slide"), 360);
    return () => window.clearTimeout(timer);
  }, [motion]);

  const className = motion === "instant" ? "drawer-instant" : motion === "slide" ? "" : motion;
  return [className, setMotion] as const;
}

export function DrawerToggle({
  collapsed,
  label,
  onToggle,
  side,
}: {
  collapsed: boolean;
  label: string;
  onToggle: () => void;
  side: "left" | "right";
}) {
  const Icon =
    side === "left" ? (collapsed ? PanelLeftOpen : PanelLeftClose) : collapsed ? PanelRightOpen : PanelRightClose;
  const shortcut = side === "left" ? "[" : "]";
  return (
    <button
      type="button"
      className={`drawer-toggle drawer-toggle-${side}`}
      onClick={onToggle}
      aria-expanded={!collapsed}
      aria-label={collapsed ? `${label}を開く` : `${label}を畳む`}
      title={`${collapsed ? `${label}を開く` : `${label}を畳む`}（${shortcut} キー）`}
    >
      <Icon size={16} />
    </button>
  );
}

/**
 * Drag handle between the keyboard and the bottom dock. Drag or use the arrow
 * keys to resize; double-click (or Enter) returns to the default size.
 */
export function DockResizer({
  height,
  onChange,
  panelRef,
}: {
  height: number | null;
  onChange: (height: number | null) => void;
  panelRef: React.RefObject<HTMLElement | null>;
}) {
  const handleRef = React.useRef<HTMLDivElement>(null);

  const clampHeight = React.useCallback(
    (value: number) => {
      const panelHeight = panelRef.current?.clientHeight ?? 0;
      const maxHeight = Math.max(DOCK_MIN_HEIGHT, panelHeight - DOCK_KEYBOARD_RESERVE);
      return Math.min(maxHeight, Math.max(DOCK_MIN_HEIGHT, value));
    },
    [panelRef],
  );

  const currentHeight = () => handleRef.current?.nextElementSibling?.getBoundingClientRect().height ?? DOCK_MIN_HEIGHT;

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    const startY = event.clientY;
    const startHeight = currentHeight();
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    target.classList.add("dragging");

    const handleMove = (moveEvent: PointerEvent) => {
      onChange(clampHeight(startHeight + startY - moveEvent.clientY));
    };
    const handleUp = () => {
      target.classList.remove("dragging");
      target.removeEventListener("pointermove", handleMove);
      target.removeEventListener("pointerup", handleUp);
      target.removeEventListener("pointercancel", handleUp);
    };
    target.addEventListener("pointermove", handleMove);
    target.addEventListener("pointerup", handleUp);
    target.addEventListener("pointercancel", handleUp);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 96 : 32;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      onChange(clampHeight(currentHeight() + step));
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      onChange(clampHeight(currentHeight() - step));
    } else if (event.key === "Enter") {
      event.preventDefault();
      onChange(null);
    }
  }

  return (
    <div
      ref={handleRef}
      className="dock-resizer"
      role="separator"
      aria-orientation="horizontal"
      aria-label="下のパネルの高さ"
      aria-valuenow={height === null ? undefined : Math.round(height)}
      aria-valuemin={DOCK_MIN_HEIGHT}
      tabIndex={0}
      title="ドラッグで高さを変更（ダブルクリックで元のサイズ）"
      onDoubleClick={() => onChange(null)}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
    >
      <span aria-hidden="true" />
    </div>
  );
}

export function useMobileUnsupported() {
  const [isMobileUnsupported, setIsMobileUnsupported] = React.useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(MOBILE_UNSUPPORTED_QUERY).matches;
  });

  React.useEffect(() => {
    const query = window.matchMedia(MOBILE_UNSUPPORTED_QUERY);
    const update = () => setIsMobileUnsupported(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isMobileUnsupported;
}

export function MobileUnsupportedScreen() {
  return (
    <main className="mobile-unsupported" aria-labelledby="mobile-unsupported-title">
      <section className="mobile-unsupported-card">
        <div className="mobile-unsupported-icon" aria-hidden="true">
          <Smartphone size={24} />
        </div>
        <p className="eyebrow">KobitoKey Studio</p>
        <h1 id="mobile-unsupported-title">PC ブラウザでご利用ください</h1>
        <p>
          このエディタはキーボード接続と広い編集画面が必要なため、初版では PC ブラウザからの利用を想定しています。
        </p>
        <p className="mobile-unsupported-note">PC の Chrome または Edge でアクセスしてください。</p>
      </section>
    </main>
  );
}
