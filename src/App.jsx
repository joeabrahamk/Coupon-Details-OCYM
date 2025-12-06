import SpreadsheetTable from './SpreadsheetTable'
import './App.css'

function App() {
  return (
    <div className="app-container">
      <header className="hero">
        <div className=""><img src="/ocym-shiels.png" alt="OCYM Shield" height={150} /></div>
        <div>
          <p className="eyebrow">Paliakara St. George Orthodox Church</p>
          <h1 className="headline">Coupon Details</h1>
          <p className="subhead">Coupon details of Lucky Draw 2025. The details are updated regularly. For any concerns or corrections, please contact the coordinators.</p>
        </div>
      </header>

      <div className="spreadsheet-wrapper">
        <SpreadsheetTable />
      </div>

      <div className="footer">
        <p>© 2025 OCYM Paliakara. All rights reserved</p>
        <p>Developed with ♥ Joe Abraham K </p>
      </div>
    </div>
  )
}

export default App
