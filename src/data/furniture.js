const furniture = [
  { type: 'chair', label: 'Chair', defaultWidth: 2, defaultHeight: 2, color: '#9CA3AF', icon: '🪑' },
  { type: 'circle', label: 'Circle', defaultWidth: 4, defaultHeight: 4, color: '#6B4423', icon: '⭕', shape: 'circle' },
  { type: 'section', label: 'Section', defaultWidth: 15, defaultHeight: 12, color: '#2563EB', icon: '🏢', outlined: true },
  { type: 'pillar', label: 'Pillar', defaultWidth: 2, defaultHeight: 2, color: '#374151', icon: '⬛' },
  { type: 'wall', label: 'Wall', defaultWidth: 10, defaultHeight: 0.5, color: '#1F2937', icon: '🧱' },
  { type: 'cabinet', label: 'Cabinet', defaultWidth: 4, defaultHeight: 2, color: '#78716C', icon: '🗄️' },
  { type: 'door', label: 'Door', defaultWidth: 3, defaultHeight: 3, color: '#16A34A', icon: '🚪' },
  { type: 'plant', label: 'Plant', defaultWidth: 2, defaultHeight: 2, color: '#22C55E', icon: '🌿', shape: 'circle' },
  { type: 'whiteboard', label: 'Whiteboard', defaultWidth: 6, defaultHeight: 0.5, color: '#7DD3FC', icon: '📋' },
  { type: 'sofa3', label: 'Sofa 3-Seat', defaultWidth: 7, defaultHeight: 3, color: '#F472B6', icon: '🛋️', isSofa: true, sofaSeats: 3 },
  { type: 'sofa2', label: 'Sofa 2-Seat', defaultWidth: 5, defaultHeight: 3, color: '#F472B6', icon: '🛋️', isSofa: true, sofaSeats: 2 },
  { type: 'round-table', label: 'Round Table', defaultWidth: 3, defaultHeight: 3, color: '#C4A882', icon: '⬤', isRoundTable: true },
  { type: 'teapoy', label: 'Teapoy', defaultWidth: 4, defaultHeight: 2, color: '#5C3A1E', icon: '▬', isTeapoy: true },
  { type: 'work-table', label: 'Work Table', defaultWidth: 4, defaultHeight: 4, color: '#C4A882', icon: '🖥️', isWorkTable: true },
  { type: 'phone-booth', label: 'Phone Booth', defaultWidth: 5, defaultHeight: 7, color: '#8B5CF6', icon: '📞', isPhoneBooth: true },
  { type: 'text', label: 'Text', defaultWidth: 5, defaultHeight: 2, color: '#333333', icon: '𝐓', isText: true },
  { type: 'distance', label: 'Distance', defaultWidth: 10, defaultHeight: 1, color: '#ef4444', icon: '↔', isDistance: true },
];

export default furniture;
