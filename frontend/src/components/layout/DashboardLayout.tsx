import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import CopilotPanel from '../copilot/CopilotPanel'
import WhatIfFloatingPanel from '../whatif/WhatIfFloatingPanel'
import { MODULE_TITLES } from '../../data/navigation'
import './DashboardLayout.css'

export default function DashboardLayout() {
  const { pathname } = useLocation()
  const meta = MODULE_TITLES[pathname] ?? { title: 'Sentinex', subtitle: '' }

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="dashboard-layout__main">
        <Topbar title={meta.title} subtitle={meta.subtitle} />
        <main className="dashboard-layout__content">
          <Outlet />
        </main>
      </div>
      {pathname !== '/what-if' && <WhatIfFloatingPanel />}
      <CopilotPanel />
    </div>
  )
}
