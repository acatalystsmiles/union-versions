# Union Alpha 3.0 - Setup Guide

## Prerequisites

Before you begin, ensure you have the following installed:

### Required Software
- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **Neo4j** (v5.x) - [Download](https://neo4j.com/download/)
- **PostgreSQL** (v14 or higher) - [Download](https://www.postgresql.org/download/)

### Optional but Recommended
- **Redis** (for future caching features) - [Download](https://redis.io/download)

## Installation Steps

### 1. Clone and Navigate to Project

```bash
cd "C:\Users\ttaylor\Documents\Claude Code Demo\Union 3.0"
```

### 2. Install Backend Dependencies

```bash
npm install
```

### 3. Install Frontend Dependencies

```bash
cd client
npm install
cd ..
```

### 4. Set Up Neo4j

1. Start Neo4j Desktop or Neo4j Server
2. Create a new database named `union-alpha-3`
3. Set a password for the `neo4j` user
4. Ensure it's running on `bolt://localhost:7687`

### 5. Set Up PostgreSQL

1. Start PostgreSQL server
2. Create a new database:

```sql
CREATE DATABASE union_alpha3;
```

3. Note your PostgreSQL username and password

### 6. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Server Configuration
PORT=3000

# Neo4j Configuration
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=your_neo4j_password

# PostgreSQL Configuration
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=union_alpha3
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_postgres_password

# Redis Configuration (optional)
REDIS_HOST=localhost
REDIS_PORT=6379

# Application Settings
NODE_ENV=development
```

### 7. Initialize Databases

Run the database initialization script:

```bash
node server/init-db.js
```

This will:
- Create Neo4j constraints and indexes
- Create PostgreSQL tables and indexes
- Verify connections work correctly

## Running the Application

### Development Mode (Recommended)

Run both backend and frontend together:

```bash
npm run dev
```

This starts:
- Backend server on `http://localhost:3000`
- Frontend dev server on `http://localhost:5173`

### Run Backend Only

```bash
npm run server
```

### Run Frontend Only

```bash
npm run client
```

### Production Mode

```bash
# Build frontend
cd client
npm run build
cd ..

# Start server
npm start
```

## Verify Installation

1. Open your browser to `http://localhost:5173`
2. You should see the Union Alpha 3.0 interface
3. Try entering a question like "I wonder why the sky is blue?"
4. The node should appear in the 3D visualization

## Troubleshooting

### Neo4j Connection Error

```
Error: Could not connect to Neo4j
```

**Solution:**
- Verify Neo4j is running: Check Neo4j Desktop or run `neo4j status`
- Check credentials in `.env` file
- Ensure database is accessible at `bolt://localhost:7687`

### PostgreSQL Connection Error

```
Error: Failed to connect to PostgreSQL
```

**Solution:**
- Verify PostgreSQL is running: `pg_isready`
- Check credentials in `.env` file
- Ensure database `union_alpha3` exists

### Port Already in Use

```
Error: Port 3000 is already in use
```

**Solution:**
- Change the `PORT` value in `.env` file
- Or stop the process using port 3000

### Frontend Build Errors

```
Error: Cannot find module 'react'
```

**Solution:**
```bash
cd client
rm -rf node_modules package-lock.json
npm install
```

## Testing the System

### Test 1: Create a Question

1. Click the "I wonder..." button
2. Type: "I wonder what makes consciousness emerge?"
3. Click "Add to Topology"
4. You should see a glowing blue node appear

### Test 2: Create an Observation

1. Click the "I notice..." button
2. Type: "I notice that people ask similar questions across cultures"
3. Click "Add to Topology"
4. You should see a glowing green node appear near related nodes

### Test 3: Violence Detection

1. Try entering accusatory content like "Why are [group] so terrible?"
2. The input should shake and reject the content
3. This confirms violence detection is working

### Test 4: Real-time Updates

1. Open the app in two browser windows
2. Create a node in one window
3. It should appear in the other window immediately
4. This confirms WebSocket communication is working

## Architecture Overview

```
Union Alpha 3.0/
├── server/              # Backend (Node.js + Express)
│   ├── server.js       # Main server with WebSockets
│   ├── database/       # Neo4j + PostgreSQL connections
│   ├── algorithms/     # NLP, placement, radiance logic
│   └── api/           # REST API endpoints
├── client/             # Frontend (React + Three.js)
│   └── src/
│       ├── App.jsx    # Main app component
│       └── components/ # Input, Graph, Navigation
└── shared/            # Shared constants and types
```

## API Endpoints

### POST /api/node
Create a new question or observation node

**Request:**
```json
{
  "text": "I wonder why...",
  "type": "question"
}
```

**Response:**
```json
{
  "success": true,
  "node": { "id": "...", "text": "...", "radiance": 0.75 }
}
```

### GET /api/topology
Get all nodes and their relationships

**Response:**
```json
{
  "nodes": [...],
  "edges": [...],
  "metadata": { "totalNodes": 42 }
}
```

### POST /api/engage
Record user engagement with a node

**Request:**
```json
{
  "nodeId": "node-uuid",
  "eventType": "click",
  "sessionId": "session-123"
}
```

## Next Steps

1. **Add Sample Data**: Create diverse questions to test clustering
2. **Tune Algorithms**: Adjust radiance and placement parameters
3. **Customize UI**: Modify colors and animations in CSS
4. **Add Features**: Implement tagging, bridges, time filters
5. **Deploy**: Set up production environment

## Contributing

See `union-alpha-3-readme.md` for full implementation details and philosophy.

## Support

For issues or questions:
1. Check this setup guide
2. Review the main README
3. Examine server logs: `npm run server`
4. Check browser console for frontend errors

---

**Welcome to Union Alpha 3.0** - May your questions illuminate unexpected connections.
