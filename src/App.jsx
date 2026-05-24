import { useState } from 'react';
import StartScreen from './components/StartScreen';
import Designer from './components/Designer';
import { getLayout, saveLayout } from './utils/storage';
import './App.css';

function getLayoutIdFromHash() {
  const hash = window.location.hash.slice(1);
  return hash || null;
}

function App() {
  const [currentLayout, setCurrentLayout] = useState(() => {
    const id = getLayoutIdFromHash();
    if (id) {
      const layout = getLayout(id);
      if (layout) return layout;
    }
    return null;
  });

  function handleCreateLayout(layout) {
    saveLayout(layout);
    window.location.hash = layout.id;
    setCurrentLayout(layout);
  }

  function handleLoadLayout(id) {
    const layout = getLayout(id);
    if (layout) {
      window.location.hash = id;
      setCurrentLayout(layout);
    }
  }

  function handleBack() {
    window.location.hash = '';
    setCurrentLayout(null);
  }

  if (currentLayout) {
    return <Designer initialLayout={currentLayout} onBack={handleBack} />;
  }

  return (
    <StartScreen
      onCreateLayout={handleCreateLayout}
      onLoadLayout={handleLoadLayout}
    />
  );
}

export default App;
