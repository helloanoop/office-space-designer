import { useRef } from 'react';
import furniture from '../data/furniture';

const SCALE = 10; // 1ft = 10px

function snap(v) {
  return Math.round(v * 2) / 2;
}

function DistanceSvg({ item, zoom }) {
  const isVert = item.orientation === 'vertical';
  const len = isVert ? item.height : item.width;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg viewBox={isVert ? '0 0 20 100' : '0 0 100 20'} width="100%" height="100%" style={{ display: 'block' }} preserveAspectRatio="none">
        {isVert ? (
          <>
            <line x1="0" y1="0.5" x2="20" y2="0.5" stroke="#ef4444" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <line x1="0" y1="99.5" x2="20" y2="99.5" stroke="#ef4444" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <line x1="10" y1="0" x2="10" y2="100" stroke="#ef4444" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <polygon points="10,0 6,5 14,5" fill="#ef4444" />
            <polygon points="10,100 6,95 14,95" fill="#ef4444" />
          </>
        ) : (
          <>
            <line x1="0.5" y1="0" x2="0.5" y2="20" stroke="#ef4444" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <line x1="99.5" y1="0" x2="99.5" y2="20" stroke="#ef4444" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <line x1="0" y1="10" x2="100" y2="10" stroke="#ef4444" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <polygon points="0,10 5,6 5,14" fill="#ef4444" />
            <polygon points="100,10 95,6 95,14" fill="#ef4444" />
          </>
        )}
      </svg>
      <span style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        color: '#ef4444',
        fontSize: 12 * zoom,
        fontWeight: 700,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        background: 'rgba(255,255,255,0.85)',
        padding: '0 4px',
        borderRadius: 2,
      }}>
        {len}ft
      </span>
    </div>
  );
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
  const isDistance = item.type === 'distance';
  const isSofa = def.isSofa;
  const isWhiteboard = item.type === 'whiteboard';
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
    backgroundColor: (isText || item.type === 'door' || item.type === 'plant' || isDistance) ? 'transparent'
      : hasStyleProps ? (item.bgColor || 'transparent')
      : (item.type === 'chair' || isSofa || isWhiteboard) ? 'transparent'
      : isWood ? def.color : def.color + 'CC',
    backgroundImage: isWood && (item.texture || 'light-oak') !== 'plain'
      ? `url(/${item.texture || 'light-oak'}.jpg)`
      : 'none',
    backgroundSize: isWood ? 'cover' : undefined,
    border: (isText || item.type === 'door' || item.type === 'plant' || isDistance)
      ? (selected ? '1px dashed #2563EB' : '1px dashed transparent')
      : (item.type === 'chair' || isSofa || isWhiteboard)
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
    fontSize: (isText || isOutlined) ? (item.fontSize || 14) * zoom : Math.min(w, h) > 30 ? 11 * zoom : 0,
    color: isText ? itemColor : hasStyleProps ? itemColor : '#fff',
    fontWeight: isText ? 500 : 600,
    userSelect: 'none',
    boxSizing: 'border-box',
    zIndex: selected ? 100 : (item.zIndex ?? 1),
    outline: selected ? '2px solid #2563EB' : 'none',
    outlineOffset: 1,
    textShadow: (hasStyleProps || isText) ? 'none' : '0 1px 2px rgba(0,0,0,0.3)',
    overflow: isDistance ? 'visible' : 'hidden',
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
              stroke="rgba(0,0,0,0.3)"
              strokeWidth={0.3}
            />
          ))}
          {Array.from({ length: tableGridRows - 1 }, (_, i) => (
            <line
              key={`r${i}`}
              x1={0}
              y1={(i + 1) * 2.5}
              x2={item.width}
              y2={(i + 1) * 2.5}
              stroke="rgba(0,0,0,0.3)"
              strokeWidth={0.3}
            />
          ))}
        </svg>
      )}
      {isSofa ? (
        <svg
          viewBox={`0 0 ${def.sofaSeats * 100} 100`}
          width="100%"
          height="100%"
          style={{ display: 'block', transform: item.mirror ? 'scaleY(-1)' : undefined }}
        >
          {/* Back */}
          <rect x="0" y="0" width={def.sofaSeats * 100} height="25" rx="8" fill="#F472B6" stroke="#EC4899" strokeWidth="3" />
          {/* Arms */}
          <rect x="0" y="0" width="18" height="100" rx="8" fill="#F472B6" stroke="#EC4899" strokeWidth="3" />
          <rect x={def.sofaSeats * 100 - 18} y="0" width="18" height="100" rx="8" fill="#F472B6" stroke="#EC4899" strokeWidth="3" />
          {/* Seat cushions */}
          {Array.from({ length: def.sofaSeats }, (_, i) => {
            const seatW = (def.sofaSeats * 100 - 40) / def.sofaSeats;
            const sx = 20 + i * seatW;
            return (
              <rect key={i} x={sx + 2} y="28" width={seatW - 4} height="68" rx="6" fill="#FBCFE8" stroke="#EC4899" strokeWidth="2" />
            );
          })}
        </svg>
      ) : isChair ? (
        <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: 'block' }}>
          {/* Backrest */}
          <rect x="5" y="2" width="90" height="22" rx="6" fill="#9CA3AF" stroke="#6B7280" strokeWidth="2.5" />
          {/* Seat */}
          <rect x="10" y="26" width="80" height="70" rx="8" fill="#D1D5DB" stroke="#6B7280" strokeWidth="2" />
          {/* Left armrest */}
          <rect x="2" y="18" width="12" height="50" rx="5" fill="#9CA3AF" stroke="#6B7280" strokeWidth="2" />
          {/* Right armrest */}
          <rect x="86" y="18" width="12" height="50" rx="5" fill="#9CA3AF" stroke="#6B7280" strokeWidth="2" />
        </svg>
      ) : isWhiteboard ? (
        <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: 'block' }} preserveAspectRatio="none">
          {/* Board surface */}
          <rect x="0" y="5" width="100" height="40" rx="2" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          {/* Writing area */}
          <rect x="5" y="10" width="90" height="30" rx="1" fill="#F0F9FF" stroke="#BAE6FD" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {/* Marker tray */}
          <rect x="2" y="45" width="96" height="10" rx="1" fill="#7DD3FC" stroke="#38BDF8" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          {/* Left leg */}
          <rect x="12" y="55" width="8" height="42" rx="1" fill="#94A3B8" stroke="#64748B" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          {/* Right leg */}
          <rect x="80" y="55" width="8" height="42" rx="1" fill="#94A3B8" stroke="#64748B" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          {/* Left foot */}
          <rect x="6" y="90" width="20" height="6" rx="2" fill="#94A3B8" stroke="#64748B" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          {/* Right foot */}
          <rect x="74" y="90" width="20" height="6" rx="2" fill="#94A3B8" stroke="#64748B" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          {/* Cross brace */}
          <line x1="16" y1="75" x2="84" y2="75" stroke="#64748B" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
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
      ) : isDistance ? (
        <DistanceSvg item={item} zoom={zoom} />
      ) : item.type === 'plant' ? (
        <img src="/plant.png" alt="Plant" style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
      ) : (
        <span>{item.label}</span>
      )}
      {isOutlined && (
        <span style={{
          position: 'absolute',
          top: 4,
          right: 6,
          fontSize: 10 * zoom,
          fontWeight: 600,
          color: itemColor,
          opacity: 0.7,
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
        }}>
          {Math.round(item.width * item.height * 10) / 10} ft²
        </span>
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
          {!isDistance && (
            <button
              className="item-btn item-btn-rotate"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onRotate(item.id)}
              title="Rotate 90°"
            >
              ↻
            </button>
          )}
          {(isSofa || isChair) ? null : isDistance ? (
            (item.orientation === 'vertical' ? ['n', 's'] : ['w', 'e']).map((edge) => (
              <div
                key={edge}
                className={`resize-handle resize-edge-${edge}`}
                onPointerDown={(e) => handleResizeDown(e, edge)}
              />
            ))
          ) : (
            ['nw', 'ne', 'sw', 'se'].map((corner) => (
              <div
                key={corner}
                className={`resize-handle resize-${corner}`}
                onPointerDown={(e) => handleResizeDown(e, corner)}
              />
            ))
          )}
        </>
      )}
    </div>
  );
}
