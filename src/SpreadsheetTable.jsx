import { useState, useEffect, useCallback } from 'react'
import './SpreadsheetTable.css'

function SpreadsheetTable() {
  const [headers, setHeaders] = useState([])
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  // CSV Parser
  const parseCSVLine = useCallback((line) => {
    const cells = []
    let current = ''
    let inQuotes = false

    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      const nextChar = line[i + 1]

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          current += '"'
          i++
        } else {
          inQuotes = !inQuotes
        }
      } else if (char === ',' && !inQuotes) {
        cells.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }

    cells.push(current.trim())
    return cells
  }, [])

  // Fetch data from Google Sheets
  const loadData = useCallback(async () => {
    try {
      const response = await fetch(
        'https://docs.google.com/spreadsheets/d/e/2PACX-1vT4N9o9gC5m7DKIWZg6cdoc3auYMR-tZ-3vwA30IBvaJ7gwBrTepdFT1LqYwuhiMQYCiDsm5S5QD6A4/pub?output=csv&cachebust=' + Date.now()
      )

      if (!response.ok) {
        throw new Error('Failed to fetch spreadsheet')
      }

      const csv = await response.text()
      const lines = csv.split('\n').filter(line => line.trim())

      if (lines.length === 0) {
        throw new Error('Empty spreadsheet')
      }

      // Parse all lines
      const allRows = lines.map(line => parseCSVLine(line))

      if (allRows.length === 0) {
        throw new Error('No valid data found')
      }

      // Get headers from first row
      const headerRow = allRows[0]

      // Get data rows from remaining rows
      const dataRows = allRows.slice(1).filter(row =>
        row.some(cell => cell && cell.length > 0)
      )

      // Normalize all rows to same column count
      const maxCols = Math.max(headerRow.length, ...dataRows.map(r => r.length))

      const normalizedHeaders = [...headerRow]
      while (normalizedHeaders.length < maxCols) {
        normalizedHeaders.push('')
      }

      const normalizedRows = dataRows.map(row => {
        const normalized = [...row]
        while (normalized.length < maxCols) {
          normalized.push('')
        }
        return normalized
      })

      setHeaders(normalizedHeaders)
      setRows(normalizedRows)
      setLastUpdated(new Date())
      setError(null)
    } catch (err) {
      console.error('Error loading spreadsheet:', err)
      setError(err.message || 'Failed to load spreadsheet data')
    } finally {
      setLoading(false)
    }
  }, [parseCSVLine])

  // Initial load
  useEffect(() => {
    loadData()
  }, [loadData])

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      loadData()
    }, 30000)

    return () => clearInterval(interval)
  }, [loadData])

  // Helper function to determine column alignment based on header
  const getColAlignClass = (header) => {
    const h = (header || '').toLowerCase()
    if (/amount|price|total|qty|quantity|number|count/.test(h)) {
      return 'align-right'
    }
    return ''
  }

  // Helper function to render cell display text
  const renderCellDisplay = (text) => {
    if (text === '') return '\u00A0'
    return text
  }

  // Format the last updated time
  const formatTime = (date) => {
    if (!date) return ''
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  // Loading state
  if (loading && rows.length === 0) {
    return (
      <div className="table-container loading">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading spreadsheet...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error && rows.length === 0) {
    return (
      <div className="table-container error">
        <div className="error-content">
          <div className="error-icon">⚠️</div>
          <p className="error-message">{error}</p>
          <button className="retry-button" onClick={() => { setLoading(true); loadData(); }}>
            Try Again
          </button>
          <p className="error-fallback">
            <a
              href="https://docs.google.com/spreadsheets/d/e/2PACX-1vT4N9o9gC5m7DKIWZg6cdoc3auYMR-tZ-3vwA30IBvaJ7gwBrTepdFT1LqYwuhiMQYCiDsm5S5QD6A4/pubhtml?gid=0&single=true&widget=true&headers=false"
              target="_blank"
              rel="noopener noreferrer"
            >
              View in Google Sheets
            </a>
          </p>
        </div>
      </div>
    )
  }

  // Empty state
  if (rows.length === 0) {
    return (
      <div className="table-container empty">
        <div className="empty-content">
          <div className="empty-icon">📋</div>
          <p>No data available</p>
        </div>
      </div>
    )
  }

  return (
    <div className="table-container">
      {/* Status bar */}
      <div className="table-status-bar">
        <div className="status-left">
          <span className="status-pill">
            <span className="status-dot"></span>
            Live Data
          </span>
          {lastUpdated && (
            <span className="last-updated">
              Updated at {formatTime(lastUpdated)}
            </span>
          )}
        </div>
        <button className="refresh-button" onClick={loadData} title="Refresh data">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
          </svg>
        </button>
      </div>

      {/* Table */}
      <div className="table-wrapper" role="region" aria-label="Spreadsheet data">
        <table className="styled-table" cellSpacing="0" cellPadding="0" role="table">
          <thead>
            <tr role="row">
              {headers.map((header, idx) => (
                <th
                  key={`header-${idx}`}
                  role="columnheader"
                  scope="col"
                  className={`table-header ${getColAlignClass(header)}`}
                  title={header || ''}
                  aria-colindex={idx + 1}
                >
                  {header || `Column ${idx + 1}`}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.map((row, rowIdx) => {
              const isEven = rowIdx % 2 === 0
              return (
                <tr
                  key={`row-${rowIdx}`}
                  role="row"
                  className={`table-row ${isEven ? 'even' : 'odd'}`}
                  aria-rowindex={rowIdx + 2}
                >
                  {row.slice(0, headers.length).map((cell, cellIdx) => {
                    const text = cell === undefined || cell === null ? '' : String(cell)
                    const trimmed = text.trim()
                    const isBool = /^(true|false)$/i.test(trimmed)
                    const isNumber = /^-?\d+(\.\d+)?$/.test(trimmed)
                    const display = renderCellDisplay(trimmed)

                    return (
                      <td
                        key={`cell-${rowIdx}-${cellIdx}`}
                        role="cell"
                        aria-colindex={cellIdx + 1}
                        className={`table-cell ${isNumber ? 'align-right' : ''} ${isBool ? 'cell-bool' : ''}`}
                        title={trimmed.length > 0 ? trimmed : ''}
                      >
                        {isBool ? (
                          <span className="checkbox-wrapper" aria-hidden="true">
                            <input
                              type="checkbox"
                              checked={/^true$/i.test(trimmed)}
                              readOnly
                              tabIndex={-1}
                            />
                          </span>
                        ) : (
                          <span className={`cell-text ${trimmed === '' ? 'empty' : ''}`}>
                            {display}
                          </span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="table-footer">
        <p className="row-count">
          <span className="count-label">Total book count:</span>
          <span className="count-value">{rows.length}</span>
        </p>
        <a
          href="https://docs.google.com/spreadsheets/d/e/2PACX-1vT4N9o9gC5m7DKIWZg6cdoc3auYMR-tZ-3vwA30IBvaJ7gwBrTepdFT1LqYwuhiMQYCiDsm5S5QD6A4/pubhtml?gid=0&single=true&widget=true&headers=false"
          target="_blank"
          rel="noopener noreferrer"
          className="open-button"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
          </svg>
          Open in Google Sheets
        </a>
      </div>
    </div>
  )
}

export default SpreadsheetTable
