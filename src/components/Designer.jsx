import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import Toolbar from './Toolbar';
import Sidebar from './Sidebar';
import Canvas from './Canvas';
import PropertiesPanel from './PropertiesPanel';
import { saveLayout } from '../utils/storage';

const MAX_HISTORY = 100;

export default function Designer({ initialLayout, onBack }) {
  const [layout, setLayout] = useState(initialLayout);
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeTool, setActiveTool] = useState('pointer');
  const [zoom, setZoom] = useState(1);
  const [saved, setSaved] = useState(true);
  const [clipboard, setClipboard] = useState(null);
  const [hiddenLayers, setHiddenLayers] = useState(new Set());
  const ghostRef = useRef(null);
  const ghostElRef = useRef(null);
  const saveTimerRef = useRef(null);
  const groupDragOrigins = useRef(null);

  // Undo/redo history
  const historyRef = useRef([JSON.stringify(initialLayout)]);
  const historyIndexRef = useRef(0);
  const [, forceRender] = useState(0);

  const canUndo = historyIndexRef.current > 0;
  const canRedo = historyIndexRef.current < historyRef.current.length - 1;

  function pushHistory(newLayout) {
    const serialized = JSON.stringify(newLayout);
    const current = historyRef.current[historyIndexRef.current];
    // Don't push if identical to current
    if (serialized === current) return;
    // Truncate any redo states
    historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
    historyRef.current.push(serialized);
    // Cap at MAX_HISTORY
    if (historyRef.current.length > MAX_HISTORY) {
      historyRef.current.shift();
    } else {
      historyIndexRef.current++;
    }
    forceRender((n) => n + 1);
  }

  function undo() {
    if (!canUndo) return;
    historyIndexRef.current--;
    const prev = JSON.parse(historyRef.current[historyIndexRef.current]);
    setLayout(prev);
    scheduleAutoSave(prev);
    forceRender((n) => n + 1);
  }

  function redo() {
    if (!canRedo) return;
    historyIndexRef.current++;
    const next = JSON.parse(historyRef.current[historyIndexRef.current]);
    setLayout(next);
    scheduleAutoSave(next);
    forceRender((n) => n + 1);
  }

  const layers = useMemo(() => {
    const zValues = new Set(layout.items.map((item) => item.zIndex ?? 1));
    return [...zValues].sort((a, b) => a - b);
  }, [layout.items]);

  // Deselect items when their layer gets hidden
  useEffect(() => {
    if (hiddenLayers.size === 0) return;
    setSelectedIds((prev) => {
      const filtered = prev.filter((id) => {
        const item = layout.items.find((i) => i.id === id);
        if (!item) return false;
        return !hiddenLayers.has(item.zIndex ?? 1);
      });
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [hiddenLayers, layout.items]);

  const selectedItem = selectedIds.length === 1
    ? layout.items.find((i) => i.id === selectedIds[0]) || null
    : null;

  const scheduleAutoSave = useCallback((newLayout) => {
    setSaved(false);
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveLayout(newLayout);
      setSaved(true);
    }, 500);
  }, []);

  // updateLayout without pushing history (for live drag updates)
  function updateLayoutLive(updater) {
    setLayout((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      scheduleAutoSave(next);
      return next;
    });
  }

  // updateLayout with history push (for discrete actions)
  function updateLayout(updater) {
    setLayout((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      pushHistory(next);
      scheduleAutoSave(next);
      return next;
    });
  }

  // Commit current layout to history (called after drags end)
  function commitToHistory() {
    setLayout((current) => {
      pushHistory(current);
      return current;
    });
  }

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

      // Undo: Cmd+Z
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }

      // Redo: Cmd+Shift+Z
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && e.shiftKey) {
        e.preventDefault();
        redo();
        return;
      }

      // Copy
      if ((e.metaKey || e.ctrlKey) && e.key === 'c' && selectedIds.length > 0) {
        e.preventDefault();
        const items = layout.items.filter((i) => selectedIds.includes(i.id));
        setClipboard(items.map((i) => ({ ...i })));
      }

      // Paste
      if ((e.metaKey || e.ctrlKey) && e.key === 'v' && clipboard && clipboard.length > 0) {
        e.preventDefault();
        handlePaste();
      }

      // Select all (exclude hidden layers)
      if ((e.metaKey || e.ctrlKey) && e.key === 'a') {
        e.preventDefault();
        setSelectedIds(layout.items
          .filter((i) => !hiddenLayers.has(i.zIndex ?? 1))
          .map((i) => i.id)
        );
      }

      if (selectedIds.length === 0) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
      }
      if (e.key === 'Escape') {
        setSelectedIds([]);
      }
      if ((e.key === 'r' || e.key === 'R') && selectedIds.length === 1) {
        handleRotateItem(selectedIds[0]);
      }

      // Arrow keys to move selected items
      const arrowMap = { ArrowUp: [0, -0.5], ArrowDown: [0, 0.5], ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0] };
      if (arrowMap[e.key]) {
        e.preventDefault();
        const [dx, dy] = e.shiftKey ? arrowMap[e.key].map((v) => v * 10) : arrowMap[e.key];
        updateLayout((prev) => ({
          ...prev,
          items: prev.items.map((i) =>
            selectedIds.includes(i.id)
              ? { ...i, x: Math.max(0, i.x + dx), y: Math.max(0, i.y + dy) }
              : i
          ),
        }));
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedIds, clipboard, layout, canUndo, canRedo, hiddenLayers]);

  function handleToggleLayer(zIndex) {
    setHiddenLayers((prev) => {
      const next = new Set(prev);
      if (next.has(zIndex)) next.delete(zIndex);
      else next.add(zIndex);
      return next;
    });
  }

  function handleShowAllLayers() {
    setHiddenLayers(new Set());
  }

  function handleShowNoLayers() {
    setHiddenLayers(new Set(layers));
  }

  function handleRotateLayout(degrees) {
    updateLayout((prev) => ({
      ...prev,
      layoutRotation: (((prev.layoutRotation || 0) + degrees) % 360 + 360) % 360,
    }));
  }

  function handlePaste() {
    if (!clipboard || clipboard.length === 0) return;
    const newItems = clipboard.map((item) => ({
      ...item,
      id: crypto.randomUUID(),
      x: item.x + 2,
      y: item.y + 2,
    }));
    const newIds = newItems.map((i) => i.id);
    updateLayout((prev) => ({ ...prev, items: [...prev.items, ...newItems] }));
    setSelectedIds(newIds);
    setClipboard(newItems.map((i) => ({ ...i })));
  }

  function handleSave() {
    saveLayout(layout);
    setSaved(true);
  }

  function handleClear() {
    if (layout.items.length === 0) return;
    updateLayout({ ...layout, items: [] });
    setSelectedIds([]);
  }

  function handleUpdateLayout(updates) {
    updateLayout((prev) => ({ ...prev, ...updates }));
  }

  // Selection
  function handleSelect(id, additive) {
    if (additive) {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    } else {
      setSelectedIds([id]);
    }
  }

  function handleDeselect() {
    setSelectedIds([]);
  }

  function handleSelectArea(ids) {
    setSelectedIds(ids);
  }

  // Drag from sidebar
  function handleSidebarDragStart(e, furnitureItem) {
    e.preventDefault();
    ghostRef.current = furnitureItem;

    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.textContent = furnitureItem.icon + ' ' + furnitureItem.label;
    ghost.style.cssText = `
      position: fixed; pointer-events: none; z-index: 9999;
      background: ${furnitureItem.color}CC; color: white;
      padding: 6px 12px; border-radius: 6px; font-size: 13px;
      font-weight: 600; white-space: nowrap; transform: translate(-50%, -50%);
      left: ${e.clientX}px; top: ${e.clientY}px;
    `;
    document.body.appendChild(ghost);
    ghostElRef.current = ghost;

    function onMove(e) {
      ghost.style.left = e.clientX + 'px';
      ghost.style.top = e.clientY + 'px';
    }

    function onUp() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      ghost.remove();
      ghostElRef.current = null;
      setTimeout(() => { ghostRef.current = null; }, 50);
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function handleDropItem(furnitureItem, logicalX, logicalY) {
    const newItem = {
      id: crypto.randomUUID(),
      type: furnitureItem.type,
      label: furnitureItem.label,
      x: logicalX,
      y: logicalY,
      width: furnitureItem.defaultWidth,
      height: furnitureItem.defaultHeight,
      rotation: 0,
      zIndex: 1,
    };
    if (furnitureItem.isWorkTable) {
      newItem.deskType = 'standard';
      newItem.people = 2;
    }
    updateLayout((prev) => ({ ...prev, items: [...prev.items, newItem] }));
    setSelectedIds([newItem.id]);
    ghostRef.current = null;
  }

  // Single item move (live during drag, commit on drop via CanvasItem)
  function handleMoveItem(id, x, y) {
    updateLayoutLive((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === id ? { ...i, x, y } : i)),
    }));
  }

  function handleMoveItemEnd() {
    commitToHistory();
  }

  function handleMoveGroup(dx, dy) {
    if (dx === null) {
      groupDragOrigins.current = null;
      commitToHistory();
      return;
    }
    if (!groupDragOrigins.current) {
      groupDragOrigins.current = {};
      for (const item of layout.items) {
        if (selectedIds.includes(item.id)) {
          groupDragOrigins.current[item.id] = { x: item.x, y: item.y };
        }
      }
    }
    const origins = groupDragOrigins.current;
    updateLayoutLive((prev) => ({
      ...prev,
      items: prev.items.map((i) => {
        if (!origins[i.id]) return i;
        return {
          ...i,
          x: Math.max(0, Math.round((origins[i.id].x + dx) * 2) / 2),
          y: Math.max(0, Math.round((origins[i.id].y + dy) * 2) / 2),
        };
      }),
    }));
  }

  function handleDeleteSelected() {
    updateLayout((prev) => ({
      ...prev,
      items: prev.items.filter((i) => !selectedIds.includes(i.id)),
    }));
    setSelectedIds([]);
  }

  function handleDeleteItem(id) {
    updateLayout((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== id),
    }));
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  }

  function handleRotateItem(id) {
    updateLayout((prev) => ({
      ...prev,
      items: prev.items.map((i) =>
        i.id === id ? { ...i, rotation: ((i.rotation || 0) + 90) % 360 } : i
      ),
    }));
  }

  function handleResizeItem(id, w, h, x, y) {
    updateLayoutLive((prev) => ({
      ...prev,
      items: prev.items.map((i) =>
        i.id === id ? { ...i, width: w, height: h, x, y } : i
      ),
    }));
  }

  function handleResizeEnd() {
    commitToHistory();
  }

  function handleUpdateItem(id, updates) {
    updateLayout((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === id ? { ...i, ...updates } : i)),
    }));
  }

  function handleUpdateMultiple(ids, updates) {
    updateLayout((prev) => ({
      ...prev,
      items: prev.items.map((i) => (ids.includes(i.id) ? { ...i, ...updates } : i)),
    }));
  }

  return (
    <div className="designer">
      <Toolbar
        layout={layout}
        saved={saved}
        zoom={zoom}
        selectedCount={selectedIds.length}
        hasClipboard={!!clipboard}
        canUndo={canUndo}
        canRedo={canRedo}
        onZoomChange={setZoom}
        onSave={handleSave}
        onBack={onBack}
        onClear={handleClear}
        onUpdateLayout={handleUpdateLayout}
        onPaste={handlePaste}
        onUndo={undo}
        onRedo={redo}
        onRotateLayout={handleRotateLayout}
      />
      <div className="designer-body">
        <Sidebar
          activeTool={activeTool}
          onToolChange={setActiveTool}
          onDragStart={handleSidebarDragStart}
          layers={layers}
          hiddenLayers={hiddenLayers}
          items={layout.items}
          onToggleLayer={handleToggleLayer}
          onShowAllLayers={handleShowAllLayers}
          onShowNoLayers={handleShowNoLayers}
        />
        <Canvas
          layout={layout}
          zoom={zoom}
          selectedIds={selectedIds}
          activeTool={activeTool}
          hiddenLayers={hiddenLayers}
          onSelect={handleSelect}
          onDeselect={handleDeselect}
          onSelectArea={handleSelectArea}
          onMoveItem={handleMoveItem}
          onMoveItemEnd={handleMoveItemEnd}
          onMoveGroup={handleMoveGroup}
          onDeleteItem={handleDeleteItem}
          onRotateItem={handleRotateItem}
          onResizeItem={handleResizeItem}
          onResizeEnd={handleResizeEnd}
          onDropItem={handleDropItem}
          ghostRef={ghostRef}
        />
        <PropertiesPanel
          item={selectedItem}
          selectedIds={selectedIds}
          selectedCount={selectedIds.length}
          onUpdate={handleUpdateItem}
          onUpdateMultiple={handleUpdateMultiple}
        />
      </div>
    </div>
  );
}
