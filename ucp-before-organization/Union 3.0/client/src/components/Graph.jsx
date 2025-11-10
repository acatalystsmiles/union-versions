import { useRef, useEffect, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { LAYERS } from './LayerNavigation'
import './Graph.css'

// Individual node component with LOD support
function Node({ node, isSelected, onClick, onHover, isNew }) {
  const meshRef = useRef()
  const [hovered, setHovered] = useState(false)
  const [lod, setLod] = useState('high') // LOD level: high, medium, low
  const [spawnProgress, setSpawnProgress] = useState(isNew ? 0 : 1)

  useFrame((state, delta) => {
    if (meshRef.current) {
      // Calculate distance from camera
      const cameraPos = state.camera.position
      const nodePos = meshRef.current.position
      const distance = Math.sqrt(
        Math.pow(cameraPos.x - nodePos.x, 2) +
        Math.pow(cameraPos.y - nodePos.y, 2) +
        Math.pow(cameraPos.z - nodePos.z, 2)
      )

      // Update LOD based on distance
      if (distance > 200) {
        setLod('low')
      } else if (distance > 100) {
        setLod('medium')
      } else {
        setLod('high')
      }

      // Spawn animation for new nodes
      if (spawnProgress < 1) {
        const newProgress = Math.min(spawnProgress + delta * 2, 1)
        setSpawnProgress(newProgress)

        // Scale up from 0 to full size
        const scale = newProgress * newProgress // Ease out
        meshRef.current.scale.set(scale, scale, scale)
      } else if (node.radiance > 0.7 && lod === 'high') {
        // Glow effect for high radiance (only for high LOD and after spawn)
        const scale = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.1
        meshRef.current.scale.set(scale, scale, scale)
      } else if (meshRef.current.scale.x !== 1) {
        // Reset scale if no effects active
        meshRef.current.scale.set(1, 1, 1)
      }

      // Gentle floating animation (only for high LOD to save performance)
      if (lod === 'high' && spawnProgress === 1) {
        meshRef.current.position.y = node.y + Math.sin(state.clock.elapsedTime + node.x) * 0.3
      } else if (spawnProgress === 1) {
        meshRef.current.position.y = node.y
      }
    }
  })

  const handlePointerOver = (e) => {
    e.stopPropagation()
    setHovered(true)
    if (onHover) onHover(node, e)
  }

  const handlePointerOut = (e) => {
    e.stopPropagation()
    setHovered(false)
    if (onHover) onHover(null, e)
  }

  const getColor = () => {
    if (isSelected) return new THREE.Color(0xFFFF00)  // Yellow for selected
    if (hovered) return new THREE.Color(0xFFFFFF)     // White for hover

    // Union 3.1: Radiance-based color spectrum
    const radiance = node.radiance || 0.5

    // Color spectrum mapping
    if (radiance >= 0.7) {
      // Curiosity layer: Cool white to pure white
      const t = (radiance - 0.7) / 0.3
      return new THREE.Color().lerpColors(
        new THREE.Color(0xE8F4FF),  // Cool white
        new THREE.Color(0xFFFFFF),  // Pure white
        t
      )
    } else if (radiance >= 0.5) {
      // Neutral layer: Amber
      return new THREE.Color(0xFFE4B8)
    } else if (radiance >= 0.3) {
      // Frustration layer: Dark brown
      return new THREE.Color(0x4A3A3A)
    } else {
      // Shadow layer: Near black
      return new THREE.Color(0x1A0808)
    }
  }

  const size = 0.5 + (node.radiance || 0.5) * 1.5

  // LOD-based geometry segments
  // High: 32 segments (smooth), Medium: 16 segments, Low: 8 segments (blocky)
  const segments = lod === 'high' ? 32 : lod === 'medium' ? 16 : 8

  // Enhanced emissive for new nodes
  const emissiveIntensity = spawnProgress < 1
    ? 1.5 * (1 - spawnProgress) + (node.radiance || 0.3) // Bright flash during spawn
    : lod === 'high' ? (node.radiance || 0.3) : 0.1

  return (
    <mesh
      ref={meshRef}
      position={[node.x || 0, node.y || 0, node.z || 0]}
      onClick={() => onClick && onClick(node)}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <sphereGeometry args={[size, segments, segments]} />
      <meshStandardMaterial
        color={getColor()}
        emissive={getColor()}
        emissiveIntensity={emissiveIntensity}
        roughness={0.3}
        metalness={0.7}
      />
    </mesh>
  )
}

// Connection/edge component with LOD
function Edge({ edge, nodes, cameraDistance }) {
  const source = nodes.find(n => n.id === edge.source)
  const target = nodes.find(n => n.id === edge.target)

  if (!source || !target) return null

  // Calculate average distance from camera to edge
  const avgDistance = cameraDistance || 0

  // Don't render edges that are too far away (performance optimization)
  if (avgDistance > 150) return null

  const points = [
    new THREE.Vector3(source.x || 0, source.y || 0, source.z || 0),
    new THREE.Vector3(target.x || 0, target.y || 0, target.z || 0)
  ]

  const lineGeometry = new THREE.BufferGeometry().setFromPoints(points)

  // Reduce opacity for distant edges
  const opacityMultiplier = avgDistance > 100 ? 0.5 : 1

  return (
    <line geometry={lineGeometry}>
      <lineBasicMaterial
        color="#4a9eff"
        transparent
        opacity={(0.2 + (edge.strength || 0.5) * 0.3) * opacityMultiplier}
        linewidth={1}
      />
    </line>
  )
}

// Hub visualization component
function Hub({ hub }) {
  const meshRef = useRef()
  const textRef = useRef()

  useFrame((state) => {
    if (meshRef.current) {
      // Slow rotation for visual interest
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.1
    }
  })

  const color = new THREE.Color(0x4a9eff).lerp(
    new THREE.Color(0xFFFFFF),
    hub.radiance
  )

  return (
    <group position={[hub.center.x, hub.center.y, hub.center.z]}>
      {/* Wireframe sphere for hub */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[hub.radius, 32, 32]} />
        <meshBasicMaterial
          color={color}
          wireframe
          transparent
          opacity={0.15}
        />
      </mesh>

      {/* Hub label - using HTML overlay would be better but this works */}
      <mesh position={[0, hub.radius + 5, 0]}>
        <sphereGeometry args={[2, 8, 8]} />
        <meshBasicMaterial color={0xFFFFFF} opacity={0.8} transparent />
      </mesh>
    </group>
  )
}

// Performance monitor component
function PerformanceMonitor({ onPerformanceChange }) {
  const [fps, setFps] = useState(60)
  const lastTime = useRef(performance.now())
  const frames = useRef(0)

  useFrame(() => {
    frames.current++
    const currentTime = performance.now()
    const elapsed = currentTime - lastTime.current

    // Update FPS every second
    if (elapsed >= 1000) {
      const currentFps = Math.round((frames.current * 1000) / elapsed)
      setFps(currentFps)
      frames.current = 0
      lastTime.current = currentTime

      // Notify parent of performance level
      if (onPerformanceChange) {
        const performanceLevel = currentFps > 50 ? 'high' : currentFps > 30 ? 'medium' : 'low'
        onPerformanceChange(performanceLevel, currentFps)
      }
    }
  })

  return null
}

// Main scene content
function Scene({ topology, selectedNode, onNodeClick, onNodeHover, onFpsUpdate, currentLayer, layerFilter, newNodeId, lastNodeCreatedTime }) {
  const [performanceLevel, setPerformanceLevel] = useState('high')
  const [cameraDistance, setCameraDistance] = useState(100)
  const [zoomingToNode, setZoomingToNode] = useState(null)
  const [userInteracting, setUserInteracting] = useState(false)
  const cameraRef = useRef()
  const prevNodeCount = useRef(topology.nodes.length)
  const prevCameraPos = useRef(new THREE.Vector3())

  // Detect new nodes
  useEffect(() => {
    if (topology.nodes.length > prevNodeCount.current && newNodeId) {
      const newNode = topology.nodes.find(n => n.id === newNodeId)
      if (newNode) {
        setZoomingToNode(newNode)
      }
    }
    prevNodeCount.current = topology.nodes.length
  }, [topology.nodes.length, newNodeId])

  // Check if we should clear zoom (only after 60 seconds of inactivity)
  useEffect(() => {
    const checkInactivity = setInterval(() => {
      if (lastNodeCreatedTime && zoomingToNode) {
        const timeSinceLastNode = Date.now() - lastNodeCreatedTime
        if (timeSinceLastNode > 60000) { // 60 seconds = 1 minute
          setZoomingToNode(null)
        }
      }
    }, 1000) // Check every second

    return () => clearInterval(checkInactivity)
  }, [lastNodeCreatedTime, zoomingToNode])

  useFrame((state) => {
    // Track camera distance from origin for LOD calculations
    const distance = state.camera.position.length()
    setCameraDistance(distance)

    // Update OrbitControls target to selected node (so camera orbits around it)
    if (cameraRef.current && selectedNode) {
      const nodePos = new THREE.Vector3(
        selectedNode.x || 0,
        selectedNode.y || 0,
        selectedNode.z || 0
      )
      // Smoothly lerp the orbit target to the selected node
      cameraRef.current.target.lerp(nodePos, 0.1)
    } else if (cameraRef.current && !selectedNode) {
      // Reset to origin when nothing selected
      cameraRef.current.target.lerp(new THREE.Vector3(0, 0, 0), 0.05)
    }

    // Detect if user is manually moving the camera (cancel zoom if so)
    if (zoomingToNode) {
      const cameraMoved = !state.camera.position.equals(prevCameraPos.current)
      if (cameraMoved && userInteracting) {
        // User is manually controlling camera - cancel auto-zoom
        setZoomingToNode(null)
        setUserInteracting(false)
      }
    }
    prevCameraPos.current.copy(state.camera.position)

    // Zoom to new node if set (and user not interfering)
    if (zoomingToNode && !userInteracting) {
      const targetPos = new THREE.Vector3(
        zoomingToNode.x || 0,
        zoomingToNode.y || 0,
        (zoomingToNode.z || 0) + 50 // Position camera 50 units in front
      )

      // More aggressive lerp for faster zoom (0.1 instead of 0.05)
      state.camera.position.lerp(targetPos, 0.1)
      state.camera.lookAt(zoomingToNode.x || 0, zoomingToNode.y || 0, zoomingToNode.z || 0)

      // Auto-complete zoom when close enough
      const distToTarget = state.camera.position.distanceTo(targetPos)
      if (distToTarget < 2) {
        setZoomingToNode(null)
      }
    } else if (currentLayer && cameraRef.current && !userInteracting) {
      // Smoothly move camera to current layer Z position (when not zooming to node)
      const targetLayer = LAYERS.find(l => l.name === currentLayer)
      if (targetLayer) {
        const targetZ = targetLayer.z
        const currentZ = state.camera.position.z
        const newZ = THREE.MathUtils.lerp(currentZ, targetZ, 0.05)
        state.camera.position.z = newZ
      }
    }
  })

  const handlePerformanceChange = (level, fps) => {
    setPerformanceLevel(level)
    if (onFpsUpdate) {
      onFpsUpdate(level, fps)
    }
  }

  // Filter nodes by layer if filter is enabled
  let visibleNodes = topology.nodes
  if (layerFilter) {
    const layer = LAYERS.find(l => l.name === layerFilter)
    if (layer) {
      visibleNodes = topology.nodes.filter(node => {
        const radiance = node.radiance || 0.5
        return radiance >= layer.radianceRange[0] && radiance <= layer.radianceRange[1]
      })
    }
  }

  // Limit edge rendering based on performance
  const maxEdges = performanceLevel === 'high' ? 1000 : performanceLevel === 'medium' ? 500 : 200
  const visibleEdges = topology.edges?.slice(0, maxEdges) || []

  return (
    <>
      {/* Performance monitoring */}
      <PerformanceMonitor onPerformanceChange={handlePerformanceChange} />

      {/* Lighting */}
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />
      <pointLight position={[-10, -10, -10]} intensity={0.4} color="#4a9eff" />

      {/* Hubs */}
      {topology.hubs?.map(hub => (
        <Hub key={hub.id} hub={hub} />
      ))}

      {/* Nodes - filtered by layer */}
      {visibleNodes.map(node => (
        <Node
          key={node.id}
          node={node}
          isSelected={selectedNode?.id === node.id}
          onClick={onNodeClick}
          onHover={onNodeHover}
          isNew={node.id === newNodeId}
        />
      ))}

      {/* Edges - limited by performance */}
      {visibleEdges.map((edge, index) => (
        <Edge
          key={`${edge.source}-${edge.target}-${index}`}
          edge={edge}
          nodes={topology.nodes}
          cameraDistance={cameraDistance}
        />
      ))}

      {/* Camera controls */}
      <OrbitControls
        ref={cameraRef}
        enableDamping
        dampingFactor={0.05}
        rotateSpeed={0.5}
        zoomSpeed={1.2}
        enableZoom={true}
        enablePan={true}
        minDistance={10}
        maxDistance={500}
        onStart={() => setUserInteracting(true)}
        onEnd={() => setUserInteracting(false)}
      />
    </>
  )
}

// Main graph component
function Graph({ topology, selectedNode, onNodeClick, onNodeView, showWelcome, welcomeFadingOut, currentLayer, layerFilter, newNodeId, lastNodeCreatedTime }) {
  const canvasRef = useRef()
  const [hoveredNode, setHoveredNode] = useState(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })
  const [fps, setFps] = useState(60)
  const [showFps, setShowFps] = useState(false)

  useEffect(() => {
    // Record view events for visible nodes
    if (topology.nodes.length > 0 && onNodeView) {
      topology.nodes.forEach(node => {
        onNodeView(node.id, 'view')
      })
    }
  }, [topology.nodes.length])

  const handleNodeHover = (node, event) => {
    setHoveredNode(node)
    if (node && event) {
      setTooltipPos({
        x: event.clientX,
        y: event.clientY
      })
    }
  }

  const handleFpsUpdate = (level, currentFps) => {
    setFps(currentFps)
  }

  return (
    <div className="graph-container">
      <Canvas
        ref={canvasRef}
        style={{
          opacity: showWelcome ? 0 : 1,
          transition: 'opacity 1.5s ease-in-out'
        }}
      >
        <PerspectiveCamera makeDefault position={[0, 0, 100]} fov={75} />
        <Scene
          topology={topology}
          selectedNode={selectedNode}
          onNodeClick={onNodeClick}
          onNodeHover={handleNodeHover}
          onFpsUpdate={handleFpsUpdate}
          currentLayer={currentLayer}
          layerFilter={layerFilter}
          newNodeId={newNodeId}
          lastNodeCreatedTime={lastNodeCreatedTime}
        />
      </Canvas>

      {showWelcome && (
        <div
          className="empty-state"
          style={{
            opacity: welcomeFadingOut ? 0 : 1,
            transition: 'opacity 1s ease-in-out'
          }}
        >
          <h2>Welcome to Union</h2>
        </div>
      )}

      {hoveredNode && (
        <div
          className="node-tooltip"
          style={{
            left: `${tooltipPos.x + 15}px`,
            top: `${tooltipPos.y + 15}px`
          }}
        >
          {hoveredNode.text}
        </div>
      )}

      {/* Hub labels - Hidden for now to reduce UI clutter */}
      {/* Uncomment to show hub names at top:
      {topology.hubs?.map(hub => (
        <div key={hub.id} className="hub-label">
          {hub.label} ({hub.nodeCount} nodes)
        </div>
      ))}
      */}

      {/* Performance stats toggle */}
      <div
        style={{
          position: 'absolute',
          bottom: '10px',
          right: '10px',
          color: '#888',
          fontSize: '12px',
          cursor: 'pointer',
          userSelect: 'none'
        }}
        onClick={() => setShowFps(!showFps)}
        title="Toggle performance stats"
      >
        {showFps ? `FPS: ${fps} | Nodes: ${topology.nodes.length}` : '⚙️'}
      </div>
    </div>
  )
}

export default Graph
