# Visual Workflow Editor

## Project Overview

Build a visual workflow editor for configuring AI agent actions. Users create workflows as directed acyclic graphs (DAGs) where each node performs one operation. The editor should be usable by non-technical users.

## Core Requirements

### Must Have
1. **Visual Canvas**: Drag-and-drop interface for creating workflow nodes
2. **Node Connections**: Connect nodes to define data flow (edges)
3. **Node Configuration**: Configure each node's settings via a side panel
4. **Persistence**: Save/load workflows from localStorage
5. **Execution**: Run button that executes the workflow and displays results

### Node Types to Implement

#### 1. `http_request`
Makes HTTP requests to external APIs.

**Config:**
```typescript
{
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  headers?: Record<string, string>,
  body?: string  // For POST/PUT
}
```

#### 2. `transform`
Reshapes data or computes new values. Must support:
- Referencing upstream node data
- Conditional expressions (ternary operators, if/else logic)

**Config:**
```typescript
{
  expression: string  // JavaScript expression, e.g., "{ season: input.temp > 20 ? 'summer' : 'winter' }"
}
```

#### 3. `filter`
Filters arrays or removes object fields.

**Config:**
```typescript
{
  condition?: string,     
  keepFields?: string[],  
  removeFields?: string[] // Alternative: fields to remove
}
```

## Technical Architecture

### Tech Stack
- **Framework**: React 18+ with TypeScript
- **DAG Visualization**: React Flow (reactflow.dev)
- **State Management**: Zustand
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **Persistence**: localStorage

### Project Structure
```
src/
├── components/
│   ├── Canvas.tsx              # React Flow canvas wrapper
│   ├── NodePalette.tsx         # Sidebar with draggable node types
│   ├── ConfigPanel.tsx         # Right panel for node configuration
│   ├── ResultsPanel.tsx        # Bottom/right panel for execution results
│   ├── RunButton.tsx           # Executes workflow
│   └── nodes/                  # Custom React Flow node components
│       ├── HttpRequestNode.tsx
│       ├── TransformNode.tsx
│       ├── FilterNode.tsx
│       └── BaseNode.tsx        # Shared node styling/structure
├── engine/
│   ├── executor.ts             # Main workflow execution orchestrator
│   ├── topologicalSort.ts      # Kahn's algorithm for DAG ordering
│   ├── expressionEvaluator.ts  # Safe expression evaluation
│   └── handlers/               # Node-specific execution logic
│       ├── httpRequestHandler.ts
│       ├── transformHandler.ts
│       └── filterHandler.ts
├── store/
│   ├── workflowStore.ts        # Zustand store for workflow state
│   └── executionStore.ts       # Execution state (results, errors, loading)
├── types/
│   └── workflow.ts             # All TypeScript interfaces
├── utils/
│   ├── persistence.ts          # localStorage save/load helpers
│   └── validation.ts           # Workflow validation
├── App.tsx
├── main.tsx
└── index.css                   # Tailwind imports
```



### State Management Architecture

**CRITICAL: Use TWO separate Zustand stores:**

#### 1. Workflow Store (workflowStore.ts)
Manages workflow design (nodes, edges, selections):

**Key pattern:** Use React Flow's helper functions inside Zustand:
```typescript
import { create } from 'zustand';
import { addEdge, applyNodeChanges, applyEdgeChanges } from 'reactflow';
import type { Node, Edge, NodeChange, EdgeChange, Connection } from 'reactflow';

interface WorkflowState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;

  addNode: (type: NodeType, position: { x: number; y: number }) => void;
  updateNodeConfig: (nodeId: string, config: NodeConfig) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  // ... other actions
}

// Key implementations:
onNodesChange: (changes) => set({ nodes: applyNodeChanges(changes, get().nodes) })
onConnect: (connection) => set({ edges: addEdge(connection, get().edges) })
```

**Must include:** `createDefaultConfig()` helper function to initialize node configs.

#### 2. Execution Store (executionStore.ts)
Manages execution state (real-time progress, results):

```typescript
interface ExecutionState {
  status: 'idle' | 'running' | 'success' | 'error';
  currentNodeId: string | null;  // Currently executing node
  results: Map<string, ExecutionResult>;
  finalOutput: any;
  totalDuration: number;

  setCurrentNode: (nodeId: string | null) => void;
  setNodeResult: (nodeId: string, result: ExecutionResult) => void;
  setFinalResult: (result: WorkflowExecutionResult) => void;
  reset: () => void;
}
```

**Why two stores?**
- Design changes (adding nodes, editing configs) don't affect execution state
- Execution state resets between runs but design persists
- Nodes read from both: config from workflowStore, execution status from executionStore

### Execution Engine Design

**CRITICAL: Executor must accept callback functions for real-time UI updates:**

```typescript
export async function executeWorkflow(
  nodes: Node[],
  edges: Edge[],
  onNodeStart?: (nodeId: string) => void,      // Called when node starts
  onNodeComplete?: (nodeId: string, result: ExecutionResult) => void  // Called when node finishes
): Promise<WorkflowExecutionResult>
```

**Execution flow:**
1. Topologically sort nodes to get execution order
2. Loop through nodes in order:
   - Call `onNodeStart(nodeId)` → triggers UI update (spinning icon)
   - Get upstream outputs: `getUpstreamOutputs(nodeId, edges, results)`
   - Execute node: `await executeNode(node, upstreamInputs)`
   - Store result in Map
   - Call `onNodeComplete(nodeId, result)` → triggers UI update (checkmark/error)
3. Find terminal nodes (no outgoing edges) and return their output

**Helper function - getUpstreamOutputs:**
```typescript
function getUpstreamOutputs(nodeId: string, edges: Edge[], results: Map<string, ExecutionResult>) {
  const upstreamEdges = edges.filter(edge => edge.target === nodeId);
  const inputs = {};
  upstreamEdges.forEach(edge => {
    inputs[edge.source] = results.get(edge.source).output;
  });
  return inputs;
  // Returns: { 'node-id-1': {...data}, 'node-id-2': {...data} }
}
```



### Expression Evaluation

**CRITICAL: Filter expressions also need `item` in scope for array filtering**

```typescript
// src/engine/expressionEvaluator.ts

export function evaluateExpression(
  expression: string,
  context: { input?: any; inputs?: Record<string, any>; item?: any }
): any {
  // Create a function with all context variables in scope
  const fn = new Function(
    'input',
    'inputs',
    'item',
    `"use strict"; return (${expression})`
  );
  return fn(context.input, context.inputs, context.item);
}
```

**Context variables available in expressions:**
- `input` - Output from the single upstream node (for linear flows)
- `inputs` - Object keyed by source node ID (for multi-input nodes)
- `item` - Current array element (only in filter array mode)

### Node Handlers Implementation

Each handler follows this pattern:
1. Validate config
2. Execute logic
3. Return result or throw error

**Transform Handler (example showing context preparation):**

```typescript
export async function executeTransform(config: TransformConfig, inputs: Record<string, any>) {
  const { expression } = config;

  // Prepare context based on number of inputs
  const inputKeys = Object.keys(inputs);
  let context;

  if (inputKeys.length === 1) {
    // Single input: provide BOTH 'input' and 'inputs'
    context = {
      input: inputs[inputKeys[0]],
      inputs: inputs
    };
  } else if (inputKeys.length > 1) {
    // Multiple inputs: only 'inputs'
    context = { inputs };
  } else {
    context = {};  // No inputs (start node)
  }

  return evaluateExpression(expression, context);
}
```


**HTTP Handler:** Straightforward `fetch()` call with error handling.

## Test APIs (No Auth Required)

### Open-Meteo (Weather)
```
https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current=temperature_2m
```
Response: `{ current: { temperature_2m: 15.2 } }`

### Fake Store API (Products)
```
https://fakestoreapi.com/products
https://fakestoreapi.com/products/category/men's%20clothing
```

### JSONPlaceholder
```
https://jsonplaceholder.typicode.com/users
https://jsonplaceholder.typicode.com/posts
```

### DummyJSON
```
https://dummyjson.com/products
https://dummyjson.com/users
```

## Example Workflow: Weather-Based Outfit Recommender

This workflow demonstrates all node types:

```
┌─────────────────┐     ┌─────────────────┐
│  HTTP Request   │     │  HTTP Request   │
│  (Weather API)  │     │  (Products API) │
└────────┬────────┘     └────────┬────────┘
         │                       │
         └───────────┬───────────┘
                     │
              ┌──────▼──────┐
              │  Transform  │
              │ (Add season │
              │  to data)   │
              └──────┬──────┘
                     │
              ┌──────▼──────┐
              │   Filter    │
              │ (Clothing   │
              │  by season) │
              └──────┬──────┘
                     │
                     ▼
                 [Output]
```

**Node Configurations:**

1. **HTTP Request - Weather**
   - URL: `https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current=temperature_2m`
   - Method: GET

2. **HTTP Request - Products**
   - URL: `https://fakestoreapi.com/products/category/men's%20clothing`
   - Method: GET

3. **Transform - Determine Season**
   ```javascript
   {
     season: inputs.weather.current.temperature_2m > 20 ? 'summer' : 'winter',
     temperature: inputs.weather.current.temperature_2m,
     products: inputs.products
   }
   ```

4. **Filter - Match Clothing**
   - Mode: array
   - Target: `input.products`
   - Condition: `input.season === 'summer' ? item.title.toLowerCase().includes('t-shirt') : item.title.toLowerCase().includes('jacket')`

### Critical Component Patterns

#### App.tsx - Connecting Executor to Stores

**Key pattern:** Wire executor callbacks to executionStore actions:

```typescript
const handleRun = async () => {
  reset();
  setStatus('running');

  const result = await executeWorkflow(
    nodes,
    edges,
    (nodeId) => setCurrentNode(nodeId),        // Callback on start
    (nodeId, result) => setNodeResult(nodeId, result)  // Callback on complete
  );

  setFinalResult(result);
};
```

**Layout:** 3-panel design (NodePalette | Canvas | ConfigPanel) + ResultsPanel at bottom

#### Canvas.tsx - React Flow with Zustand

**Key patterns:**

1. **Node type mapping:**
```typescript
const nodeTypes = useMemo(() => ({
  http_request: HttpRequestNode,
  transform: TransformNode,
  filter: FilterNode,
}), []);
```

2. **Drop handler:**
```typescript
const onDrop = (event: React.DragEvent) => {
  const type = event.dataTransfer.getData('application/reactflow') as NodeType;
  const position = calculatePositionFromEvent(event);
  addNode(type, position);
};
```

3. **Pass Zustand state to ReactFlow:**
```typescript
<ReactFlow
  nodes={nodes}              // From workflowStore
  edges={edges}              // From workflowStore
  nodeTypes={nodeTypes}
  onNodesChange={onNodesChange}
  onEdgesChange={onEdgesChange}
  onConnect={onConnect}
  // ... event handlers
/>
```

**Must import:** `import 'reactflow/dist/style.css'`

#### BaseNode.tsx - Execution State Visualization

**CRITICAL: Read from executionStore for real-time updates:**

```typescript
const { currentNodeId, results, status } = useExecutionStore();

const isExecuting = status === 'running' && currentNodeId === id;
const result = results.get(id);
const hasError = result?.error !== undefined;
const isCompleted = result && !hasError;

// Use these flags for conditional rendering:
// - Border colors (blue=selected, green=completed, red=error)
// - Execution indicator (spinning icon when isExecuting)
// - Completion icons (checkmark/X)
```

Each custom node (HttpRequestNode, TransformNode, FilterNode) wraps BaseNode with type-specific display.

## UI/UX Requirements

### Layout
```
┌──────────────────────────────────────────────────────────────┐
│  Toolbar: [Save] [Load] [Clear] [Run ▶]          [Workflow ▼]│
├────────────┬─────────────────────────────┬───────────────────┤
│            │                             │                   │
│   Node     │                             │   Config Panel    │
│  Palette   │        Canvas               │   (selected node) │
│            │                             │                   │
│  [HTTP]    │                             │   ┌─────────────┐ │
│  [Trans]   │                             │   │ URL: ______ │ │
│  [Filter]  │                             │   │ Method: ___ │ │
│            │                             │   └─────────────┘ │
├────────────┴─────────────────────────────┴───────────────────┤
│  Results Panel (collapsible)                                 │
│  { "output": [...] }                                         │
└──────────────────────────────────────────────────────────────┘
```

### Interactions
- **Add node**: Drag from palette onto canvas, or click palette item
- **Connect nodes**: Drag from output handle to input handle
- **Configure node**: Click node to select, edit in side panel
- **Delete node/edge**: Select + Delete key, or right-click menu
- **Pan canvas**: Drag on empty space
- **Zoom**: Scroll wheel

### Visual Feedback
- **Selected node**: Highlighted border
- **Valid connection**: Green highlight on compatible handles
- **Invalid connection**: Red highlight / prevented
- **Executing node**: Pulsing animation
- **Completed node**: Green checkmark
- **Error node**: Red border + error icon

## Implementation Order

Follow these phases in order for a working implementation:



### Phase 2: Type Definitions & Stores
1. **Create src/types/workflow.ts** 
2. **Create src/store/workflowStore.ts**:
   - Implement full store with all actions (addNode, updateNodeConfig, etc.)
   - Include createDefaultConfig helper function
   - Import React Flow helper functions
3. **Create src/store/executionStore.ts**:
   - Implement execution state management
   - Include all execution-related actions

### Phase 3: Node Components
1. **Create src/components/nodes/BaseNode.tsx**:
   - Implement with execution state visualization
   - Must use useExecutionStore hook
   - Include handles, icons, execution indicators
2. **Create node type components**:
   - HttpRequestNode.tsx
   - TransformNode.tsx
   - FilterNode.tsx
   - Each wraps BaseNode with type-specific display

### Phase 4: Canvas & Palette
1. **Create src/components/NodePalette.tsx**:
   - Implement drag-and-drop with node types
   - Use dataTransfer API
2. **Create src/components/Canvas.tsx**:
   - Set up ReactFlow with Zustand
   - Implement nodeTypes mapping
   - Add drag-drop handlers (onDrop, onDragOver)
   - Wire up node/edge/selection events
   - Import 'reactflow/dist/style.css'

### Phase 5: Configuration Panel
1. **Create src/components/ConfigPanel.tsx**:
   - Read selectedNodeId from workflowStore
   - Build forms for each node type:
     - HttpRequestConfigForm (method, url, headers, body)
     - TransformConfigForm (expression textarea)
     - FilterConfigForm (mode, condition, fields)
   - Wire onChange handlers to updateNodeConfig

### Phase 6: Execution Engine
1. **Create src/engine/topologicalSort.ts**:
   - Implement Kahn's algorithm 
   - Must detect cycles and throw error
2. **Create src/engine/expressionEvaluator.ts**:
   - Implement with support for input, inputs, item
3. **Create node handlers**:
   - src/engine/handlers/httpRequestHandler.ts
   - src/engine/handlers/transformHandler.ts
   - src/engine/handlers/filterHandler.ts
4. **Create src/engine/executor.ts**:
   - Implement executeWorkflow with callbacks
   - Include executeNode, getUpstreamOutputs, findTerminalNodes

### Phase 7: Results Panel & App Integration
1. **Create src/components/ResultsPanel.tsx**:
   - Read from executionStore
   - Display status, node results, final output
   - Collapsible panel
2. **Update src/App.tsx**:
   - Implement layout (toolbar, three-panel design)
   - Wire up handleRun with executor callbacks
   - Wire up handleClear
   - Import all components

### Phase 8: Testing
Test with example workflow:
1. Add HTTP node (weather API)
2. Add HTTP node (products API)
3. Add Transform node (combine data)
4. Connect nodes
5. Run workflow and verify results



## Data Flow Summary

### Key Architecture Principles:

1. **Unidirectional Data Flow**
   - User action → Store update → Component re-render
   - No direct component-to-component communication

2. **Two-Store Pattern**
   - **workflowStore**: Workflow design (persistent across runs)
   - **executionStore**: Execution state (resets each run)
   - Nodes read from both stores

3. **Callback-Driven Execution**
   - Executor doesn't know about UI
   - Callbacks (`onNodeStart`, `onNodeComplete`) bridge executor → executionStore
   - executionStore changes → BaseNode re-renders with visual feedback

4. **Reactive UI Updates**
   - Drag node → `addNode()` → Canvas re-renders
   - Edit config → `updateNodeConfig()` → Node re-renders
   - Run workflow → Callbacks → BaseNode shows progress in real-time
   - Execution complete → ResultsPanel shows results

## Commands

```bash
# Install dependencies
npm install reactflow zustand
npm install -D tailwindcss postcss autoprefixer // CAREFUL, only if its below Tailwind v4, otherwise it comes preconfigured!!!
npx tailwindcss init -p

# Run development server
npm run dev

# Build for production
npm run build
```

## Key Libraries Documentation

- React Flow: https://reactflow.dev/docs
- Zustand: https://github.com/pmndrs/zustand
- Tailwind CSS: https://tailwindcss.com/docs

## Critical Implementation Notes

### React Flow Integration

**DO NOT use React Flow's `useNodesState` and `useEdgesState` hooks**. Instead:
- Use Zustand for state management
- Import `applyNodeChanges`, `applyEdgeChanges`, and `addEdge` from React Flow
- Apply these functions inside Zustand actions (see workflowStore example above)
- Pass `nodes` and `edges` from Zustand directly to ReactFlow component

### Node Data Structure

React Flow nodes must have this shape:
```typescript
{
  id: string,           // crypto.randomUUID()
  type: NodeType,       // 'http_request' | 'transform' | 'filter'
  position: { x, y },   // Canvas position
  data: {
    label: string,      // Display name
    config: NodeConfig  // Node-specific configuration
  }
}
```

### Two-Store Architecture

This is **CRITICAL**:
- **workflowStore**: Manages workflow design (nodes, edges, selections)
- **executionStore**: Manages execution state (progress, results)
- Nodes read from BOTH stores:
  - Read `data.config` from workflowStore (via ReactFlow props)
  - Read execution state from executionStore (via useExecutionStore hook)

### Execution Callbacks

The executor MUST accept callbacks to update the UI:
```typescript
executeWorkflow(
  nodes,
  edges,
  (nodeId) => setCurrentNode(nodeId),        // Start callback
  (nodeId, result) => setNodeResult(...)     // Complete callback
)
```

### Expression Context

Transform handlers must provide different contexts:
- Single input: `{ input: data, inputs: { nodeId: data } }`
- Multiple inputs: `{ inputs: { node1: data1, node2: data2 } }`
- Filter: `{ input, inputs, item }` (item for array filtering)

### Default Config Helper

You need a `createDefaultConfig()` function in workflowStore:
```typescript
const createDefaultConfig = (type: NodeType): NodeConfig => {
  switch (type) {
    case 'http_request':
      return { method: 'GET', url: '', headers: {} };
    case 'transform':
      return { expression: '' };
    case 'filter':
      return { mode: 'array', condition: '' };
  }
};
```
