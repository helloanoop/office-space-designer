const LAYOUTS_KEY = 'cad-layouts';

function layoutKey(id) {
  return `cad-layout-${id}`;
}

export function getLayoutList() {
  try {
    return JSON.parse(localStorage.getItem(LAYOUTS_KEY)) || [];
  } catch {
    return [];
  }
}

export function getLayout(id) {
  try {
    return JSON.parse(localStorage.getItem(layoutKey(id)));
  } catch {
    return null;
  }
}

export function saveLayout(layout) {
  const list = getLayoutList();
  const entry = { id: layout.id, name: layout.name, updatedAt: Date.now() };
  const idx = list.findIndex((l) => l.id === layout.id);
  if (idx >= 0) {
    list[idx] = entry;
  } else {
    list.push(entry);
  }
  localStorage.setItem(LAYOUTS_KEY, JSON.stringify(list));
  localStorage.setItem(layoutKey(layout.id), JSON.stringify(layout));
}

export function deleteLayout(id) {
  const list = getLayoutList().filter((l) => l.id !== id);
  localStorage.setItem(LAYOUTS_KEY, JSON.stringify(list));
  localStorage.removeItem(layoutKey(id));
}
