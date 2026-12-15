import type { Device } from "../core/device";
import type { RenderModel } from "../core/render";

export function renderTileGrid(
  parent: HTMLElement,
  model: RenderModel,
  device: Device,
): HTMLElement {
  // createDiv() uses the parent's ownerDocument, so the grid and tiles stay in
  // the correct document in popout windows.
  const grid = parent.createDiv({ cls: "vb-grid" });
  grid.style.setProperty("--vb-cols", String(device.cols));

  for (const row of model) {
    for (const t of row) {
      const tile = grid.createDiv({ cls: "vb-tile" });
      if (t.colorName) tile.setAttribute("data-color", t.colorName);
      tile.textContent = t.glyph;
    }
  }
  return grid;
}
