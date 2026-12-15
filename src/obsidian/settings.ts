import {
  debounce,
  Notice,
  PluginSettingTab,
  type App,
  type Plugin,
  type SettingDefinitionItem,
  type TextComponent,
} from "obsidian";
import type { DeviceName } from "../core/device";

export interface LiveState {
  grid: number[][];
  transport: "local" | "cloud";
  message: string;
  liveAt: string;
}

export interface VestaboardianSettings {
  device: DeviceName;
  defaultTransport: "local" | "cloud";
  cloudKey: string;
  localHost: string;
  localKey: string;
  marker: string;
  autofixDefault: boolean;
  pollingEnabled: boolean;
  pollingIntervalSec: number;
  dateFormat: string;
  liveState: LiveState | null;
}

export const MIN_POLL_SEC = 15;

export const DEFAULT_SETTINGS: VestaboardianSettings = {
  device: "flagship",
  defaultTransport: "cloud",
  cloudKey: "",
  localHost: "vestaboard.local",
  localKey: "",
  marker: "## Vestaboard",
  autofixDefault: true,
  pollingEnabled: false,
  pollingIntervalSec: 30,
  dateFormat: "YYYY-MM-DD HH:mm",
  liveState: null,
};

export function floorPollInterval(sec: number): number {
  return Math.max(MIN_POLL_SEC, Math.floor(sec));
}

interface SettingsHost extends Plugin {
  settings: VestaboardianSettings;
  saveSettings(): Promise<void>;
  // Re-evaluate the poller against current settings. Called from the polling
  // controls so enabling/disabling/retiming polling takes effect immediately
  // rather than only on the next send or reload.
  restartPolling(): void;
  // Re-render open preview panes so device/marker/auto-fix changes show
  // immediately instead of waiting for the next keystroke or leaf change.
  refreshPreviews(): void;
  // Exchange a Local API enablement token for the permanent key (stored in
  // settings.localKey by the host).
  enableLocalApi(token: string): Promise<void>;
}

// Typing into these fields should not write data.json on every keystroke, so
// their changes persist through a debounce. hide() flushes any pending write.
const DEBOUNCED_KEYS = new Set([
  "cloudKey",
  "localHost",
  "localKey",
  "marker",
  "pollingIntervalSec",
  "dateFormat",
]);

const TRIMMED_KEYS = new Set(["cloudKey", "localHost", "localKey"]);

function normalizeControlValue(key: string, value: unknown): unknown {
  if (key === "marker") {
    const marker = String(value).trim();
    return marker || DEFAULT_SETTINGS.marker;
  }
  if (key === "pollingIntervalSec") {
    return floorPollInterval(Number(value) || MIN_POLL_SEC);
  }
  if (TRIMMED_KEYS.has(key)) return String(value).trim();
  return value;
}

export class VestaboardianSettingTab extends PluginSettingTab {
  private saveDebounced = debounce(() => void this.host.saveSettings(), 400, true);
  private localKeyInput: TextComponent | null = null;

  constructor(app: App, private host: SettingsHost) {
    super(app, host);
  }

  // Obsidian 1.13+ renders and indexes these definitions declaratively, so
  // every setting is discoverable from the global settings search.
  getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: "Device",
        desc: "Board model. Controls grid size, validation, and preview.",
        control: {
          type: "dropdown",
          key: "device",
          defaultValue: DEFAULT_SETTINGS.device,
          options: { flagship: "Flagship (6×22)", note: "Note (3×15)" },
        },
      },
      {
        name: "Default transport",
        desc: "Which API the send command and ribbon button use.",
        control: {
          type: "dropdown",
          key: "defaultTransport",
          defaultValue: DEFAULT_SETTINGS.defaultTransport,
          options: { cloud: "Cloud (Read/Write API)", local: "Local (LAN API)" },
        },
      },
      {
        name: "Cloud Read/Write key",
        desc: "From the Developer section of the Vestaboard web app or the mobile app's API tokens.",
        render: (setting) => {
          setting.addText((t) => {
            t.inputEl.type = "password";
            t.setValue(this.host.settings.cloudKey);
            t.onChange((v) => void this.setControlValue("cloudKey", v.trim()));
          });
        },
      },
      {
        name: "Local host",
        desc: "Hostname or IP address of the board on your local network.",
        control: {
          type: "text",
          key: "localHost",
          defaultValue: DEFAULT_SETTINGS.localHost,
          placeholder: DEFAULT_SETTINGS.localHost,
        },
      },
      {
        name: "Local API key",
        desc: "Permanent key returned by the Local API enablement request.",
        render: (setting) => {
          setting.addText((t) => {
            this.localKeyInput = t;
            t.inputEl.type = "password";
            t.setValue(this.host.settings.localKey);
            t.onChange((v) => void this.setControlValue("localKey", v.trim()));
          });
        },
      },
      {
        name: "Enable Local API",
        desc: "Paste the enablement token from vestaboard.com/local-api and press Enable. The permanent key is fetched from the board and stored above.",
        render: (setting) => {
          let enablementToken = "";
          setting.addText((t) => {
            t.setPlaceholder("Enablement token");
            t.inputEl.type = "password";
            t.onChange((v) => {
              enablementToken = v.trim();
            });
          });
          setting.addButton((b) =>
            b.setButtonText("Enable").onClick(async () => {
              if (!enablementToken) {
                new Notice("Vestaboardian: paste the enablement token first.");
                return;
              }
              try {
                await this.host.enableLocalApi(enablementToken);
                new Notice("Local API enabled — key saved.");
                this.localKeyInput?.setValue(this.host.settings.localKey);
              } catch (e) {
                new Notice("Local API enablement failed: " + (e as Error).message);
              }
            }),
          );
        },
      },
      {
        name: "Message marker heading",
        desc: "Heading the plugin looks for in a note to find your message.",
        control: {
          type: "text",
          key: "marker",
          defaultValue: DEFAULT_SETTINGS.marker,
          placeholder: DEFAULT_SETTINGS.marker,
        },
      },
      {
        name: "Auto-fix by default",
        desc: "Normalize invalid messages instead of blocking the send: drop unsupported characters, truncate over-wide rows, and trim extra rows.",
        control: {
          type: "toggle",
          key: "autofixDefault",
          defaultValue: DEFAULT_SETTINGS.autofixDefault,
        },
      },
      {
        name: "Poll the board for exit times",
        desc: "Periodically read the board and clear the plugin's live state if the board was changed elsewhere.",
        control: {
          type: "toggle",
          key: "pollingEnabled",
          defaultValue: DEFAULT_SETTINGS.pollingEnabled,
        },
      },
      {
        name: "Poll interval",
        desc: `Seconds between polls. Minimum ${MIN_POLL_SEC}.`,
        control: {
          type: "number",
          key: "pollingIntervalSec",
          defaultValue: DEFAULT_SETTINGS.pollingIntervalSec,
          min: MIN_POLL_SEC,
          step: 1,
          validate: (value: number) => {
            const sec = Number(value);
            if (!Number.isFinite(sec) || sec < MIN_POLL_SEC) {
              return `Use ${MIN_POLL_SEC} seconds or more.`;
            }
            return;
          },
        },
      },
      {
        name: "History date format",
        desc: "Timestamp format for history rows. Tokens: YYYY, MM, DD, HH, mm.",
        control: {
          type: "text",
          key: "dateFormat",
          defaultValue: DEFAULT_SETTINGS.dateFormat,
          placeholder: DEFAULT_SETTINGS.dateFormat,
          validate: (value: string) =>
            value.trim() ? undefined : "Enter a date format.",
        },
      },
      {
        name: "Data storage",
        desc: "API tokens are stored in plaintext in this vault's data.json. Network requests go only to Vestaboard's Read/Write API or your board's Local API.",
      },
    ];
  }

  getControlValue(key: string): unknown {
    return (this.host.settings as unknown as Record<string, unknown>)[key];
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    const settings = this.host.settings as unknown as Record<string, unknown>;
    settings[key] = normalizeControlValue(key, value);

    // Keep side effects in step with the setting that drives them. Previews
    // re-render themselves through their own debounce.
    switch (key) {
      case "device":
      case "marker":
      case "autofixDefault":
        this.host.refreshPreviews();
        break;
      case "pollingEnabled":
      case "pollingIntervalSec":
        this.host.restartPolling();
        break;
    }

    if (DEBOUNCED_KEYS.has(key)) {
      this.saveDebounced();
      return;
    }
    await this.host.saveSettings();
  }

  hide(): void {
    // Don't lose a debounced text edit when the user navigates away.
    this.saveDebounced.run();
    super.hide();
  }
}
