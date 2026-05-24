import { useRef, useState } from 'react';
import CanvasItem from './CanvasItem';
import { transformItem, inverseTransformPosition, inverseTransformPoint, transformDelta, getDisplayDimensions } from '../utils/transform';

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

  const rotation = layout.layoutRotation || 0;
  const { width: displayW, height: displayH } = getDisplayDimensions(layout.width, layout.height, rotation);

  const gridPx = GRID_SIZE * SCALE * zoom;
  const totalW = displayW * SCALE * zoom;
  const totalH = displayH * SCALE * zoom;

  const bgColor = layout.bgColor || '#ffffff';
  const gridColor = layout.gridColor || '#e5e7eb';
  const bgImage = layout.bgImage || '';

  // Transform items from logical to display coordinates, filter hidden layers
  const displayItems = layout.items
    .filter((item) => !hiddenLayers.has(item.zIndex ?? 1))
    .map((item) => transformItem(item, rotation, layout.width, layout.height));

  const selectedDisplayItem = selectedIds.length === 1
    ? displayItems.find((i) => i.id === selectedIds[0])
    : null;

  // Wrapped callbacks: inverse-transform display coords to logical before passing to Designer

  function handleWrappedMove(id, displayX, displayY) {
    const logicalItem = layout.items.find((i) => i.id === id);
    if (!logicalItem) return;
    const dw = (rotation === 90 || rotation === 270) ? logicalItem.height : logicalItem.width;
    const dh = (rotation === 90 || rotation === 270) ? logicalItem.width : logicalItem.height;
    const logical = inverseTransformPosition(displayX, displayY, dw, dh, rotation, layout.width, layout.height);
    onMoveItem(id, logical.x, logical.y);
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
    // Display dimensions of the new item at current rotation
    const dw = (rotation === 90 || rotation === 270) ? fi.defaultHeight : fi.defaultWidth;
    const dh = (rotation === 90 || rotation === 270) ? fi.defaultWidth : fi.defaultHeight;

    // Center in display space
    const centeredDX = Math.max(0, displayX - Math.round(dw / 2));
    const centeredDY = Math.max(0, displayY - Math.round(dh / 2));

    // Inverse-transform to logical position
    const logical = inverseTransformPosition(centeredDX, centeredDY, dw, dh, rotation, layout.width, layout.height);
    onDropItem(fi, logical.x, logical.y);
  }

  function handleCanvasClick(e) {
    if (justSelectedRef.current) {
      justSelectedRef.current = false;
      return;
    }
    if (e.target === e.currentTarget || e.target.classList.contains('canvas-inner')) {
      onDeselect();
    }
  }

  function handlePointerDown(e) {
    if (activeTool !== 'select') return;
    if (e.target !== e.currentTarget && !e.target.classList.contains('canvas-inner')) return;
    if (e.button !== 0) return;
    e.preventDefault();

    const rect = canvasRef.current.getBoundingClientRect();
    const startPx = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    setSelRect({ x: startPx.x, y: startPx.y, w: 0, h: 0 });

    function onMove(e) {
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      setSelRect({
        x: Math.min(startPx.x, cx),
        y: Math.min(startPx.y, cy),
        w: Math.abs(cx - startPx.x),
        h: Math.abs(cy - startPx.y),
      });
    }

    function onUp(e) {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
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
        // Hit-test against display items in display coordinates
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
            cursor: activeTool === 'select' ? 'crosshair' : undefined,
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
        </div>
        <Ruler direction="right" length={totalH} dimFt={displayH} zoom={zoom} />
        <div className="ruler-corner" style={{ width: RULER_SIZE, height: RULER_SIZE }} />
        <Ruler direction="bottom" length={totalW} dimFt={displayW} zoom={zoom} />
        <div className="ruler-corner" style={{ width: RULER_SIZE, height: RULER_SIZE }} />
      </div>
    </div>
  );
}
