import { useState } from 'react'
import './Navigation.css'

function Navigation() {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <div className="navigation">
      <button
        className="nav-toggle"
        onClick={() => setIsExpanded(!isExpanded)}
        title="Navigation"
      >
        ☰
      </button>

      {isExpanded && (
        <div className="nav-menu fade-in">
          <h3>Union Alpha 3.0</h3>
          <p className="nav-subtitle">Consciousness Mapping</p>

          <div className="nav-section">
            <h4>How to Use</h4>
            <ul>
              <li>Enter questions ("I wonder...") or observations ("I notice...")</li>
              <li>Click nodes to explore connections</li>
              <li>Drag to rotate, scroll to zoom</li>
              <li>Bright nodes = high curiosity</li>
              <li>Dim nodes = low engagement</li>
            </ul>
          </div>

          <div className="nav-section">
            <h4>Principles</h4>
            <ul>
              <li>Ask genuine questions</li>
              <li>Share real observations</li>
              <li>No accusations or violence</li>
              <li>Curiosity over conviction</li>
            </ul>
          </div>

          <button
            className="close-button"
            onClick={() => setIsExpanded(false)}
          >
            Close
          </button>
        </div>
      )}
    </div>
  )
}

export default Navigation
