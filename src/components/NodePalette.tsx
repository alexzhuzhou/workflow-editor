import type { NodeType } from '../types/workflow';

interface NodeTypeConfig {
  type: NodeType;
  label: string;
  icon: string;
  description: string;
  color: string;
}

const nodeTypes: NodeTypeConfig[] = [
  {
    type: 'http_request',
    label: 'HTTP Request',
    icon: '🌐',
    description: 'Make HTTP requests to external APIs',
    color: 'bg-blue-100 border-blue-300 hover:bg-blue-200'
  },
  {
    type: 'transform',
    label: 'Transform',
    icon: '⚙️',
    description: 'Transform or compute data',
    color: 'bg-purple-100 border-purple-300 hover:bg-purple-200'
  },
  {
    type: 'filter',
    label: 'Filter',
    icon: '🔍',
    description: 'Filter arrays or object fields',
    color: 'bg-orange-100 border-orange-300 hover:bg-orange-200'
  }
];

const NodePalette = () => {
  const onDragStart = (event: React.DragEvent, nodeType: NodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-64 bg-gray-50 border-r border-gray-200 p-4">
      <h2 className="text-lg font-bold text-gray-800 mb-4">Node Palette</h2>
      <p className="text-xs text-gray-500 mb-4">Drag nodes onto the canvas</p>

      <div className="space-y-3">
        {nodeTypes.map((node) => (
          <div
            key={node.type}
            draggable
            onDragStart={(e) => onDragStart(e, node.type)}
            className={`
              ${node.color}
              border-2 rounded-lg p-3 cursor-move
              transition-all duration-200 shadow-sm
              hover:shadow-md active:opacity-50
            `}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-2xl">{node.icon}</span>
              <span className="font-semibold text-sm text-gray-800">{node.label}</span>
            </div>
            <p className="text-xs text-gray-600 ml-9">{node.description}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-xs text-blue-800">
          <strong>Tip:</strong> Drag a node onto the canvas to start building your workflow
        </p>
      </div>
    </div>
  );
};

export default NodePalette;
