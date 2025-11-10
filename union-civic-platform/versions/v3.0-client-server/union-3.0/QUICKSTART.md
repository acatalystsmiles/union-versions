# Union Alpha 3.0 - Quick Start

Get Union Alpha 3.0 running in 5 minutes!

## Prerequisites Check

Run these commands to verify you have everything:

```bash
node --version    # Should be v18 or higher
npm --version     # Should be 9 or higher
```

For databases, you'll need:
- Neo4j running on `bolt://localhost:7687`
- PostgreSQL running on `localhost:5432`

## Installation (2 minutes)

```bash
# 1. Install all dependencies
npm install
cd client && npm install && cd ..

# 2. Create environment file
cp .env.example .env
```

## Configure (1 minute)

Edit `.env` file - replace these placeholders:

```env
NEO4J_PASSWORD=your_neo4j_password
POSTGRES_PASSWORD=your_postgres_password
```

## Initialize Databases (1 minute)

```bash
node server/init-db.js
```

You should see:
```
✅ Neo4j initialized successfully
✅ PostgreSQL initialized successfully
🎉 All databases initialized successfully!
```

## Run (1 minute)

```bash
npm run dev
```

Open browser to: **http://localhost:5173**

## First Test

1. Click **"I wonder..."**
2. Type: "I wonder what creates consciousness?"
3. Click **"Add to Topology"**
4. Watch your first node appear in the 3D space!

## Success Checklist

- [ ] Backend running on port 3000
- [ ] Frontend running on port 5173
- [ ] Can create questions (blue nodes)
- [ ] Can create observations (green nodes)
- [ ] Violence detection works (try accusatory text - it shakes!)
- [ ] 3D visualization renders smoothly
- [ ] Can rotate and zoom the topology

## Troubleshooting

### Can't connect to Neo4j?
```bash
# Check if Neo4j is running
# Open Neo4j Desktop and start your database
# Or run: neo4j start
```

### Can't connect to PostgreSQL?
```bash
# Check if PostgreSQL is running
pg_isready

# Create database if needed
createdb union_alpha3
```

### Port already in use?
Change `PORT=3000` to `PORT=3001` in `.env` file

## What's Next?

- Read `SETUP.md` for detailed configuration
- Read `union-alpha-3-readme.md` for philosophy and architecture
- Experiment with the violence detection
- Watch how nodes cluster by semantic similarity
- Notice how radiance affects brightness and depth

## Quick Architecture Reference

```
Input → Violence Check → Embedding → Placement → Neo4j → WebSocket → 3D Render
```

**Questions?** Check the full SETUP.md guide.

**Ready to explore consciousness mapping!** 🌌
