// Obsidian augments the DOM with createEl/createDiv/createSpan, but jsdom does
// not. Provide the small subset the plugin's DOM code uses so the renderers
// can be unit-tested without a running Obsidian instance.
type DomInfo = {
  cls?: string | string[];
  text?: string;
  attr?: Record<string, string | number | null>;
};

function applyDomInfo(el: HTMLElement, info?: DomInfo | string): void {
  if (typeof info === "string") {
    el.className = info;
    return;
  }
  if (!info) return;
  if (info.cls) {
    el.className = Array.isArray(info.cls) ? info.cls.join(" ") : info.cls;
  }
  if (info.text !== undefined) el.textContent = info.text;
  if (info.attr) {
    for (const [key, value] of Object.entries(info.attr)) {
      if (value === null) el.removeAttribute(key);
      else el.setAttribute(key, String(value));
    }
  }
}

if (typeof HTMLElement !== "undefined" && !HTMLElement.prototype.createDiv) {
  HTMLElement.prototype.createDiv = function createDiv(
    this: HTMLElement,
    info?: DomInfo | string,
  ): HTMLDivElement {
    const el = this.ownerDocument.createElement("div");
    applyDomInfo(el, info);
    this.appendChild(el);
    return el;
  };
}
