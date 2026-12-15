"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => VestaboardianPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian4 = require("obsidian");

// src/core/device.ts
var FLAGSHIP = { name: "flagship", rows: 6, cols: 22 };
var NOTE = { name: "note", rows: 3, cols: 15 };
function deviceFor(name) {
  return name === "note" ? NOTE : FLAGSHIP;
}

// src/core/validate.ts
function validate(result, device) {
  const errors = [];
  if (result.grid.length > device.rows) {
    errors.push({ kind: "TooManyRows", got: result.grid.length, max: device.rows });
  }
  for (const ow of result.overWidth) {
    errors.push({ kind: "RowTooWide", row: ow.row, length: ow.length, max: device.cols });
  }
  for (const issue of result.issues) {
    errors.push({
      kind: "UnsupportedChar",
      char: issue.char,
      row: issue.row,
      col: issue.col
    });
  }
  return errors;
}
function describeError(e) {
  switch (e.kind) {
    case "RowTooWide":
      return `row ${e.row + 1} is ${e.length}/${e.max} wide`;
    case "TooManyRows":
      return `${e.got} rows exceeds the ${e.max}-row board`;
    case "UnsupportedChar":
      return `character '${e.char}' at row ${e.row + 1} col ${e.col + 1} is not supported`;
  }
}

// src/core/glyphMap.ts
var BLANK = 0;
var CHAR_TO_CODE = /* @__PURE__ */ new Map();
CHAR_TO_CODE.set(" ", 0);
for (let i = 0; i < 26; i++) {
  CHAR_TO_CODE.set(String.fromCharCode(65 + i), 1 + i);
}
for (let d = 1; d <= 9; d++) {
  CHAR_TO_CODE.set(String(d), 26 + d);
}
CHAR_TO_CODE.set("0", 36);
var PUNCT = [
  ["!", 37],
  ["@", 38],
  ["#", 39],
  ["$", 40],
  ["(", 41],
  [")", 42],
  ["-", 44],
  ["+", 46],
  ["&", 47],
  ["=", 48],
  [";", 49],
  [":", 50],
  ["'", 52],
  ['"', 53],
  ["%", 54],
  [",", 55],
  [".", 56],
  ["/", 59],
  ["?", 60]
];
for (const [ch, code] of PUNCT) CHAR_TO_CODE.set(ch, code);
function charToCode(ch) {
  if (ch.length === 0) return void 0;
  const upper = ch.toUpperCase();
  return CHAR_TO_CODE.get(upper);
}
var EMOJI_TO_CODE = /* @__PURE__ */ new Map([
  ["\u{1F7E5}", 63],
  ["\u{1F7E7}", 64],
  ["\u{1F7E8}", 65],
  ["\u{1F7E9}", 66],
  ["\u{1F7E6}", 67],
  ["\u{1F7EA}", 68],
  ["\u2B1C", 69],
  ["\u2B1B", 70],
  ["\u2764\uFE0F", 62]
]);
function isColorCode(code) {
  return code >= 63 && code <= 71;
}
var COLOR_CODE_TO_NAME = {
  63: "red",
  64: "orange",
  65: "yellow",
  66: "green",
  67: "blue",
  68: "violet",
  69: "white",
  70: "black",
  71: "filled"
};
function colorName(code) {
  var _a;
  return (_a = COLOR_CODE_TO_NAME[code]) != null ? _a : null;
}
var CODE_TO_GLYPH = /* @__PURE__ */ new Map();
for (const [ch, code] of CHAR_TO_CODE) CODE_TO_GLYPH.set(code, ch);
function codeToGlyph(code, device) {
  if (code === 0) return " ";
  if (code === 62) return device === "note" ? "\u2665" : "\xB0";
  if (isColorCode(code)) return "";
  const glyph = CODE_TO_GLYPH.get(code);
  return glyph != null ? glyph : "?";
}

// src/core/render.ts
function tile(code, device) {
  return {
    code,
    glyph: codeToGlyph(code, device.name),
    colorName: isColorCode(code) ? colorName(code) : null
  };
}
function render(grid, device) {
  var _a, _b;
  const model = [];
  for (let r = 0; r < device.rows; r++) {
    const srcRow = (_a = grid[r]) != null ? _a : [];
    const row = [];
    for (let c = 0; c < device.cols; c++) {
      row.push(tile((_b = srcRow[c]) != null ? _b : 0, device));
    }
    model.push(row);
  }
  return model;
}

// src/transport/localTransport.ts
function isObject(value) {
  return typeof value === "object" && value !== null;
}
var LocalTransport = class {
  constructor(opts) {
    this.opts = opts;
  }
  url() {
    return `http://${this.opts.host}:7000/local-api/message`;
  }
  async send(grid) {
    const res = await this.opts.request({
      url: this.url(),
      method: "POST",
      headers: {
        "X-Vestaboard-Local-Api-Key": this.opts.apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(grid)
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`Local API send failed: ${res.status} ${res.text}`);
    }
  }
  async readState() {
    const res = await this.opts.request({
      url: this.url(),
      method: "GET",
      headers: { "X-Vestaboard-Local-Api-Key": this.opts.apiKey }
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`Local API read failed: ${res.status} ${res.text}`);
    }
    if (Array.isArray(res.json)) return res.json;
    if (isObject(res.json) && Array.isArray(res.json.message)) {
      return res.json.message;
    }
    throw new Error("Local API read failed: unrecognized response shape");
  }
  static async enable(host, enablementToken, request) {
    const res = await request({
      url: `http://${host}:7000/local-api/enablement`,
      method: "POST",
      headers: { "X-Vestaboard-Local-Api-Enablement-Token": enablementToken }
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`Enablement failed: ${res.status} ${res.text}`);
    }
    if (!isObject(res.json) || typeof res.json.apiKey !== "string" || !res.json.apiKey) {
      throw new Error("Enablement succeeded but response did not include apiKey");
    }
    return res.json.apiKey;
  }
};

// src/transport/cloudTransport.ts
function isObject2(value) {
  return typeof value === "object" && value !== null;
}
var BASE = "https://rw.vestaboard.com/";
var CloudTransport = class {
  constructor(opts) {
    this.opts = opts;
  }
  async send(grid) {
    const res = await this.opts.request({
      url: BASE,
      method: "POST",
      headers: {
        "X-Vestaboard-Read-Write-Key": this.opts.apiKey,
        "Content-Type": "application/json"
      },
      // Must be the {characters: ...} wrapper: the live API accepts a raw
      // [[...]] body with 2xx but stores it as an EMPTY message (layout "[]"),
      // blanking the board while still logging a history entry.
      body: JSON.stringify({ characters: grid })
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`Cloud API send failed: ${res.status} ${res.text}`);
    }
  }
  async readState() {
    const res = await this.opts.request({
      url: BASE,
      method: "GET",
      headers: { "X-Vestaboard-Read-Write-Key": this.opts.apiKey }
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`Cloud API read failed: ${res.status} ${res.text}`);
    }
    if (isObject2(res.json) && res.json.currentMessage === null) return [];
    if (!isObject2(res.json) || !isObject2(res.json.currentMessage)) {
      throw new Error("Cloud API read failed: unrecognized response shape");
    }
    const layout = res.json.currentMessage.layout;
    if (typeof layout !== "string" || layout.length === 0) {
      throw new Error("Cloud API read failed: unrecognized response shape");
    }
    try {
      return JSON.parse(layout);
    } catch (e) {
      throw new Error("Cloud API read failed: invalid currentMessage.layout JSON");
    }
  }
};

// src/obsidian/settings.ts
var import_obsidian = require("obsidian");
var MIN_POLL_SEC = 15;
var DEFAULT_SETTINGS = {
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
  liveState: null
};
function floorPollInterval(sec) {
  return Math.max(MIN_POLL_SEC, Math.floor(sec));
}
var DEBOUNCED_KEYS = /* @__PURE__ */ new Set([
  "cloudKey",
  "localHost",
  "localKey",
  "marker",
  "pollingIntervalSec",
  "dateFormat"
]);
var TRIMMED_KEYS = /* @__PURE__ */ new Set(["cloudKey", "localHost", "localKey"]);
function normalizeControlValue(key, value) {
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
var VestaboardianSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, host) {
    super(app, host);
    this.host = host;
    this.saveDebounced = (0, import_obsidian.debounce)(() => void this.host.saveSettings(), 400, true);
    this.localKeyInput = null;
  }
  // Obsidian 1.13+ renders and indexes these definitions declaratively, so
  // every setting is discoverable from the global settings search.
  getSettingDefinitions() {
    return [
      {
        name: "Device",
        desc: "Board model. Controls grid size, validation, and preview.",
        control: {
          type: "dropdown",
          key: "device",
          defaultValue: DEFAULT_SETTINGS.device,
          options: { flagship: "Flagship (6\xD722)", note: "Note (3\xD715)" }
        }
      },
      {
        name: "Default transport",
        desc: "Which API the send command and ribbon button use.",
        control: {
          type: "dropdown",
          key: "defaultTransport",
          defaultValue: DEFAULT_SETTINGS.defaultTransport,
          options: { cloud: "Cloud (Read/Write API)", local: "Local (LAN API)" }
        }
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
        }
      },
      {
        name: "Local host",
        desc: "Hostname or IP address of the board on your local network.",
        control: {
          type: "text",
          key: "localHost",
          defaultValue: DEFAULT_SETTINGS.localHost,
          placeholder: DEFAULT_SETTINGS.localHost
        }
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
        }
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
          setting.addButton(
            (b) => b.setButtonText("Enable").onClick(async () => {
              var _a;
              if (!enablementToken) {
                new import_obsidian.Notice("Vestaboardian: paste the enablement token first.");
                return;
              }
              try {
                await this.host.enableLocalApi(enablementToken);
                new import_obsidian.Notice("Local API enabled \u2014 key saved.");
                (_a = this.localKeyInput) == null ? void 0 : _a.setValue(this.host.settings.localKey);
              } catch (e) {
                new import_obsidian.Notice("Local API enablement failed: " + e.message);
              }
            })
          );
        }
      },
      {
        name: "Message marker heading",
        desc: "Heading the plugin looks for in a note to find your message.",
        control: {
          type: "text",
          key: "marker",
          defaultValue: DEFAULT_SETTINGS.marker,
          placeholder: DEFAULT_SETTINGS.marker
        }
      },
      {
        name: "Auto-fix by default",
        desc: "Normalize invalid messages instead of blocking the send: drop unsupported characters, truncate over-wide rows, and trim extra rows.",
        control: {
          type: "toggle",
          key: "autofixDefault",
          defaultValue: DEFAULT_SETTINGS.autofixDefault
        }
      },
      {
        name: "Poll the board for exit times",
        desc: "Periodically read the board and clear the plugin's live state if the board was changed elsewhere.",
        control: {
          type: "toggle",
          key: "pollingEnabled",
          defaultValue: DEFAULT_SETTINGS.pollingEnabled
        }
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
          validate: (value) => {
            const sec = Number(value);
            if (!Number.isFinite(sec) || sec < MIN_POLL_SEC) {
              return `Use ${MIN_POLL_SEC} seconds or more.`;
            }
            return;
          }
        }
      },
      {
        name: "History date format",
        desc: "Timestamp format for history rows. Tokens: YYYY, MM, DD, HH, mm.",
        control: {
          type: "text",
          key: "dateFormat",
          defaultValue: DEFAULT_SETTINGS.dateFormat,
          placeholder: DEFAULT_SETTINGS.dateFormat,
          validate: (value) => value.trim() ? void 0 : "Enter a date format."
        }
      },
      {
        name: "Data storage",
        desc: "API tokens are stored in plaintext in this vault's data.json. Network requests go only to Vestaboard's Read/Write API or your board's Local API."
      }
    ];
  }
  getControlValue(key) {
    return this.host.settings[key];
  }
  async setControlValue(key, value) {
    const settings = this.host.settings;
    settings[key] = normalizeControlValue(key, value);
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
  hide() {
    this.saveDebounced.run();
    super.hide();
  }
};

// src/core/segment.ts
var SEGMENTER = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : null;
function graphemes(line) {
  if (SEGMENTER) {
    return Array.from(SEGMENTER.segment(line), (s) => s.segment);
  }
  return Array.from(line);
}

// src/core/compile.ts
function compile(text, device) {
  const lines = text.split("\n");
  const grid = [];
  const issues = [];
  const overWidth = [];
  lines.forEach((line, row) => {
    const codes = [];
    let col = 0;
    for (const seg of graphemes(line)) {
      const emoji = EMOJI_TO_CODE.get(seg);
      if (emoji !== void 0) {
        codes.push(emoji);
        col++;
        continue;
      }
      const code = charToCode(seg);
      if (code !== void 0) {
        codes.push(code);
        col++;
        continue;
      }
      issues.push({ kind: "unsupported", char: seg, row, col });
    }
    if (codes.length > device.cols) {
      overWidth.push({ row, length: codes.length });
    }
    while (codes.length < device.cols) codes.push(BLANK);
    grid.push(codes);
  });
  while (grid.length < device.rows) {
    grid.push(new Array(device.cols).fill(BLANK));
  }
  return { grid, issues, overWidth };
}

// src/core/autofix.ts
function isSupported(seg) {
  return EMOJI_TO_CODE.has(seg) || charToCode(seg) !== void 0;
}
function autofix(text, device) {
  const lines = text.split("\n");
  const fixedRows = [];
  for (const line of lines) {
    if (fixedRows.length >= device.rows) break;
    const kept = [];
    for (const seg of graphemes(line)) {
      if (!isSupported(seg)) continue;
      if (kept.length >= device.cols) break;
      kept.push(seg);
    }
    fixedRows.push(kept.join(""));
  }
  return fixedRows.join("\n");
}

// src/obsidian/region.ts
var EMPTY = { found: false, message: "" };
var FENCE = /^\s*(```|~~~)/;
function readMessageRegion(text, marker, maxRows) {
  const lines = text.split("\n");
  const markerTrim = marker.trim();
  let inFence = false;
  let markerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (FENCE.test(lines[i])) {
      inFence = !inFence;
      continue;
    }
    if (!inFence && lines[i].trim() === markerTrim) {
      markerIdx = i;
      break;
    }
  }
  if (markerIdx === -1) return EMPTY;
  let start = markerIdx + 1;
  while (start < lines.length && lines[start].trim() === "") start++;
  if (start >= lines.length) return { found: true, message: "" };
  const collected = [];
  for (let i = start; i < lines.length && collected.length < maxRows; i++) {
    const line = lines[i];
    if (line.trim() === "") break;
    if (/^#{1,6}\s/.test(line)) break;
    collected.push(line);
  }
  return { found: true, message: collected.join("\n") };
}

// src/obsidian/sendPrep.ts
function prepareSend(text, marker, device, autofixEnabled) {
  const region = readMessageRegion(text, marker, device.rows + 1);
  if (!region.found) return { found: false, message: "", grid: [], errors: [] };
  let message = region.message;
  let result = compile(message, device);
  let errors = validate(result, device);
  if (errors.length > 0 && autofixEnabled) {
    message = autofix(region.message, device);
    result = compile(message, device);
    errors = validate(result, device);
  }
  return { found: true, message, grid: result.grid, errors };
}

// src/obsidian/historyWriter.ts
var HISTORY_HEADING = "## Vestaboard History";
var HEADER = "| Live (sent) | Exited | Transport | Message |";
var DIVIDER = "| --- | --- | --- | --- |";
var LIVE_MARK = "\u2014 (live)";
function truncateMessage(message, max = 18) {
  const oneLine = message.replace(/\s+/g, " ").trim();
  const g = graphemes(oneLine);
  if (g.length <= max) return oneLine;
  return g.slice(0, max).join("") + "\u2026";
}
function formatRow(row) {
  return `| ${row.liveAt} | ${row.exitedAt} | ${row.transport} | ${truncateMessage(row.message)} |`;
}
function appendHistory(noteText, row) {
  const newRow = formatRow(row);
  const lines = noteText.split("\n");
  const headingIdx = lines.findIndex((l) => l.trim() === HISTORY_HEADING);
  if (headingIdx === -1) {
    const block = [HISTORY_HEADING, HEADER, DIVIDER, newRow, ""].join("\n");
    if (noteText === "") return block + "\n";
    const suffix = noteText.endsWith("\n") ? "" : "\n";
    return noteText + suffix + "\n" + block + "\n";
  }
  let dividerIdx = -1;
  for (let i = headingIdx + 1; i < lines.length; i++) {
    if (lines[i].trim().startsWith("| ---")) {
      dividerIdx = i;
      break;
    }
    if (lines[i].startsWith("#")) break;
  }
  if (dividerIdx === -1) {
    let end = headingIdx + 1;
    while (end < lines.length && lines[end].trim().startsWith("|")) end++;
    lines.splice(headingIdx + 1, end - (headingIdx + 1), HEADER, DIVIDER, newRow);
    return lines.join("\n");
  }
  const firstDataIdx = dividerIdx + 1;
  if (firstDataIdx < lines.length && lines[firstDataIdx].includes(LIVE_MARK)) {
    lines[firstDataIdx] = lines[firstDataIdx].replace(LIVE_MARK, row.liveAt);
  }
  lines.splice(firstDataIdx, 0, newRow);
  return lines.join("\n");
}

// src/obsidian/editorDiff.ts
function computeMinimalEdit(oldText, newText) {
  if (oldText === newText) return null;
  const oldL = oldText.split("\n");
  const newL = newText.split("\n");
  let start = 0;
  while (start < oldL.length && start < newL.length && oldL[start] === newL[start]) {
    start++;
  }
  let endOld = oldL.length - 1;
  let endNew = newL.length - 1;
  while (endOld >= start && endNew >= start && oldL[endOld] === newL[endNew]) {
    endOld--;
    endNew--;
  }
  if (endOld < start) {
    const text = newL.slice(start, endNew + 1).join("\n");
    if (start >= oldL.length) {
      const lastLine = oldL.length - 1;
      const pos2 = { line: lastLine, ch: oldL[lastLine].length };
      return { from: pos2, to: pos2, text: "\n" + text };
    }
    const pos = { line: start, ch: 0 };
    return { from: pos, to: pos, text: text + "\n" };
  }
  return {
    from: { line: start, ch: 0 },
    to: { line: endOld, ch: oldL[endOld].length },
    text: newL.slice(start, endNew + 1).join("\n")
  };
}

// src/obsidian/formatDate.ts
function formatDate(d, fmt) {
  const pad = (n) => String(n).padStart(2, "0");
  const tokens = {
    YYYY: String(d.getFullYear()),
    MM: pad(d.getMonth() + 1),
    DD: pad(d.getDate()),
    HH: pad(d.getHours()),
    mm: pad(d.getMinutes())
  };
  return fmt.replace(/YYYY|MM|DD|HH|mm/g, (t) => tokens[t]);
}

// src/obsidian/ConfirmModal.ts
var import_obsidian2 = require("obsidian");

// src/obsidian/tileGrid.ts
function renderTileGrid(parent, model, device) {
  const grid = parent.createDiv({ cls: "vb-grid" });
  grid.style.setProperty("--vb-cols", String(device.cols));
  for (const row of model) {
    for (const t of row) {
      const tile2 = grid.createDiv({ cls: "vb-tile" });
      if (t.colorName) tile2.setAttribute("data-color", t.colorName);
      tile2.textContent = t.glyph;
    }
  }
  return grid;
}

// src/obsidian/ConfirmModal.ts
var ConfirmModal = class extends import_obsidian2.Modal {
  constructor(app, model, device, which, resolve) {
    super(app);
    this.model = model;
    this.device = device;
    this.which = which;
    this.resolve = resolve;
    this.settled = false;
  }
  // Resolve exactly once. Guards against both double-resolve (button then
  // onClose) and never-resolve (dismiss via Escape / click-outside, which
  // fires onClose without any button click) — the latter would otherwise
  // hang the awaiting send flow forever.
  settle(ok) {
    if (this.settled) return;
    this.settled = true;
    this.resolve(ok);
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h3", { text: "Send to Vestaboard" });
    renderTileGrid(contentEl, this.model, this.device);
    contentEl.createEl("p", { text: `Transport: ${this.which}` });
    new import_obsidian2.Setting(contentEl).addButton(
      (b) => b.setButtonText("Send").setCta().onClick(() => {
        this.settle(true);
        this.close();
      })
    ).addButton(
      (b) => b.setButtonText("Cancel").onClick(() => {
        this.settle(false);
        this.close();
      })
    );
  }
  onClose() {
    this.contentEl.empty();
    this.settle(false);
  }
};

// src/obsidian/PreviewView.ts
var import_obsidian3 = require("obsidian");
var VIEW_TYPE_VESTABOARD = "vestaboard-preview";
var PreviewView = class extends import_obsidian3.ItemView {
  constructor(leaf, settings, getTargetView, onSend) {
    super(leaf);
    this.settings = settings;
    this.getTargetView = getTargetView;
    this.onSend = onSend;
    // editor-change fires per keystroke and refresh() re-parses the note and
    // rebuilds every tile; debounce so fast typing renders once, not per key.
    this.refreshDebounced = (0, import_obsidian3.debounce)(() => this.refresh(), 250, true);
  }
  getViewType() {
    return VIEW_TYPE_VESTABOARD;
  }
  getDisplayText() {
    return "Vestaboard preview";
  }
  getIcon() {
    return "send";
  }
  async onOpen() {
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => this.refreshDebounced())
    );
    this.registerEvent(
      this.app.workspace.on("editor-change", () => this.refreshDebounced())
    );
    this.refresh();
  }
  refresh() {
    var _a;
    const root = this.contentEl;
    root.empty();
    const device = deviceFor(this.settings.device);
    const view = this.getTargetView();
    const text = (_a = view == null ? void 0 : view.editor.getValue()) != null ? _a : "";
    const region = readMessageRegion(text, this.settings.marker, device.rows + 1);
    if (!region.found) {
      root.createEl("p", { text: `No "${this.settings.marker}" section in this note.` });
      return;
    }
    const result = compile(region.message, device);
    const errors = validate(result, device);
    renderTileGrid(root, render(result.grid, device), device);
    const status = root.createEl("p");
    status.textContent = errors.length ? "Invalid: " + errors.map(describeError).join("; ") : "Valid \u2713";
    const btn = root.createEl("button", { text: "Send to Vestaboard" });
    btn.disabled = errors.length > 0 && !this.settings.autofixDefault;
    btn.onclick = () => this.onSend();
  }
  async onClose() {
    this.contentEl.empty();
  }
};

// src/obsidian/poller.ts
function gridsEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let r = 0; r < a.length; r++) {
    if (a[r].length !== b[r].length) return false;
    for (let c = 0; c < a[r].length; c++) {
      if (a[r][c] !== b[r][c]) return false;
    }
  }
  return true;
}
var FAILURE_NOTICE_THRESHOLD = 3;
var Poller = class {
  constructor(opts) {
    this.opts = opts;
    this.timer = null;
    this.consecutiveFailures = 0;
    this.notifiedThisFailureStreak = false;
  }
  start() {
    this.stop();
    this.timer = window.setInterval(() => void this.tick(), this.opts.intervalMs);
  }
  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
  async tick() {
    var _a, _b;
    const live = this.opts.getLiveGrid();
    if (!live) return;
    let state;
    try {
      state = await this.opts.readState();
    } catch (err) {
      this.consecutiveFailures++;
      if (this.consecutiveFailures >= FAILURE_NOTICE_THRESHOLD && !this.notifiedThisFailureStreak) {
        this.notifiedThisFailureStreak = true;
        (_b = (_a = this.opts).onPersistentError) == null ? void 0 : _b.call(_a, err);
      }
      return;
    }
    this.consecutiveFailures = 0;
    this.notifiedThisFailureStreak = false;
    if (!gridsEqual(state, live)) {
      this.opts.onExit();
    }
  }
};

// src/main.ts
var requestAdapter = async (opts) => {
  const res = await (0, import_obsidian4.requestUrl)({
    url: opts.url,
    method: opts.method,
    headers: opts.headers,
    body: opts.body,
    throw: false
  });
  let json;
  try {
    json = res.json;
  } catch (e) {
    json = void 0;
  }
  return { status: res.status, json, text: res.text };
};
var VestaboardianPlugin = class extends import_obsidian4.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
    this.poller = null;
    this.lastMarkdownView = null;
  }
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new VestaboardianSettingTab(this.app, this));
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        const v = this.app.workspace.getActiveViewOfType(import_obsidian4.MarkdownView);
        if (v) this.lastMarkdownView = v;
      })
    );
    this.addCommand({
      id: "send",
      name: "Send message from this note",
      callback: () => this.sendFromActiveNote(this.settings.defaultTransport)
    });
    this.addCommand({
      id: "send-local",
      name: "Send message from this note via Local",
      callback: () => this.sendFromActiveNote("local")
    });
    this.addCommand({
      id: "send-cloud",
      name: "Send message from this note via Cloud",
      callback: () => this.sendFromActiveNote("cloud")
    });
    this.addRibbonIcon(
      "send",
      "Send to Vestaboard",
      () => this.sendFromActiveNote(this.settings.defaultTransport)
    );
    this.registerView(
      VIEW_TYPE_VESTABOARD,
      (leaf) => new PreviewView(
        leaf,
        this.settings,
        () => this.targetMarkdownView(),
        () => {
          void this.sendFromActiveNote(this.settings.defaultTransport);
        }
      )
    );
    this.addCommand({
      id: "open-preview",
      name: "Open Vestaboard preview",
      callback: async () => {
        const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_VESTABOARD)[0];
        const leaf = existing != null ? existing : this.app.workspace.getRightLeaf(false);
        if (!leaf) return;
        if (!existing) {
          await leaf.setViewState({ type: VIEW_TYPE_VESTABOARD, active: true });
        }
        await this.app.workspace.revealLeaf(leaf);
      }
    });
    this.register(() => {
      var _a;
      return (_a = this.poller) == null ? void 0 : _a.stop();
    });
    this.restartPolling();
  }
  restartPolling() {
    var _a;
    (_a = this.poller) == null ? void 0 : _a.stop();
    this.poller = null;
    if (!this.settings.pollingEnabled) return;
    const intervalMs = floorPollInterval(this.settings.pollingIntervalSec) * 1e3;
    this.poller = new Poller({
      intervalMs,
      readState: () => {
        var _a2, _b;
        return this.transportFor((_b = (_a2 = this.settings.liveState) == null ? void 0 : _a2.transport) != null ? _b : this.settings.defaultTransport).readState();
      },
      getLiveGrid: () => {
        var _a2, _b;
        return (_b = (_a2 = this.settings.liveState) == null ? void 0 : _a2.grid) != null ? _b : null;
      },
      onExit: () => {
        if (!this.settings.liveState) return;
        this.settings.liveState = null;
        void this.saveSettings();
      },
      onPersistentError: (err) => {
        new import_obsidian4.Notice(
          "Vestaboardian: polling the board has failed repeatedly (" + err.message + "). Check your API key and host in settings."
        );
      }
    });
    this.poller.start();
  }
  // The active markdown view, or the last one seen if a non-markdown leaf
  // (like the preview sidebar) currently has focus. The cached view is only
  // trusted while its leaf is still attached to the workspace.
  targetMarkdownView() {
    const active = this.app.workspace.getActiveViewOfType(import_obsidian4.MarkdownView);
    if (active) {
      this.lastMarkdownView = active;
      return active;
    }
    const last = this.lastMarkdownView;
    if (last && this.app.workspace.getLeavesOfType("markdown").some((l) => l.view === last)) {
      return last;
    }
    return null;
  }
  // Re-render any open preview panes; called by the settings tab so device,
  // marker, and auto-fix changes take effect without waiting for a keystroke.
  refreshPreviews() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_VESTABOARD)) {
      if (leaf.view instanceof PreviewView) leaf.view.refresh();
    }
  }
  // Exchange a Local API enablement token for the permanent key and store it.
  async enableLocalApi(token) {
    const key = await LocalTransport.enable(this.settings.localHost, token, requestAdapter);
    this.settings.localKey = key;
    await this.saveSettings();
  }
  transportFor(which) {
    if (which === "local") {
      return new LocalTransport({
        host: this.settings.localHost,
        apiKey: this.settings.localKey,
        request: requestAdapter
      });
    }
    return new CloudTransport({ apiKey: this.settings.cloudKey, request: requestAdapter });
  }
  async sendFromActiveNote(which) {
    const view = this.targetMarkdownView();
    if (!view) {
      new import_obsidian4.Notice("Vestaboardian: open a note first.");
      return;
    }
    if (!view.file) return;
    const device = deviceFor(this.settings.device);
    const text = view.editor.getValue();
    const prep = prepareSend(text, this.settings.marker, device, this.settings.autofixDefault);
    if (!prep.found) {
      new import_obsidian4.Notice(`Vestaboardian: no "${this.settings.marker}" section found.`);
      return;
    }
    if (prep.errors.length > 0) {
      new import_obsidian4.Notice("Vestaboard message invalid:\n" + prep.errors.map(describeError).join("\n"));
      return;
    }
    const model = render(prep.grid, device);
    const confirmed = await new Promise((resolve) => {
      new ConfirmModal(this.app, model, device, which, resolve).open();
    });
    if (!confirmed) return;
    try {
      await this.transportFor(which).send(prep.grid);
    } catch (e) {
      new import_obsidian4.Notice("Vestaboard send failed: " + e.message);
      return;
    }
    const now = formatDate(/* @__PURE__ */ new Date(), this.settings.dateFormat);
    const fresh = view.editor.getValue();
    const updated = appendHistory(fresh, {
      liveAt: now,
      exitedAt: "\u2014 (live)",
      transport: which,
      message: prep.message
    });
    const edit = computeMinimalEdit(fresh, updated);
    if (edit) view.editor.replaceRange(edit.text, edit.from, edit.to);
    this.settings.liveState = {
      grid: prep.grid,
      transport: which,
      message: prep.message,
      liveAt: now
    };
    await this.saveSettings();
    this.restartPolling();
    new import_obsidian4.Notice("Sent to Vestaboard.");
  }
  async loadSettings() {
    const data = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data);
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
};
