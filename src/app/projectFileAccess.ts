import { classifyUf2Artifacts } from "../lib/firmwareReleaseFlow";
import { type GitHubArtifactUf2, type GitHubFirmwareArtifacts } from "../lib/githubFirmwareClient";
import type { ProjectFiles } from "../lib/projectFiles";
import { ensureWritablePermission, revokeObjectUrlLater } from "./runtime";

// Layout of the three managed files inside a KobitoKey_QWERTY project.
// Keymap lives at config/KobitoKey.keymap and the overlay pair lives under
// config/boards/shields/KobitoKey/. Both the FS Access API helpers and the
// <input webkitdirectory> fallback follow this exact tree.
export const PROJECT_FILE_PATHS: Record<"keymap" | "leftOverlay" | "rightOverlay", string[]> = {
  keymap: ["config", "KobitoKey.keymap"],
  leftOverlay: ["config", "boards", "shields", "KobitoKey", "KobitoKey_left.overlay"],
  rightOverlay: ["config", "boards", "shields", "KobitoKey", "KobitoKey_right.overlay"],
};

export type FileSystemDirectoryHandleWithEntries = FileSystemDirectoryHandle & {
  entries: () => AsyncIterableIterator<[string, FileSystemDirectoryHandle | FileSystemFileHandle]>;
};

export async function resolveSubdirectoryHandle(
  root: FileSystemDirectoryHandle,
  segments: string[],
  create: boolean,
): Promise<FileSystemDirectoryHandle> {
  let current = root;
  for (const segment of segments) {
    current = await current.getDirectoryHandle(segment, { create });
  }
  return current;
}

export async function readLocalFirmwareArtifactsFromDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<GitHubFirmwareArtifacts> {
  const files = await readUf2FilesFromDirectoryHandle(handle);
  if (files.length === 0) {
    throw new Error(`${handle.name} に UF2 ファイルが見つかりません。GitHub Actions artifact を展開したフォルダを選んでください`);
  }

  return {
    files,
    targets: classifyUf2Artifacts(files.map((file) => file.name)),
  };
}

export async function readUf2FilesFromDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<GitHubArtifactUf2[]> {
  const files: GitHubArtifactUf2[] = [];
  await collectUf2FilesFromDirectoryHandle(handle, "", handle.name || "artifact folder", files);
  return files;
}

export async function collectUf2FilesFromDirectoryHandle(
  handle: FileSystemDirectoryHandle,
  prefix: string,
  artifactName: string,
  files: GitHubArtifactUf2[],
): Promise<void> {
  const directory = handle as FileSystemDirectoryHandleWithEntries;
  if (typeof directory.entries !== "function") {
    throw new Error("このブラウザでは artifact フォルダ内のファイル一覧を読めません");
  }

  for await (const [name, child] of directory.entries()) {
    const relativePath = prefix ? `${prefix}/${name}` : name;
    if (child.kind === "directory") {
      await collectUf2FilesFromDirectoryHandle(child, relativePath, artifactName, files);
      continue;
    }
    if (!name.toLowerCase().endsWith(".uf2")) {
      continue;
    }
    const file = await child.getFile();
    files.push({
      artifactName: `${artifactName} folder`,
      bytes: new Uint8Array(await file.arrayBuffer()),
      name: relativePath,
    });
  }
}

export async function writeProjectToDirectoryHandle(
  handle: FileSystemDirectoryHandle,
  files: ProjectFiles,
): Promise<void> {
  await ensureWritablePermission(handle);
  const targets: Array<[(keyof typeof PROJECT_FILE_PATHS), string]> = [
    ["keymap", files.keymap],
    ["leftOverlay", files.leftOverlay],
    ["rightOverlay", files.rightOverlay],
  ];
  for (const [slot, contents] of targets) {
    const segments = PROJECT_FILE_PATHS[slot];
    const dirSegments = segments.slice(0, -1);
    const filename = segments[segments.length - 1];
    const dir = await resolveSubdirectoryHandle(handle, dirSegments, true);
    const fileHandle = await dir.getFileHandle(filename, { create: true });
    const writable = await (fileHandle as unknown as { createWritable: () => Promise<FileSystemWritableFileStream> }).createWritable();
    try {
      await writable.write(contents);
    } catch (error) {
      // close() would commit the partially written swap file over the
      // original, so discard it and keep the existing file intact.
      await writable.abort().catch(() => undefined);
      throw error;
    }
    await writable.close();
  }
}

export function downloadBytes(filename: string, bytes: Uint8Array) {
  const url = URL.createObjectURL(new Blob([arrayBufferFromBytes(bytes)], { type: "application/octet-stream" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  revokeObjectUrlLater(url);
}

export function arrayBufferFromBytes(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export async function readProjectFromDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<ProjectFiles> {
  const project: ProjectFiles = { keymap: "", leftOverlay: "", rightOverlay: "" };
  const slots = Object.keys(PROJECT_FILE_PATHS) as Array<keyof typeof PROJECT_FILE_PATHS>;
  const missing: string[] = [];
  for (const slot of slots) {
    const segments = PROJECT_FILE_PATHS[slot];
    const dirSegments = segments.slice(0, -1);
    const filename = segments[segments.length - 1];
    try {
      const dir = await resolveSubdirectoryHandle(handle, dirSegments, false);
      const fileHandle = await dir.getFileHandle(filename, { create: false });
      const file = await fileHandle.getFile();
      project[slot] = await file.text();
    } catch {
      missing.push(segments.join("/"));
    }
  }
  if (missing.length > 0) {
    throw new Error(`ファイルが見つかりません: ${missing.join(", ")}`);
  }
  return project;
}

export async function readProjectFromFileList(list: FileList): Promise<{ files: ProjectFiles; rootLabel: string }> {
  // Map "config/KobitoKey.keymap" → slot, etc. Matching against the trailing
  // suffix lets us tolerate the optional <root>/ prefix that browsers include
  // in webkitRelativePath.
  const wanted: Array<[string, keyof typeof PROJECT_FILE_PATHS]> = (
    Object.entries(PROJECT_FILE_PATHS) as Array<[keyof typeof PROJECT_FILE_PATHS, string[]]>
  ).map(([slot, segments]) => [segments.join("/"), slot]);

  const files: ProjectFiles = { keymap: "", leftOverlay: "", rightOverlay: "" };
  const found = new Set<keyof typeof PROJECT_FILE_PATHS>();
  let rootLabel = "";
  for (const file of Array.from(list)) {
    const rel = (file as unknown as { webkitRelativePath?: string }).webkitRelativePath ?? file.name;
    const parts = rel.split("/");
    if (parts.length > 1 && !rootLabel) rootLabel = parts[0];
    for (const [suffix, slot] of wanted) {
      if (rel === suffix || rel.endsWith(`/${suffix}`)) {
        files[slot] = await file.text();
        found.add(slot);
        break;
      }
    }
  }
  const missing = (Object.keys(PROJECT_FILE_PATHS) as Array<keyof typeof PROJECT_FILE_PATHS>)
    .filter((slot) => !found.has(slot))
    .map((slot) => PROJECT_FILE_PATHS[slot].join("/"));
  if (missing.length > 0) {
    throw new Error(`ファイルが見つかりません: ${missing.join(", ")}`);
  }
  if (!rootLabel) rootLabel = "(選択フォルダ)";
  return { files, rootLabel };
}
