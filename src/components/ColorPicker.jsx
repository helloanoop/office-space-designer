import { useState, useRef, useEffect } from 'react';

// 8 columns: 7 VIBGYOR hues + 1 grayscale, 10 rows each = 80 swatches
function generatePalette() {
  const hues = [
    270,  // Violet
    240,  // Indigo
    220,  // Blue
    150,  // Green
    55,   // Yellow
    30,   // Orange
    0,    // Red
  ];
  const rows = [];
  for (let shade = 0; shade < 10; shade++) {
    const lightness = 90 - shade * 7; // 90% down to 27%
    const saturation = 40 + shade * 6; // 40% up to 94%
    const row = hues.map((h) => `hsl(${h}, ${saturation}%, ${lightness}%)`);
    // Grayscale column: white (100%) to black (0%)
    const gray = Math.round(255 - shade * (255 / 9));
    row.push(`rgb(${gray}, ${gray}, ${gray})`);
    rows.push(row);
  }
  return rows;
}

const PALETTE = generatePalette();
const COLS = 8;

export default function ColorPicker({ value, onChange, showTransparent }) {
  const [showPicker, setShowPicker] = useState(false);
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  const isTransparent = value === 'transparent';

  useEffect(() => {
    if (showPicker && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const dropdownH = showTransparent ? 340 : 310;
      const dropdownW = 210;
      let top = rect.top - dropdownH - 6;
      if (top < 8) top = rect.bottom + 6;
      let left = rect.left;
      if (left + dropdownW > window.innerWidth - 8) {
        left = window.innerWidth - dropdownW - 8;
      }
      setPos({ top, left });
    }
  }, [showPicker, showTransparent]);

  // Close on outside click — ignore clicks on native color input popover
  useEffect(() => {
    if (!showPicker) return;
    function handleClick(e) {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target) &&
        triggerRef.current && !triggerRef.current.contains(e.target)
      ) {
        setShowPicker(false);
      }
    }
    // Use mousedown instead of pointerdown to avoid conflict with native color picker
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [showPicker]);

  return (
    <div className="color-picker-wrap">
      <button
        ref={triggerRef}
        className={`color-picker-trigger${isTransparent ? ' color-picker-transparent' : ''}`}
        style={isTransparent ? undefined : { backgroundColor: value }}
        onClick={() => setShowPicker(!showPicker)}
        title="Pick color"
      />
      {showPicker && (
        <div
          ref={dropdownRef}
          className="color-picker-dropdown"
          style={{ top: pos.top, left: pos.left }}
        >
          {showTransparent && (
            <div className="color-picker-transparent-row">
              <button
                className={`color-picker-transparent-btn${isTransparent ? ' color-picker-active' : ''}`}
                onClick={() => { onChange('transparent'); setShowPicker(false); }}
              >
                Transparent
              </button>
            </div>
          )}
          <div className="color-picker-grid" style={{ gridTemplateColumns: `repeat(${COLS}, 22px)` }}>
            {PALETTE.map((row, ri) =>
              row.map((color, ci) => (
                <button
                  key={`${ri}-${ci}`}
                  className={`color-picker-cell${value === color ? ' color-picker-active' : ''}`}
                  style={{ backgroundColor: color }}
                  onClick={() => { onChange(color); setShowPicker(false); }}
                />
              ))
            )}
          </div>
          <label className="color-picker-custom">
            Custom
            <input
              type="color"
              value={isTransparent ? '#ffffff' : (value.startsWith('#') ? value : '#333333')}
              onChange={(e) => onChange(e.target.value)}
            />
          </label>
        </div>
      )}
    </div>
  );
}
