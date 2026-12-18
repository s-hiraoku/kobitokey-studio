import { describe, expect, it } from "vitest";
import {
  nextFlashStep,
  canFlashFirmwareSide,
  classifyUf2Artifacts,
  deriveFirmwareReleaseReadiness,
  type FirmwareReleaseState,
} from "./firmwareReleaseFlow";

const baseState: FirmwareReleaseState = {
  authenticated: false,
  branchSelected: false,
  repositorySelected: false,
  filesLoaded: false,
  hasLocalChanges: false,
  diffReviewed: false,
  commitSha: null,
  buildRunId: null,
  buildStatus: "idle",
  artifactFiles: [],
  leftFlashed: false,
  rightFlashed: false,
};

describe("classifyUf2Artifacts", () => {
  it("classifies left and right UF2 files by filename tokens", () => {
    expect(
      classifyUf2Artifacts([
        "/tmp/artifacts/KobitoKey_left.uf2",
        "/tmp/artifacts/KobitoKey_right.uf2",
        "/tmp/artifacts/settings_reset.uf2",
      ]),
    ).toEqual({
      left: "/tmp/artifacts/KobitoKey_left.uf2",
      reset: "/tmp/artifacts/settings_reset.uf2",
      right: "/tmp/artifacts/KobitoKey_right.uf2",
      unknown: [],
    });
  });

  it("keeps ambiguous and duplicate UF2 files out of the safe left/right slots", () => {
    expect(
      classifyUf2Artifacts([
        "KobitoKey.uf2",
        "KobitoKey_left.uf2",
        "KobitoKey_l.uf2",
        "notes.txt",
      ]),
    ).toEqual({
      left: "KobitoKey_left.uf2",
      reset: null,
      right: null,
      unknown: ["KobitoKey.uf2", "KobitoKey_l.uf2"],
    });
  });
});

describe("deriveFirmwareReleaseReadiness", () => {
  it("blocks at GitHub connection before any firmware release action", () => {
    expect(deriveFirmwareReleaseReadiness(baseState)).toMatchObject({
      step: "connect-github",
      nextAction: "GitHub で接続",
      canCommit: false,
      canBuild: false,
    });
  });

  it("allows commit only after files are changed and diff is reviewed", () => {
    const readiness = deriveFirmwareReleaseReadiness({
      ...baseState,
      authenticated: true,
      branchSelected: true,
      repositorySelected: true,
      filesLoaded: true,
      hasLocalChanges: true,
      diffReviewed: true,
    });

    expect(readiness).toMatchObject({
      step: "commit",
      canCommit: true,
      canBuild: false,
    });
  });

  it("blocks repository actions until a branch is selected", () => {
    const readiness = deriveFirmwareReleaseReadiness({
      ...baseState,
      authenticated: true,
      repositorySelected: true,
      filesLoaded: true,
      hasLocalChanges: true,
      diffReviewed: true,
    });

    expect(readiness).toMatchObject({
      step: "select-repository",
      nextAction: "Branch を入力",
      blockers: ["GitHub branch が未入力です"],
      canCommit: false,
      canBuild: false,
    });
  });

  it("continues to build after a commit even when the local diff has been saved", () => {
    const readiness = deriveFirmwareReleaseReadiness({
      ...baseState,
      authenticated: true,
      branchSelected: true,
      repositorySelected: true,
      filesLoaded: false,
      hasLocalChanges: false,
      diffReviewed: false,
      commitSha: "abc123",
    });

    expect(readiness).toMatchObject({
      step: "build",
      canCommit: false,
      canBuild: true,
    });
  });

  it("requires a new commit when files change after an earlier commit", () => {
    const readiness = deriveFirmwareReleaseReadiness({
      ...baseState,
      authenticated: true,
      branchSelected: true,
      repositorySelected: true,
      filesLoaded: true,
      hasLocalChanges: true,
      diffReviewed: false,
      commitSha: "old123",
      buildRunId: "987",
      buildStatus: "success",
      artifactFiles: ["KobitoKey_left.uf2", "KobitoKey_right.uf2"],
    });

    expect(readiness).toMatchObject({
      step: "review-diff",
      canBuild: false,
      canDownloadArtifact: false,
      canFlashLeft: false,
    });
  });

  it("closes both flash gates when files change after a partial flash", () => {
    const readiness = deriveFirmwareReleaseReadiness({
      ...baseState,
      authenticated: true,
      branchSelected: true,
      repositorySelected: true,
      filesLoaded: true,
      hasLocalChanges: true,
      diffReviewed: false,
      commitSha: "old123",
      buildRunId: "987",
      buildStatus: "success",
      artifactFiles: ["KobitoKey_left.uf2", "KobitoKey_right.uf2"],
      leftFlashed: true,
    });

    expect(readiness).toMatchObject({
      step: "review-diff",
      canBuild: false,
      canDownloadArtifact: false,
      canFlashLeft: false,
      canFlashRight: false,
      complete: false,
    });
    expect(canFlashFirmwareSide(readiness, "left")).toBe(false);
    expect(canFlashFirmwareSide(readiness, "right")).toBe(false);
  });

  it("requires a successful build before artifact download", () => {
    expect(
      deriveFirmwareReleaseReadiness({
        ...baseState,
        authenticated: true,
        branchSelected: true,
        repositorySelected: true,
        filesLoaded: true,
        hasLocalChanges: false,
        diffReviewed: false,
        commitSha: "abc123",
        buildRunId: "987",
        buildStatus: "in_progress",
      }),
    ).toMatchObject({
      step: "build",
      canDownloadArtifact: false,
    });

    expect(
      deriveFirmwareReleaseReadiness({
        ...baseState,
        authenticated: true,
        branchSelected: true,
        repositorySelected: true,
        filesLoaded: true,
        hasLocalChanges: false,
        diffReviewed: false,
        commitSha: "abc123",
        buildRunId: "987",
        buildStatus: "success",
      }),
    ).toMatchObject({
      step: "download-artifact",
      canDownloadArtifact: true,
    });
  });

  it("requires a verified successful run before either side can be flashed", () => {
    const readiness = deriveFirmwareReleaseReadiness({
      ...baseState,
      authenticated: true,
      branchSelected: true,
      repositorySelected: true,
      filesLoaded: true,
      hasLocalChanges: false,
      diffReviewed: false,
      commitSha: "abc123",
      buildRunId: null,
      buildStatus: "success",
      artifactFiles: ["KobitoKey_left.uf2", "KobitoKey_right.uf2"],
    });

    expect(readiness).toMatchObject({
      step: "build",
      canFlashLeft: false,
      canFlashRight: false,
      complete: false,
    });
  });

  it("allows flashing from externally loaded artifact folders without GitHub state", () => {
    const readiness = deriveFirmwareReleaseReadiness({
      ...baseState,
      artifactFiles: ["firmware/KobitoKey_left.uf2", "firmware/settings_reset.uf2", "firmware/KobitoKey_right.uf2"],
      externalArtifactsReady: true,
    });

    expect(readiness).toMatchObject({
      step: "flash-left",
      canFlashLeft: true,
      canFlashRight: true,
    });
    expect(canFlashFirmwareSide(readiness, "left")).toBe(true);

    expect(
      deriveFirmwareReleaseReadiness({
        ...baseState,
        artifactFiles: ["firmware/KobitoKey_left.uf2", "firmware/settings_reset.uf2", "firmware/KobitoKey_right.uf2"],
        externalArtifactsReady: true,
        leftFlashed: true,
      }),
    ).toMatchObject({
      step: "flash-right",
      canFlashLeft: false,
      canFlashRight: true,
    });
  });

  it("allows either side to flash first and reports completion after both sides", () => {
    const readyToFlash = {
      ...baseState,
      authenticated: true,
      branchSelected: true,
      repositorySelected: true,
      filesLoaded: true,
      hasLocalChanges: false,
      diffReviewed: false,
      commitSha: "abc123",
      buildRunId: "987",
      buildStatus: "success" as const,
      artifactFiles: ["KobitoKey_left.uf2", "settings_reset.uf2", "KobitoKey_right.uf2"],
    };

    expect(deriveFirmwareReleaseReadiness(readyToFlash)).toMatchObject({
      step: "flash-left",
      canFlashLeft: true,
      canFlashRight: true,
      leftFlashed: false,
      rightFlashed: false,
    });
    expect(canFlashFirmwareSide(deriveFirmwareReleaseReadiness(readyToFlash), "left")).toBe(true);
    expect(canFlashFirmwareSide(deriveFirmwareReleaseReadiness(readyToFlash), "right")).toBe(true);

    expect(deriveFirmwareReleaseReadiness({ ...readyToFlash, leftFlashed: true })).toMatchObject({
      step: "flash-right",
      canFlashLeft: false,
      canFlashRight: true,
      leftFlashed: true,
      rightFlashed: false,
    });
    expect(canFlashFirmwareSide(deriveFirmwareReleaseReadiness({ ...readyToFlash, leftFlashed: true }), "left")).toBe(false);
    expect(canFlashFirmwareSide(deriveFirmwareReleaseReadiness({ ...readyToFlash, leftFlashed: true }), "right")).toBe(true);

    expect(deriveFirmwareReleaseReadiness({ ...readyToFlash, rightFlashed: true })).toMatchObject({
      step: "flash-left",
      canFlashLeft: true,
      canFlashRight: false,
      leftFlashed: false,
      rightFlashed: true,
    });
    expect(canFlashFirmwareSide(deriveFirmwareReleaseReadiness({ ...readyToFlash, rightFlashed: true }), "left")).toBe(true);
    expect(canFlashFirmwareSide(deriveFirmwareReleaseReadiness({ ...readyToFlash, rightFlashed: true }), "right")).toBe(false);

    expect(deriveFirmwareReleaseReadiness({ ...readyToFlash, leftFlashed: true, rightFlashed: true })).toMatchObject({
      step: "done",
      complete: true,
      leftFlashed: true,
      rightFlashed: true,
    });
  });

  it("uses resolved artifact targets instead of reclassifying filenames before flash", () => {
    const readiness = deriveFirmwareReleaseReadiness({
      ...baseState,
      authenticated: true,
      branchSelected: true,
      repositorySelected: true,
      filesLoaded: true,
      hasLocalChanges: false,
      diffReviewed: false,
      commitSha: "abc123",
      buildRunId: "987",
      buildStatus: "success",
      artifactFiles: ["KobitoKey_left.uf2", "KobitoKey_right.uf2"],
      artifactTargets: {
        left: null,
        reset: null,
        right: null,
        unknown: ["KobitoKey_left.uf2", "KobitoKey_right.uf2"],
      },
    });

    expect(readiness).toMatchObject({
      step: "download-artifact",
      canFlashLeft: false,
      canFlashRight: false,
      complete: false,
    });
  });

  it("blocks flash when left and right artifact basenames are the same", () => {
    const readiness = deriveFirmwareReleaseReadiness({
      ...baseState,
      authenticated: true,
      branchSelected: true,
      repositorySelected: true,
      filesLoaded: true,
      hasLocalChanges: false,
      diffReviewed: false,
      commitSha: "abc123",
      buildRunId: "987",
      buildStatus: "success",
      artifactTargets: {
        left: "left/KobitoKey.uf2",
        reset: "settings_reset.uf2",
        right: "right/KobitoKey.uf2",
        unknown: [],
      },
      artifactFiles: ["left/KobitoKey.uf2", "right/KobitoKey.uf2"],
    });

    expect(readiness).toMatchObject({
      step: "download-artifact",
      canFlashLeft: false,
      canFlashRight: false,
      complete: false,
    });
  });
});

describe("nextFlashStep", () => {
  it("writes the settings-reset UF2 before either half's firmware", () => {
    expect(nextFlashStep("left", false)).toEqual({ phase: "reset", target: "reset" });
    expect(nextFlashStep("right", false)).toEqual({ phase: "reset", target: "reset" });
  });

  it("writes that half's firmware once its reset copy is done", () => {
    expect(nextFlashStep("left", true)).toEqual({ phase: "firmware", target: "left" });
    expect(nextFlashStep("right", true)).toEqual({ phase: "firmware", target: "right" });
  });
});
