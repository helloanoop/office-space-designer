import furniture from '../data/furniture';

export default function Sidebar({ activeTool, onToolChange, onDragStart, layers, hiddenLayers, items, onToggleLayer, onShowAllLayers, onShowNoLayers }) {
  return (
    <div className="sidebar">
      <h3>Tools</h3>
      <div className="sidebar-tools">
        <button
          className={`tool-btn${activeTool === 'pointer' ? ' tool-active' : ''}`}
          onClick={() => onToolChange('pointer')}
          title="Pointer — click to select items"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 4l7 18 2.5-7.5L21 12z" />
          </svg>
          Pointer
        </button>
        <button
          className={`tool-btn${activeTool === 'select' ? ' tool-active' : ''}`}
          onClick={() => onToolChange('select')}
          title="Select — drag to select area"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2">
            <rect x="3" y="3" width="18" height="18" rx="1" />
          </svg>
          Select
        </button>
        <button
          className={`tool-btn${activeTool === 'area' ? ' tool-active' : ''}`}
          onClick={() => onToolChange('area')}
          title="Area — measure a region"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="1" />
            <line x1="3" y1="12" x2="21" y2="12" strokeDasharray="2 2" />
            <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="2 2" />
          </svg>
          Area
        </button>
      </div>
      <h3>Furniture</h3>
      <div className="sidebar-items">
        {furniture.map((item) => (
          <div
            key={item.type}
            className="sidebar-item"
            onPointerDown={(e) => onDragStart(e, item)}
            title={`${item.label} (${item.defaultWidth}x${item.defaultHeight} ft)`}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span className="sidebar-label">{item.label}</span>
            <span className="sidebar-size">
              {item.defaultWidth}x{item.defaultHeight}
            </span>
          </div>
        ))}
      </div>
      {layers && layers.length > 0 && (
        <>
          <h3>Layers</h3>
          <div className="sidebar-layers">
            <div className="layers-actions">
              <button className="layers-btn" onClick={onShowAllLayers}>Show All</button>
              <button className="layers-btn" onClick={onShowNoLayers}>Show None</button>
            </div>
            {layers.map((z) => {
              const count = items.filter((i) => (i.zIndex ?? 1) === z).length;
              const visible = !hiddenLayers.has(z);
              return (
                <label key={z} className="layer-row">
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={() => onToggleLayer(z)}
                  />
                  <span className="layer-name">z-index: {z}</span>
                  <span className="layer-count">{count}</span>
                </label>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
