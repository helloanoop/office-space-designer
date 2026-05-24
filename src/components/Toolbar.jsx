import { useState, useRef, useEffect } from 'react';

const IconUndo = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="1 4 1 10 7 10" />
    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
  </svg>
);

const IconRedo = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 4 23 10 17 10" />
    <path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10" />
  </svg>
);

const IconRotateLayout = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <path d="M15 2v4h4" />
    <path d="M19 6l-4.5-4" />
  </svg>
);

export default function Toolbar({ layout, saved, zoom, canUndo, canRedo, onZoomChange, onSave, onBack, onClear, onUpdateLayout, onUndo, onRedo, onRotateLayout }) {
  const [showSettings, setShowSettings] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearInput, setClearInput] = useState('');
  const clearInputRef = useRef(null);

  useEffect(() => {
    if (showClearModal && clearInputRef.current) {
      clearInputRef.current.focus();
    }
  }, [showClearModal]);

  const bgColor = layout.bgColor || '#ffffff';
  const gridColor = layout.gridColor || '#e5e7eb';
  const bgImage = layout.bgImage || '';
  const rotation = layout.layoutRotation || 0;
  const displayW = (rotation === 90 || rotation === 270) ? layout.height : layout.width;
  const displayH = (rotation === 90 || rotation === 270) ? layout.width : layout.height;

  return (
    <div className="toolbar">
      <button className="btn-toolbar" onClick={onBack} title="Back to home">
        ← Back
      </button>
      <input
        className="toolbar-name-input"
        value={layout.name}
        onChange={(e) => onUpdateLayout({ name: e.target.value })}
      />
      <span className="toolbar-dims">
        {displayW} x {displayH} ft
      </span>
      <div className="toolbar-rotate">
        <button
          className="btn-toolbar btn-icon"
          onClick={() => onRotateLayout(90)}
          title="Rotate layout 90° clockwise"
        >
          <IconRotateLayout />
        </button>
        <span className="rotate-label">{rotation}°</span>
      </div>
      <button className="btn-toolbar btn-icon" onClick={onUndo} disabled={!canUndo} title="Undo (Cmd+Z)">
        <IconUndo />
      </button>
      <button className="btn-toolbar btn-icon" onClick={onRedo} disabled={!canRedo} title="Redo (Cmd+Shift+Z)">
        <IconRedo />
      </button>
      <div className="toolbar-spacer" />
      <div className="toolbar-zoom">
        <button
          className="btn-toolbar"
          onClick={() => onZoomChange(Math.max(0.25, zoom - 0.25))}
          disabled={zoom <= 0.25}
        >
          −
        </button>
        <span className="zoom-label">{Math.round(zoom * 100)}%</span>
        <button
          className="btn-toolbar"
          onClick={() => onZoomChange(Math.min(3, zoom + 0.25))}
          disabled={zoom >= 3}
        >
          +
        </button>
      </div>
      <div className="toolbar-settings-wrap">
        <button
          className={`btn-toolbar${showSettings ? ' btn-toolbar-active' : ''}`}
          onClick={() => setShowSettings(!showSettings)}
          title="Layout settings"
        >
          Settings
        </button>
        {showSettings && (
          <div className="settings-dropdown">
            <label>
              Background Color
              <input
                type="color"
                value={bgColor}
                onChange={(e) => onUpdateLayout({ bgColor: e.target.value })}
              />
            </label>
            <label>
              Background Image URL
              <input
                type="text"
                value={bgImage}
                onChange={(e) => onUpdateLayout({ bgImage: e.target.value })}
                placeholder="https://example.com/floor.jpg"
              />
            </label>
            {bgImage && (
              <button
                className="btn-small"
                onClick={() => onUpdateLayout({ bgImage: '' })}
              >
                Clear Image
              </button>
            )}
            <label>
              Grid Line Color
              <input
                type="color"
                value={gridColor}
                onChange={(e) => onUpdateLayout({ gridColor: e.target.value })}
              />
            </label>
          </div>
        )}
      </div>
      <button
        className="btn-toolbar"
        onClick={() => {
          const { id, ...exportData } = layout;
          const json = JSON.stringify(exportData, null, 2);
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${layout.name || 'layout'}.json`;
          a.click();
          URL.revokeObjectURL(url);
        }}
        title="Download layout as JSON"
      >
        Download
      </button>
      <button className="btn-toolbar" onClick={() => { setShowClearModal(true); setClearInput(''); }}>
        Clear All
      </button>
      <button className="btn-toolbar btn-save" onClick={onSave}>
        {saved ? '✓ Saved' : 'Save'}
      </button>
      {showClearModal && (
        <div className="modal-overlay" onClick={() => setShowClearModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Clear all items?</h3>
            <p>Type <strong>clear</strong> to confirm.</p>
            <input
              ref={clearInputRef}
              type="text"
              value={clearInput}
              onChange={(e) => setClearInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && clearInput.toLowerCase() === 'clear') {
                  setShowClearModal(false);
                  onClear();
                } else if (e.key === 'Escape') {
                  setShowClearModal(false);
                }
              }}
              placeholder="Type clear"
            />
            <div className="modal-actions">
              <button className="btn-toolbar" onClick={() => setShowClearModal(false)}>
                Cancel
              </button>
              <button
                className="btn-toolbar btn-danger"
                disabled={clearInput.toLowerCase() !== 'clear'}
                onClick={() => { setShowClearModal(false); onClear(); }}
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
