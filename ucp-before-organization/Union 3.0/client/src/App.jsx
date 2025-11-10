import { useState, useEffect } from 'react'
import Input from './components/Input'
import Graph from './components/Graph'
import Navigation from './components/Navigation'
import LayerNavigation from './components/LayerNavigation'
import io from 'socket.io-client'
import axios from 'axios'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004'
const socket = io(API_URL)

function App() {
  const [topology, setTopology] = useState({ nodes: [], edges: [], hubs: [] })
  const [selectedNode, setSelectedNode] = useState(null)
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`)
  const [showWelcome, setShowWelcome] = useState(true)
  const [welcomeFadingOut, setWelcomeFadingOut] = useState(false)
  const [currentLayer, setCurrentLayer] = useState('Neutral')
  const [layerFilter, setLayerFilter] = useState(null)
  const [newNodeId, setNewNodeId] = useState(null)
  const [lastNodeCreatedTime, setLastNodeCreatedTime] = useState(Date.now())

  // Load initial topology with delayed welcome sequence
  useEffect(() => {
    // Wait 500ms before loading topology (let welcome message appear first)
    const loadTimer = setTimeout(() => {
      loadTopology()
    }, 500)

    // Start fading out welcome after 2 seconds
    const fadeTimer = setTimeout(() => {
      setWelcomeFadingOut(true)
    }, 2000)

    // Fully hide welcome after fade completes (2s + 1s fade = 3s total)
    const hideTimer = setTimeout(() => {
      setShowWelcome(false)
    }, 3000)

    return () => {
      clearTimeout(loadTimer)
      clearTimeout(fadeTimer)
      clearTimeout(hideTimer)
    }
  }, [])

  // Listen for real-time updates
  useEffect(() => {
    socket.on('topology:update', (data) => {
      if (data.action === 'node:created') {
        setTopology(prev => ({
          nodes: [...prev.nodes, data.node],
          edges: prev.edges
        }))
        // Set new node ID for zoom animation and update last creation time
        setNewNodeId(data.node.id)
        setLastNodeCreatedTime(Date.now())
      }
    })

    socket.on('node:radiance:update', (data) => {
      setTopology(prev => ({
        ...prev,
        nodes: prev.nodes.map(node =>
          node.id === data.nodeId
            ? { ...node, radiance: data.radiance }
            : node
        )
      }))
    })

    return () => {
      socket.off('topology:update')
      socket.off('node:radiance:update')
    }
  }, [])

  const loadTopology = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/topology`)
      setTopology(response.data)
    } catch (error) {
      console.error('Error loading topology:', error)
    }
  }

  const handleNodeCreated = (node) => {
    // Node will be added via WebSocket event
  }

  const handleNodeClick = (node) => {
    setSelectedNode(node)
    recordEngagement(node.id, 'click')
  }

  const recordEngagement = async (nodeId, eventType) => {
    try {
      await axios.post(`${API_URL}/api/engage`, {
        nodeId,
        eventType,
        sessionId
      })
    } catch (error) {
      console.error('Error recording engagement:', error)
    }
  }

  const handleLayerChange = (layer) => {
    setCurrentLayer(layer.name)
  }

  const handleFilterLayer = (layer) => {
    setLayerFilter(layer)
  }

  const handleClearSelection = () => {
    setSelectedNode(null)
  }

  return (
    <div className="app">
      <Input
        onNodeCreated={handleNodeCreated}
        selectedNode={selectedNode}
        onClearSelection={handleClearSelection}
      />
      <Graph
        topology={topology}
        selectedNode={selectedNode}
        onNodeClick={handleNodeClick}
        onNodeView={recordEngagement}
        currentLayer={currentLayer}
        layerFilter={layerFilter}
        newNodeId={newNodeId}
        lastNodeCreatedTime={lastNodeCreatedTime}
        showWelcome={showWelcome}
        welcomeFadingOut={welcomeFadingOut}
      />
      <LayerNavigation
        currentLayer={currentLayer}
        onLayerChange={handleLayerChange}
        onFilterLayer={handleFilterLayer}
      />
      <Navigation />
      {selectedNode && (
        <div className="node-detail">
          <h3>{selectedNode.text}</h3>
          <p>Radiance: {selectedNode.radiance?.toFixed(2)}</p>
          <p>Created: {new Date(selectedNode.created_at).toLocaleDateString()}</p>
        </div>
      )}
    </div>
  )
}

export default App
