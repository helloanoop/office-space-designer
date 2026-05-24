import { useState } from 'react';
import { getLayoutList, deleteLayout } from '../utils/storage';

export default function StartScreen({ onCreateLayout, onLoadLayout }) {
  const [name, setName] = useState('');
  const [width, setWidth] = useState(100);
  const [height, setHeight] = useState(80);
  const [layouts, setLayouts] = useState(() => getLayoutList());

  function handleCreate(e) {
    e.preventDefault();
    const w = Math.max(20, Math.min(500, Number(width)));
    const h = Math.max(20, Math.min(500, Number(height)));
    onCreateLayout({
      id: crypto.randomUUID(),
      name: name || 'Untitled Layout',
      width: w,
      height: h,
      items: [],
      bgColor: '#ffffff',
      bgImage: '',
      gridColor: '#e5e7eb',
    });
  }

  function handleDelete(id) {
    deleteLayout(id);
    setLayouts(getLayoutList());
  }

  return (
    <div className="start-screen">
      <h1>Office Layout Designer</h1>
      <div className="start-content">
        <form className="create-form" onSubmit={handleCreate}>
          <h2>New Layout</h2>
          <label>
            Layout Name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Office"
            />
          </label>
          <div className="dimension-row">
            <label>
              Width (ft)
              <input
                type="number"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                min={20}
                max={500}
                required
              />
            </label>
            <span className="dimension-x">x</span>
            <label>
              Height (ft)
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                min={20}
                max={500}
                required
              />
            </label>
          </div>
          <button type="submit" className="btn-primary">Create Layout</button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              const input = document.createElement('input');
              input.type = 'file';
              input.accept = '.json,application/json';
              input.onchange = (ev) => {
                const file = ev.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (re) => {
                  try {
                    const data = JSON.parse(re.target.result);
                    if (data && Array.isArray(data.items) && data.width && data.height) {
                      onCreateLayout({
                        ...data,
                        id: crypto.randomUUID(),
                        name: data.name || file.name.replace(/\.json$/, ''),
                      });
                    }
                  } catch {}
                };
                reader.readAsText(file);
              };
              input.click();
            }}
          >
            Import from JSON
          </button>
        </form>

        {layouts.length > 0 && (
          <div className="saved-layouts">
            <h2>Saved Layouts</h2>
            <ul>
              {layouts
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .map((l) => (
                  <li key={l.id}>
                    <button className="layout-item" onClick={() => onLoadLayout(l.id)}>
                      <span className="layout-name">{l.name}</span>
                      <span className="layout-date">
                        {new Date(l.updatedAt).toLocaleDateString()}
                      </span>
                    </button>
                    <button
                      className="btn-delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(l.id);
                      }}
                      title="Delete layout"
                    >
                      &times;
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
