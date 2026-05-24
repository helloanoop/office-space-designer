import { useRef } from 'react';
import furniture from '../data/furniture';

const SCALE = 10; // 1ft = 10px

function snap(v) {
  return Math.round(v * 2) / 2;
}

export default function CanvasItem({ item, zoom, selected, selectedCount, onSelect, onMove, onMoveEnd, onMoveGroup, onDelete, onRotate, onResize, onResizeEnd }) {
  const lastDrag = useRef(null);
  const lastResize = useRef(null);
  const rafRef = useRef(null);

  const def = furniture.find((f) => f.type === item.type) || {};
  const w = item.width * SCALE * zoom;
  const h = item.height * SCALE * zoom;
  const x = item.x * SCALE * zoom;
  const y = item.y * SCALE * zoom;

  function handlePointerDown(e) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    onSelect(item.id, e.metaKey || e.ctrlKey || e.shiftKey);

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = item.x;
    const origY = item.y;
    const isMulti = selected && selectedCount > 1;

    function onPointerMove(e) {
      const dx = (e.clientX - startX) / (SCALE * zoom);
      const dy = (e.clientY - startY) / (SCALE * zoom);

      if (isMulti) {
        const sdx = snap(dx);
        const sdy = snap(dy);
        const key = `${sdx},${sdy}`;
        if (lastDrag.current !== key) {
          lastDrag.current = key;
          if (rafRef.current) cancelAnimationFrame(rafRef.current);
          rafRef.current = requestAnimationFrame(() => {
            onMoveGroup(sdx, sdy);
          });
        }
      } else {
        const newX = Math.max(0, snap(origX + dx));
        const newY = Math.max(0, snap(origY + dy));
        if (!lastDrag.current || lastDrag.current.x !== newX || lastDrag.current.y !== newY) {
          lastDrag.current = { x: newX, y: newY };
          if (rafRef.current) cancelAnimationFrame(rafRef.current);
          rafRef.current = requestAnimationFrame(() => {
            onMove(item.id, newX, newY);
          });
        }
      }
    }

    function onPointerUp() {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (isMulti) {
        onMoveGroup(null);
      } else if (lastDrag.current) {
        onMoveEnd();
      }
      lastDrag.current = null;
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }

  function handleResizeDown(e, corner) {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = item.width;
    const origH = item.height;
    const origIX = item.x;
    const origIY = item.y;

    function onPointerMove(e) {
      const dx = (e.clientX - startX) / (SCALE * zoom);
      const dy = (e.clientY - startY) / (SCALE * zoom);
      let newW = origW, newH = origH, newX = origIX, newY = origIY;

      if (corner.includes('e')) newW = Math.max(0.5, snap(origW + dx));
      if (corner.includes('w')) { newW = Math.max(0.5, snap(origW - dx)); newX = Math.max(0, snap(origIX + dx)); }
      if (corner.includes('s')) newH = Math.max(0.5, snap(origH + dy));
      if (corner.includes('n')) { newH = Math.max(0.5, snap(origH - dy)); newY = Math.max(0, snap(origIY + dy)); }

      const key = `${newW},${newH},${newX},${newY}`;
      if (lastResize.current !== key) {
        lastResize.current = key;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => {
          onResize(item.id, newW, newH, newX, newY);
        });
      }
    }

    function onPointerUp() {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (lastResize.current) onResizeEnd();
      lastResize.current = null;
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }

  const isCircle = def.shape === 'circle';
  const isOutlined = def.outlined;
  const isWood = def.woodGrain;
  const isText = def.isText;
  const itemColor = item.color || def.color;
  const hasStyleProps = isOutlined || item.type === 'circle';
  const borderColor = item.borderColor || itemColor;
  const borderStyle = item.borderStyle || 'dashed';

  const style = {
    position: 'absolute',
    left: x,
    top: y,
    width: w,
    height: h,
    backgroundColor: (isText || item.type === 'door' || item.type === 'plant') ? 'transparent'
      : hasStyleProps ? (item.bgColor || 'transparent')
      : item.type === 'chair' ? 'transparent'
      : isWood ? def.color : def.color + 'CC',
    backgroundImage: isWood && (item.texture || 'light-oak') !== 'plain'
      ? `url(/${item.texture || 'light-oak'}.jpg)`
      : 'none',
    backgroundSize: isWood ? 'cover' : undefined,
    border: (isText || item.type === 'door' || item.type === 'plant')
      ? (selected ? '1px dashed #2563EB' : '1px dashed transparent')
      : item.type === 'chair'
      ? (selected ? '2px solid #2563EB' : 'none')
      : hasStyleProps ? `2px ${borderStyle} ${borderColor}`
      : selected ? '2px solid #2563EB' : `1px solid ${isWood ? '#7a5a3a' : def.color}`,
    borderRadius: isCircle ? '50%' : 2,
    transform: `rotate(${item.rotation || 0}deg)`,
    transformOrigin: 'center center',
    cursor: 'move',
    display: 'flex',
    alignItems: isText ? 'flex-start' : 'center',
    justifyContent: isText ? 'flex-start' : 'center',
    fontSize: isText ? (item.fontSize || 14) * zoom : Math.min(w, h) > 30 ? 11 * zoom : 0,
    color: isText ? itemColor : hasStyleProps ? itemColor : '#fff',
    fontWeight: isText ? 500 : 600,
    userSelect: 'none',
    boxSizing: 'border-box',
    zIndex: selected ? 100 : (item.zIndex ?? 1),
    outline: selected ? '2px solid #2563EB' : 'none',
    outlineOffset: 1,
    textShadow: (hasStyleProps || isText) ? 'none' : '0 1px 2px rgba(0,0,0,0.3)',
    overflow: 'hidden',
    whiteSpace: isText ? 'pre-wrap' : 'nowrap',
    textOverflow: isText ? undefined : 'ellipsis',
    padding: isText ? '4px 6px' : '0 2px',
    lineHeight: isText ? 1.3 : undefined,
    wordBreak: isText ? 'break-word' : undefined,
  };

  const isChair = item.type === 'chair';
  const isTable = item.type === 'table';
  const isDoor = item.type === 'door';
  const singleSelected = selected && selectedCount === 1;

  // Table internal grid: 5ft wide columns, 2.5ft tall rows
  const tableGridCols = isTable ? Math.floor(item.width / 5) : 0;
  const tableGridRows = isTable ? Math.floor(item.height / 2.5) : 0;

  return (
    <div
      className="canvas-item"
      style={style}
      onPointerDown={handlePointerDown}
    >
      {isTable && (
        <svg
          viewBox={`0 0 ${item.width} ${item.height}`}
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {Array.from({ length: tableGridCols - 1 }, (_, i) => (
            <line
              key={`c${i}`}
              x1={(i + 1) * 5}
              y1={0}
              x2={(i + 1) * 5}
              y2={item.height}
              stroke="rgba(255,255,255,0.45)"
              strokeWidth={0.15}
            />
          ))}
          {Array.from({ length: tableGridRows - 1 }, (_, i) => (
            <line
              key={`r${i}`}
              x1={0}
              y1={(i + 1) * 2.5}
              x2={item.width}
              y2={(i + 1) * 2.5}
              stroke="rgba(255,255,255,0.45)"
              strokeWidth={0.15}
            />
          ))}
        </svg>
      )}
      {isChair ? (
        <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: 'block' }}>
          <rect x="4" y="20" width="92" height="76" rx="5" fill="none" stroke="#6B7280" strokeWidth="4" />
          <rect x="2" y="2" width="96" height="20" rx="5" fill="none" stroke="#6B7280" strokeWidth="4" />
          <rect x="2" y="20" width="10" height="45" rx="3" fill="none" stroke="#6B7280" strokeWidth="3.5" />
          <rect x="88" y="20" width="10" height="45" rx="3" fill="none" stroke="#6B7280" strokeWidth="3.5" />
        </svg>
      ) : isDoor ? (
        <svg
          viewBox="0 0 100 100"
          width="100%"
          height="100%"
          style={{ display: 'block', transform: item.mirror ? 'scaleX(-1)' : undefined }}
          preserveAspectRatio="none"
        >
          {/* Door panel line along bottom */}
          <line x1="0" y1="100" x2="100" y2="100" stroke="#16A34A" strokeWidth="5" />
          {/* Quarter-circle swing arc */}
          <path d="M 100 100 A 100 100 0 0 0 0 0" fill="none" stroke="#16A34A" strokeWidth="2" strokeDasharray="5 3" />
          {/* Door open position line */}
          <line x1="0" y1="0" x2="0" y2="100" stroke="#16A34A" strokeWidth="2" opacity="0.4" />
          {/* Hinge dot */}
          <circle cx="0" cy="100" r="4" fill="#16A34A" />
        </svg>
      ) : item.type === 'plant' ? (
        <img src="/plant.png" alt="Plant" style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
      ) : (
        <span>{item.label}</span>
      )}
      {singleSelected && (
        <>
          <button
            className="item-btn item-btn-delete"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onDelete(item.id)}
            title="Delete"
          >
            ×
          </button>
          <button
            className="item-btn item-btn-rotate"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onRotate(item.id)}
            title="Rotate 90°"
          >
            ↻
          </button>
          {['nw', 'ne', 'sw', 'se'].map((corner) => (
            <div
              key={corner}
              className={`resize-handle resize-${corner}`}
              onPointerDown={(e) => handleResizeDown(e, corner)}
            />
          ))}
        </>
      )}
    </div>
  );
}
