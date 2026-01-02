# Visual Workflow Editor

A drag-and-drop workflow editor for building AI agent actions as directed acyclic graphs (DAGs). Designed for both technical and non-technical users to create, configure, and execute data processing workflows.

![Workflow Editor](https://img.shields.io/badge/React-18+-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue) ![React Flow](https://img.shields.io/badge/React_Flow-11-green) ![Zustand](https://img.shields.io/badge/Zustand-5.0-orange)

## Features

### Core Functionality
- **Visual Canvas**: Drag-and-drop interface for creating workflow nodes
- **Node Connections**: Connect nodes to define data flow between operations
- **Real-time Configuration**: Configure each node's settings via an interactive side panel
- **Workflow Execution**: Run button that executes the workflow and displays results
- **Live Execution Feedback**: See which node is currently executing with visual indicators

### Node Types

#### 1. HTTP Request Node
Make HTTP requests to external APIs.
- Supports GET, POST, PUT, DELETE methods
- Custom headers configuration
- Request body for POST/PUT operations
- Works with any CORS-enabled API

#### 2. Transform Node
Transform and compute data from upstream nodes.
- JavaScript expression evaluation
- Access to single input (`input`) or multiple inputs (`inputs`)
- Supports conditional logic and data reshaping
- Real-time expression preview

#### 3. Filter Node

- Visual condition builder (Simple Mode) - no coding required
- Advanced mode for complex JavaScript expressions
- 12 operators: equals, not equals, greater/less than, contains, starts/ends with, isEmpty, etc.
- Combine multiple conditions with AND/OR logic


### Non-Technical User Features

#### Visual Filter Builder (Simple Mode)
A no-code interface for building filter conditions:
- **Dropdown-based**: Select fields, operators, and values from forms
- **Multiple Conditions**: Chain conditions with AND/OR logic
- **12 Operators**: Equality, comparison, string matching, empty checks
- **Live Preview**: See the generated JavaScript expression in real-time
- **Dual Mode**: Switch to Advanced mode for power users

**Supported Operators:**
- **Equality**: equals, not equals
- **Comparison**: greater than, less than, greater/equal, less/equal
- **String**: contains, does not contain, starts with, ends with
- **Empty**: is empty, is not empty

## Tech Stack

- **Framework**: React 18 with TypeScript
- **DAG Visualization**: React Flow 11
- **State Management**: Zustand
- **Styling**: Tailwind CSS
- **Build Tool**: Vite

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd workflow-editor

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Quick Start

1. **Start the dev server**: `npm run dev`
2. **Open browser**: Navigate to `http://localhost:5173`
3. **Create your first workflow**:
   - Drag an "HTTP Request" node from the palette onto the canvas
   - Click the node to configure it in the right panel
   - Add a URL (e.g., `https://fakestoreapi.com/products`)
   - Click the "Run" button in the toolbar
4. **View results**: Check the results panel at the bottom

## Usage Guide

### Creating a Workflow

#### Step 1: Add Nodes
Drag node types from the left palette onto the canvas:
- **HTTP Request**: Fetch data from APIs
- **Transform**: Process and reshape data
- **Filter**: Filter arrays or objects

#### Step 2: Connect Nodes
- Drag from the **bottom handle** (output) of one node
- Drop on the **top handle** (input) of another node
- Data flows from top to bottom

#### Step 3: Configure Nodes
Click any node to configure it in the right panel:

**HTTP Request:**
- Select HTTP method (GET/POST/PUT/DELETE)
- Enter API URL
- Add headers (JSON format)
- Add request body (for POST/PUT)

**Transform:**
- Write JavaScript expression
- Use `input` for single upstream output
- Use `inputs` for multiple upstream outputs
- Example: `{ fullName: input.firstName + ' ' + input.lastName }`

**Filter (Simple Mode):**
- Choose Array or Object mode
- For arrays: Build conditions visually
  - Select field (e.g., `item.price`)
  - Choose operator (e.g., `less than`)
  - Enter value (e.g., `100`)
  - Add more conditions with AND/OR

**Filter (Advanced Mode):**
- Write JavaScript expression directly
- Use `item` to reference array elements
- Example: `item.price < 100 && item.category === 'electronics'`

#### Step 4: Execute Workflow
- Click the **Run** button in the toolbar
- Watch nodes execute in real-time (spinning animation)
- Completed nodes show green checkmark
- Failed nodes show red X with error message
- View results in the bottom panel

### Example Workflows

#### Example 1: Simple API Call
```
HTTP Request (Get Products)
  ↓
Results: List of products
```

**Configuration:**
- URL: `https://fakestoreapi.com/products`
- Method: GET

---

#### Example 2: Filter Products by Price
```
HTTP Request (Get Products)
  ↓
Filter (Price < $100)
  ↓
Results: Affordable products
```

**Filter Configuration (Simple Mode):**
- Mode: Array
- Field: `item.price`
- Operator: `less than`
- Value: `100`

---

#### Example 3: Transform User Data
```
HTTP Request (Get User)
  ↓
Transform (Extract Name & Email)
  ↓
Results: Simplified user object
```

**Transform Expression:**
```javascript
{
  fullName: input.name,
  email: input.email,
  city: input.address.city
}
```

---

#### Example 4: Weather-Based Outfit Recommender
```
HTTP Request (Weather API) ──┐
                              ├─→ Transform (Determine Season) ─→ Filter (Clothing by Season)
HTTP Request (Products API) ──┘
```

**Nodes:**

1. **HTTP Request - Weather**
   - URL: `https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current=temperature_2m`

2. **HTTP Request - Products**
   - URL: `https://fakestoreapi.com/products/category/men's%20clothing`

3. **Transform - Add Season**
   ```javascript
   {
     season: Object.values(inputs)[0].current.temperature_2m > 20 ? 'summer' : 'winter',
     temperature: Object.values(inputs)[0].current.temperature_2m,
     products: Object.values(inputs)[1]
   }
   ```

4. **Filter - Match Clothing (Simple Mode)**
   - Field: `item.title`
   - Operator: `contains`
   - Value: `shirt` (for summer) or `jacket` (for winter)

---

## Architecture

### Two-Store Pattern

The application uses **two separate Zustand stores** for clean separation of concerns:

#### 1. Workflow Store (`workflowStore.ts`)
Manages workflow design state:
- Nodes and edges
- Node selections
- Configuration updates
- React Flow integration

#### 2. Execution Store (`executionStore.ts`)
Manages execution state:
- Current executing node
- Execution results
- Final output
- Error states

**Why two stores?**
- Design changes don't affect execution state
- Execution state resets between runs
- Nodes read from both stores for complete UI state

### Execution Engine

The workflow executor follows these steps:

1. **Topological Sort** (Kahn's Algorithm)
   - Determines execution order
   - Detects cycles (invalid DAGs)

2. **Sequential Execution**
   - Executes nodes in topological order
   - Calls `onNodeStart` callback (UI updates)
   - Gets upstream outputs
   - Executes node handler
   - Stores result
   - Calls `onNodeComplete` callback (UI updates)

3. **Real-time UI Updates**
   - Executor uses callbacks to communicate with UI
   - Execution store updates trigger component re-renders
   - Nodes show live status (executing, completed, error)

### Data Flow

```
User Action → Store Update → Component Re-render
                    ↓
           React Flow Canvas
                    ↓
         Visual Feedback
```

**Execution Flow:**
```
Run Button → Reset Execution Store → Topological Sort
    → For each node:
        onNodeStart → Execute Handler → onNodeComplete
    → Set Final Result → Update Results Panel
```

## Project Structure

```
src/
├── components/
│   ├── Canvas.tsx                  # React Flow canvas wrapper
│   ├── NodePalette.tsx             # Draggable node types sidebar
│   ├── ConfigPanel.tsx             # Node configuration panel
│   ├── ResultsPanel.tsx            # Execution results display
│   ├── nodes/                      # Custom node components
│   │   ├── BaseNode.tsx            # Shared node UI with execution state
│   │   ├── HttpRequestNode.tsx     # HTTP request node display
│   │   ├── TransformNode.tsx       # Transform node display
│   │   └── FilterNode.tsx          # Filter node display
│   └── ConfigPanel/
│       └── FilterConditionBuilder.tsx  # Visual filter builder
├── engine/
│   ├── executor.ts                 # Main workflow orchestrator
│   ├── topologicalSort.ts          # Kahn's algorithm (DAG ordering)
│   ├── expressionEvaluator.ts      # Safe expression evaluation
│   └── handlers/                   # Node execution handlers
│       ├── httpRequestHandler.ts
│       ├── transformHandler.ts
│       └── filterHandler.ts
├── store/
│   ├── workflowStore.ts            # Workflow design state
│   └── executionStore.ts           # Execution state
├── types/
│   └── workflow.ts                 # TypeScript interfaces
├── App.tsx                         # Main app layout
└── main.tsx                        # App entry point
```

## API Testing Resources

The following APIs are CORS-enabled and require no authentication:

### Weather Data
```
https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current=temperature_2m
```

### E-commerce Products
```
https://fakestoreapi.com/products
https://fakestoreapi.com/products/category/men's%20clothing
https://fakestoreapi.com/products/category/electronics
```

### Sample Data
```
https://jsonplaceholder.typicode.com/users
https://jsonplaceholder.typicode.com/posts
https://jsonplaceholder.typicode.com/users/1
```

### More Products
```
https://dummyjson.com/products
https://dummyjson.com/users
```

## Visual Feedback System

The editor provides rich visual feedback during all operations:

### Node States
- **Idle**: Gray border, white background
- **Selected**: Blue border with ring
- **Executing**: Spinning animation in header
- **Completed**: Green border, checkmark icon, duration displayed
- **Error**: Red border, X icon, error message

### Canvas Features
- **Dotted grid background** for alignment
- **Zoom controls** for large workflows
- **Minimap** with color-coded nodes
- **Pan and zoom** with mouse/trackpad

### Results Panel
- **Collapsible** via header click
- **Status badges**: Running (blue), Success (green), Error (red)
- **Node-by-node results** with execution time
- **Final output** in formatted JSON
- **Error messages** with stack traces

## Keyboard Shortcuts

- **Delete**: Remove selected node or edge
- **Escape**: Deselect node
- **Mouse wheel**: Zoom in/out
- **Space + Drag**: Pan canvas
- **Click + Drag**: Move nodes

## Development Commands

```bash
# Install dependencies
npm install

# Start development server (with hot reload)
npm run dev

# Type check
npm run build

# Lint code
npm run lint
```

