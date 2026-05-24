import { useRef, useState, useEffect } from 'react';
import CanvasItem from './CanvasItem';
import furniture from '../data/furniture';
import { transformItem, inverseTransformPosition, inverseTransformPoint, transformDelta, getDisplayDimensions } from '../utils/transform';

// Items with fixed SVG rendering that breaks when dimensions are swapped
const FIXED_SVG_TYPES = new Set(['sofa2', 'sofa3', 'teapoy', 'whiteboard', 'work-table', 'phone-booth']);

const SCALE = 10; // 1ft = 10px
const GRID_SIZE = 5; // 5ft grid
const RULER_SIZE = 20; // px width/height of ruler bar

function GuideLines({ item, layoutWidth, layoutHeight, zoom }) {
  const s = SCALE * zoom;
  const left = item.x * s;
  const top = item.y * s;
  const w = item.width * s;
  const h = item.height * s;
  const right = layoutWidth * s - left - w;
  const bottom = layoutHeight * s - top - h;
  const centerX = left + w / 2;
  const centerY = top + h / 2;

  const distLeft = item.x;
  const distTop = item.y;
  const distRight = layoutWidth - item.x - item.width;
  const distBottom = layoutHeight - item.y - item.height;

  const labelStyle = {
    position: 'absolute',
    background: '#ef4444',
    color: '#fff',
    fontSize: 10,
    fontWeight: 600,
    padding: '1px 5px',
    borderRadius: 3,
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    zIndex: 999,
  };

  return (
    <div className="guide-lines" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 150 }}>
      <div className="guide-line guide-h" style={{ top: centerY, left: 0, width: left }} />
      {distLeft > 0 && (
        <span style={{ ...labelStyle, top: centerY - 9, left: left / 2 - 14 }}>{distLeft}ft</span>
      )}
      <div className="guide-line guide-h" style={{ top: centerY, left: left + w, width: right }} />
      {distRight > 0 && (
        <span style={{ ...labelStyle, top: centerY - 9, left: left + w + right / 2 - 14 }}>{distRight}ft</span>
      )}
      <div className="guide-line guide-v" style={{ left: centerX, top: 0, height: top }} />
      {distTop > 0 && (
        <span style={{ ...labelStyle, left: centerX + 4, top: top / 2 - 9 }}>{distTop}ft</span>
      )}
      <div className="guide-line guide-v" style={{ left: centerX, top: top + h, height: bottom }} />
      {distBottom > 0 && (
        <span style={{ ...labelStyle, left: centerX + 4, top: top + h + bottom / 2 - 9 }}>{distBottom}ft</span>
      )}
      <span style={{ ...labelStyle, background: '#2563eb', top: top - 18, left: left + w / 2 - 14 }}>
        {item.width}ft
      </span>
      <span style={{ ...labelStyle, background: '#2563eb', top: top + h / 2 - 9, left: left - 36 }}>
        {item.height}ft
      </span>
      <span style={{ ...labelStyle, background: '#7c3aed', top: centerY + 8, left: centerX - 20 }}>
        ({item.x + item.width / 2}, {item.y + item.height / 2})
      </span>
    </div>
  );
}

function Ruler({ direction, length, dimFt, zoom }) {
  const step = GRID_SIZE * SCALE * zoom;
  const count = Math.floor(dimFt / GRID_SIZE);
  const ticks = [];
  for (let i = 0; i <= count; i++) {
    ticks.push({ pos: i * step, label: i * GRID_SIZE });
  }

  if (direction === 'top' || direction === 'bottom') {
    return (
      <div className={`ruler ruler-h ruler-${direction}`} style={{ width: length, height: RULER_SIZE }}>
        {ticks.map((t) => (
          <span key={t.label} className="ruler-tick ruler-tick-h" style={{ left: t.pos }}>
            {t.label}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className={`ruler ruler-v ruler-${direction}`} style={{ height: length, width: RULER_SIZE }}>
      {ticks.map((t) => (
        <span key={t.label} className="ruler-tick ruler-tick-v" style={{ top: t.pos }}>
          {t.label}
        </span>
      ))}
    </div>
  );
}

function AreaOverlay({ rect, zoom, layoutW, layoutH }) {
  const s = SCALE * zoom;
  // Convert px rect to ft
  const xFt = Math.round(rect.x / s * 10) / 10;
  const yFt = Math.round(rect.y / s * 10) / 10;
  const wFt = Math.round(rect.w / s * 10) / 10;
  const hFt = Math.round(rect.h / s * 10) / 10;
  const rightFt = Math.round((layoutW - xFt - wFt) * 10) / 10;
  const bottomFt = Math.round((layoutH - yFt - hFt) * 10) / 10;
  const areaFt = Math.round(wFt * hFt * 10) / 10;

  const isSmall = rect.w < 80 || rect.h < 50;
  const centerX = rect.x + rect.w / 2;
  const centerY = rect.y + rect.h / 2;

  const labelStyle = {
    position: 'absolute',
    background: '#7c3aed',
    color: '#fff',
    fontSize: 10,
    fontWeight: 600,
    padding: '1px 5px',
    borderRadius: 3,
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    zIndex: 999,
  };

  const dimStyle = {
    ...labelStyle,
    background: '#2563eb',
  };

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 200 }}>
      {/* Area rect */}
      <div style={{
        position: 'absolute',
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        border: '2px dashed #7c3aed',
        background: 'rgba(124, 58, 237, 0.08)',
        pointerEvents: 'none',
      }} />

      {/* Distance lines to edges */}
      {/* Left */}
      <div className="guide-line guide-h" style={{ top: centerY, left: 0, width: rect.x }} />
      {xFt > 0 && <span style={{ ...labelStyle, top: centerY - 9, left: rect.x / 2 - 14 }}>{xFt}ft</span>}
      {/* Right */}
      <div className="guide-line guide-h" style={{ top: centerY, left: rect.x + rect.w, width: Math.max(0, rightFt * s) }} />
      {rightFt > 0 && <span style={{ ...labelStyle, top: centerY - 9, left: rect.x + rect.w + (rightFt * s) / 2 - 14 }}>{rightFt}ft</span>}
      {/* Top */}
      <div className="guide-line guide-v" style={{ left: centerX, top: 0, height: rect.y }} />
      {yFt > 0 && <span style={{ ...labelStyle, left: centerX + 4, top: rect.y / 2 - 9 }}>{yFt}ft</span>}
      {/* Bottom */}
      <div className="guide-line guide-v" style={{ left: centerX, top: rect.y + rect.h, height: Math.max(0, bottomFt * s) }} />
      {bottomFt > 0 && <span style={{ ...labelStyle, left: centerX + 4, top: rect.y + rect.h + (bottomFt * s) / 2 - 9 }}>{bottomFt}ft</span>}

      {/* Width label */}
      <span style={{ ...dimStyle, top: rect.y - 18, left: centerX - 14 }}>{wFt}ft</span>
      {/* Height label */}
      <span style={{ ...dimStyle, top: centerY - 7, left: rect.x - 36 }}>{hFt}ft</span>

      {/* Area label - inside if big enough, outside if small */}
      <span style={{
        ...labelStyle,
        background: '#059669',
        fontSize: 11,
        padding: '2px 6px',
        top: isSmall ? rect.y + rect.h + 6 : centerY - 7,
        left: isSmall ? rect.x : centerX - 30,
      }}>
        {wFt} x {hFt} = {areaFt} ft²
      </span>
    </div>
  );
}

export default function Canvas({
  layout,
  zoom,
  selectedIds,
  activeTool,
  hiddenLayers,
  onSelect,
  onDeselect,
  onSelectArea,
  onMoveItem,
  onMoveItemEnd,
  onMoveGroup,
  onDeleteItem,
  onRotateItem,
  onResizeItem,
  onResizeEnd,
  onDropItem,
  ghostRef,
}) {
  const canvasRef = useRef(null);
  const justSelectedRef = useRef(false);
  const [selRect, setSelRect] = useState(null);
  const [areaRect, setAreaRect] = useState(null);

  // Clear area measurement when switching away from area tool
  useEffect(() => {
    if (activeTool !== 'area') setAreaRect(null);
  }, [activeTool]);

  const rotation = layout.layoutRotation || 0;
  const { width: displayW, height: displayH } = getDisplayDimensions(layout.width, layout.height, rotation);

  const gridPx = GRID_SIZE * SCALE * zoom;
  const totalW = displayW * SCALE * zoom;
  const totalH = displayH * SCALE * zoom;

  const bgColor = layout.bgColor || '#ffffff';
  const gridColor = layout.gridColor || '#e5e7eb';
  const bgImage = layout.bgImage || '';

  // Transform items from logical to display coordinates, filter hidden layers
  const isSwappingRotation = rotation === 90 || rotation === 270;
  const displayItems = layout.items
    .filter((item) => !hiddenLayers.has(item.zIndex ?? 1))
    .map((item) => {
      const display = transformItem(item, rotation, layout.width, layout.height);
      // For fixed-SVG items, dimension swapping breaks their rendering.
      // Un-swap dimensions and add CSS rotation instead.
      if (isSwappingRotation && FIXED_SVG_TYPES.has(item.type) && item.width !== item.height) {
        const cx = display.x + display.width / 2;
        const cy = display.y + display.height / 2;
        return {
          ...display,
          width: item.width,
          height: item.height,
          x: cx - item.width / 2,
          y: cy - item.height / 2,
          rotation: ((item.rotation || 0) + (rotation === 90 ? -90 : 90)) % 360,
          _fixedSvg: true,
        };
      }
      return display;
    });

  const selectedDisplayItem = selectedIds.length === 1
    ? displayItems.find((i) => i.id === selectedIds[0])
    : null;

  // Wrapped callbacks: inverse-transform display coords to logical before passing to Designer

  function handleWrappedMove(id, displayX, displayY) {
    const logicalItem = layout.items.find((i) => i.id === id);
    if (!logicalItem) return;
    const isFixed = FIXED_SVG_TYPES.has(logicalItem.type) && logicalItem.width !== logicalItem.height;
    // Fixed SVG items keep their original dimensions in display, so pass those directly
    const dw = isSwappingRotation && !isFixed ? logicalItem.height : logicalItem.width;
    const dh = isSwappingRotation && !isFixed ? logicalItem.width : logicalItem.height;
    // For fixed SVG items, we need to re-center back: display position was adjusted
    if (isSwappingRotation && isFixed) {
      const cx = displayX + logicalItem.width / 2;
      const cy = displayY + logicalItem.height / 2;
      const adjX = cx - dw / 2;
      const adjY = cy - dh / 2;
      // Re-swap to match what inverseTransform expects
      const swappedDw = logicalItem.height;
      const swappedDh = logicalItem.width;
      const logical = inverseTransformPosition(adjX, adjY, swappedDw, swappedDh, rotation, layout.width, layout.height);
      onMoveItem(id, logical.x, logical.y);
    } else {
      const logical = inverseTransformPosition(displayX, displayY, dw, dh, rotation, layout.width, layout.height);
      onMoveItem(id, logical.x, logical.y);
    }
  }

  function handleWrappedResize(id, newDisplayW, newDisplayH, newDisplayX, newDisplayY) {
    const logical = inverseTransformPosition(newDisplayX, newDisplayY, newDisplayW, newDisplayH, rotation, layout.width, layout.height);
    onResizeItem(id, logical.width, logical.height, logical.x, logical.y);
  }

  function handleWrappedMoveGroup(dx, dy) {
    if (dx === null) {
      onMoveGroup(null);
      return;
    }
    const logicalDelta = transformDelta(dx, dy, rotation);
    onMoveGroup(logicalDelta.dx, logicalDelta.dy);
  }

  function handleWrappedDrop(e) {
    if (!ghostRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const displayX = Math.round((e.clientX - rect.left) / (SCALE * zoom));
    const displayY = Math.round((e.clientY - rect.top) / (SCALE * zoom));

    const fi = ghostRef.current;
    const isFixed = FIXED_SVG_TYPES.has(fi.type) && fi.defaultWidth !== fi.defaultHeight;
    // Display dimensions of the new item at current rotation
    // Fixed SVG items keep original dimensions even when layout is rotated
    const dw = (isSwappingRotation && !isFixed) ? fi.defaultHeight : fi.defaultWidth;
    const dh = (isSwappingRotation && !isFixed) ? fi.defaultWidth : fi.defaultHeight;

    // Center in display space
    const centeredDX = Math.max(0, displayX - Math.round(dw / 2));
    const centeredDY = Math.max(0, displayY - Math.round(dh / 2));

    // Inverse-transform to logical position
    let logical;
    if (isSwappingRotation && isFixed) {
      const cx = centeredDX + fi.defaultWidth / 2;
      const cy = centeredDY + fi.defaultHeight / 2;
      const swappedW = fi.defaultHeight;
      const swappedH = fi.defaultWidth;
      const adjX = cx - swappedW / 2;
      const adjY = cy - swappedH / 2;
      logical = inverseTransformPosition(adjX, adjY, swappedW, swappedH, rotation, layout.width, layout.height);
    } else {
      logical = inverseTransformPosition(centeredDX, centeredDY, dw, dh, rotation, layout.width, layout.height);
    }
    onDropItem(fi, logical.x, logical.y);
  }

  function handleCanvasClick(e) {
    if (justSelectedRef.current) {
      justSelectedRef.current = false;
      return;
    }
    if (e.target === e.currentTarget || e.target.classList.contains('canvas-inner')) {
      onDeselect();
      if (activeTool !== 'area') setAreaRect(null);
    }
  }

  function handlePointerDown(e) {
    if (activeTool !== 'select' && activeTool !== 'area') return;
    if (e.target !== e.currentTarget && !e.target.classList.contains('canvas-inner')) return;
    if (e.button !== 0) return;
    e.preventDefault();

    const isArea = activeTool === 'area';
    const rect = canvasRef.current.getBoundingClientRect();
    const startPx = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (isArea) {
      setAreaRect({ x: startPx.x, y: startPx.y, w: 0, h: 0 });
    } else {
      setSelRect({ x: startPx.x, y: startPx.y, w: 0, h: 0 });
    }

    function onMove(e) {
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const r = {
        x: Math.min(startPx.x, cx),
        y: Math.min(startPx.y, cy),
        w: Math.abs(cx - startPx.x),
        h: Math.abs(cy - startPx.y),
      };
      if (isArea) setAreaRect(r);
      else setSelRect(r);
    }

    function onUp(e) {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);

      if (isArea) {
        // Keep areaRect visible until next click
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        const finalW = Math.abs(cx - startPx.x);
        const finalH = Math.abs(cy - startPx.y);
        if (finalW < 3 && finalH < 3) {
          setAreaRect(null);
        }
        return;
      }

      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const rx = Math.min(startPx.x, cx) / (SCALE * zoom);
      const ry = Math.min(startPx.y, cy) / (SCALE * zoom);
      const rw = Math.abs(cx - startPx.x) / (SCALE * zoom);
      const rh = Math.abs(cy - startPx.y) / (SCALE * zoom);
      setSelRect(null);
      justSelectedRef.current = true;

      if (rw < 1 && rh < 1) {
        onSelectArea([]);
      } else {
        const ids = displayItems
          .filter((item) => {
            const ix2 = item.x + item.width, iy2 = item.y + item.height;
            return ix2 > rx && item.x < rx + rw && iy2 > ry && item.y < ry + rh;
          })
          .map((i) => i.id);
        onSelectArea(ids);
      }
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  return (
    <div className="canvas-scroll" onClick={handleCanvasClick}>
      <div className="canvas-with-rulers">
        <div className="ruler-corner" style={{ width: RULER_SIZE, height: RULER_SIZE }} />
        <Ruler direction="top" length={totalW} dimFt={displayW} zoom={zoom} />
        <div className="ruler-corner" style={{ width: RULER_SIZE, height: RULER_SIZE }} />
        <Ruler direction="left" length={totalH} dimFt={displayH} zoom={zoom} />
        <div
          ref={canvasRef}
          className="canvas-inner"
          style={{
            width: totalW,
            height: totalH,
            backgroundColor: bgColor,
            cursor: (activeTool === 'select' || activeTool === 'area') ? 'crosshair' : undefined,
          }}
          onPointerUp={handleWrappedDrop}
          onPointerDown={handlePointerDown}
        >
          <div
            className="canvas-grid"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 0,
              pointerEvents: 'none',
              backgroundImage: bgImage
                ? `url(${bgImage}), linear-gradient(to right, ${gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`
                : `linear-gradient(to right, ${gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`,
              backgroundSize: bgImage
                ? `cover, ${gridPx}px ${gridPx}px, ${gridPx}px ${gridPx}px`
                : `${gridPx}px ${gridPx}px`,
              backgroundPosition: '0 0',
            }}
          />
          {selectedDisplayItem && (
            <GuideLines
              item={selectedDisplayItem}
              layoutWidth={displayW}
              layoutHeight={displayH}
              zoom={zoom}
            />
          )}
          {displayItems.map((item) => (
            <CanvasItem
              key={item.id}
              item={item}
              zoom={zoom}
              selected={selectedIds.includes(item.id)}
              selectedCount={selectedIds.length}
              onSelect={onSelect}
              onMove={handleWrappedMove}
              onMoveEnd={onMoveItemEnd}
              onMoveGroup={handleWrappedMoveGroup}
              onDelete={onDeleteItem}
              onRotate={onRotateItem}
              onResize={handleWrappedResize}
              onResizeEnd={onResizeEnd}
            />
          ))}
          {selRect && (
            <div
              className="selection-rect"
              style={{
                left: selRect.x,
                top: selRect.y,
                width: selRect.w,
                height: selRect.h,
              }}
            />
          )}
          {areaRect && <AreaOverlay rect={areaRect} zoom={zoom} layoutW={displayW} layoutH={displayH} />}
        </div>
        <Ruler direction="right" length={totalH} dimFt={displayH} zoom={zoom} />
        <div className="ruler-corner" style={{ width: RULER_SIZE, height: RULER_SIZE }} />
        <Ruler direction="bottom" length={totalW} dimFt={displayW} zoom={zoom} />
        <div className="ruler-corner" style={{ width: RULER_SIZE, height: RULER_SIZE }} />
      </div>
    </div>
  );
}
