// Minimal stubs so modules importing "obsidian" can be unit-tested.
export class Plugin {}
export class PluginSettingTab {
  constructor(_app: unknown, _plugin: unknown) {}
  hide(): void {}
}
export class Setting {
  constructor(_el: unknown) {}
  setName() { return this; }
  setDesc() { return this; }
  addText() { return this; }
  addToggle() { return this; }
  addDropdown() { return this; }
  addButton() { return this; }
}
export class Modal {
  constructor(_app: unknown) {}
}
export class ItemView {
  constructor(_leaf: unknown) {}
}
export class Notice {
  constructor(_msg: string) {}
}
export type App = unknown;

export interface Debouncer<T extends unknown[], V> {
  (...args: [...T]): Debouncer<T, V>;
  cancel(): Debouncer<T, V>;
  run(): V | void;
}

export function debounce<T extends unknown[], V>(
  cb: (...args: [...T]) => V,
  _timeout?: number,
  _resetTimer?: boolean,
): Debouncer<T, V> {
  let lastArgs: [...T] | null = null;
  const debounced = ((...args: [...T]) => {
    lastArgs = args;
    cb(...args);
    return debounced;
  }) as Debouncer<T, V>;
  debounced.cancel = () => debounced;
  debounced.run = () => {
    if (lastArgs) return cb(...lastArgs);
    return;
  };
  return debounced;
}
