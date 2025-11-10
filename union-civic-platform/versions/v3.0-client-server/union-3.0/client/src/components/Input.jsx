import { useState, useRef } from 'react'
import axios from 'axios'
import './Input.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004'

/**
 * Union Alpha 3.1 - Obsession-Focused Input
 * Primary question: "What is something you can't stop thinking about?"
 * With contextual reflection buttons when node is selected
 */
function Input({ onNodeCreated, selectedNode, onClearSelection }) {
  const [text, setText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showInput, setShowInput] = useState(true)
  const [relatedNodeId, setRelatedNodeId] = useState(null)
  const [nodeType, setNodeType] = useState('obsession')
  const inputRef = useRef(null)

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!text.trim() || isSubmitting) return

    setIsSubmitting(true)

    try {
      const response = await axios.post(`${API_URL}/api/node`, {
        text: text.trim(),
        type: nodeType,
        relatedToNodeId: relatedNodeId  // Include relationship if set
      })

      if (response.data.success) {
        // Success - clear input and fade out
        setText('')
        setShowInput(false)
        setRelatedNodeId(null)
        setNodeType('obsession')

        if (onNodeCreated) {
          onNodeCreated(response.data.node)
        }

        // Clear selection after creating related node
        if (relatedNodeId && onClearSelection) {
          onClearSelection()
        }

        // Fade back in after 2 seconds
        setTimeout(() => {
          setShowInput(true)
        }, 2000)
      }
    } catch (error) {
      console.error('Error creating node:', error)
      // Just clear the input on error
      setText('')
      setRelatedNodeId(null)
      setNodeType('obsession')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleNoticeClick = () => {
    if (selectedNode) {
      setText(`I notice that ${selectedNode.text.toLowerCase()} `)
      setRelatedNodeId(selectedNode.id)
      setNodeType('observation')
      inputRef.current?.focus()
    }
  }

  const handleWonderClick = () => {
    if (selectedNode) {
      setText(`I wonder if ${selectedNode.text.toLowerCase()} `)
      setRelatedNodeId(selectedNode.id)
      setNodeType('question')
      inputRef.current?.focus()
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  if (!showInput) {
    return <div className="input-container fade-out"></div>
  }

  const placeholder = selectedNode
    ? `Reflect on: "${selectedNode.text.substring(0, 40)}${selectedNode.text.length > 40 ? '...' : ''}"`
    : "What is something you can't stop thinking about?"

  return (
    <div className="input-container fade-in">
      {selectedNode && (
        <div className="reflection-context">
          <div className="context-label">
            Selected: <span className="context-text">{selectedNode.text}</span>
          </div>
          <div className="reflection-buttons">
            <button
              type="button"
              className="reflection-button notice-button"
              onClick={handleNoticeClick}
              disabled={isSubmitting}
            >
              I notice...
            </button>
            <button
              type="button"
              className="reflection-button wonder-button"
              onClick={handleWonderClick}
              disabled={isSubmitting}
            >
              I wonder...
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="obsession-form">
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={placeholder}
          className="obsession-input"
          disabled={isSubmitting}
          autoFocus
          maxLength={500}
        />
      </form>

      {text.length > 400 && (
        <div className="character-count">
          {text.length} / 500
        </div>
      )}
    </div>
  )
}

export default Input
