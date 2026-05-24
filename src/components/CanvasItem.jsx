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

function WorkTableSvg({ item }) {
  const deskType = item.deskType || 'standard';
  const people = item.people || 2;
  const deskW = deskType === 'large' ? 5 : 4;
  const deskH = deskType === 'large' ? 2.5 : 2;
  const pairs = people <= 1 ? 0 : people / 2;
  const totalW = people <= 1 ? deskW : deskW * pairs;
  const totalH = people <= 1 ? deskH : deskH * 2;

  // Each desk: { x, y, facing } where facing = 'down' means person sits at bottom edge
  const desks = [];
  if (people === 1) {
    desks.push({ x: 0, y: 0, facing: 'down' });
  } else {
    for (let p = 0; p < pairs; p++) {
      const pairX = p * deskW;
      desks.push({ x: pairX, y: 0, facing: 'down' });
      desks.push({ x: pairX, y: deskH, facing: 'up' });
    }
  }

  // Top-down desk items proportional to desk size
  const monW = deskW * 0.5;    // monitor screen width (thin strip from top)
  const monDepth = deskH * 0.03; // very thin — edge of screen from above
  const standW = deskW * 0.06;
  const standDepth = deskH * 0.08;
  const kbW = deskW * 0.35;
  const kbH = deskH * 0.12;
  const mouseW = deskW * 0.06;
  const mouseH = deskH * 0.1;

  function renderDesk(d, i) {
    const cx = d.x + deskW / 2;
    // Monitor near the center divider (far from person), keyboard near the person
    // facing='down' → person at bottom, monitor near top of desk
    // facing='up' → person at top, monitor near bottom of desk
    const monitorY = d.facing === 'down' ? d.y + deskH * 0.7 : d.y + deskH * 0.3;
    const kbMouseY = d.facing === 'down' ? d.y + deskH * 0.3 : d.y + deskH * 0.7;

    // Monitor screen (thin line from top-down view)
    const monX = cx - monW / 2;
    const monScreenY = monitorY - monDepth / 2;

    // Monitor stand (between screen and person — toward outer edge)
    const standX = cx - standW / 2;
    const standStartY = d.facing === 'down' ? monitorY - monDepth / 2 - standDepth : monitorY + monDepth / 2;

    // Monitor base (wider than stand)
    const baseW = deskW * 0.12;
    const baseH = deskH * 0.03;
    const baseStartY = d.facing === 'down' ? standStartY - baseH : standStartY + standDepth;

    // Keyboard
    const kbX = cx - kbW / 2;
    const kbStartY = kbMouseY - kbH / 2;

    // Mouse (to the right of keyboard)
    const mouseX = kbX + kbW + deskW * 0.06;
    const mouseStartY = kbMouseY - mouseH / 2;

    return (
      <g key={i}>
        {/* Desk surface */}
        <rect x={d.x} y={d.y} width={deskW} height={deskH} fill="#D4B896" stroke="#B8976A" strokeWidth={0.05} vectorEffect="non-scaling-stroke" />
        {/* Subtle desk edge highlight */}
        <rect x={d.x + 0.08} y={d.y + 0.08} width={deskW - 0.16} height={deskH - 0.16} fill="none" stroke="#E8D5B8" strokeWidth={0.03} rx={0.04} vectorEffect="non-scaling-stroke" />

        {/* Monitor screen — thin strip (top-down edge view) */}
        <rect x={monX} y={monScreenY} width={monW} height={monDepth} fill="#1F2937" rx={0.02} />
        {/* Monitor stand */}
        <rect x={standX} y={standStartY} width={standW} height={standDepth} fill="#6B7280" />
        {/* Monitor base */}
        <ellipse cx={cx} cy={baseStartY + baseH / 2} rx={baseW / 2} ry={baseH / 2} fill="#6B7280" />

        {/* Keyboard */}
        <rect x={kbX} y={kbStartY} width={kbW} height={kbH} rx={0.06} fill="#E5E7EB" stroke="#D1D5DB" strokeWidth={0.02} vectorEffect="non-scaling-stroke" />

        {/* Mouse */}
        <ellipse cx={mouseX + mouseW / 2} cy={mouseStartY + mouseH / 2} rx={mouseW / 2} ry={mouseH / 2} fill="#E5E7EB" stroke="#D1D5DB" strokeWidth={0.02} vectorEffect="non-scaling-stroke" />
      </g>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${totalW} ${totalH}`}
      width="100%"
      height="100%"
      style={{ display: 'block' }}
      preserveAspectRatio="none"
    >
      {desks.map(renderDesk)}
      {/* Divider line between facing desks */}
      {people > 1 && (
        <line
          x1={0} y1={deskH}
          x2={totalW} y2={deskH}
          stroke="#A8865A" strokeWidth={0.06} vectorEffect="non-scaling-stroke"
        />
      )}
      {/* Separator lines between pairs */}
      {pairs > 1 && Array.from({ length: pairs - 1 }, (_, i) => (
        <line
          key={`sep-${i}`}
          x1={(i + 1) * deskW} y1={0}
          x2={(i + 1) * deskW} y2={totalH}
          stroke="#A8865A" strokeWidth={0.06} vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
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
  const isText = def.isText;
  const isDistance = item.type === 'distance';
  const isSofa = def.isSofa;
  const isWhiteboard = item.type === 'whiteboard';
  const isRoundTable = def.isRoundTable;
  const isTeapoy = def.isTeapoy;
  const isWorkTable = def.isWorkTable;
  const isPhoneBooth = def.isPhoneBooth;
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
      : (item.type === 'chair' || isSofa || isWhiteboard || isRoundTable || isTeapoy || isWorkTable || isPhoneBooth) ? 'transparent'
      : def.color + 'CC',
    border: (isText || item.type === 'door' || item.type === 'plant' || isDistance)
      ? (selected ? '1px dashed #2563EB' : '1px dashed transparent')
      : (item.type === 'chair' || isSofa || isWhiteboard || isRoundTable || isTeapoy || isWorkTable || isPhoneBooth)
      ? (selected ? '2px solid #2563EB' : 'none')
      : hasStyleProps ? `2px ${borderStyle} ${borderColor}`
      : selected ? '2px solid #2563EB' : `1px solid ${def.color}`,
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
  const isDoor = item.type === 'door';
  const singleSelected = selected && selectedCount === 1;

  return (
    <div
      className="canvas-item"
      style={style}
      onPointerDown={handlePointerDown}
    >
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
        <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: 'block' }} preserveAspectRatio="none">
          {/* Board frame */}
          <rect x="0" y="5" width="100" height="42" rx="2" fill="#60A5FA" stroke="#3B82F6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {/* Writing surface */}
          <rect x="4" y="9" width="92" height="34" rx="1" fill="#EFF6FF" stroke="#BAE6FD" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {/* Marker tray */}
          <rect x="2" y="47" width="96" height="7" rx="1" fill="#7DD3FC" stroke="#38BDF8" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {/* Markers on tray */}
          <rect x="22" y="49" width="10" height="3" rx="0.5" fill="#EF4444" />
          <rect x="35" y="49" width="10" height="3" rx="0.5" fill="#1D4ED8" />
          <rect x="48" y="49" width="10" height="3" rx="0.5" fill="#15803D" />
          {/* Eraser */}
          <rect x="63" y="49" width="7" height="3" rx="0.5" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          {/* Left leg */}
          <rect x="12" y="54" width="6" height="40" rx="1" fill="#9CA3AF" stroke="#6B7280" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {/* Right leg */}
          <rect x="82" y="54" width="6" height="40" rx="1" fill="#9CA3AF" stroke="#6B7280" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {/* Left foot */}
          <rect x="6" y="90" width="18" height="5" rx="1.5" fill="#9CA3AF" stroke="#6B7280" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {/* Right foot */}
          <rect x="76" y="90" width="18" height="5" rx="1.5" fill="#9CA3AF" stroke="#6B7280" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {/* Cross brace */}
          <line x1="15" y1="75" x2="85" y2="75" stroke="#6B7280" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      ) : isDoor ? (
        <svg
          viewBox="0 0 100 100"
          width="100%"
          height="100%"
          style={{ display: 'block', transform: item.mirror ? 'scaleX(-1)' : undefined }}
          preserveAspectRatio="none"
        >
          {/* White fill under the quarter-circle arc */}
          <path d="M 0 100 L 100 100 A 100 100 0 0 0 0 0 Z" fill="white" />
          {/* Door panel line along bottom */}
          <line x1="0" y1="100" x2="100" y2="100" stroke="#16A34A" strokeWidth="5" />
          {/* Quarter-circle swing arc */}
          <path d="M 100 100 A 100 100 0 0 0 0 0" fill="none" stroke="#16A34A" strokeWidth="4" strokeDasharray="12 5" />
          {/* Door open position line */}
          <line x1="0" y1="0" x2="0" y2="100" stroke="#16A34A" strokeWidth="2" opacity="0.4" />
          {/* Hinge dot */}
          <circle cx="0" cy="100" r="4" fill="#16A34A" />
        </svg>
      ) : isDistance ? (
        <DistanceSvg item={item} zoom={zoom} />
      ) : isWorkTable ? (
        <WorkTableSvg item={item} />
      ) : isPhoneBooth ? (
        <svg viewBox="0 0 50 70" width="100%" height="100%" style={{ display: 'block' }} preserveAspectRatio="none">
          {/* Walls */}
          <rect x="1" y="1" width="48" height="68" rx="2" fill="#EDE9FE" stroke="#8B5CF6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {/* Desk/shelf along left wall (runs along height) */}
          <rect x="5" y="8" width="12" height="50" rx="1" fill="#DDD6FE" stroke="#8B5CF6" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {/* Monitor (thin edge, top-down, along the desk) */}
          <rect x="4" y="22" width="1.5" height="16" rx="0.5" fill="#374151" />
          {/* Monitor stand */}
          <rect x="5.5" y="28.5" width="3" height="2" fill="#6B7280" />
          {/* Monitor base */}
          <ellipse cx="8" cy="30" rx="1.5" ry="3.5" fill="#6B7280" />
          {/* Keyboard */}
          <rect x="9" y="24" width="5" height="12" rx="1" fill="#E5E7EB" stroke="#D1D5DB" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          {/* Mouse */}
          <ellipse cx="12" cy="42" rx="2" ry="2.5" fill="#E5E7EB" stroke="#D1D5DB" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          {/* Chair (top-down circle) */}
          <circle cx="32" cy="30" r="8" fill="#9CA3AF" stroke="#6B7280" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {/* Chair back arc */}
          <path d="M 30 22 A 8 8 0 0 0 30 38" fill="none" stroke="#6B7280" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      ) : item.type === 'plant' ? (
        <img src="/plant.png" alt="Plant" style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
      ) : (
        <span>{item.label}</span>
      )}
      {isOutlined && item.width * item.height >= 50 && (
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
          {(isSofa || isChair || isRoundTable || isTeapoy || isWorkTable || isPhoneBooth) ? null : isDistance ? (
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
