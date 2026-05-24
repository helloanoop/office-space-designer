import furniture from '../data/furniture';
import ColorPicker from './ColorPicker';

function getWorkTableDimensions(deskType, people) {
  const deskW = deskType === 'large' ? 5 : 4;
  const deskH = deskType === 'large' ? 2.5 : 2;
  if (people === 1) return { width: deskW, height: deskH };
  const pairs = people / 2;
  return { width: deskW * pairs, height: deskH * 2 };
}

const WOOD_TEXTURES = [
  { value: 'plain', label: 'Plain' },
  { value: 'light-oak', label: 'Light Oak' },
  { value: 'pine-plank', label: 'Pine Plank' },
];

export default function PropertiesPanel({ item, selectedIds, selectedCount, onUpdate, onUpdateMultiple }) {
  if (selectedCount > 1) {
    return (
      <div className="properties-panel">
        <h4>Selection</h4>
        <p className="multi-select-info">{selectedCount} items selected</p>
        <p className="multi-select-hint">Cmd+C to copy, drag to move</p>
        <label>
          Z-Index
          <input
            type="number"
            placeholder="—"
            onChange={(e) => {
              const val = Number(e.target.value);
              if (!isNaN(val)) onUpdateMultiple(selectedIds, { zIndex: val });
            }}
          />
        </label>
      </div>
    );
  }
  if (!item) return null;

  const def = furniture.find((f) => f.type === item.type);
  const isWood = def?.woodGrain;
  const isSection = item.type === 'section';
  const isCircle = item.type === 'circle';
  const isText = item.type === 'text';
  const isWorkTable = def?.isWorkTable;
  const hasStyleProps = isSection || isCircle;

  function set(key, value) {
    onUpdate(item.id, { [key]: value });
  }

  return (
    <div className="properties-panel">
      <h4>Properties</h4>
      <label>
        Label
        <input
          type="text"
          value={item.label}
          onChange={(e) => set('label', e.target.value)}
        />
      </label>
      <div className="prop-row">
        <label>
          X (ft)
          <input
            type="number"
            value={item.x}
            onChange={(e) => set('x', Math.max(0, Number(e.target.value)))}
          />
        </label>
        <label>
          Y (ft)
          <input
            type="number"
            value={item.y}
            onChange={(e) => set('y', Math.max(0, Number(e.target.value)))}
          />
        </label>
      </div>
      {def?.isRoundTable ? (
        <label>
          Radius (ft)
          <input
            type="number"
            value={item.width / 2}
            min={1}
            step={0.5}
            onChange={(e) => {
              const r = Math.max(1, Number(e.target.value));
              onUpdate(item.id, { width: r * 2, height: r * 2 });
            }}
          />
        </label>
      ) : !def?.isSofa && item.type !== 'chair' && !def?.isTeapoy && !isWorkTable ? (
        <div className="prop-row">
          <label>
            W (ft)
            <input
              type="number"
              value={item.width}
              onChange={(e) => set('width', Math.max(1, Number(e.target.value)))}
            />
          </label>
          <label>
            H (ft)
            <input
              type="number"
              value={item.height}
              onChange={(e) => set('height', Math.max(1, Number(e.target.value)))}
            />
          </label>
        </div>
      ) : null}
      <label>
        Rotation
        <select
          value={item.rotation || 0}
          onChange={(e) => set('rotation', Number(e.target.value))}
        >
          <option value={0}>0°</option>
          <option value={90}>90°</option>
          <option value={180}>180°</option>
          <option value={270}>270°</option>
        </select>
      </label>
      <label>
        Z-Index
        <input
          type="number"
          value={item.zIndex ?? 1}
          onChange={(e) => set('zIndex', Number(e.target.value))}
        />
      </label>
      {item.type === 'distance' && (
        <label>
          Orientation
          <select
            value={item.orientation || 'horizontal'}
            onChange={(e) => {
              const newOrient = e.target.value;
              const oldOrient = item.orientation || 'horizontal';
              if (newOrient !== oldOrient) {
                onUpdate(item.id, { orientation: newOrient, width: item.height, height: item.width });
              }
            }}
          >
            <option value="horizontal">Horizontal</option>
            <option value="vertical">Vertical</option>
          </select>
        </label>
      )}
      {(item.type === 'door' || item.type === 'sofa3' || item.type === 'sofa2') && (
        <label className="prop-checkbox">
          <input
            type="checkbox"
            checked={!!item.mirror}
            onChange={(e) => set('mirror', e.target.checked)}
          />
          Mirror
        </label>
      )}
      {isWorkTable && (
        <>
          <label>
            Desk Type
            <select
              value={item.deskType || 'standard'}
              onChange={(e) => {
                const newType = e.target.value;
                const dims = getWorkTableDimensions(newType, item.people || 2);
                onUpdate(item.id, { deskType: newType, width: dims.width, height: dims.height });
              }}
            >
              <option value="standard">Standard (4x2 ft)</option>
              <option value="large">Large (5x2.5 ft)</option>
            </select>
          </label>
          <label>
            People
            <select
              value={item.people || 2}
              onChange={(e) => {
                const newPeople = Number(e.target.value);
                const dims = getWorkTableDimensions(item.deskType || 'standard', newPeople);
                onUpdate(item.id, { people: newPeople, width: dims.width, height: dims.height });
              }}
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={4}>4</option>
              <option value={6}>6</option>
              <option value={8}>8</option>
            </select>
          </label>
        </>
      )}
      {isText && (
        <>
          <label>
            Font Size (px)
            <input
              type="number"
              value={item.fontSize || 14}
              min={8}
              max={72}
              onChange={(e) => set('fontSize', Math.max(8, Math.min(72, Number(e.target.value))))}
            />
          </label>
          <label>
            Color
            <ColorPicker
              value={item.color || '#333333'}
              onChange={(c) => set('color', c)}
            />
          </label>
        </>
      )}
      {isSection && (
        <label>
          Font Size (px)
          <input
            type="number"
            value={item.fontSize || 14}
            min={8}
            max={72}
            onChange={(e) => set('fontSize', Math.max(8, Math.min(72, Number(e.target.value))))}
          />
        </label>
      )}
      {hasStyleProps && (
        <>
          <label>
            Label Color
            <ColorPicker
              value={item.color || def?.color || '#2563EB'}
              onChange={(c) => set('color', c)}
            />
          </label>
          <label>
            Background
            <ColorPicker
              value={item.bgColor || 'transparent'}
              onChange={(c) => set('bgColor', c)}
              showTransparent
            />
          </label>
          <label>
            Border Color
            <ColorPicker
              value={item.borderColor || item.color || def?.color || '#2563EB'}
              onChange={(c) => set('borderColor', c)}
            />
          </label>
          <label>
            Border Style
            <select
              value={item.borderStyle || 'dashed'}
              onChange={(e) => set('borderStyle', e.target.value)}
            >
              <option value="dashed">Dashed</option>
              <option value="solid">Solid</option>
              <option value="dotted">Dotted</option>
            </select>
          </label>
        </>
      )}
      {isWood && (
        <>
          <label>Texture</label>
          <div className="texture-options">
            {WOOD_TEXTURES.map((t) => (
              <button
                key={t.value}
                className={`texture-swatch${(item.texture || 'light-oak') === t.value ? ' texture-active' : ''}`}
                onClick={() => set('texture', t.value)}
                title={t.label}
              >
                {t.value === 'plain' ? (
                  <span className="swatch-plain" />
                ) : (
                  <img src={`/${t.value}.jpg`} alt={t.label} />
                )}
                <span className="swatch-label">{t.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
