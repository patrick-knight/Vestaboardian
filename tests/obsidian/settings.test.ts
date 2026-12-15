import { describe, it, expect } from "vitest";
import {
  DEFAULT_SETTINGS,
  MIN_POLL_SEC,
  VestaboardianSettingTab,
  floorPollInterval,
} from "../../src/obsidian/settings";

function makeTab(): VestaboardianSettingTab {
  const host = {
    settings: { ...DEFAULT_SETTINGS },
    saveSettings: async () => {},
    restartPolling: () => {},
    refreshPreviews: () => {},
    enableLocalApi: async () => {},
  };
  return new VestaboardianSettingTab({} as never, host as never);
}

describe("settings", () => {
  it("has sensible defaults", () => {
    expect(DEFAULT_SETTINGS.device).toBe("flagship");
    expect(DEFAULT_SETTINGS.defaultTransport).toBe("cloud");
    expect(DEFAULT_SETTINGS.marker).toBe("## Vestaboard");
    expect(DEFAULT_SETTINGS.liveState).toBeNull();
  });

  it("floors the poll interval to the minimum", () => {
    expect(floorPollInterval(5)).toBe(MIN_POLL_SEC);
    expect(floorPollInterval(30)).toBe(30);
  });
});

describe("VestaboardianSettingTab", () => {
  it("exposes declarative settings so they appear in settings search", () => {
    const defs = makeTab().getSettingDefinitions();
    const controlKeys = defs.flatMap((def) =>
      "control" in def && def.control ? [def.control.key] : [],
    );
    expect(controlKeys).toEqual([
      "device",
      "defaultTransport",
      "localHost",
      "marker",
      "autofixDefault",
      "pollingEnabled",
      "pollingIntervalSec",
      "dateFormat",
    ]);
  });
});
