import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import DashboardLayout from './components/layout/DashboardLayout'
import CommandCenter from './pages/dashboard/CommandCenter'
import FinancialExposure from './pages/dashboard/FinancialExposure'
import RiskDrivers from './pages/dashboard/RiskDrivers'
import AssetsPage from './pages/dashboard/AssetsPage'
import FindingsPage from './pages/dashboard/FindingsPage'
import AssetGraph from './pages/dashboard/AssetGraph'
import GrcCompliance from './pages/dashboard/GrcCompliance'
import AiDecisions from './pages/dashboard/AiDecisions'
import InvestmentOptimizer from './pages/dashboard/InvestmentOptimizer'
import RiskAcceptance from './pages/dashboard/RiskAcceptance'
import FrameworksPage from './pages/dashboard/FrameworksPage'
import Reports from './pages/dashboard/Reports'
import SettingsPage from './pages/dashboard/SettingsPage'
import WhatIfSimulator from './pages/dashboard/WhatIfSimulator'
import LoginPage from './pages/landing/LoginPage'
import OpeningPage from './pages/landing/OpeningPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<OpeningPage />} />
        <Route element={<DashboardLayout />}>
          <Route path="dashboard" element={<CommandCenter />} />
          <Route path="risk-analytics" element={<FinancialExposure />} />
          <Route path="risk-drivers" element={<RiskDrivers />} />
          <Route path="assets" element={<AssetsPage />} />
          <Route path="findings" element={<FindingsPage />} />
          <Route path="dependencies" element={<AssetGraph />} />
          <Route path="controls" element={<GrcCompliance />} />
          <Route path="ai-decisions" element={<AiDecisions />} />
          <Route path="what-if" element={<WhatIfSimulator />} />
          <Route path="investments" element={<InvestmentOptimizer />} />
          <Route path="risk-acceptances" element={<RiskAcceptance />} />
          <Route path="frameworks" element={<FrameworksPage />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="/dashboard/risk-drivers" element={<Navigate to="/risk-drivers" replace />} />
        <Route path="/dashboard/asset-graph" element={<Navigate to="/dependencies" replace />} />
        <Route path="/dashboard/financial-exposure" element={<Navigate to="/risk-analytics" replace />} />
        <Route path="/dashboard/what-if" element={<Navigate to="/what-if" replace />} />
        <Route path="/dashboard/optimizer" element={<Navigate to="/investments" replace />} />
        <Route path="/dashboard/grc" element={<Navigate to="/controls" replace />} />
        <Route path="/dashboard/risk-acceptance" element={<Navigate to="/risk-acceptances" replace />} />
        <Route path="/dashboard/reports" element={<Navigate to="/reports" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
