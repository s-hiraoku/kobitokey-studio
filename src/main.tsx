import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import {
  Bluetooth,
  BookOpen,
  Copy,
  Download,
  FolderOpen,
  Github,
  Plus,
  RefreshCw,
  Trash2,
  Usb,
} from "lucide-react";
import React from "react";
import ReactDOM from "react-dom/client";
import {
  APP_VERSION,
  DEFAULT_FIRMWARE_REPO_URL,
  DEFAULT_PROJECT_ROOT,
  ENABLE_LAYER_STRUCTURE_EDITING,
  USER_GUIDE_URL,
} from "./app/constants";
import {
  applyDirectComboDrafts,
  applyDirectKeyDraftsToKeymap,
  defaultComboKeyPositions,
  directKeyDraftKey,
  formatLayerReferenceSummary,
  nextComboId,
  parseDisplayKeyPositions,
  sameDirectComboDraft,
} from "./app/directDrafts";
import {
  browserFirmwareOperationLabel,
  firmwareTargetsFromResolved,
  formatFirmwareRepoLabel,
  formatRunStatus,
  githubOAuthClientId,
  mapGitHubRunStatus,
  sideLabel,
  validateProjectRoot,
} from "./app/firmwareHelpers";
import {
  ARROW_KEY_DIRECTIONS,
  type ComboFormValue,
  type EditableTrackballSettings,
  focusPhysicalKey,
  formatDirectConnectionIssue,
  formatDirectConnectionStatus,
  formatError,
  isEditableTarget,
  isKeyboardNavigationTarget,
  sameFirmwareFiles,
  updateOptionalBlockNumberSetting,
} from "./app/helpers";
import {
  AUTO_ADVANCE_STORAGE_KEY,
  browserLocalStorage,
  ColorSchemeButton,
  DockResizer,
  DrawerToggle,
  INSPECTOR_COLLAPSED_STORAGE_KEY,
  MobileUnsupportedScreen,
  readAutoAdvancePreference,
  SIDEBAR_COLLAPSED_STORAGE_KEY,
  useColorSchemePreference,
  useDockHeight,
  useDrawerCollapsed,
  useDrawerMotion,
  useMobileUnsupported,
} from "./app/preferences";
import {
  readLocalFirmwareArtifactsFromDirectoryHandle,
  readProjectFromDirectoryHandle,
  readProjectFromFileList,
  writeProjectToDirectoryHandle,
} from "./app/projectFileAccess";
import {
  downloadText,
  initialEditorMode,
  initialWorkbenchTab,
  isTauriRuntime,
} from "./app/runtime";
import {
  type DesktopStudioConnection,
  type DirectCombo,
  type DirectComboSource,
  type DirectConnectionIssue,
  type DirectKeyDraft,
  type DirectKeyWriteFeedback,
  type EditorMode,
  type FirmwareBuildCheck,
  type FirmwareBuildStart,
  type FirmwareFlashTargets,
  type FirmwareUf2Targets,
  type FlashConfirmationRequest,
  type StudioBluetoothDevice,
  type StudioConnectionSession,
  type StudioConnectionState,
  type StudioPort,
  type ToastKind,
  type ToastMessage,
} from "./app/types";
import { KeymapParseWarningPanel, ToastViewport } from "./components/common";
import { DirectInspectorTabs } from "./components/direct/DirectInspector";
import { DirectPendingChangesBar } from "./components/direct/DirectStatus";
import {
  DirectDeviceUnsavedBanner,
  DirectLayerRenameForm,
  DirectLayerToolbar,
  DirectSummaryPanel,
} from "./components/direct/DirectSummary";
import { DirectWelcome } from "./components/direct/DirectWelcome";
import { BuildWorkbench, DiffWorkbench } from "./components/firmware/BuildWorkbench";
import {
  FirmwareProjectEmptyState,
  FirmwareProjectLoadingState,
} from "./components/firmware/FirmwareProjectStates";
import { BrowserFirmwareReleaseWorkbench } from "./components/firmware/ReleaseWorkbench";
import {
  ComboWorkbench,
  FirmwareWorkbenchActions,
  TrackballWorkbench,
  type WorkbenchTabId,
  WorkbenchTabs,
} from "./components/firmware/Workbench";
import { FlashConfirmationDialog } from "./components/FlashConfirmationDialog";
import { KeyboardGrid } from "./components/KeyboardGrid";
import { FirmwareKeyInspector } from "./components/KeyInspector";
import {
  useBrowserFirmwareRelease,
  type BrowserFirmwareOperation,
} from "./hooks/useBrowserFirmwareRelease";
import { useFirmwareProjectSnapshot } from "./hooks/useFirmwareProjectSnapshot";
import { useUndoHistory } from "./hooks/useUndoHistory";
import { formatBindingForDisplay } from "./lib/bindingDisplay";
import { parseBindingForm } from "./lib/bindingForm";
import {
  readBrowserFirmwareSession,
  writeBrowserFirmwareSession,
} from "./lib/browserFirmwareSession";
import { writeBrowserUf2ToDirectoryHandle } from "./lib/browserUf2Write";
import {
  applyDirectFirmwareComboDiffsToSource,
  applyDirectFirmwareKeyDiffsToSource,
  diffDirectCombosAgainstFirmware,
  diffDirectKeymapAgainstFirmware,
  firmwareCombosToStudioSet,
  normalizeDirectBindingForDisplay,
  sameBinding,
  studioKeymapToParsedKeymap,
  type DirectFirmwareComboDiff,
  type DirectFirmwareKeyDiff,
  type StudioComboSet,
  type StudioKeymap,
} from "./lib/directKeymap";
import {
  createDirectKeymapBackup,
  directKeymapBackupFileName,
  parseDirectKeymapBackup,
  planDirectKeymapRestore,
} from "./lib/directKeymapBackup";
import {
  canFlashFirmwareSide,
  deriveFirmwareReleaseReadiness,
  nextFlashStep,
  type FlashSide,
} from "./lib/firmwareReleaseFlow";
import { loadFixtureProject } from "./lib/fixtureProject";
import {
  hasGitHubOAuthScope,
  pollGitHubDeviceToken,
  requestGitHubDeviceCode,
} from "./lib/githubDeviceFlow";
import {
  formatGitHubRepositoryRef,
  parseGitHubRepositoryRef,
  type GitHubRepositoryRef,
} from "./lib/githubFirmware";
import {
  commitGitHubFirmwareFiles,
  dispatchGitHubFirmwareBuild,
  downloadGitHubFirmwareArtifacts,
  findGitHubFirmwareBuildRun,
  readGitHubFirmwareProjectSnapshot,
} from "./lib/githubFirmwareClient";
import {
  addCombo,
  addLayer,
  deleteCombo,
  deleteLayer,
  findLayerReferenceSites,
  findOverlayLayerReferenceSites,
  type KeymapCombo,
  nextLayerId,
  parseKeymap,
  updateCombo,
  updateLayerBinding,
} from "./lib/keymapParser";
import { kobitoKeyPhysicalLayout, neighborKeyIndex } from "./lib/kobitokeyPhysicalLayout";
import type { ProjectFiles } from "./lib/projectFiles";
import { parseTrackballSettings } from "./lib/trackballParser";
import { assertUf2BootloaderDirectory } from "./lib/uf2Bootloader";
import {
  addWebStudioCombo,
  addWebStudioLayer,
  connectWebStudioDevice,
  type DirectTrackballSettings,
  discardWebStudioDeviceChanges,
  disconnectWebStudioDevice,
  lockWebStudioDevice,
  moveWebStudioLayer,
  readWebStudioCombos,
  readWebTrackballSettings,
  removeWebStudioCombo,
  removeWebStudioLayer,
  renameWebStudioLayer,
  resetWebStudioSettings,
  saveWebStudioDeviceChanges,
  setWebStudioCombo,
  type StudioConnectionKind,
  subscribeWebStudioNotifications,
  supportsWebStudioConnection,
  writeWebStudioKeys,
  writeWebTrackballSettings,
  type WebStudioKeyWrite,
} from "./lib/zmkStudioWeb";
import "./styles.css";

function App() {
  const isMobileUnsupported = useMobileUnsupported();
  const [colorSchemePreference, setColorSchemePreference] = useColorSchemePreference();
  const isDesktopRuntime = isTauriRuntime();
  const storedBrowserFirmwareSession = React.useMemo(
    () => readBrowserFirmwareSession(browserLocalStorage()),
    [],
  );
  const [editorMode, setEditorMode] = React.useState<EditorMode>(() => initialEditorMode());
  const [projectRoot, setProjectRoot] = React.useState(DEFAULT_PROJECT_ROOT);
  const [firmwareRepoUrl, setFirmwareRepoUrl] = React.useState(storedBrowserFirmwareSession?.repoUrl ?? DEFAULT_FIRMWARE_REPO_URL);
  const [files, setFiles] = React.useState<ProjectFiles | null>(null);
  const folderInputRef = React.useRef<HTMLInputElement | null>(null);
  const fixtureLoadRequestRef = React.useRef(0);
  const [projectDirHandle, setProjectDirHandle] = React.useState<FileSystemDirectoryHandle | null>(null);
  const [studioPorts, setStudioPorts] = React.useState<StudioPort[]>([]);
  const [selectedStudioPort, setSelectedStudioPort] = React.useState("");
  const [studioBluetoothDevices, setStudioBluetoothDevices] = React.useState<StudioBluetoothDevice[]>([]);
  const [selectedBluetoothDevice, setSelectedBluetoothDevice] = React.useState("");
  const [studioConnectionKind, setStudioConnectionKind] = React.useState<StudioConnectionKind>("usb");
  const [studioConnectionState, setStudioConnectionState] = React.useState<StudioConnectionState>("disconnected");
  const [studioConnectionError, setStudioConnectionError] = React.useState<DirectConnectionIssue | null>(null);
  const [directKeymap, setDirectKeymap] = React.useState<StudioKeymap | null>(null);
  const [directKeyDrafts, setDirectKeyDrafts] = React.useState<Record<string, DirectKeyDraft>>({});
  const [directTrackball, setDirectTrackball] = React.useState<DirectTrackballSettings | null>(null);
  const [directTrackballError, setDirectTrackballError] = React.useState("");
  const [directCombos, setDirectCombos] = React.useState<DirectCombo[]>([]);
  const [directComboDrafts, setDirectComboDrafts] = React.useState<Record<string, DirectCombo>>({});
  const [directComboSource, setDirectComboSource] = React.useState<DirectComboSource>("none");
  const [directComboError, setDirectComboError] = React.useState("");
  const [directMaxCombos, setDirectMaxCombos] = React.useState(0);
  // Label of the device operation (layer edit, restore, reset, ...) running now, if any.
  const [directDeviceOperation, setDirectDeviceOperation] = React.useState("");
  const [isRenamingDirectLayer, setIsRenamingDirectLayer] = React.useState(false);
  const [bindingDraft, setBindingDraft] = React.useState("");
  const pendingFirmwareBindingRef = React.useRef("");
  const [directKeyWriteFeedback, setDirectKeyWriteFeedback] = React.useState<DirectKeyWriteFeedback>({
    kind: "idle",
    message: "",
  });
  const [toast, setToast] = React.useState<ToastMessage | null>(null);
  const directWriteRequestRef = React.useRef(0);

  React.useEffect(() => {
    if (isDesktopRuntime || studioConnectionState !== "connected") {
      return undefined;
    }
    return subscribeWebStudioNotifications((notification) => {
      setDirectKeymap((current) => {
        if (!current) return current;
        return notification.kind === "lock-state"
          ? { ...current, lockState: notification.lockState }
          : { ...current, hasUnsavedChanges: notification.hasUnsavedChanges };
      });
    });
  }, [isDesktopRuntime, studioConnectionState]);
  const githubDeviceFlowAbortRef = React.useRef<AbortController | null>(null);
  const browserFirmwareOperationRef = React.useRef<BrowserFirmwareOperation>("idle");
  const browserFirmwareRepoBranchInitializedRef = React.useRef(false);
  const browserFirmwareArtifactFolderHandleRef = React.useRef<FileSystemDirectoryHandle | null>(null);
  const browserFirmwareResetDoneRef = React.useRef<Record<FlashSide, boolean>>({ left: false, right: false });
  const flashConfirmationResolverRef = React.useRef<((confirmed: boolean) => void) | null>(null);
  const [activeLayerIndex, setActiveLayerIndex] = React.useState(0);
  const [selectedKeyIndex, setSelectedKeyIndex] = React.useState(0);
  const [selectedComboId, setSelectedComboId] = React.useState<string | null>(null);
  const [autoAdvanceKey, setAutoAdvanceKey] = React.useState(() => readAutoAdvancePreference());
  const [workbenchTab, setWorkbenchTab] = React.useState<WorkbenchTabId>(() => initialWorkbenchTab());
  const [lastEditWorkbenchTab, setLastEditWorkbenchTab] = React.useState<WorkbenchTabId>(() => {
    const initial = initialWorkbenchTab();
    return initial === "build" ? "combos" : initial;
  });
  const [status, setStatus] = React.useState("fixture を読み込み中");
  const [fixtureLoading, setFixtureLoading] = React.useState(true);
  const [dockHeight, setDockHeight] = useDockHeight();
  const [sidebarCollapsed, setSidebarCollapsed] = useDrawerCollapsed(SIDEBAR_COLLAPSED_STORAGE_KEY);
  const [inspectorCollapsed, setInspectorCollapsed] = useDrawerCollapsed(INSPECTOR_COLLAPSED_STORAGE_KEY);
  const [drawerMotionClass, setDrawerMotion] = useDrawerMotion();
  const toggleSidebarFromButton = () => {
    setDrawerMotion(sidebarCollapsed ? "reveal-sidebar" : "slide");
    setSidebarCollapsed(!sidebarCollapsed);
  };
  const toggleInspectorFromButton = () => {
    setDrawerMotion(inspectorCollapsed ? "reveal-inspector" : "slide");
    setInspectorCollapsed(!inspectorCollapsed);
  };
  const keyboardPanelRef = React.useRef<HTMLElement>(null);
  // True while the firmware side is the bundled sample keymap rather than the user's own project.
  const [firmwareIsSample, setFirmwareIsSample] = React.useState(true);
  const [fixtureError, setFixtureError] = React.useState("");
  const [buildStatus, setBuildStatus] = React.useState("GitHub Actions 未確認");
  const [firmwareFlashError, setFirmwareFlashError] = React.useState("");
  const [firmwareBuildCheck, setFirmwareBuildCheck] = React.useState<FirmwareBuildCheck | null>(null);
  const [uf2Files, setUf2Files] = React.useState<string[]>([]);
  const [bootloaderVolumes, setBootloaderVolumes] = React.useState<string[]>([]);
  const [selectedUf2, setSelectedUf2] = React.useState("");
  const [selectedVolume, setSelectedVolume] = React.useState("");
  const [flashSide, setFlashSide] = React.useState<FlashSide>("left");
  const [firmwareUf2Targets, setFirmwareUf2Targets] = React.useState<FirmwareUf2Targets>({ unknown: [] });
  const {
    browserGithubToken,
    browserGithubUserCode,
    browserGithubVerificationUri,
    browserFirmwareBranch,
    browserFirmwareCommitSha,
    browserFirmwareCommitUrl,
    browserFirmwareRunId,
    browserFirmwareRunUrl,
    browserFirmwareLoadedHeadSha,
    browserFirmwareBuildStatus,
    browserFirmwareDiffReviewed,
    browserFirmwareFilesLoadedFromGitHub,
    browserFirmwareArtifacts,
    browserFirmwareArtifactSource,
    browserFirmwareResetDone,
    browserFirmwareLeftFlashed,
    browserFirmwareRightFlashed,
    browserFirmwareOperation,
    setBrowserGithubToken,
    setBrowserGithubUserCode,
    setBrowserGithubVerificationUri,
    setBrowserFirmwareBranch,
    setBrowserFirmwareCommitSha,
    setBrowserFirmwareCommitUrl,
    setBrowserFirmwareRunId,
    setBrowserFirmwareRunUrl,
    setBrowserFirmwareLoadedHeadSha,
    setBrowserFirmwareBuildStatus,
    setBrowserFirmwareDiffReviewed,
    setBrowserFirmwareFilesLoadedFromGitHub,
    setBrowserFirmwareArtifacts,
    setBrowserFirmwareArtifactSource,
    setBrowserFirmwareResetDone,
    setBrowserFirmwareLeftFlashed,
    setBrowserFirmwareRightFlashed,
    setBrowserFirmwareOperation,
  } = useBrowserFirmwareRelease(storedBrowserFirmwareSession);
  const [flashConfirmation, setFlashConfirmation] = React.useState<FlashConfirmationRequest | null>(null);
  const canUseWebUsb = supportsWebStudioConnection("usb");
  const canUseWebBluetooth = supportsWebStudioConnection("bluetooth");
  const firmwareRepoLabel = React.useMemo(() => formatFirmwareRepoLabel(firmwareRepoUrl), [firmwareRepoUrl]);
  const browserFirmwareRepoRef = React.useMemo(
    () => parseGitHubRepositoryRef(firmwareRepoUrl),
    [firmwareRepoUrl],
  );
  const firmwareRepoHref = browserFirmwareRepoRef
    ? `https://github.com/${browserFirmwareRepoRef.owner}/${browserFirmwareRepoRef.repo}`
    : DEFAULT_FIRMWARE_REPO_URL;
  const browserFirmwareBranchRef = browserFirmwareBranch.trim();

  const isDirectMode = editorMode === "direct";
  const activeKeymapSource = React.useMemo(
    () => files?.keymap ?? "",
    [files?.keymap],
  );
  const firmwareParsedKeymap = React.useMemo(() => parseKeymap(activeKeymapSource), [activeKeymapSource]);
  const directDraftKeymap = React.useMemo(
    () => (directKeymap ? applyDirectKeyDraftsToKeymap(directKeymap, directKeyDrafts) : null),
    [directKeyDrafts, directKeymap],
  );
  const directKeyDraftList = React.useMemo(
    () =>
      Object.values(directKeyDrafts).sort(
        (left, right) => left.layerIndex - right.layerIndex || left.keyIndex - right.keyIndex,
      ),
    [directKeyDrafts],
  );
  const directParsedKeymap = React.useMemo(
    () =>
      directDraftKeymap
        ? studioKeymapToParsedKeymap(
            directDraftKeymap,
            directComboSource === "device"
              ? applyDirectComboDrafts(directCombos, directComboDrafts)
              : firmwareParsedKeymap.combos,
          )
        : firmwareParsedKeymap,
    [directComboDrafts, directComboSource, directCombos, directDraftKeymap, firmwareParsedKeymap],
  );
  const parsedKeymap = isDirectMode ? directParsedKeymap : firmwareParsedKeymap;
  const layers = parsedKeymap.layers;
  const combos = parsedKeymap.combos;
  const keymapParseWarnings = isDirectMode ? [] : firmwareParsedKeymap.warnings;
  const activeCombos = combos;
  const displayedDirectComboSource: DirectComboSource = directComboSource === "device" ? "device" : "firmware";
  const displayedDirectMaxCombos = directKeymap ? directMaxCombos : activeCombos.length;
  // The bundled sample keymap is not what the device runs, so comparing against
  // it only produces noise; diffs start once the user's own keymap is loaded.
  const directFirmwareDiffs = React.useMemo(
    () => (firmwareIsSample ? [] : diffDirectKeymapAgainstFirmware(directKeymap, firmwareParsedKeymap)),
    [directKeymap, firmwareIsSample, firmwareParsedKeymap],
  );
  const directFirmwareComboDiffs = React.useMemo(
    () =>
      !firmwareIsSample && directKeymap && directComboSource === "device"
        ? diffDirectCombosAgainstFirmware(directCombos, firmwareParsedKeymap.combos)
        : [],
    [directComboSource, directCombos, directKeymap, firmwareIsSample, firmwareParsedKeymap.combos],
  );
  const activeLayer = layers[activeLayerIndex] ?? layers[0];
  const selectedBinding = activeLayer?.bindings[selectedKeyIndex] ?? "";
  // The device reports some parameters numerically (&bt 3 0, &mkp 1); show them
  // in the same form as the editor so an untouched key does not look changed.
  const selectedDeviceBinding =
    isDirectMode && directKeymap?.layers[activeLayerIndex]?.bindings[selectedKeyIndex] !== undefined
      ? normalizeDirectBindingForDisplay(directKeymap.layers[activeLayerIndex].bindings[selectedKeyIndex])
      : selectedBinding;
  const selectedDirectKeyDraft = directKeyDrafts[directKeyDraftKey(activeLayerIndex, selectedKeyIndex)];
  const activeLayerDraftKeyIndexes = React.useMemo(
    () =>
      new Set(
        directKeyDraftList
          .filter((draft) => draft.layerIndex === activeLayerIndex)
          .map((draft) => draft.keyIndex),
      ),
    [activeLayerIndex, directKeyDraftList],
  );
  const showDirectEmptyState = isDirectMode && !directKeymap;
  const showFirmwareLoadingState = !isDirectMode && fixtureLoading && !files && workbenchTab !== "build";
  const showFirmwareEmptyState =
    !isDirectMode && !fixtureLoading && Boolean(fixtureError) && !files && workbenchTab !== "build";
  const showFirmwareWorkspace = !isDirectMode && !showFirmwareLoadingState && !showFirmwareEmptyState;
  const canEditLayerStructure = ENABLE_LAYER_STRUCTURE_EDITING && !isDirectMode && files !== null;
  const activeLayerReferences = React.useMemo(
    () => [
      ...findLayerReferenceSites(parsedKeymap, activeLayerIndex),
      ...findOverlayLayerReferenceSites({
        leftOverlay: files?.leftOverlay ?? "",
        rightOverlay: files?.rightOverlay ?? "",
        targetLayerIndex: activeLayerIndex,
      }),
    ],
    [activeLayerIndex, files?.leftOverlay, files?.rightOverlay, parsedKeymap],
  );
  const activeLayerDeletionBlockReason = activeLayerIndex === layers.length - 1 && activeLayerReferences.length
    ? `参照中のため削除できません: ${formatLayerReferenceSummary(activeLayerReferences)}`
    : "";
  const canDeleteActiveLayer =
    canEditLayerStructure &&
    Boolean(activeLayer) &&
    layers.length > 1 &&
    activeLayerIndex === layers.length - 1 &&
    activeLayerReferences.length === 0;
  const directLayerEditBlockReason = !directKeymap
    ? "device に接続してください"
    : studioConnectionState !== "connected"
      ? "device に接続してください"
      : directKeyDraftList.length > 0
        ? "未書き込みのキー変更を書き込むか破棄してから操作してください"
        : directDeviceOperation
          ? `${directDeviceOperation}中です`
          : "";
  const directMoveBlockReason = (destIndex: number) => {
    if (destIndex < 0 || destIndex >= layers.length) return "これ以上移動できません";
    const references = [
      ...findLayerReferenceSites(parsedKeymap, activeLayerIndex),
      ...findLayerReferenceSites(parsedKeymap, destIndex),
    ];
    return references.length > 0
      ? `番号で参照されている layer は並べ替えられません: ${formatLayerReferenceSummary(references)}`
      : "";
  };
  const selectedCombos = React.useMemo(
    () => activeCombos.filter((combo) => combo.keyPositions.includes(selectedKeyIndex)),
    [activeCombos, selectedKeyIndex],
  );
  const selectedCombo = React.useMemo(
    () => activeCombos.find((combo) => combo.id === selectedComboId),
    [activeCombos, selectedComboId],
  );
  const trackball = React.useMemo(
    () => parseTrackballSettings(files?.leftOverlay ?? "", files?.rightOverlay ?? ""),
    [files?.leftOverlay, files?.rightOverlay],
  );
  const { captureSavedProject, clearSavedProject, keymapDiff, savedProject } = useFirmwareProjectSnapshot(files);
  const {
    canRedo: canRedoFirmwareEdit,
    canUndo: canUndoFirmwareEdit,
    redo: redoFirmwareEdit,
    reset: resetFirmwareEditHistory,
    undo: undoFirmwareEdit,
  } = useUndoHistory(files, setFiles, sameFirmwareFiles);
  const browserFirmwareReadiness = React.useMemo(
    () =>
      deriveFirmwareReleaseReadiness({
        authenticated: browserGithubToken.trim().length > 0,
        branchSelected: browserFirmwareBranchRef.length > 0,
        repositorySelected: Boolean(browserFirmwareRepoRef),
        filesLoaded: isDesktopRuntime ? Boolean(files) : browserFirmwareFilesLoadedFromGitHub,
        hasLocalChanges: keymapDiff.length > 0,
        diffReviewed: browserFirmwareDiffReviewed,
        commitSha: browserFirmwareCommitSha,
        buildRunId: browserFirmwareRunId === null ? null : String(browserFirmwareRunId),
        buildStatus: browserFirmwareBuildStatus,
        artifactFiles: browserFirmwareArtifacts?.files.map((file) => file.name) ?? [],
        externalArtifactsReady: browserFirmwareArtifactSource === "folder",
        artifactTargets: browserFirmwareArtifacts?.targets,
        leftFlashed: browserFirmwareLeftFlashed,
        rightFlashed: browserFirmwareRightFlashed,
      }),
    [
      browserFirmwareArtifacts,
      browserFirmwareArtifactSource,
      browserFirmwareBuildStatus,
      browserFirmwareCommitSha,
      browserFirmwareDiffReviewed,
      browserFirmwareFilesLoadedFromGitHub,
      browserFirmwareLeftFlashed,
      browserFirmwareRepoRef,
      browserFirmwareRightFlashed,
      browserFirmwareRunId,
      browserFirmwareBranchRef.length,
      browserGithubToken,
      files,
      isDesktopRuntime,
      keymapDiff.length,
    ],
  );
  const canAttemptBrowserFirmwareArtifactDownload = Boolean(
    browserFirmwareRepoRef &&
      browserFirmwareRunId !== null &&
      browserFirmwareCommitSha &&
      browserGithubToken.trim() &&
      browserFirmwareBranchRef.trim(),
  );
  React.useEffect(() => {
    setBindingDraft(selectedBinding);
    pendingFirmwareBindingRef.current = selectedBinding;
  }, [activeLayerIndex, editorMode, selectedBinding, selectedKeyIndex]);

  React.useEffect(() => {
    setBrowserFirmwareDiffReviewed(false);
  }, [files?.keymap, files?.leftOverlay, files?.rightOverlay, setBrowserFirmwareDiffReviewed]);

  const setBrowserFirmwareSideResetDone = React.useCallback(
    (side: FlashSide, done: boolean) => {
      const next = { ...browserFirmwareResetDoneRef.current, [side]: done };
      browserFirmwareResetDoneRef.current = next;
      setBrowserFirmwareResetDone(next);
    },
    [setBrowserFirmwareResetDone],
  );

  const clearBrowserFirmwareResetDone = React.useCallback(() => {
    const next = { left: false, right: false };
    browserFirmwareResetDoneRef.current = next;
    setBrowserFirmwareResetDone(next);
  }, [setBrowserFirmwareResetDone]);

  React.useEffect(() => {
    if (!browserFirmwareRepoBranchInitializedRef.current) {
      browserFirmwareRepoBranchInitializedRef.current = true;
      return;
    }
    setBrowserFirmwareFilesLoadedFromGitHub(false);
    setBrowserFirmwareDiffReviewed(false);
    setBrowserFirmwareCommitSha(null);
    setBrowserFirmwareCommitUrl("");
    setBrowserFirmwareLoadedHeadSha(null);
    setBrowserFirmwareRunId(null);
    setBrowserFirmwareRunUrl("");
    setBrowserFirmwareBuildStatus("idle");
    setBrowserFirmwareArtifacts(null);
    setBrowserFirmwareArtifactSource(null);
    setFirmwareFlashError("");
    clearBrowserFirmwareResetDone();
    setBrowserFirmwareLeftFlashed(false);
    setBrowserFirmwareRightFlashed(false);
  }, [
    browserFirmwareBranch,
    clearBrowserFirmwareResetDone,
    firmwareRepoUrl,
    setBrowserFirmwareArtifactSource,
    setBrowserFirmwareArtifacts,
    setBrowserFirmwareBuildStatus,
    setBrowserFirmwareCommitSha,
    setBrowserFirmwareCommitUrl,
    setBrowserFirmwareDiffReviewed,
    setBrowserFirmwareFilesLoadedFromGitHub,
    setBrowserFirmwareLeftFlashed,
    setBrowserFirmwareLoadedHeadSha,
    setBrowserFirmwareRightFlashed,
    setBrowserFirmwareRunId,
    setBrowserFirmwareRunUrl,
  ]);

  React.useEffect(() => {
    setDirectKeyWriteFeedback((current) => (current.kind === "writing" ? current : { kind: "idle", message: "" }));
  }, [activeLayerIndex, selectedKeyIndex]);

  React.useEffect(() => {
    if (!toast || toast.kind === "writing") {
      return;
    }
    const timeout = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, toast.kind === "error" ? 5200 : 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  React.useEffect(() => {
    return () => {
      flashConfirmationResolverRef.current?.(false);
      flashConfirmationResolverRef.current = null;
    };
  }, []);

  function redoBrowserFirmwareReset(side: FlashSide) {
    setBrowserFirmwareSideResetDone(side, false);
    if (side === "left") {
      setBrowserFirmwareLeftFlashed(false);
    } else {
      setBrowserFirmwareRightFlashed(false);
    }
    setFirmwareFlashError("");
    setBuildStatus(`${sideLabel(side)} 側を reset からやり直します。${sideLabel(side)} 側を bootloader に入れて、reset UF2 を直接コピーしてください`);
  }

  React.useEffect(() => {
    if (isDesktopRuntime) {
      return;
    }
    writeBrowserFirmwareSession(
      {
        branch: browserFirmwareBranch,
        buildStatus: browserFirmwareBuildStatus,
        commitSha: browserFirmwareCommitSha,
        commitUrl: browserFirmwareCommitUrl,
        leftFlashed: browserFirmwareLeftFlashed,
        repoUrl: firmwareRepoUrl,
        rightFlashed: browserFirmwareRightFlashed,
        runId: browserFirmwareRunId,
        runUrl: browserFirmwareRunUrl,
      },
      browserLocalStorage(),
    );
  }, [
      browserFirmwareBranch,
      browserFirmwareBranchRef.length,
    browserFirmwareBuildStatus,
    browserFirmwareCommitSha,
    browserFirmwareCommitUrl,
    browserFirmwareLeftFlashed,
    browserFirmwareRightFlashed,
    browserFirmwareRunId,
    browserFirmwareRunUrl,
    firmwareRepoUrl,
    isDesktopRuntime,
  ]);

  React.useEffect(() => {
    if (
      isDesktopRuntime ||
      !browserGithubToken.trim() ||
      !browserFirmwareRepoRef ||
      !browserFirmwareCommitSha ||
      browserFirmwareBuildStatus === "success" ||
      browserFirmwareBuildStatus === "failure" ||
      browserFirmwareBuildStatus === "cancelled"
    ) {
      return;
    }

    let cancelled = false;
    async function pollBrowserFirmwareRun() {
      if (!browserFirmwareRepoRef || !browserFirmwareCommitSha) {
        return;
      }
      try {
        const run = await findGitHubFirmwareBuildRun(
          browserFirmwareRepoRef,
          browserFirmwareBranchRef,
          browserFirmwareCommitSha,
          { token: browserGithubToken },
        );
        if (cancelled) {
          return;
        }
        if (!run) {
          setBuildStatus("対象 commit の GitHub Actions run を待っています");
          return;
        }
        setBrowserFirmwareRunId(run.id);
        setBrowserFirmwareRunUrl(run.htmlUrl);
        setBrowserFirmwareBuildStatus(mapGitHubRunStatus(run.status, run.conclusion));
        setBuildStatus(`GitHub Actions: ${run.status} / ${run.conclusion ?? "pending"} / run ${run.id}`);
      } catch (error) {
        if (!cancelled) {
          setBuildStatus(`GitHub Actions 自動確認失敗: ${formatError(error)}`);
        }
      }
    }

    void pollBrowserFirmwareRun();
    const interval = window.setInterval(() => {
      void pollBrowserFirmwareRun();
    }, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [
    browserFirmwareBranchRef,
    browserFirmwareBuildStatus,
    browserFirmwareCommitSha,
    browserFirmwareRepoRef,
    browserGithubToken,
    isDesktopRuntime,
    setBrowserFirmwareBuildStatus,
    setBrowserFirmwareRunId,
    setBrowserFirmwareRunUrl,
  ]);

  const saveProjectFiles = React.useCallback(async () => {
    if (!files) {
      setStatus("保存対象のファイルがありません");
      return;
    }

    // Browser path: try the FS Access API directory handle first so the
    // edit lands back in the user's original folder.
    if (!files.keymapPath) {
      if (projectDirHandle) {
        try {
          await writeProjectToDirectoryHandle(projectDirHandle, files);
          captureSavedProject(files);
          setStatus(`フォルダ "${projectDirHandle.name}" に保存しました`);
          return;
        } catch (error) {
          // Permission revoked, handle stale, etc. — fall through to download.
          setStatus(`直接書き込みに失敗したためダウンロードに切り替えます: ${String(error)}`);
        }
      }
      downloadText("KobitoKey.keymap", files.keymap);
      downloadText("KobitoKey_left.overlay", files.leftOverlay);
      downloadText("KobitoKey_right.overlay", files.rightOverlay);
      captureSavedProject(files);
      setStatus("ブラウザ表示のため firmware ファイル一式をダウンロードしました");
      return;
    }

    if (!files.projectRoot) {
      setStatus("ローカルプロジェクトの保存先 root が不足しています");
      return;
    }

    try {
      await invoke("save_kobitokey_project", {
        root: files.projectRoot,
        keymap: files.keymap,
        leftOverlay: files.leftOverlay,
        rightOverlay: files.rightOverlay,
      });
      captureSavedProject(files);
      setStatus("変更ファイルを保存しました");
    } catch (error) {
      setStatus(`保存失敗: ${formatError(error)}`);
    }
  }, [captureSavedProject, files, projectDirHandle]);

  // Ctrl/Cmd+S saves the firmware project, matching desktop-app expectations.
  // Only active in Firmware mode with a loaded project; otherwise the browser's
  // default save dialog is left alone.
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isSaveChord = (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "s";
      if (!isSaveChord) {
        return;
      }
      if (editorMode !== "firmware" || !files) {
        return;
      }
      event.preventDefault();
      void saveProjectFiles();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editorMode, files, saveProjectFiles]);

  // Editor shortcuts: undo/redo, arrow keys to move between keys, and number
  // keys to switch layers. Form fields keep their native keyboard behavior.
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || isEditableTarget(event.target) || flashConfirmation) {
        return;
      }
      const isMod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (isMod && !event.altKey && (key === "z" || key === "y")) {
        if (isDirectMode || workbenchTab === "build") {
          return;
        }
        event.preventDefault();
        const isRedo = key === "y" || event.shiftKey;
        const moved = isRedo ? redoFirmwareEdit() : undoFirmwareEdit();
        if (moved) {
          setStatus(isRedo ? "編集をやり直しました" : "編集を元に戻しました");
        }
        return;
      }
      if (isMod || event.altKey || !activeLayer || workbenchTab === "build") {
        return;
      }
      const direction = ARROW_KEY_DIRECTIONS[event.key];
      if (direction) {
        if (!isKeyboardNavigationTarget(event.target)) {
          return;
        }
        event.preventDefault();
        const nextIndex = neighborKeyIndex(selectedKeyIndex, direction);
        setSelectedKeyIndex(nextIndex);
        focusPhysicalKey(nextIndex, event.target);
        return;
      }
      if (event.key === "[" || event.key === "]") {
        event.preventDefault();
        setDrawerMotion("instant");
        if (event.key === "[") {
          setSidebarCollapsed(!sidebarCollapsed);
        } else {
          setInspectorCollapsed(!inspectorCollapsed);
        }
        return;
      }
      if (/^[0-9]$/.test(event.key) && !event.shiftKey) {
        const layerIndex = Number(event.key);
        if (layerIndex < layers.length) {
          event.preventDefault();
          setActiveLayerIndex(layerIndex);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeLayer,
    flashConfirmation,
    isDirectMode,
    layers.length,
    redoFirmwareEdit,
    selectedKeyIndex,
    undoFirmwareEdit,
    workbenchTab,
    inspectorCollapsed,
    setDrawerMotion,
    setInspectorCollapsed,
    setSidebarCollapsed,
    sidebarCollapsed,
  ]);

  const hasUnsavedEdits = isDirectMode ? directKeyDraftList.length > 0 : keymapDiff.length > 0;
  React.useEffect(() => {
    if (!hasUnsavedEdits) {
      return;
    }
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedEdits]);

  function updateAutoAdvanceKey(value: boolean) {
    setAutoAdvanceKey(value);
    try {
      browserLocalStorage()?.setItem(AUTO_ADVANCE_STORAGE_KEY, value ? "on" : "off");
    } catch {
      // The preference simply won't persist when storage is unavailable.
    }
  }

  function advanceAfterKeyPick(binding: string) {
    if (!autoAdvanceKey || parseBindingForm(binding).kind !== "key") {
      return;
    }
    const keyCount = activeLayer?.bindings.length ?? 0;
    if (selectedKeyIndex + 1 < keyCount) {
      setSelectedKeyIndex(selectedKeyIndex + 1);
    }
  }

  function showToast(kind: ToastKind, message: string) {
    setToast({ id: Date.now(), kind, message });
  }

  const loadFixture = React.useCallback(async (requestId = fixtureLoadRequestRef.current + 1) => {
    fixtureLoadRequestRef.current = requestId;
    setFixtureLoading(true);
    setFixtureError("");
    setStatus("fixture を読み込み中");
    try {
      const project = await loadFixtureProject(fetch);
      if (fixtureLoadRequestRef.current !== requestId) {
        return;
      }
      setFiles(project);
      resetFirmwareEditHistory(project);
      captureSavedProject(project);
      setFirmwareIsSample(true);
      setStatus("fixture を表示中");
    } catch (error) {
      if (fixtureLoadRequestRef.current !== requestId) {
        return;
      }
      const message = `fixture 読み込み失敗: ${formatError(error)}`;
      setFiles(null);
      resetFirmwareEditHistory(null);
      clearSavedProject();
      setFixtureError(message);
      setStatus(message);
    } finally {
      if (fixtureLoadRequestRef.current === requestId) {
        setFixtureLoading(false);
      }
    }
  }, [captureSavedProject, clearSavedProject, resetFirmwareEditHistory]);

  React.useEffect(() => {
    const requestId = fixtureLoadRequestRef.current + 1;
    fixtureLoadRequestRef.current = requestId;
    void loadFixture(requestId);
    return () => {
      if (fixtureLoadRequestRef.current === requestId) {
        fixtureLoadRequestRef.current += 1;
      }
    };
  }, [loadFixture]);

  async function loadProject() {
    const validationError = validateProjectRoot(projectRoot);
    if (validationError) {
      setStatus(validationError);
      return;
    }

    try {
      const project = await invoke<ProjectFiles>("read_kobitokey_project", { root: projectRoot });
      setFiles(project);
      resetFirmwareEditHistory(project);
      captureSavedProject(project);
      setFixtureError("");
      setFirmwareIsSample(false);
      setStatus("ローカルプロジェクトを読み込みました");
    } catch (error) {
      setStatus(`読み込み失敗: ${String(error)}`);
    }
  }

  async function chooseProjectFolder() {
    // Tauri (desktop): native folder picker via @tauri-apps/plugin-dialog
    if (isDesktopRuntime) {
      try {
        const selected = await open({
          defaultPath: projectRoot,
          directory: true,
          multiple: false,
          title: "KobitoKey_QWERTY フォルダを選択",
        });
        if (typeof selected === "string") {
          setProjectRoot(selected);
          setStatus("フォルダを選択しました");
        }
      } catch (error) {
        setStatus(`フォルダ選択でエラー: ${String(error)}`);
      }
      return;
    }

    // Browser: try the File System Access API (Chrome/Edge).
    const picker = (window as unknown as { showDirectoryPicker?: (options?: { mode?: string }) => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker;
    if (typeof picker === "function") {
      try {
        const handle = await picker.call(window, { mode: "readwrite" });
        await loadProjectFromDirectoryHandle(handle);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setStatus(`フォルダ選択でエラー: ${String(error)}`);
      }
      return;
    }

    // Fallback: trigger a hidden <input webkitdirectory>.
    folderInputRef.current?.click();
  }

  async function loadProjectFromDirectoryHandle(handle: FileSystemDirectoryHandle) {
    try {
      const project = await readProjectFromDirectoryHandle(handle);
      setProjectRoot(handle.name);
      setProjectDirHandle(handle);
      setFiles(project);
      resetFirmwareEditHistory(project);
      captureSavedProject(project);
      setFixtureError("");
      setFirmwareIsSample(false);
      setStatus(`フォルダ "${handle.name}" を読み込みました`);
    } catch (error) {
      setStatus(`読み込み失敗: ${String(error)}`);
    }
  }

  async function loadProjectFromFileList(fileList: FileList) {
    try {
      const project = await readProjectFromFileList(fileList);
      setProjectRoot(project.rootLabel);
      setProjectDirHandle(null);
      setFiles(project.files);
      resetFirmwareEditHistory(project.files);
      captureSavedProject(project.files);
      setFixtureError("");
      setFirmwareIsSample(false);
      setStatus(`フォルダ "${project.rootLabel}" を読み込みました(直接書き戻し不可・保存時はダウンロードになります)`);
    } catch (error) {
      setStatus(`読み込み失敗: ${String(error)}`);
    }
  }

  function resetFirmwareEdits() {
    if (!files || keymapDiff.length === 0) {
      setStatus("リセットする firmware 編集はありません");
      return;
    }

    setFiles({
      ...files,
      keymap: savedProject.keymap,
      leftOverlay: savedProject.leftOverlay,
      rightOverlay: savedProject.rightOverlay,
    });
    setActiveLayerIndex(0);
    setSelectedKeyIndex(0);
    setSelectedComboId(null);
    setBrowserFirmwareDiffReviewed(false);
    setBrowserFirmwareCommitSha(null);
    setBrowserFirmwareCommitUrl("");
    setBrowserFirmwareRunId(null);
    setBrowserFirmwareRunUrl("");
    setBrowserFirmwareBuildStatus("idle");
    setBrowserFirmwareArtifacts(null);
    setBrowserFirmwareArtifactSource(null);
    clearBrowserFirmwareResetDone();
    setBrowserFirmwareLeftFlashed(false);
    setBrowserFirmwareRightFlashed(false);
    setBuildStatus("編集を読み込み時点に戻しました");
    setStatus("firmware 編集を読み込み時点に戻しました");
  }

  function selectFirmwareWorkbenchTab(tab: WorkbenchTabId) {
    setWorkbenchTab(tab);
    if (tab !== "build") {
      setLastEditWorkbenchTab(tab);
    }
  }

  function openFirmwareBuildFlash() {
    commitPendingFirmwareKeyDraft();
    if (workbenchTab !== "build") {
      setLastEditWorkbenchTab(workbenchTab);
    }
    setWorkbenchTab("build");
  }

  function closeFirmwareBuildFlash() {
    setWorkbenchTab(lastEditWorkbenchTab === "build" ? "combos" : lastEditWorkbenchTab);
  }

  const updateFirmwareBindingDraft = React.useCallback((binding: string) => {
    pendingFirmwareBindingRef.current = binding;
    setBindingDraft(binding);
  }, []);

  function toggleFirmwareBuildFlash() {
    if (workbenchTab === "build") {
      closeFirmwareBuildFlash();
      return;
    }
    openFirmwareBuildFlash();
  }

  function commitPendingFirmwareKeyDraft() {
    if (isDirectMode || !files || !activeLayer) {
      return;
    }

    const nextBinding = pendingFirmwareBindingRef.current.trim();
    if (sameBinding(nextBinding, selectedBinding)) {
      return;
    }

    setFiles((current) => {
      if (!current) {
        return current;
      }
      const currentLayer = parseKeymap(current.keymap).layers[activeLayerIndex];
      if (!currentLayer) {
        return current;
      }
      return {
        ...current,
        keymap: updateLayerBinding(current.keymap, currentLayer, selectedKeyIndex, nextBinding),
      };
    });
    setBindingDraft(nextBinding);
    setStatus(`Layer ${activeLayerIndex} / Key ${selectedKeyIndex + 1} の未反映のキー編集を Build & Flash 前に反映しました`);
  }

  async function applyBinding(nextBinding: string) {
    const trimmedBinding = nextBinding.trim();
    if (isDirectMode) {
      stageDirectBinding(trimmedBinding);
      return;
    }

    if (!files || !activeLayer) {
      return;
    }
    if (sameBinding(trimmedBinding, selectedBinding)) {
      setBindingDraft(trimmedBinding);
      setStatus(`Layer ${activeLayerIndex} / Key ${selectedKeyIndex + 1} は変更なしです`);
      return;
    }

    setFiles((current) => {
      if (!current) {
        return current;
      }
      const currentLayer = parseKeymap(current.keymap).layers[activeLayerIndex];
      if (!currentLayer) {
        return current;
      }
      return {
        ...current,
        keymap: updateLayerBinding(current.keymap, currentLayer, selectedKeyIndex, trimmedBinding),
      };
    });
    setBindingDraft(trimmedBinding);
    setStatus(`Layer ${activeLayerIndex} / Key ${selectedKeyIndex + 1} を ${formatBindingForDisplay(trimmedBinding)} に変更しました（未保存）`);
    advanceAfterKeyPick(trimmedBinding);
  }

  function stageDirectBinding(nextBinding: string) {
    if (!directKeymap) {
      const message = "Direct Mode で device を読み込んでから編集してください";
      showToast("error", message);
      setStatus(message);
      return;
    }

    const from = normalizeDirectBindingForDisplay(directKeymap.layers[activeLayerIndex]?.bindings[selectedKeyIndex] ?? "");
    const draftKey = directKeyDraftKey(activeLayerIndex, selectedKeyIndex);
    const trimmedBinding = nextBinding.trim();
    const isUnchanged = sameBinding(trimmedBinding, from);
    setBindingDraft(trimmedBinding);
    setDirectKeyDrafts((current) => {
      const next = { ...current };
      if (isUnchanged) {
        delete next[draftKey];
      } else {
        next[draftKey] = {
          layerIndex: activeLayerIndex,
          keyIndex: selectedKeyIndex,
          from,
          to: trimmedBinding,
        };
      }
      return next;
    });
    const message = isUnchanged
      ? `Layer ${activeLayerIndex} / Key ${selectedKeyIndex + 1} の下書きを取り消しました`
      : `Layer ${activeLayerIndex} / Key ${selectedKeyIndex + 1} を書き込み予定に追加しました`;
    setDirectKeyWriteFeedback({ kind: "idle", message });
    showToast(isUnchanged ? "info" : "success", message);
    setStatus(message);
    if (!isUnchanged) {
      advanceAfterKeyPick(trimmedBinding);
    }
  }

  function applyDirectFirmwareDiffs(targetDiffs: DirectFirmwareKeyDiff[] = directFirmwareDiffs) {
    if (!files || targetDiffs.length === 0) {
      return;
    }

    setFiles((current) =>
      current
        ? {
            ...current,
            keymap: applyDirectFirmwareKeyDiffsToSource(current.keymap, targetDiffs),
          }
        : current,
    );
    setStatus(`Direct keymap の差分 ${targetDiffs.length} keys を firmware keymap に取り込みました`);
  }

  function createLayer() {
    if (!canEditLayerStructure || !files) {
      return;
    }

    const index = layers.length;
    const id = nextLayerId(layers);
    const label = `Layer ${index}`;
    setFiles((current) =>
      current
        ? {
            ...current,
            keymap: addLayer(current.keymap, {
              id,
              label,
              bindings: Array.from({ length: kobitoKeyPhysicalLayout.length }, () => "&trans"),
            }),
          }
        : current,
    );
    setActiveLayerIndex(index);
    setSelectedKeyIndex(0);
    setSelectedComboId(null);
    setStatus(`${label} を追加しました`);
  }

  function duplicateLayer() {
    if (!canEditLayerStructure || !files || !activeLayer) {
      return;
    }

    const id = nextLayerId(layers, `${activeLayer.id}_copy`);
    const label = `${activeLayer.label} Copy`;
    setFiles((current) =>
      current
        ? {
            ...current,
            keymap: addLayer(current.keymap, {
              id,
              label,
              bindings: activeLayer.bindings,
            }),
          }
        : current,
    );
    setActiveLayerIndex(layers.length);
    setSelectedKeyIndex(0);
    setSelectedComboId(null);
    setStatus(`${label} を複製しました`);
  }

  function removeActiveLayer() {
    if (!canEditLayerStructure || !files || !activeLayer) {
      return;
    }

    if (layers.length <= 1) {
      setStatus("最後の layer は削除できません");
      return;
    }

    if (activeLayerIndex !== layers.length - 1) {
      setStatus("layer 削除は番号参照のずれを避けるため最後の layer のみ対応しています");
      return;
    }

    if (activeLayerReferences.length > 0) {
      setStatus(`参照中の layer は削除できません: ${formatLayerReferenceSummary(activeLayerReferences)}`);
      return;
    }

    setFiles((current) => {
      if (!current) {
        return current;
      }
      const currentLayer = parseKeymap(current.keymap).layers[activeLayerIndex];
      if (!currentLayer) {
        return current;
      }
      return {
        ...current,
        keymap: deleteLayer(current.keymap, currentLayer),
      };
    });
    setActiveLayerIndex(Math.max(0, layers.length - 2));
    setSelectedKeyIndex(0);
    setSelectedComboId(null);
    setStatus(`${activeLayer.label} を削除しました`);
  }

  function applyDirectFirmwareComboDiffs(targetDiffs: DirectFirmwareComboDiff[] = directFirmwareComboDiffs) {
    if (!files || directComboSource !== "device" || targetDiffs.length === 0) {
      return;
    }

    setFiles((current) =>
      current
        ? {
            ...current,
            keymap: applyDirectFirmwareComboDiffsToSource(current.keymap, targetDiffs),
          }
        : current,
    );
    setStatus(`Direct Combo の差分 ${targetDiffs.length} 件を firmware keymap に取り込みました`);
  }

  async function detectStudioPorts() {
    const ports = await invoke<StudioPort[]>("list_studio_ports");
    setStudioPorts(ports);
    setSelectedStudioPort((current) => current || ports[0]?.path || "");
    return ports;
  }

  async function detectStudioBluetoothDevices() {
    const devices = await invoke<StudioBluetoothDevice[]>("list_studio_bluetooth_devices");
    setStudioBluetoothDevices(devices);
    setSelectedBluetoothDevice((current) => current || devices[0]?.deviceId || "");
    return devices;
  }

  async function refreshStudioPorts() {
    if (!isDesktopRuntime) {
      setStatus("ブラウザの接続ダイアログを開きます。表示された device を選択してください。");
      await connectStudioDevice(studioConnectionKind);
      return;
    }

    try {
      const [portsResult, bluetoothResult] = await Promise.allSettled([
        detectStudioPorts(),
        detectStudioBluetoothDevices(),
      ]);
      const portCount = portsResult.status === "fulfilled" ? portsResult.value.length : 0;
      const bluetoothCount = bluetoothResult.status === "fulfilled" ? bluetoothResult.value.length : 0;
      const errors = [portsResult, bluetoothResult]
        .filter((result): result is PromiseRejectedResult => result.status === "rejected")
        .map((result) => formatError(result.reason));
      setStatus(
        errors.length > 0
          ? `Studio device candidates: USB ${portCount} / Bluetooth ${bluetoothCount} (${errors.join(" / ")})`
          : `Studio device candidates: USB ${portCount} / Bluetooth ${bluetoothCount}`,
      );
    } catch (error) {
      setStatus(`Studio device 検出失敗: ${String(error)}`);
    }
  }

  function applyStudioConnection(session: StudioConnectionSession) {
    setDirectKeymap(session.keymap);
    setDirectKeyDrafts({});
    setDirectTrackball(null);
    setDirectTrackballError("");
    setDirectCombos([]);
    setDirectComboDrafts({});
    setDirectComboSource("none");
    setDirectComboError("");
    setDirectMaxCombos(0);
    directWriteRequestRef.current += 1;
    setDirectKeyWriteFeedback({ kind: "idle", message: "" });
    setSelectedStudioPort(session.label);
    if (session.kind === "bluetooth") {
      setSelectedBluetoothDevice(session.label);
    }
    setStudioConnectionKind(session.kind);
    setStudioConnectionState("connected");
    setStudioConnectionError(null);
    setEditorMode("direct");
    setActiveLayerIndex(0);
    setSelectedKeyIndex(0);
    setSelectedComboId(null);
    setStatus(`${session.deviceName || "ZMK device"} に ${session.kind.toUpperCase()} で接続しました`);
  }

  async function connectStudioDevice(kind: StudioConnectionKind) {
    setStudioConnectionKind(kind);
    setStudioConnectionState("connecting");
    setStudioConnectionError(null);

    if (!isDesktopRuntime) {
      try {
        const session = await connectWebStudioDevice(kind);
        applyStudioConnection({
          kind: session.kind,
          label: session.label,
          deviceName: session.keymap.deviceName,
          serialNumber: session.keymap.serialNumber,
          lockState: session.keymap.lockState,
          keymap: session.keymap,
        });
      } catch (error) {
        const issue = formatDirectConnectionIssue({
          kind,
          runtime: "web",
          error,
          prefix: kind === "usb" ? "Web Serial 接続失敗" : "Web Bluetooth 接続失敗",
        });
        setStudioConnectionState("error");
        setStudioConnectionError(issue);
        setStatus(formatDirectConnectionStatus(issue));
      }
      return;
    }

    let portPath = selectedStudioPort;
    if (kind === "usb") {
      try {
        const ports = await detectStudioPorts();
        const selectedUsbPort = ports.find((port) => port.path === selectedStudioPort && port.portKind === "usb");
        portPath = selectedUsbPort?.path || ports.find((port) => port.portKind === "usb")?.path || ports[0]?.path || "";
        setSelectedStudioPort(portPath);
      } catch (error) {
        const issue = formatDirectConnectionIssue({
          kind,
          runtime: "desktop",
          error,
          prefix: "Studio device 検出失敗",
        });
        setStudioConnectionState("error");
        setStudioConnectionError(issue);
        setStatus(formatDirectConnectionStatus(issue));
        return;
      }
    }

    if (kind === "usb" && !portPath) {
      const issue = formatDirectConnectionIssue({
        kind,
        runtime: "desktop",
        error: "Studio device が見つかりません。",
        prefix: "Direct USB 接続失敗",
      });
      setStudioConnectionState("error");
      setStudioConnectionError(issue);
      setStatus(formatDirectConnectionStatus(issue));
      return;
    }

    if (kind === "bluetooth") {
      let bluetoothDeviceId = selectedBluetoothDevice;
      if (!selectedBluetoothDevice) {
        try {
          const devices = await detectStudioBluetoothDevices();
          bluetoothDeviceId = devices[0]?.deviceId || "";
          setSelectedBluetoothDevice(bluetoothDeviceId);
        } catch {
          // Let the backend return the actionable Bluetooth error message.
        }
      }
      portPath = bluetoothDeviceId;
    }

    try {
      const session = await invoke<DesktopStudioConnection>("connect_studio_device", {
        kind,
        portPath: portPath || null,
      });
      applyStudioConnection({
        kind: session.kind,
        label: session.portPath || session.transport,
        deviceName: session.keymap.deviceName,
        serialNumber: session.keymap.serialNumber,
        lockState: session.keymap.lockState,
        keymap: session.keymap,
      });
    } catch (error) {
      const issue = formatDirectConnectionIssue({
        kind,
        runtime: "desktop",
        error,
        prefix: `Direct ${kind.toUpperCase()} 接続失敗`,
      });
      setStudioConnectionState("error");
      setStudioConnectionError(issue);
      setStatus(formatDirectConnectionStatus(issue));
    }
  }

  async function readStudioDevice(kind: StudioConnectionKind = studioConnectionKind) {
    await connectStudioDevice(kind);
  }

  async function disconnectStudioDevice() {
    if (!isDesktopRuntime) {
      try {
        disconnectWebStudioDevice();
      } catch {
        // best-effort
      }
    } else {
      try {
        await invoke("disconnect_studio_device");
      } catch {
        // command may not exist yet on older builds; safe to ignore
      }
    }
    setDirectKeymap(null);
    setDirectKeyDrafts({});
    setDirectTrackball(null);
    setDirectTrackballError("");
    setDirectCombos([]);
    setDirectComboSource("none");
    setDirectMaxCombos(0);
    directWriteRequestRef.current += 1;
    setDirectKeyWriteFeedback({ kind: "idle", message: "" });
    setStudioConnectionState("disconnected");
    setStudioConnectionError(null);
    setStatus("device を切断しました");
  }

  async function writeDirectKeyDrafts(targetDrafts: DirectKeyDraft[] = directKeyDraftList) {
    if (targetDrafts.length === 0) {
      const message = "未書き込みの key 変更はありません";
      showToast("info", message);
      setStatus(message);
      return;
    }

    if (directDeviceOperation) {
      showToast("info", `${directDeviceOperation}中です。終わってから書き込んでください`);
      return;
    }

    const requestId = ++directWriteRequestRef.current;
    const currentKeymap = directKeymap;
    if (!currentKeymap) {
      const message = "Direct Mode で device を読み込んでから書き込んでください";
      setDirectKeyWriteFeedback({ kind: "error", message });
      showToast("error", message);
      setStatus(message);
      return;
    }

    if (!isDesktopRuntime) {
      if (!supportsWebStudioConnection(studioConnectionKind)) {
        const message = "このブラウザは現在の Direct 接続方式に対応していません。";
        setDirectKeyWriteFeedback({ kind: "error", message });
        showToast("error", message);
        setStatus(message);
        return;
      }
    }

    if (isDesktopRuntime && !selectedStudioPort) {
      const message = "Direct Mode で接続中の device がありません";
      setDirectKeyWriteFeedback({ kind: "error", message });
      showToast("error", message);
      setStatus(message);
      return;
    }

    try {
      const writes = targetDrafts.map((draft) => {
        const directLayer = currentKeymap.layers[draft.layerIndex];
        if (!directLayer) {
          throw new Error(`Layer ${draft.layerIndex} が見つかりません`);
        }
        return { layerId: directLayer.id, keyPosition: draft.keyIndex, binding: draft.to };
      });
      const writingMessage = `${targetDrafts.length} keys をまとめて書き込み中です`;
      setDirectKeyWriteFeedback({ kind: "writing", message: writingMessage, binding: targetDrafts[0]?.to ?? "" });
      showToast("writing", writingMessage);
      const nextKeymap = await writeDirectKeysToDevice(writes);
      if (requestId !== directWriteRequestRef.current) return;
      setDirectKeymap(nextKeymap);
      setDirectKeyDrafts((current) => {
        const next = { ...current };
        for (const draft of targetDrafts) {
          delete next[directKeyDraftKey(draft.layerIndex, draft.keyIndex)];
        }
        return next;
      });
      setBindingDraft(nextKeymap.layers[activeLayerIndex]?.bindings[selectedKeyIndex] ?? "");
      const message = `Key 変更 ${targetDrafts.length} 件を実機へ書き込み、1 回で保存しました`;
      setDirectKeyWriteFeedback({ kind: "success", message });
      showToast("success", message);
      setStatus(message);
    } catch (error) {
      if (requestId !== directWriteRequestRef.current) return;
      // The device discards a partly staged batch, so nothing was written.
      const message = `${isDesktopRuntime ? "Direct" : "Web Direct"} 書き込み失敗: ${formatError(error)}。実機の keymap は変更していません`;
      setDirectKeyWriteFeedback({ kind: "error", message });
      showToast("error", message);
      setStatus(message);
    }
  }

  async function writeDirectKeysToDevice(writes: WebStudioKeyWrite[]): Promise<StudioKeymap> {
    if (!isDesktopRuntime) {
      return writeWebStudioKeys(writes);
    }

    return invoke<StudioKeymap>("write_studio_keys", {
      kind: studioConnectionKind,
      portPath: selectedStudioPort,
      writes,
    });
  }

  function invokeDirectDevice(command: string, args: Record<string, unknown> = {}): Promise<StudioKeymap> {
    return invoke<StudioKeymap>(command, { kind: studioConnectionKind, portPath: selectedStudioPort, ...args });
  }

  /**
   * Run one device operation (layer edit, save, restore, ...) and show the
   * keymap the device returns. Returns false when it did not run or failed.
   */
  async function runDirectDeviceOperation(
    label: string,
    operation: () => Promise<StudioKeymap>,
    successMessage: string | ((keymap: StudioKeymap) => string),
  ): Promise<boolean> {
    if (!directKeymap || studioConnectionState !== "connected") {
      showToast("error", "Direct Mode で device に接続してから操作してください");
      return false;
    }
    if (directDeviceOperation) {
      return false;
    }
    setDirectDeviceOperation(label);
    showToast("writing", `${label}中です`);
    try {
      const keymap = await operation();
      setDirectKeymap(keymap);
      const message = typeof successMessage === "function" ? successMessage(keymap) : successMessage;
      showToast("success", message);
      setStatus(message);
      return true;
    } catch (error) {
      const message = `${label}に失敗しました: ${formatError(error)}`;
      showToast("error", message);
      setStatus(message);
      return false;
    } finally {
      setDirectDeviceOperation("");
    }
  }

  function saveDirectDeviceChanges() {
    void runDirectDeviceOperation(
      "実機の未保存変更を保存",
      () => (isDesktopRuntime ? invokeDirectDevice("save_studio_changes") : saveWebStudioDeviceChanges()),
      "実機の未保存変更を保存しました",
    );
  }

  function discardDirectDeviceChanges() {
    void runDirectDeviceOperation(
      "実機の未保存変更を破棄",
      () => (isDesktopRuntime ? invokeDirectDevice("discard_studio_changes") : discardWebStudioDeviceChanges()),
      "実機の未保存変更を破棄し、保存済みの keymap に戻しました",
    );
  }

  async function renameDirectLayer(name: string) {
    const layer = directKeymap?.layers[activeLayerIndex];
    const trimmed = name.trim();
    if (!layer || !trimmed) {
      return;
    }
    const renamed = await runDirectDeviceOperation(
      "レイヤー名を変更",
      () =>
        isDesktopRuntime
          ? invokeDirectDevice("rename_studio_layer", { layerId: layer.id, name: trimmed })
          : renameWebStudioLayer(layer.id, trimmed),
      `Layer ${activeLayerIndex} の名前を「${trimmed}」に変更しました`,
    );
    if (renamed) {
      setIsRenamingDirectLayer(false);
    }
  }

  async function addDirectLayer() {
    const added = await runDirectDeviceOperation(
      "レイヤーを追加",
      () => (isDesktopRuntime ? invokeDirectDevice("add_studio_layer") : addWebStudioLayer()),
      (keymap) => `Layer ${keymap.layers.length - 1} を実機に追加しました`,
    );
    if (added && directKeymap) {
      setActiveLayerIndex(directKeymap.layers.length);
      setSelectedKeyIndex(0);
    }
  }

  async function removeDirectLayer() {
    const layerIndex = activeLayerIndex;
    const removed = await runDirectDeviceOperation(
      "レイヤーを削除",
      () =>
        isDesktopRuntime
          ? invokeDirectDevice("remove_studio_layer", { layerIndex })
          : removeWebStudioLayer(layerIndex),
      `Layer ${layerIndex} を実機から削除しました`,
    );
    if (removed) {
      setActiveLayerIndex(Math.max(0, layerIndex - 1));
      setSelectedKeyIndex(0);
    }
  }

  async function moveDirectLayer(offset: -1 | 1) {
    const startIndex = activeLayerIndex;
    const destIndex = startIndex + offset;
    const moved = await runDirectDeviceOperation(
      "レイヤーを並べ替え",
      () =>
        isDesktopRuntime
          ? invokeDirectDevice("move_studio_layer", { startIndex, destIndex })
          : moveWebStudioLayer(startIndex, destIndex),
      `Layer ${startIndex} を ${destIndex} 番目に移動しました`,
    );
    if (moved) {
      setActiveLayerIndex(destIndex);
    }
  }

  function exportDirectKeymapBackup() {
    if (!directKeymap) {
      return;
    }
    const backup = createDirectKeymapBackup(directKeymap);
    const blob = new Blob([`${JSON.stringify(backup, null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = directKeymapBackupFileName(backup);
    link.click();
    URL.revokeObjectURL(url);
    const message = `実機の keymap (${backup.layers.length} layers) をバックアップしました`;
    showToast("success", message);
    setStatus(message);
  }

  function blockDirectOperationForDrafts(): boolean {
    if (directKeyDraftList.length === 0) {
      return false;
    }
    showToast("error", "未書き込みのキー変更を書き込むか破棄してから操作してください");
    return true;
  }

  async function restoreDirectKeymapBackup(file: File) {
    if (!directKeymap || blockDirectOperationForDrafts()) {
      return;
    }
    let backup;
    try {
      backup = parseDirectKeymapBackup(await file.text());
    } catch (error) {
      showToast("error", `復元できません: ${formatError(error)}`);
      return;
    }
    const restoreBackup = backup;
    let skippedLayerCount = 0;
    await runDirectDeviceOperation(
      "バックアップから復元",
      async () => {
        let keymap = directKeymap;
        // Add layers the backup has but the device does not, as far as free slots allow.
        const missing = Math.max(0, restoreBackup.layers.length - keymap.layers.length);
        const addable = Math.min(missing, keymap.availableLayers ?? 0);
        for (let index = 0; index < addable; index += 1) {
          keymap = isDesktopRuntime ? await invokeDirectDevice("add_studio_layer") : await addWebStudioLayer();
        }
        const plan = planDirectKeymapRestore(restoreBackup, keymap);
        skippedLayerCount = plan.missingLayerCount;
        for (const rename of plan.renames) {
          keymap = isDesktopRuntime
            ? await invokeDirectDevice("rename_studio_layer", { layerId: rename.layerId, name: rename.name })
            : await renameWebStudioLayer(rename.layerId, rename.name);
        }
        if (plan.keyWrites.length > 0) {
          keymap = await writeDirectKeysToDevice(
            plan.keyWrites.map((write) => ({
              layerId: write.layerId,
              keyPosition: write.keyPosition,
              binding: write.binding,
            })),
          );
        }
        return keymap;
      },
      () =>
        skippedLayerCount > 0
          ? `バックアップから復元しました。空きがないため ${skippedLayerCount} layers は復元できませんでした`
          : "バックアップから復元しました",
    );
  }

  function resetDirectDeviceSettings() {
    if (blockDirectOperationForDrafts()) {
      return;
    }
    void runDirectDeviceOperation(
      "実機の設定を初期化",
      () => (isDesktopRuntime ? invokeDirectDevice("reset_studio_settings") : resetWebStudioSettings()),
      "実機の Studio 設定を初期化し、ファームウェアの keymap に戻しました",
    ).then((reset) => {
      if (reset) {
        setActiveLayerIndex(0);
      }
    });
  }

  function lockDirectDevice() {
    void runDirectDeviceOperation("実機をロック", lockWebStudioDevice, "実機をロックしました");
  }

  function discardDirectKeyDrafts(targetDrafts: DirectKeyDraft[] = directKeyDraftList) {
    if (targetDrafts.length === 0) {
      return;
    }
    setDirectKeyDrafts((current) => {
      const next = { ...current };
      for (const draft of targetDrafts) {
        delete next[directKeyDraftKey(draft.layerIndex, draft.keyIndex)];
      }
      return next;
    });
    setBindingDraft(directKeymap?.layers[activeLayerIndex]?.bindings[selectedKeyIndex] ?? "");
    const message = `Key 変更 ${targetDrafts.length} 件を破棄しました`;
    setDirectKeyWriteFeedback({ kind: "idle", message });
    showToast("info", message);
    setStatus(message);
  }

  async function refreshDirectTrackballSettings(
    kind: StudioConnectionKind = studioConnectionKind,
    portPath: string = selectedStudioPort,
    options: { silent?: boolean } = {},
  ) {
    if (!directKeymap && !portPath && isDesktopRuntime) {
      if (!options.silent) {
        setStatus("Direct Mode で接続中の device がありません");
      }
      return;
    }

    try {
      setDirectTrackballError("");
      const settings = isDesktopRuntime
        ? await invoke<DirectTrackballSettings>("read_studio_trackball_settings", {
            kind,
            portPath: portPath || null,
          })
        : await readWebTrackballSettings();
      setDirectTrackball(settings);
      if (!options.silent) {
        setStatus(`Trackball 設定を ${kind.toUpperCase()} から読み込みました`);
      }
    } catch (error) {
      const errorMessage = formatError(error);
      setDirectTrackballError(errorMessage);
      setDirectTrackball(null);
      if (!options.silent) {
        setStatus(`Trackball 読み込み失敗: ${errorMessage}`);
      }
    }
  }

  async function saveDirectTrackballSettings(settings: DirectTrackballSettings) {
    if (!directKeymap && isDesktopRuntime) {
      setStatus("Direct Mode で接続中の device がありません");
      return;
    }

    try {
      const nextSettings = isDesktopRuntime
        ? await invoke<DirectTrackballSettings>("write_studio_trackball_settings", {
            kind: studioConnectionKind,
            portPath: selectedStudioPort || null,
            settings,
          })
        : await writeWebTrackballSettings(settings);
      setDirectTrackball(nextSettings);
      setDirectTrackballError("");
      setStatus("Trackball 設定を実機へ保存し、再読み込みしました");
    } catch (error) {
      const errorMessage = formatError(error);
      setDirectTrackballError(errorMessage);
      setStatus(`Trackball 保存失敗: ${errorMessage}`);
    }
  }

  async function refreshDirectCombos(
    kind: StudioConnectionKind = studioConnectionKind,
    portPath: string = selectedStudioPort,
    options: { silent?: boolean } = {},
  ) {
    if (!portPath && isDesktopRuntime) {
      if (!options.silent) {
        setStatus("Direct Mode で接続中の device がありません");
      }
      return;
    }

    setDirectComboError("");
    if (!options.silent) {
      setStatus("Combo を実機から読み込み中...");
    }

    try {
      const comboSet = isDesktopRuntime
        ? await invoke<StudioComboSet>("read_studio_combos", {
            kind,
            portPath: portPath || null,
          })
        : await readWebStudioCombos();
      applyDirectComboSet(comboSet, "device");
      if (!options.silent) {
        setStatus(`Combo ${comboSet.combos.length} 件を実機から読み込みました`);
      }
    } catch (error) {
      const errorMessage = formatError(error);
      setDirectComboError(errorMessage);
      const fallbackApplied = applyFirmwareComboFallback();
      if (!options.silent) {
        setStatus(
          fallbackApplied
            ? `Direct Combo 読み込み失敗: ${errorMessage}。Firmware keymap の Combo を表示しています。`
            : `Combo 読み込み失敗: ${errorMessage}`,
        );
      }
    }
  }

  async function createDirectCombo() {
    const keyPositions = defaultComboKeyPositions(selectedKeyIndex);
    await writeDirectComboCommand("add_studio_combo", {
      combo: {
        binding: "&kp ESC",
        keyPositions,
        timeoutMs: 50,
        requirePriorIdleMs: 0,
        layerMask: 0xffffffff,
        slowRelease: false,
      },
    });
  }

  async function saveDirectCombo(combo: KeymapCombo, input: ComboFormValue) {
    const keyPositions = parseDisplayKeyPositions(input.keyPositions);
    if (keyPositions.length < 2) {
      setStatus("combo には2つ以上のキーが必要です");
      return;
    }

    const directCombo = directCombos.find((candidate) => candidate.id === combo.id);
    if (!directCombo) {
      setStatus("Direct Combo の対象が見つかりません");
      return;
    }

    await writeDirectComboCommand("set_studio_combo", {
      index: directCombo.index,
      combo: {
        binding: input.binding,
        keyPositions,
        timeoutMs: input.timeoutMs,
        requirePriorIdleMs: directCombo.requirePriorIdleMs,
        layerMask: directCombo.layerMask,
        slowRelease: directCombo.slowRelease,
      },
    });
  }

  function stageDirectCombo(combo: KeymapCombo, input: ComboFormValue, options: { silent?: boolean } = {}) {
    const keyPositions = parseDisplayKeyPositions(input.keyPositions);
    if (keyPositions.length < 2) {
      if (!options.silent) {
        setStatus("combo には2つ以上のキーが必要です");
      }
      return;
    }

    const directCombo = directCombos.find((candidate) => candidate.id === combo.id);
    if (!directCombo) {
      if (!options.silent) {
        setStatus("Direct Combo の対象が見つかりません");
      }
      return;
    }

    const nextCombo: DirectCombo = {
      ...directCombo,
      binding: input.binding,
      keyPositions,
      timeoutMs: input.timeoutMs,
    };
    setDirectComboDrafts((current) => {
      if (sameDirectComboDraft(directCombo, nextCombo)) {
        if (!current[combo.id]) {
          return current;
        }
        const next = { ...current };
        delete next[combo.id];
        return next;
      }
      if (current[combo.id] && sameDirectComboDraft(current[combo.id], nextCombo)) {
        return current;
      }
      return {
        ...current,
        [combo.id]: nextCombo,
      };
    });
    setSelectedComboId(combo.id);
    if (!options.silent) {
      setStatus(`${combo.id} の編集内容を書き込み予定に追加しました`);
    }
  }

  async function removeDirectCombo(combo: KeymapCombo) {
    const directCombo = directCombos.find((candidate) => candidate.id === combo.id);
    if (!directCombo) {
      setStatus("Direct Combo の対象が見つかりません");
      return;
    }

    await writeDirectComboCommand("remove_studio_combo", {
      index: directCombo.index,
    });
  }

  async function writeDirectComboCommand(command: string, payload: Record<string, unknown>) {
    if (!directKeymap || (isDesktopRuntime && !selectedStudioPort)) {
      setStatus("Direct Mode で接続中の device がありません");
      return;
    }
    if (directComboSource === "firmware") {
      setStatus("Firmware keymap 参照中のため、Direct Combo 書き込みはできません。");
      return;
    }

    try {
      const comboSet = isDesktopRuntime
        ? await invoke<StudioComboSet>(command, {
            kind: studioConnectionKind,
            portPath: selectedStudioPort || null,
            ...payload,
          })
        : await writeWebDirectComboCommand(command, payload);
      applyDirectComboSet(comboSet, "device");
      setDirectComboError("");
      setStatus("Combo を実機へ保存し、再読み込みしました");
    } catch (error) {
      const errorMessage = formatError(error);
      setDirectComboError(errorMessage);
      setStatus(`Direct Combo 書き込み失敗: ${errorMessage}`);
    }
  }

  async function writeWebDirectComboCommand(command: string, payload: Record<string, unknown>): Promise<StudioComboSet> {
    if (command === "add_studio_combo") {
      return addWebStudioCombo(payload.combo as Parameters<typeof addWebStudioCombo>[0]);
    }
    if (command === "set_studio_combo") {
      return setWebStudioCombo(payload.index as number, payload.combo as Parameters<typeof setWebStudioCombo>[1]);
    }
    if (command === "remove_studio_combo") {
      return removeWebStudioCombo(payload.index as number);
    }
    throw new Error(`Unsupported Web Direct Combo command: ${command}`);
  }

  function applyDirectComboSet(comboSet: StudioComboSet, source: DirectComboSource) {
    const nextCombos = comboSet.combos.map((combo) => ({
      id: combo.id,
      index: combo.index,
      binding: combo.binding,
      keyPositions: combo.keyPositions,
      timeoutMs: combo.timeoutMs,
      requirePriorIdleMs: combo.requirePriorIdleMs,
      layerMask: combo.layerMask,
      slowRelease: combo.slowRelease,
      blockStart: combo.index,
      blockEnd: combo.index,
    }));
    setDirectCombos(nextCombos);
    setDirectComboDrafts({});
    setDirectComboSource(source);
    if (source === "device") {
      setDirectComboError("");
    }
    setDirectMaxCombos(comboSet.maxCombos);
    setSelectedComboId((current) => current && nextCombos.some((combo) => combo.id === current) ? current : null);
  }

  function applyFirmwareComboFallback(): boolean {
    if (firmwareParsedKeymap.combos.length === 0) {
      return false;
    }
    applyDirectComboSet(firmwareCombosToStudioSet(firmwareParsedKeymap.combos), "firmware");
    return true;
  }

  function saveCombo(combo: KeymapCombo, input: ComboFormValue) {
    if (!files) {
      return;
    }

    const keyPositions = parseDisplayKeyPositions(input.keyPositions);
    if (keyPositions.length < 2) {
      setStatus("combo には2つ以上のキーが必要です");
      return;
    }

    setFiles((current) => {
      if (!current) {
        return current;
      }
      const currentCombo = parseKeymap(current.keymap).combos.find((candidate) => candidate.id === combo.id);
      if (!currentCombo) {
        return current;
      }
      return {
        ...current,
        keymap: updateCombo(current.keymap, currentCombo, {
          id: combo.id,
          binding: input.binding,
          keyPositions,
          timeoutMs: input.timeoutMs,
        }),
      };
    });
    setSelectedComboId(combo.id);
    setStatus(`${combo.id} の編集を保存しました`);
  }

  function createCombo() {
    if (!files) {
      return;
    }

    const id = nextComboId(combos);
    const keyPositions = defaultComboKeyPositions(selectedKeyIndex);
    setFiles((current) =>
      current
        ? {
            ...current,
            keymap: addCombo(current.keymap, {
              id,
              binding: "&kp ESC",
              keyPositions,
              timeoutMs: 50,
            }),
          }
        : current,
    );
    setSelectedComboId(id);
    setStatus(`${id} を追加しました`);
  }

  function removeCombo(combo: KeymapCombo) {
    if (!files) {
      return;
    }

    setFiles((current) => {
      if (!current) {
        return current;
      }
      const currentCombo = parseKeymap(current.keymap).combos.find((candidate) => candidate.id === combo.id);
      if (!currentCombo) {
        return current;
      }
      return {
        ...current,
        keymap: deleteCombo(current.keymap, currentCombo),
      };
    });
    setSelectedComboId(null);
    setStatus(`${combo.id} を削除しました`);
  }

  function applyTrackballSettings(nextSettings: EditableTrackballSettings) {
    if (!files) {
      return;
    }

    let leftOverlay = files.leftOverlay;
    let rightOverlay = files.rightOverlay;

    leftOverlay = updateOptionalBlockNumberSetting(leftOverlay, "tb_left", "cpi", nextSettings.leftCpi);
    rightOverlay = updateOptionalBlockNumberSetting(rightOverlay, "tb_right", "cpi", nextSettings.rightCpi);
    leftOverlay = updateOptionalBlockNumberSetting(leftOverlay, "pointer_accel", "min-factor", nextSettings.pointerMinFactor);
    leftOverlay = updateOptionalBlockNumberSetting(leftOverlay, "pointer_accel", "max-factor", nextSettings.pointerMaxFactor);
    leftOverlay = updateOptionalBlockNumberSetting(
      leftOverlay,
      "pointer_accel",
      "speed-threshold",
      nextSettings.pointerSpeedThreshold,
    );
    leftOverlay = updateOptionalBlockNumberSetting(
      leftOverlay,
      "pointer_accel",
      "acceleration-exponent",
      nextSettings.pointerAccelerationExponent,
    );
    leftOverlay = updateOptionalBlockNumberSetting(
      leftOverlay,
      "pointer_accel_right",
      "min-factor",
      nextSettings.rightPointerMinFactor,
    );
    leftOverlay = updateOptionalBlockNumberSetting(
      leftOverlay,
      "pointer_accel_right",
      "max-factor",
      nextSettings.rightPointerMaxFactor,
    );
    leftOverlay = updateOptionalBlockNumberSetting(
      leftOverlay,
      "pointer_accel_right",
      "speed-threshold",
      nextSettings.rightPointerSpeedThreshold,
    );
    leftOverlay = updateOptionalBlockNumberSetting(
      leftOverlay,
      "pointer_accel_right",
      "acceleration-exponent",
      nextSettings.rightPointerAccelerationExponent,
    );
    leftOverlay = updateOptionalBlockNumberSetting(leftOverlay, "gesture_keybind", "threshold", nextSettings.gestureThreshold);
    leftOverlay = updateOptionalBlockNumberSetting(leftOverlay, "tab_keybind", "threshold", nextSettings.tabThreshold);
    leftOverlay = updateOptionalBlockNumberSetting(leftOverlay, "desktop_keybind", "threshold", nextSettings.desktopThreshold);

    setFiles((current) =>
      current
        ? {
            ...current,
            leftOverlay,
            rightOverlay,
          }
        : current,
    );
    setStatus("トラックボール編集を保存しました");
  }

  async function triggerBuild() {
    try {
      await invoke<string>("trigger_github_build", { root: projectRoot, repoUrl: firmwareRepoUrl });
      setBuildStatus(`build workflow を起動しました: ${firmwareRepoLabel}`);
    } catch (error) {
      setBuildStatus(`起動失敗: ${String(error)}`);
    }
  }

  async function checkFirmwareBuildReady(): Promise<FirmwareBuildCheck | null> {
    try {
      const result = await invoke<FirmwareBuildCheck>("check_firmware_build_ready", {
        root: projectRoot,
        repoUrl: firmwareRepoUrl,
      });
      setFirmwareBuildCheck(result);
      const failed = result.items.filter((item) => !item.ok);
      setBuildStatus(
        result.ok
          ? "Build 前提チェック OK"
          : `Build 前提チェック NG: ${failed.map((item) => item.label).join(", ")}`,
      );
      return result;
    } catch (error) {
      setBuildStatus(`Build 前提チェック失敗: ${formatError(error)}`);
      return null;
    }
  }

  async function savePushAndTriggerBuild() {
    if (!files) {
      setBuildStatus("保存対象のファイルがありません");
      return;
    }
    if (!files.keymapPath) {
      setBuildStatus("Save & Build はローカル firmware repository を開いているデスクトップ版で使えます");
      return;
    }

    try {
      const check = await checkFirmwareBuildReady();
      if (!check?.ok) {
        return;
      }
      const result = await invoke<FirmwareBuildStart>("save_commit_push_and_trigger_build", {
        root: projectRoot,
        repoUrl: firmwareRepoUrl,
        keymap: files.keymap,
        leftOverlay: files.leftOverlay,
        rightOverlay: files.rightOverlay,
      });
      captureSavedProject(files);
      setBuildStatus(
        result.committed
          ? `保存、commit、push、build 起動が完了しました: ${firmwareRepoLabel}`
          : `変更なしのため commit は省略し、build workflow を起動しました: ${firmwareRepoLabel}`,
      );
    } catch (error) {
      setBuildStatus(`保存/commit/push/build 失敗: ${formatError(error)}`);
    }
  }

  async function refreshBuildStatus() {
    try {
      const output = await invoke<string>("latest_github_run", { root: projectRoot, repoUrl: firmwareRepoUrl });
      setBuildStatus(formatRunStatus(output));
    } catch (error) {
      setBuildStatus(`確認失敗: ${String(error)}`);
    }
  }

  async function downloadArtifacts() {
    try {
      const output = await invoke<string>("download_latest_artifact", { root: projectRoot, repoUrl: firmwareRepoUrl });
      const {
        bootloaderVolumes: nextVolumes,
        firmwareUf2Targets: targets,
      } = await readFlashTargets();
      setFirmwareFlashError("");
      setBuildStatus(
        output ||
          `最新成功 build の artifact を取得しました。left ${targets.left ? "OK" : "未検出"} / right ${
            targets.right ? "OK" : "未検出"
          } / bootloader ${nextVolumes.length} 件${targets.manifestPath ? " / manifest OK" : ""}`,
      );
    } catch (error) {
      setBuildStatus(`artifact 取得失敗: ${String(error)}`);
    }
  }

  function requireBrowserFirmwareRef(): GitHubRepositoryRef | null {
    if (!browserFirmwareRepoRef) {
      setBuildStatus("GitHub repository URL を owner/repo 形式で指定してください");
      return null;
    }
    if (!browserGithubToken.trim()) {
      setBuildStatus("GitHub token を入力してください");
      return null;
    }
    if (!browserFirmwareBranchRef) {
      setBuildStatus("GitHub branch を入力してください");
      return null;
    }
    return browserFirmwareRepoRef;
  }

  function beginBrowserFirmwareOperation(operation: BrowserFirmwareOperation): boolean {
    if (browserFirmwareOperationRef.current !== "idle") {
      setBuildStatus(`${browserFirmwareOperationLabel(browserFirmwareOperationRef.current)} が完了してから次の操作をしてください`);
      return false;
    }
    browserFirmwareOperationRef.current = operation;
    setBrowserFirmwareOperation(operation);
    return true;
  }

  function endBrowserFirmwareOperation(operation: BrowserFirmwareOperation) {
    if (browserFirmwareOperationRef.current === operation) {
      browserFirmwareOperationRef.current = "idle";
      setBrowserFirmwareOperation("idle");
    }
  }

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

  async function loadBrowserFirmwareProject() {
    const ref = requireBrowserFirmwareRef();
    if (!ref) return;
    if (keymapDiff.length > 0) {
      setBuildStatus("現在の firmware 編集を上書きしないため GitHub 読み込みを止めました。Commit & Build するか、編集をリセットしてから読み込んでください");
      return;
    }
    if (!beginBrowserFirmwareOperation("load")) return;

    try {
      setBuildStatus(`GitHub から ${formatGitHubRepositoryRef(ref)} / ${browserFirmwareBranchRef} を読み込み中`);
      const snapshot = await readGitHubFirmwareProjectSnapshot(ref, browserFirmwareBranchRef, {
        token: browserGithubToken,
      });
      const project = snapshot.files;
      setProjectRoot(formatGitHubRepositoryRef(ref));
      setProjectDirHandle(null);
      setFiles(project);
      resetFirmwareEditHistory(project);
      captureSavedProject(project);
      setFixtureError("");
      setFirmwareIsSample(false);
      setBrowserFirmwareFilesLoadedFromGitHub(true);
      setBrowserFirmwareCommitSha(null);
      setBrowserFirmwareCommitUrl("");
      setBrowserFirmwareLoadedHeadSha(snapshot.headSha);
      setBrowserFirmwareRunId(null);
      setBrowserFirmwareRunUrl("");
      setBrowserFirmwareBuildStatus("idle");
      setBrowserFirmwareArtifacts(null);
      setBrowserFirmwareArtifactSource(null);
      setFirmwareFlashError("");
      clearBrowserFirmwareResetDone();
      setBrowserFirmwareLeftFlashed(false);
      setBrowserFirmwareRightFlashed(false);
      setBuildStatus(`GitHub から firmware files を読み込みました: ${formatGitHubRepositoryRef(ref)}`);
    } catch (error) {
      setBuildStatus(`GitHub firmware 読み込み失敗: ${formatError(error)}`);
    } finally {
      endBrowserFirmwareOperation("load");
    }
  }

  async function commitAndDispatchBrowserFirmwareBuild() {
    const ref = requireBrowserFirmwareRef();
    if (!ref || !files) return;
    if (!browserFirmwareReadiness.canCommit) {
      setBuildStatus(browserFirmwareReadiness.blockers[0] ?? "Commit 前の条件が揃っていません");
      return;
    }

    if (!browserFirmwareLoadedHeadSha) {
      setBuildStatus("GitHub から読み込み直してから commit してください");
      return;
    }
    if (!beginBrowserFirmwareOperation("commit-build")) return;

    let commit: Awaited<ReturnType<typeof commitGitHubFirmwareFiles>>;
    try {
      setBuildStatus("GitHub に commit を作成しています");
      commit = await commitGitHubFirmwareFiles({
        ref,
        branch: browserFirmwareBranchRef,
        expectedHeadSha: browserFirmwareLoadedHeadSha,
        files,
        options: { token: browserGithubToken },
      });
      setBrowserFirmwareCommitSha(commit.commitSha);
      setBrowserFirmwareCommitUrl(commit.htmlUrl);
      setBrowserFirmwareLoadedHeadSha(commit.commitSha);
      setBrowserFirmwareRunId(null);
      setBrowserFirmwareRunUrl("");
      setBrowserFirmwareBuildStatus("queued");
      setBrowserFirmwareArtifacts(null);
      setBrowserFirmwareArtifactSource(null);
      setFirmwareFlashError("");
      clearBrowserFirmwareResetDone();
      setBrowserFirmwareLeftFlashed(false);
      setBrowserFirmwareRightFlashed(false);
      captureSavedProject(files);
    } catch (error) {
      setBrowserFirmwareBuildStatus("failure");
      setBuildStatus(`GitHub commit 失敗: ${formatError(error)}`);
      endBrowserFirmwareOperation("commit-build");
      return;
    }

    try {
      await dispatchBrowserFirmwareBuildForCommit(ref, commit.commitSha);
      setBuildStatus(`commit と build 起動が完了しました: ${commit.commitSha.slice(0, 7)}`);
    } catch (error) {
      setBrowserFirmwareBuildStatus("failure");
      setBuildStatus(
        `commit は完了しましたが build 起動に失敗しました: ${formatError(error)}。Build 起動で再試行できます`,
      );
    } finally {
      endBrowserFirmwareOperation("commit-build");
    }
  }

  async function triggerBrowserFirmwareBuild() {
    const ref = requireBrowserFirmwareRef();
    if (!ref || !browserFirmwareCommitSha) {
      setBuildStatus("commit 作成後に build を起動できます");
      return;
    }
    if (!browserFirmwareReadiness.canBuild) {
      setBuildStatus(browserFirmwareReadiness.blockers[0] ?? "Build 起動条件が揃っていません");
      return;
    }
    if (!beginBrowserFirmwareOperation("build")) return;

    try {
      await dispatchBrowserFirmwareBuildForCommit(ref, browserFirmwareCommitSha);
    } catch (error) {
      setBrowserFirmwareBuildStatus("failure");
      setBuildStatus(`GitHub build 起動失敗: ${formatError(error)}`);
    } finally {
      endBrowserFirmwareOperation("build");
    }
  }

  async function dispatchBrowserFirmwareBuildForCommit(ref: GitHubRepositoryRef, commitSha: string) {
    setBuildStatus("GitHub Actions build を起動しています");
    setBrowserFirmwareRunId(null);
    setBrowserFirmwareRunUrl("");
    setBrowserFirmwareBuildStatus("queued");
    setBrowserFirmwareArtifacts(null);
    setBrowserFirmwareArtifactSource(null);
    setFirmwareFlashError("");
    clearBrowserFirmwareResetDone();
    setBrowserFirmwareLeftFlashed(false);
    setBrowserFirmwareRightFlashed(false);
    await dispatchGitHubFirmwareBuild(ref, browserFirmwareBranchRef, { token: browserGithubToken });
    setBuildStatus(`build workflow を起動しました: ${commitSha.slice(0, 7)}`);
  }

  async function refreshBrowserFirmwareBuildRun() {
    const ref = requireBrowserFirmwareRef();
    if (!ref || !browserFirmwareCommitSha) {
      setBuildStatus("commit 作成後に build run を確認できます");
      return;
    }
    if (!beginBrowserFirmwareOperation("refresh-run")) return;

    try {
      const run = await findGitHubFirmwareBuildRun(ref, browserFirmwareBranchRef, browserFirmwareCommitSha, {
        token: browserGithubToken,
      });
      if (!run) {
        setBuildStatus("対象 commit の GitHub Actions run はまだ見つかりません");
        return;
      }
      setBrowserFirmwareRunId(run.id);
      setBrowserFirmwareRunUrl(run.htmlUrl);
      setBrowserFirmwareBuildStatus(mapGitHubRunStatus(run.status, run.conclusion));
      setBuildStatus(`GitHub Actions: ${run.status} / ${run.conclusion ?? "pending"} / run ${run.id}`);
    } catch (error) {
      setBuildStatus(`GitHub Actions 確認失敗: ${formatError(error)}`);
    } finally {
      endBrowserFirmwareOperation("refresh-run");
    }
  }

  async function downloadBrowserFirmwareArtifacts() {
    const ref = requireBrowserFirmwareRef();
    if (!ref || browserFirmwareRunId === null || !browserFirmwareCommitSha) {
      setBuildStatus("成功した build run を確認してから artifact を取得してください");
      return;
    }
    if (!canAttemptBrowserFirmwareArtifactDownload) {
      setBuildStatus("GitHub token / repository / branch / run を確認してから artifact を取得してください");
      return;
    }
    if (!beginBrowserFirmwareOperation("download-artifact")) return;
    // Drop previously verified UF2 bytes before revalidating the run/artifact.
    setBrowserFirmwareArtifacts(null);
    setBrowserFirmwareArtifactSource(null);
    clearBrowserFirmwareResetDone();
    setBrowserFirmwareLeftFlashed(false);
    setBrowserFirmwareRightFlashed(false);

    try {
      const artifacts = await downloadGitHubFirmwareArtifacts(
        ref,
        browserFirmwareRunId,
        { token: browserGithubToken },
        {
          expectedHeadSha: browserFirmwareCommitSha,
          expectedHeadBranch: browserFirmwareBranchRef,
          requireSuccess: true,
        },
      );
      setBrowserFirmwareArtifacts(artifacts);
      setBrowserFirmwareArtifactSource("github");
      setBrowserFirmwareBuildStatus("success");
      setFirmwareFlashError("");
      setBuildStatus(
        `artifact を取得しました: left ${artifacts.targets.left ? "OK" : "未検出"} / reset ${
          artifacts.targets.reset ? "OK" : "未検出"
        } / right ${
          artifacts.targets.right ? "OK" : "未検出"
        }${artifacts.manifestPath ? " / manifest OK" : ""}`,
      );
    } catch (error) {
      setBuildStatus(`GitHub artifact 取得失敗: ${formatError(error)}`);
    } finally {
      endBrowserFirmwareOperation("download-artifact");
    }
  }

  async function importBrowserFirmwareArtifactFolder() {
    if (typeof window.showDirectoryPicker !== "function") {
      setBuildStatus("Artifact フォルダ選択は Chrome / Edge の File System Access API が必要です");
      return;
    }
    if (!beginBrowserFirmwareOperation("import-artifact")) return;

    try {
      const handle = await window.showDirectoryPicker({
        mode: "read",
        startIn: browserFirmwareArtifactFolderHandleRef.current ?? "downloads",
      });
      browserFirmwareArtifactFolderHandleRef.current = handle;
      const artifacts = await readLocalFirmwareArtifactsFromDirectoryHandle(handle);
      setBrowserFirmwareArtifacts(artifacts);
      setBrowserFirmwareArtifactSource("folder");
      setFirmwareFlashError("");
      clearBrowserFirmwareResetDone();
      setBrowserFirmwareLeftFlashed(false);
      setBrowserFirmwareRightFlashed(false);
      setFlashSide("left");
      setBuildStatus(
        `artifact フォルダから UF2 を読み込みました: left ${artifacts.targets.left ? "OK" : "未検出"} / reset ${
          artifacts.targets.reset ? "OK" : "未検出"
        } / right ${
          artifacts.targets.right ? "OK" : "未検出"
        }`,
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setBuildStatus("artifact フォルダ選択をキャンセルしました");
        return;
      }
      setBuildStatus(`artifact フォルダ読み込み失敗: ${formatError(error)}`);
    } finally {
      endBrowserFirmwareOperation("import-artifact");
    }
  }

  async function copyBrowserFirmwareUf2(side: FlashSide) {
    setFirmwareFlashError("");
    if (!canFlashFirmwareSide(browserFirmwareReadiness, side)) {
      const message = browserFirmwareReadiness.blockers[0] ?? `${sideLabel(side)} 側を書き込む条件が揃っていません`;
      setFirmwareFlashError(message);
      setBuildStatus(message);
      return;
    }
    if (typeof window.showDirectoryPicker !== "function") {
      const message = "このブラウザではフォルダ選択による直接コピーが使えません。デスクトップ版を使ってください";
      setFirmwareFlashError(message);
      setBuildStatus(message);
      return;
    }
    if (!beginBrowserFirmwareOperation("flash")) return;

    try {
      const step = nextFlashStep(side, browserFirmwareResetDoneRef.current[side]);
      const isFirmwarePhase = step.phase === "firmware";
      const target = browserFirmwareUf2Target(step.target);
      if (!target) {
        const message = isFirmwarePhase ? `${sideLabel(side)} UF2 が見つかりません` : "reset UF2 が artifact に見つかりません";
        setFirmwareFlashError(message);
        setBuildStatus(message);
        return;
      }

      const phaseLabel = isFirmwarePhase ? `${sideLabel(side)} firmware` : "reset";
      setBuildStatus(`${sideLabel(side)} 側の bootloader ドライブを選択してください: ${phaseLabel} UF2`);
      const handle = await window.showDirectoryPicker({ mode: "readwrite" });
      await assertUf2BootloaderDirectory(handle);
      if (!(await requestFlashConfirmation({ kind: "write", side, uf2Name: target.name, volumeName: handle.name }))) {
        setBuildStatus(`${phaseLabel} UF2 の直接コピーをキャンセルしました`);
        return;
      }

      setBuildStatus(`${phaseLabel} UF2 を ${handle.name} にコピーしています`);
      const writeResult = await writeBrowserUf2ToDirectoryHandle(handle, target);
      const retrySuffix = writeResult.attempts > 1 ? `（${writeResult.attempts} 回目で成功）` : "";
      const writeSuffix = `${retrySuffix}${writeResult.ambiguousEject ? "。bootloader が再起動してドライブが消えたため書き込み完了とみなしました。動作しない場合は reset からやり直してください" : ""}`;
      setFirmwareFlashError("");
      if (!isFirmwarePhase) {
        setBrowserFirmwareSideResetDone(side, true);
        setBuildStatus(
          `reset UF2 を ${handle.name} に直接コピーしました${writeSuffix}。5 秒ほど待って設定の消去が終わってから、もう一度 ${sideLabel(side)} 側を bootloader に入れて、同じボタンで firmware UF2 をコピーしてください`,
        );
        return;
      }

      markBrowserFirmwareSideFlashed(side);
      setBrowserFirmwareSideResetDone(side, false);
      setBuildStatus(browserFirmwareFlashCompleteMessage(side, `${handle.name} に直接コピーしました${writeSuffix}`));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setBuildStatus(`${sideLabel(side)} UF2 の直接コピーをキャンセルしました`);
        return;
      }
      const message = `${sideLabel(side)} UF2 の直接コピー失敗: ${formatError(error)}`;
      setFirmwareFlashError(message);
      setBuildStatus(message);
    } finally {
      endBrowserFirmwareOperation("flash");
    }
  }

  function browserFirmwareUf2Target(side: FlashSide | "reset") {
    const targetName = browserFirmwareArtifacts?.targets[side];
    return targetName ? browserFirmwareArtifacts?.files.find((file) => file.name === targetName) ?? null : null;
  }

  function markBrowserFirmwareSideFlashed(side: FlashSide) {
    if (side === "left") {
      setBrowserFirmwareLeftFlashed(true);
      if (!browserFirmwareRightFlashed) {
        setFlashSide("right");
      }
    } else {
      setBrowserFirmwareRightFlashed(true);
      if (!browserFirmwareLeftFlashed) {
        setFlashSide("left");
      }
    }
  }

  function browserFirmwareFlashCompleteMessage(side: FlashSide, result: string) {
    return side === "left"
      ? `Left UF2: ${result}。次は USB を右側へ差し替え、右側を bootloader にして reset UF2 から直接コピーします。`
      : `Right UF2: ${result}。左右の書き込みが完了しました。`;
  }

  function requestFlashConfirmation(request: Omit<FlashConfirmationRequest, "id">): Promise<boolean> {
    flashConfirmationResolverRef.current?.(false);
    return new Promise((resolve) => {
      flashConfirmationResolverRef.current = resolve;
      setFlashConfirmation({
        ...request,
        id: Date.now(),
        uf2Name: request.uf2Name.split("/").pop() ?? request.uf2Name,
        volumeName: request.volumeName ? request.volumeName.split("/").pop() ?? request.volumeName : undefined,
      });
    });
  }

  function resolveFlashConfirmation(confirmed: boolean) {
    flashConfirmationResolverRef.current?.(confirmed);
    flashConfirmationResolverRef.current = null;
    setFlashConfirmation(null);
  }

  async function readFlashTargets() {
    const targets = await invoke<FirmwareFlashTargets>("resolve_firmware_flash_targets", { root: projectRoot });
    const nextFirmwareTargets = firmwareTargetsFromResolved(targets);
    setUf2Files(targets.uf2Files);
    setBootloaderVolumes(targets.bootloaderVolumes);
    setFirmwareUf2Targets(nextFirmwareTargets);
    setSelectedUf2((current) =>
      current && targets.uf2Files.includes(current)
        ? current
        : targets.leftUf2 ?? targets.rightUf2 ?? targets.uf2Files[0] ?? "",
    );
    setSelectedVolume((current) =>
      current && targets.bootloaderVolumes.includes(current)
        ? current
        : targets.bootloaderVolumes.length === 1
          ? targets.bootloaderVolumes[0]
          : "",
    );
    return {
      uf2Files: targets.uf2Files,
      bootloaderVolumes: targets.bootloaderVolumes,
      firmwareUf2Targets: nextFirmwareTargets,
    };
  }

  async function refreshFlashTargets() {
    try {
      const { uf2Files: nextUf2Files, bootloaderVolumes: nextVolumes } = await readFlashTargets();
      setFirmwareFlashError("");
      setBuildStatus(`UF2 ${nextUf2Files.length} 件 / bootloader ${nextVolumes.length} 件`);
    } catch (error) {
      const message = `UF2/volume 確認失敗: ${String(error)}`;
      setFirmwareFlashError(message);
      setBuildStatus(message);
    }
  }

  async function copySelectedUf2() {
    setFirmwareFlashError("");
    if (!selectedUf2 || !selectedVolume) {
      const message = "UF2 と bootloader volume を選択してください";
      setFirmwareFlashError(message);
      setBuildStatus(message);
      return;
    }

    const volumeName = selectedVolume.split("/").pop() ?? selectedVolume;
    const confirmed = await requestFlashConfirmation({
      kind: "write",
      side: flashSide,
      uf2Name: selectedUf2,
      volumeName,
    });
    if (!confirmed) {
      return;
    }

    try {
      const destination = await invoke<string>("copy_uf2_to_volume", {
        uf2Path: selectedUf2,
        volumePath: selectedVolume,
      });
      setFirmwareFlashError("");
      setBuildStatus(`書き込みコピー完了: ${destination}`);
    } catch (error) {
      const message = `UF2 コピー失敗: ${String(error)}`;
      setFirmwareFlashError(message);
      setBuildStatus(message);
    }
  }

  async function copyWizardUf2(side: FlashSide) {
    setFirmwareFlashError("");
    const uf2Path = firmwareUf2Targets[side];
    if (!uf2Path) {
      const message = `${sideLabel(side)} 用 UF2 が見つかりません。Artifact 取得を実行してください`;
      setFirmwareFlashError(message);
      setBuildStatus(message);
      return;
    }

    const volumePath = bootloaderVolumes.length === 1 ? bootloaderVolumes[0] : selectedVolume;
    if (!volumePath) {
      const message =
        bootloaderVolumes.length > 1
          ? `複数の bootloader volume が見つかりました。${sideLabel(side)} 側の Bootloader を選択してください`
          : `${sideLabel(side)} 側を bootloader に入れてから UF2 / Volume を更新してください`;
      setFirmwareFlashError(message);
      setBuildStatus(message);
      return;
    }

    const volumeName = volumePath.split("/").pop() ?? volumePath;
    const confirmed = await requestFlashConfirmation({ kind: "write", side, uf2Name: uf2Path, volumeName });
    if (!confirmed) {
      return;
    }

    try {
      const destination = await invoke<string>("copy_uf2_to_volume", { uf2Path, volumePath });
      const nextSide = side === "left" ? "right" : "left";
      setFlashSide(nextSide);
      setFirmwareFlashError("");
      setBuildStatus(`${sideLabel(side)} 側を書き込みました: ${destination}`);
    } catch (error) {
      const message = `${sideLabel(side)} 側の UF2 コピー失敗: ${formatError(error)}`;
      setFirmwareFlashError(message);
      setBuildStatus(message);
    }
  }

  if (isMobileUnsupported && !isDesktopRuntime) {
    return <MobileUnsupportedScreen />;
  }

  return (
    <main className="app-shell">
      <header className={`topbar ${isDirectMode ? "direct-active" : ""}`}>
        <div className="topbar-brand">
          <span className="brand-mark" aria-hidden="true" />
          <h1>KobitoKey Studio</h1>
          <span className="app-version-chip" title="KobitoKey Studio のアプリバージョン">v{APP_VERSION}</span>
        </div>
        <div className="mode-toggle" role="group" aria-label="Editor mode">
          <button
            type="button"
            className={editorMode === "firmware" ? "active" : ""}
            aria-pressed={editorMode === "firmware"}
            aria-controls="editor-workspace"
            onClick={() => setEditorMode("firmware")}
            title={
              isDesktopRuntime
                ? "keymap ファイルを編集してビルドします"
                : "keymap を編集し、GitHub でビルドして書き込みます"
            }
          >
            Firmware
          </button>
          <button
            type="button"
            className={editorMode === "direct" ? "active" : ""}
            aria-pressed={editorMode === "direct"}
            aria-controls="editor-workspace"
            onClick={() => setEditorMode("direct")}
            title="USB / Bluetooth で接続中の KobitoKey を直接編集します"
          >
            Direct
          </button>
        </div>
        {editorMode === "firmware" && isDesktopRuntime ? (
	            <div className="project-loader" role="group" aria-label="プロジェクトフォルダ">
              <label className="project-loader-field">
                <span className="project-loader-label">
                  プロジェクトフォルダ
                  {projectDirHandle ? (
                    <em className="project-loader-write-chip" title="このフォルダに直接保存されます">直接保存</em>
                  ) : null}
                </span>
                <input
                  id="firmware-project-root"
                  name="firmwareProjectRoot"
                  aria-label="KobitoKey_QWERTY フォルダのパス"
                  placeholder="例: ~/dev/KobitoKey_QWERTY"
                  title="keymap と overlay を読み書きするローカルフォルダ"
                  value={projectRoot}
                  onChange={(event) => {
                    setProjectRoot(event.target.value);
                    // Typed paths cannot map back to an FS handle, so the
                    // user has implicitly opted out of direct writes.
                    setProjectDirHandle(null);
                  }}
                />
              </label>
              <button
                type="button"
                className="project-loader-browse"
                onClick={chooseProjectFolder}
                title={isDesktopRuntime ? "ローカルフォルダを選ぶ" : "ブラウザでフォルダを選ぶ"}
              >
                <FolderOpen size={17} />
                参照…
              </button>
              <button
                type="button"
                className="primary project-loader-load"
                onClick={loadProject}
                title="このフォルダから keymap / overlay を読み込む"
              >
                <Download size={17} />
                読み込み
              </button>
              <input
                ref={folderInputRef}
                type="file"
                name="firmwareProjectFolder"
                /* eslint-disable @typescript-eslint/ban-ts-comment */
                /* @ts-ignore — non-standard but widely supported attribute */
                webkitdirectory=""
                directory=""
                multiple
                style={{ display: "none" }}
                onChange={(event) => {
                  const list = event.currentTarget.files;
                  if (list && list.length > 0) {
                    void loadProjectFromFileList(list);
                  }
                  event.currentTarget.value = "";
                }}
              />
            </div>
        ) : editorMode === "direct" && directKeymap ? (
            <div className="studio-loader connected-loader" role="group" aria-label="接続状態">
              <span className="connected-chip">
                {studioConnectionKind === "bluetooth" ? <Bluetooth size={14} /> : <Usb size={14} />}
                <strong>
                  {directKeymap.deviceName || (studioConnectionKind === "bluetooth" ? "Bluetooth device" : "USB device")}
                </strong>
                <em>{studioConnectionKind.toUpperCase()} 接続中</em>
              </span>
              <button
                type="button"
                className="connected-reload-button"
                onClick={() => readStudioDevice()}
                disabled={studioConnectionState === "connecting"}
                title="接続中のデバイスを再読み込み"
              >
                <RefreshCw size={17} />
                <span>再読み込み</span>
              </button>
              <button
                type="button"
                className="danger connected-disconnect-button"
                onClick={() => void disconnectStudioDevice()}
                disabled={studioConnectionState === "connecting"}
                title="デバイスを切断"
              >
                切断
              </button>
            </div>
        ) : null}
        <div className="topbar-spacer" />
        {showFirmwareWorkspace ? (
          <FirmwareWorkbenchActions
            activeTab={workbenchTab}
            buildFlashHint={isDesktopRuntime ? undefined : "Build & Flash ボタンから GitHub repository を読み込みます"}
            canRedo={canRedoFirmwareEdit}
            canReset={keymapDiff.length > 0}
            canSaveProject={Boolean(files)}
            canUndo={canUndoFirmwareEdit}
            diffCount={keymapDiff.length}
            onBuildFlash={toggleFirmwareBuildFlash}
            onRedo={() => redoFirmwareEdit() && setStatus("編集をやり直しました")}
            onReset={resetFirmwareEdits}
            onUndo={() => undoFirmwareEdit() && setStatus("編集を元に戻しました")}
            onSaveProject={saveProjectFiles}
            projectSaveMode={files?.keymapPath || projectDirHandle ? "save" : "export"}
          />
        ) : null}
        <div className="topbar-utilities" role="group" aria-label="表示とリンク">
          <ColorSchemeButton preference={colorSchemePreference} onChange={setColorSchemePreference} />
          <a
            className="icon-link"
            href={firmwareRepoHref}
            target="_blank"
            rel="noreferrer"
            title="Firmware repository を GitHub で開く"
            aria-label="GitHub"
          >
            <Github size={16} />
          </a>
          <a
            className="icon-link"
            href={USER_GUIDE_URL}
            target="_blank"
            rel="noreferrer"
            title="ユーザガイドを開く"
            aria-label="ユーザガイド"
          >
            <BookOpen size={16} />
          </a>
        </div>
      </header>

      <ToastViewport toast={toast} onDismiss={() => setToast(null)} />

      <div id="editor-workspace">
        {showDirectEmptyState ? (
          <DirectWelcome
            canUseWebBluetooth={canUseWebBluetooth}
            canUseWebUsb={canUseWebUsb}
            connectionError={studioConnectionError}
            connectionKind={studioConnectionKind}
            connectionState={studioConnectionState}
            isDesktopRuntime={isDesktopRuntime}
            ports={studioPorts}
            bluetoothDevices={studioBluetoothDevices}
            selectedBluetoothDevice={selectedBluetoothDevice}
            selectedPort={selectedStudioPort}
            onBluetoothDeviceChange={setSelectedBluetoothDevice}
            onConnect={connectStudioDevice}
            onPortChange={setSelectedStudioPort}
            onRefresh={refreshStudioPorts}
            onTransportChange={setStudioConnectionKind}
          />
        ) : showFirmwareLoadingState ? (
          <FirmwareProjectLoadingState status={status} />
        ) : showFirmwareEmptyState ? (
          <FirmwareProjectEmptyState status={status} onBuildFlash={openFirmwareBuildFlash} />
        ) : (
	      <section
	        className={`workspace ${isDirectMode ? "direct-workspace" : ""} ${
	          !isDirectMode && workbenchTab === "build" ? "firmware-build-workspace" : ""
	        } ${sidebarCollapsed ? "sidebar-collapsed" : ""} ${inspectorCollapsed ? "inspector-collapsed" : ""} ${drawerMotionClass}`}
      >
        <nav className="sidebar" aria-label="Layers">
          <div className="sidebar-heading">
            <DrawerToggle
              collapsed={sidebarCollapsed}
              label="レイヤー一覧"
              onToggle={toggleSidebarFromButton}
              side="left"
            />
            <h2>レイヤー</h2>
            {ENABLE_LAYER_STRUCTURE_EDITING && isDirectMode ? (
              <DirectLayerToolbar
                activeLayerIndex={activeLayerIndex}
                availableLayers={directKeymap?.availableLayers}
                blockReason={directLayerEditBlockReason}
                deleteBlockReason={
                  layers.length <= 1
                    ? "最後の layer は削除できません"
                    : activeLayerIndex !== layers.length - 1
                      ? "番号参照のずれを避けるため、最後の layer だけ削除できます"
                      : activeLayerReferences.length > 0
                        ? `参照中のため削除できません: ${formatLayerReferenceSummary(activeLayerReferences)}`
                        : ""
                }
                moveDownBlockReason={directMoveBlockReason(activeLayerIndex + 1)}
                moveUpBlockReason={directMoveBlockReason(activeLayerIndex - 1)}
                onAdd={() => void addDirectLayer()}
                onDelete={() => void removeDirectLayer()}
                onMove={(offset) => void moveDirectLayer(offset)}
                onRename={() => setIsRenamingDirectLayer(true)}
              />
            ) : ENABLE_LAYER_STRUCTURE_EDITING ? (
              <div className="layer-toolbar" role="group" aria-label="Layer controls">
                <button
                  type="button"
                  onClick={createLayer}
                  disabled={!canEditLayerStructure}
                  title={isDirectMode ? "Direct Mode では layer 構造を変更できません" : "末尾に空の layer を追加"}
                  aria-label="Layer を追加"
                >
                  <Plus size={15} />
                </button>
                <button
                  type="button"
                  onClick={duplicateLayer}
                  disabled={!canEditLayerStructure || !activeLayer}
                  title={isDirectMode ? "Direct Mode では layer 構造を変更できません" : "選択中の layer を複製"}
                  aria-label="選択中の layer を複製"
                >
                  <Copy size={15} />
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={removeActiveLayer}
                  disabled={!canDeleteActiveLayer}
                  title={
                    isDirectMode
                      ? "Direct Mode では layer 構造を変更できません"
                      : activeLayerDeletionBlockReason ||
                        "番号参照のずれを避けるため、最後の layer だけ削除できます"
                  }
                  aria-label="選択中の layer を削除"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ) : null}
          </div>
          {isDirectMode && isRenamingDirectLayer && activeLayer ? (
            <DirectLayerRenameForm
              key={`${activeLayerIndex}-${activeLayer.label}`}
              busy={Boolean(directDeviceOperation)}
              initialName={directKeymap?.layers[activeLayerIndex]?.name ?? activeLayer.label}
              layerIndex={activeLayerIndex}
              maxLength={directKeymap?.maxLayerNameLength || undefined}
              onCancel={() => setIsRenamingDirectLayer(false)}
              onSubmit={(name) => void renameDirectLayer(name)}
            />
          ) : null}
          <div className="layer-list">
            {layers.map((layer, index) => (
              <button
                type="button"
                key={layer.id}
                className={index === activeLayerIndex ? "active" : ""}
                onClick={() => setActiveLayerIndex(index)}
                title={index < 10 ? `${layer.label}（数字キー ${index}）` : layer.label}
              >
                <span>{index}</span>
                <em className="layer-name">{layer.label}</em>
              </button>
            ))}
          </div>
        </nav>

        <section
          ref={keyboardPanelRef}
          className={`keyboard-panel ${!isDirectMode && workbenchTab === "build" ? "firmware-build-mode" : ""}`}
          style={dockHeight === null ? undefined : ({ "--dock-height": `${dockHeight}px` } as React.CSSProperties)}
        >
          {isDirectMode && directKeymap?.hasUnsavedChanges && directKeyWriteFeedback.kind !== "writing" && !directDeviceOperation ? (
            <DirectDeviceUnsavedBanner onDiscard={discardDirectDeviceChanges} onSave={saveDirectDeviceChanges} />
          ) : null}
          <div className="panel-heading">
            <div className="panel-heading-title">
              <h2>{activeLayer?.label ?? "No layer"}</h2>
              <span>
                Layer {activeLayerIndex} · キーをクリックして編集
              </span>
            </div>
          </div>

          <KeyboardGrid
            combos={activeCombos}
            draftKeyIndexes={isDirectMode ? activeLayerDraftKeyIndexes : undefined}
            layer={activeLayer}
            selectedComboId={selectedComboId}
            selectedKeyIndex={selectedKeyIndex}
            onComboSelect={setSelectedComboId}
            onSelect={setSelectedKeyIndex}
          />

          {!isDirectMode && keymapParseWarnings.length > 0 ? (
            <KeymapParseWarningPanel warnings={keymapParseWarnings} />
          ) : null}

          {isDirectMode ? (
            <DirectPendingChangesBar
              canWrite={studioConnectionState === "connected"}
              changes={directKeyDraftList}
              isWriting={directKeyWriteFeedback.kind === "writing"}
              onDiscardAll={() => discardDirectKeyDrafts()}
              onDiscardSelected={() => selectedDirectKeyDraft && discardDirectKeyDrafts([selectedDirectKeyDraft])}
              onWriteAll={() => writeDirectKeyDrafts()}
              onWriteSelected={() => selectedDirectKeyDraft && writeDirectKeyDrafts([selectedDirectKeyDraft])}
              selectedDraft={selectedDirectKeyDraft}
            />
          ) : null}

          {isDirectMode || workbenchTab !== "build" ? (
            <DockResizer height={dockHeight} onChange={setDockHeight} panelRef={keyboardPanelRef} />
          ) : null}
          {isDirectMode ? (
            <DirectSummaryPanel
              busyOperation={directDeviceOperation}
              canLock={!isDesktopRuntime}
              canWriteDrafts={studioConnectionState === "connected"}
              connectionKind={studioConnectionKind}
              draftWriting={directKeyWriteFeedback.kind === "writing"}
              drafts={directKeyDraftList}
              firmwareComboDiffs={directFirmwareComboDiffs}
              firmwareDiffs={directFirmwareDiffs}
              firmwareIsSample={firmwareIsSample}
              keymap={directKeymap}
              onApplyFirmwareComboDiffs={applyDirectFirmwareComboDiffs}
              onApplyFirmwareDiffs={applyDirectFirmwareDiffs}
              onDiscardDrafts={(drafts) => discardDirectKeyDrafts(drafts)}
              onExportBackup={exportDirectKeymapBackup}
              onLock={lockDirectDevice}
              onReset={resetDirectDeviceSettings}
              onRestoreBackup={(file) => void restoreDirectKeymapBackup(file)}
              onSelectKey={(layerIndex, keyIndex) => {
                setActiveLayerIndex(layerIndex);
                setSelectedKeyIndex(keyIndex);
              }}
              onWriteDrafts={(drafts) => void writeDirectKeyDrafts(drafts)}
              portPath={selectedStudioPort}
            />
          ) : (
            <>
              {workbenchTab === "build" && !isDesktopRuntime ? (
                <BrowserFirmwareReleaseWorkbench
                  artifacts={browserFirmwareArtifacts}
                  branch={browserFirmwareBranch}
                  buildStatus={buildStatus}
                  busyOperation={browserFirmwareOperation}
                  canDownloadArtifacts={canAttemptBrowserFirmwareArtifactDownload}
                  commitSha={browserFirmwareCommitSha}
                  commitUrl={browserFirmwareCommitUrl}
                  flashError={firmwareFlashError}
                  flashSide={flashSide}
                  githubOAuthAvailable={Boolean(githubOAuthClientId())}
                  onBack={closeFirmwareBuildFlash}
                  resetDone={browserFirmwareResetDone}
                  readiness={browserFirmwareReadiness}
                  repoRef={browserFirmwareRepoRef}
                  repoUrl={firmwareRepoUrl}
                  runId={browserFirmwareRunId}
                  runUrl={browserFirmwareRunUrl}
                  token={browserGithubToken}
                  onBranchChange={setBrowserFirmwareBranch}
                  onCancelGithubConnection={cancelBrowserGithubConnection}
                  onClearToken={clearBrowserGithubToken}
                  onCommitBuild={commitAndDispatchBrowserFirmwareBuild}
                  onConnectGithub={connectBrowserGithub}
                  onCopyUf2={copyBrowserFirmwareUf2}
                  onDiffReviewed={() => setBrowserFirmwareDiffReviewed(true)}
                  onDownloadArtifacts={downloadBrowserFirmwareArtifacts}
                  onRedoReset={redoBrowserFirmwareReset}
                  onImportArtifactFolder={importBrowserFirmwareArtifactFolder}
                  onLoadProject={loadBrowserFirmwareProject}
                  onRefreshRun={refreshBrowserFirmwareBuildRun}
                  onRepoUrlChange={setFirmwareRepoUrl}
                  onTokenChange={setBrowserGithubToken}
                  onTriggerBuild={triggerBrowserFirmwareBuild}
                  userCode={browserGithubUserCode}
                  verificationUri={browserGithubVerificationUri}
                />
              ) : null}
              {workbenchTab === "build" && isDesktopRuntime ? (
                <BuildWorkbench
                  buildCheck={firmwareBuildCheck}
                  buildStatus={buildStatus}
                  flashSide={flashSide}
                  flashError={firmwareFlashError}
                  firmwareUf2Targets={firmwareUf2Targets}
                  firmwareRepoLabel={firmwareRepoLabel}
                  firmwareRepoUrl={firmwareRepoUrl}
                  uf2Files={uf2Files}
                  bootloaderVolumes={bootloaderVolumes}
                  selectedUf2={selectedUf2}
                  selectedVolume={selectedVolume}
                  onBack={closeFirmwareBuildFlash}
                  onSelectUf2={setSelectedUf2}
                  onSelectVolume={setSelectedVolume}
                  onCheckBuildReady={checkFirmwareBuildReady}
                  onFirmwareRepoUrlChange={setFirmwareRepoUrl}
                  onTriggerBuild={triggerBuild}
                  onSavePushBuild={savePushAndTriggerBuild}
                  onRefreshBuildStatus={refreshBuildStatus}
                  onDownloadArtifacts={downloadArtifacts}
                  onRefreshFlashTargets={refreshFlashTargets}
                  onFlashSideChange={setFlashSide}
                  onFlashWizardCopy={copyWizardUf2}
                  onCopySelectedUf2={copySelectedUf2}
                />
              ) : null}
              {workbenchTab !== "build" ? (
                <WorkbenchTabs
                  activeTab={workbenchTab}
                  onTabChange={selectFirmwareWorkbenchTab}
                  comboCount={combos.length}
                  diffCount={keymapDiff.length}
                >
                  {workbenchTab === "combos" ? (
                    <ComboWorkbench
                      combos={combos}
                      selectedCombos={selectedCombos}
                      selectedCombo={selectedCombo}
                      onSelect={setSelectedComboId}
                      onCreate={createCombo}
                      onDelete={removeCombo}
                      onSave={saveCombo}
                    />
                  ) : null}
                  {workbenchTab === "trackball" ? (
                    <TrackballWorkbench settings={trackball} onApply={applyTrackballSettings} />
                  ) : null}
                  {workbenchTab === "diff" ? <DiffWorkbench diffs={keymapDiff} /> : null}
                </WorkbenchTabs>
              ) : null}
            </>
          )}
        </section>

        {!isDirectMode && workbenchTab === "build" ? null : (
        <aside className="inspector">
          <div className="inspector-drawer-bar">
            <DrawerToggle
              collapsed={inspectorCollapsed}
              label="キー設定"
              onToggle={toggleInspectorFromButton}
              side="right"
            />
            {inspectorCollapsed ? (
              <button
                type="button"
                className="inspector-rail-label"
                onClick={toggleInspectorFromButton}
                title="キー設定を開く"
              >
                Key {selectedKeyIndex + 1}
              </button>
            ) : null}
          </div>
          {isDirectMode ? (
            <DirectInspectorTabs
              autoAdvance={autoAdvanceKey}
              binding={bindingDraft}
              onAutoAdvanceChange={updateAutoAdvanceKey}
              combos={activeCombos}
              comboSource={displayedDirectComboSource}
              comboError={directComboError}
              connectionState={studioConnectionState}
              maxCombos={displayedDirectMaxCombos}
	              canOpenFirmwareMode={true}
              keyIndex={selectedKeyIndex}
              onApply={applyBinding}
              onCreateCombo={createDirectCombo}
              onDeleteCombo={removeDirectCombo}
              onFirmwareMode={() => setEditorMode("firmware")}
              onPreviewCombo={stageDirectCombo}
              onRefreshCombos={() => refreshDirectCombos()}
              onSaveCombo={saveDirectCombo}
              onSelectCombo={setSelectedComboId}
              selectedCombo={selectedCombo}
              selectedCombos={selectedCombos}
              selectedBinding={selectedDeviceBinding}
              firmwareTrackball={trackball}
              canWriteCombos={Boolean(directKeymap)}
              canEditKey={Boolean(directKeymap)}
              keyWriteFeedback={directKeyWriteFeedback}
            />
          ) : (
	            <FirmwareKeyInspector
	              autoAdvance={autoAdvanceKey}
	              binding={bindingDraft}
	              canEdit={files !== null}
	              keyIndex={selectedKeyIndex}
	              onAutoAdvanceChange={updateAutoAdvanceKey}
	              onDraftChange={updateFirmwareBindingDraft}
	              onApplyBinding={applyBinding}
	              selectedBinding={selectedBinding}
		            />
          )}
        </aside>
        )}
	      </section>
	      )}
      </div>

      <FlashConfirmationDialog request={flashConfirmation} onResolve={resolveFlashConfirmation} />

      <footer className="statusbar">{status}</footer>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
