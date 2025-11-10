import { useState } from 'react'
import './LayerNavigation.css'

/**
 * Union Alpha 3.1 - Layer Navigation Component
 *
 * Allows users to navigate between emotional layers:
 * - Curiosity Layer (z = 100, radiance 0.7-1.0)
 * - Neutral Layer (z = 0, radiance 0.3-0.7)
 * - Shadow Layer (z = -100, radiance 0.0-0.3)
 */

const LAYERS = [
  {
    name: 'Curiosity',
    z: 100,
    color: '#E8F4FF',
    description: 'Wonder and exploration',
    radianceRange: [0.7, 1.0]
  },
  {
    name: 'Neutral',
    z: 0,
    color: '#FFE4B8',
    description: 'Observations and facts',
    radianceRange: [0.3, 0.7]
  },
  {
    name: 'Shadow',
    z: -100,
    color: '#4A3A3A',
    description: 'Frustration and conflict',
    radianceRange: [0.0, 0.3]
  }
]

function LayerNavigation({ currentLayer, onLayerChange, onFilterLayer }) {
  const [filterEnabled, setFilterEnabled] = useState(false)

  const handleLayerClick = (layer) => {
    if (onLayerChange) {
      onLayerChange(layer)
    }
  }

  const toggleFilter = () => {
    const newFilterState = !filterEnabled
    setFilterEnabled(newFilterState)
    if (onFilterLayer) {
      onFilterLayer(newFilterState ? currentLayer : null)
    }
  }

  return (
    <div className="layer-navigation">
      <div className="layer-title">Emotional Layers</div>

      <div className="layer-buttons">
        {LAYERS.map((layer) => (
          <button
            key={layer.name}
            className={`layer-button ${currentLayer === layer.name ? 'active' : ''}`}
            onClick={() => handleLayerClick(layer)}
            style={{
              borderColor: layer.color,
              backgroundColor: currentLayer === layer.name ? layer.color + '20' : 'transparent'
            }}
          >
            <div className="layer-name">{layer.name}</div>
            <div className="layer-description">{layer.description}</div>
          </button>
        ))}
      </div>

      <div className="layer-controls">
        <label className="filter-toggle">
          <input
            type="checkbox"
            checked={filterEnabled}
            onChange={toggleFilter}
          />
          <span>Show only current layer</span>
        </label>
      </div>
    </div>
  )
}

export { LayerNavigation, LAYERS }
export default LayerNavigation
