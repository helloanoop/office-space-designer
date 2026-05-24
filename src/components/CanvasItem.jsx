import { useRef } from 'react';
import furniture from '../data/furniture';

const SCALE = 10; // 1ft = 10px

function snap(v) {
  return Math.round(v * 2) / 2;
}

function DistanceSvg({ item, zoom }) {
  // Derive visual orientation from actual dimensions (handles layout rotation swapping w/h)
  const isVert = item.height > item.width;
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
  const isRoundTable = def.isRoundTable;
  const isTeapoy = def.isTeapoy;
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
      : (item.type === 'chair' || isSofa || isWhiteboard || isRoundTable || isTeapoy) ? 'transparent'
      : isWood ? def.color : def.color + 'CC',
    backgroundImage: isWood && (item.texture || 'light-oak') !== 'plain'
      ? `url(/${item.texture || 'light-oak'}.jpg)`
      : 'none',
    backgroundSize: isWood ? 'cover' : undefined,
    border: (isText || item.type === 'door' || item.type === 'plant' || isDistance)
      ? (selected ? '1px dashed #2563EB' : '1px dashed transparent')
      : (item.type === 'chair' || isSofa || isWhiteboard || isRoundTable || isTeapoy)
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
      ) : isRoundTable ? (
        <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: 'block' }}>
          <defs>
            <radialGradient id="rt-top" cx="40%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#DCC8A8" />
              <stop offset="70%" stopColor="#C4A882" />
              <stop offset="100%" stopColor="#A8865A" />
            </radialGradient>
            <radialGradient id="rt-shine" cx="35%" cy="35%" r="30%">
              <stop offset="0%" stopColor="white" stopOpacity="0.3" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Shadow */}
          <ellipse cx="52" cy="54" rx="44" ry="44" fill="#000" opacity="0.1" />
          {/* Table edge/rim */}
          <circle cx="50" cy="50" r="46" fill="#A8865A" stroke="#8B6D3F" strokeWidth="1.5" />
          {/* Table top */}
          <circle cx="50" cy="50" r="43" fill="url(#rt-top)" stroke="#B89B6A" strokeWidth="0.5" />
          {/* Shine */}
          <circle cx="50" cy="50" r="43" fill="url(#rt-shine)" />
          {/* Center pedestal hint */}
          <circle cx="50" cy="50" r="8" fill="#B89B6A" stroke="#A8865A" strokeWidth="1" opacity="0.5" />
        </svg>
      ) : isTeapoy ? (
        <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: 'block' }} preserveAspectRatio="none">
          <defs>
            <linearGradient id="tp-top" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7A4F2B" />
              <stop offset="50%" stopColor="#5C3A1E" />
              <stop offset="100%" stopColor="#4A2E17" />
            </linearGradient>
          </defs>
          {/* Shadow */}
          <rect x="3" y="3" width="97" height="97" rx="4" fill="#000" opacity="0.1" />
          {/* Table top */}
          <rect x="0" y="0" width="100" height="100" rx="5" fill="url(#tp-top)" stroke="#3E2510" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {/* Edge highlight */}
          <rect x="2" y="2" width="96" height="3" rx="1.5" fill="white" opacity="0.12" />
          {/* Legs (corner dots) */}
          <circle cx="10" cy="10" r="4" fill="#3E2510" opacity="0.5" />
          <circle cx="90" cy="10" r="4" fill="#3E2510" opacity="0.5" />
          <circle cx="10" cy="90" r="4" fill="#3E2510" opacity="0.5" />
          <circle cx="90" cy="90" r="4" fill="#3E2510" opacity="0.5" />
        </svg>
      ) : isWhiteboard ? (
        <svg viewBox="0 0 110 105" width="100%" height="100%" style={{ display: 'block' }} preserveAspectRatio="none">
          <defs>
            <linearGradient id="wb-face" x1="0" y1="0" x2="0.15" y2="1">
              <stop offset="0%" stopColor="#F8FBFF" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </linearGradient>
            <linearGradient id="wb-frame" x1="0" y1="0" x2="0.1" y2="1">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
            <linearGradient id="wb-side" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id="wb-top" x1="0" y1="1" x2="0.3" y2="0">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#93C5FD" />
            </linearGradient>
            <linearGradient id="wb-metal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#9CA3AF" />
              <stop offset="35%" stopColor="#E5E7EB" />
              <stop offset="100%" stopColor="#6B7280" />
            </linearGradient>
            <linearGradient id="wb-tray-f" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
            <filter id="wb-gshadow" x="-10%" y="-10%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="2.5" />
            </filter>
          </defs>
          {/* Ground shadow */}
          <ellipse cx="55" cy="98" rx="48" ry="5" fill="#000" opacity="0.12" filter="url(#wb-gshadow)" />
          {/* Left leg - angled */}
          <polygon points="15,56 21,56 19,92 11,92" fill="url(#wb-metal)" stroke="#4B5563" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          {/* Right leg - angled */}
          <polygon points="79,52 85,52 89,92 83,92" fill="url(#wb-metal)" stroke="#4B5563" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          {/* Left foot */}
          <polygon points="5,91 25,91 23,96 7,96" fill="url(#wb-metal)" stroke="#4B5563" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          {/* Right foot */}
          <polygon points="77,91 97,91 99,96 79,96" fill="url(#wb-metal)" stroke="#4B5563" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          {/* Cross brace - angled */}
          <line x1="17" y1="74" x2="86" y2="72" stroke="#D1D5DB" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <line x1="17" y1="75" x2="86" y2="73" stroke="#4B5563" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          {/* Board top edge (depth) */}
          <polygon points="2,8 8,3 98,0 92,5" fill="url(#wb-top)" stroke="#3B82F6" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          {/* Board right edge (depth) */}
          <polygon points="92,5 98,0 100,46 94,51" fill="url(#wb-side)" stroke="#1E40AF" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          {/* Board front face */}
          <polygon points="2,8 92,5 94,51 4,54" fill="url(#wb-frame)" stroke="#2563EB" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          {/* Writing surface inset */}
          <polygon points="7,12 88,9.5 89.5,47 8,49.5" fill="url(#wb-face)" stroke="#BAE6FD" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          {/* Surface glare/shine */}
          <polygon points="9,14 55,12 54,19 9,21" fill="white" opacity="0.3" />
          <polygon points="9,22 30,21 29,26 9,27" fill="white" opacity="0.15" />
          {/* Marker tray front face */}
          <polygon points="4,54 94,51 95,56 5,59" fill="url(#wb-tray-f)" stroke="#0284C7" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          {/* Tray top face */}
          <polygon points="4,54 10,52 100,49 94,51" fill="#7DD3FC" stroke="#0EA5E9" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          {/* Tray right face */}
          <polygon points="94,51 100,49 101,54 95,56" fill="#0369A1" stroke="#0284C7" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          {/* Markers on tray */}
          <polygon points="25,54.5 37,54.2 37.2,56.5 25.2,56.8" fill="#EF4444" opacity="0.85" />
          <polygon points="40,54.1 52,53.8 52.2,56.1 40.2,56.4" fill="#1D4ED8" opacity="0.85" />
          <polygon points="55,53.7 67,53.4 67.2,55.7 55.2,56" fill="#15803D" opacity="0.85" />
          {/* Eraser */}
          <polygon points="72,53.3 80,53.1 80.2,55.6 72.2,55.8" fill="#F5F5F4" stroke="#A8A29E" strokeWidth="0.4" vectorEffect="non-scaling-stroke" />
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
          {(isSofa || isChair || isRoundTable || isTeapoy) ? null : isDistance ? (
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
