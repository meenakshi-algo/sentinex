import type { ComponentType } from 'react'
import {
  IconAlert,
  IconBriefcase,
  IconFileCheck,
  IconFileText,
  IconLayers,
  IconLayout,
  IconNetwork,
  IconServer,
  IconSettings,
  IconShield,
  IconSpark,
  IconTrend,
} from '../components/icons/Icons'

export interface NavItem {
  path: string
  label: string
  Icon: ComponentType<{ size?: number; className?: string }>
}

export interface NavGroup {
  group: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Overview',
    items: [
      { path: '/dashboard', label: 'Dashboard', Icon: IconLayout },
      { path: '/risk-analytics', label: 'Risk Analytics', Icon: IconTrend },
      { path: '/risk-drivers', label: 'Risk Drivers', Icon: IconLayers },
    ],
  },
  {
    group: 'Exposure',
    items: [
      { path: '/assets', label: 'Assets', Icon: IconServer },
      { path: '/findings', label: 'Findings', Icon: IconAlert },
      { path: '/dependencies', label: 'Dependencies', Icon: IconNetwork },
      { path: '/controls', label: 'Controls', Icon: IconShield },
    ],
  },
  {
    group: 'Decision Support',
    items: [
      { path: '/ai-decisions', label: 'AI Decisions', Icon: IconSpark },
      { path: '/what-if', label: 'What-If Simulator', Icon: IconTrend },
      { path: '/investments', label: 'Investments', Icon: IconBriefcase },
      { path: '/risk-acceptances', label: 'Risk Acceptances', Icon: IconFileCheck },
    ],
  },
  {
    group: 'Governance',
    items: [
      { path: '/frameworks', label: 'Framework Mapping', Icon: IconFileText },
      { path: '/reports', label: 'Reports', Icon: IconFileText },
      { path: '/settings', label: 'Settings', Icon: IconSettings },
    ],
  },
]

export const MODULE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': {
    title: 'Cyber Risk Command Center',
    subtitle: 'Financial exposure, drivers, and recommended action',
  },
  '/risk-analytics': {
    title: 'Risk Analytics',
    subtitle: 'Expected annual loss, VaR, and loss exceedance',
  },
  '/risk-drivers': {
    title: 'Risk Drivers',
    subtitle: 'Technical issues mapped to financial exposure',
  },
  '/assets': {
    title: 'Business Assets',
    subtitle: 'Inventory, criticality, and allocated expected loss',
  },
  '/findings': {
    title: 'Findings',
    subtitle: 'Exposure themes contributing to expected annual loss',
  },
  '/dependencies': {
    title: 'Dependencies',
    subtitle: 'Asset topology and concentration chokepoints',
  },
  '/controls': {
    title: 'Controls',
    subtitle: 'Effectiveness, coverage, and evidence status',
  },
  '/ai-decisions': {
    title: 'AI Decisions',
    subtitle: 'Recommended investments and projected loss reduction',
  },
  '/what-if': {
    title: 'What-If Simulator',
    subtitle: 'Test control improvements against the live deterministic risk model',
  },
  '/investments': {
    title: 'Investments',
    subtitle: 'Where the next security rupee should go',
  },
  '/risk-acceptances': {
    title: 'Risk Acceptances',
    subtitle: 'Exception register and approval chain',
  },
  '/frameworks': {
    title: 'Framework Mapping',
    subtitle: 'ISO 27001, NIST CSF, RBI CSF, SEBI CSCRF coverage',
  },
  '/reports': {
    title: 'Reports',
    subtitle: 'Board and regulatory quantification packs',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Workspace and integration status',
  },
}

export const CHART_TOOLTIP = {
  background: '#ffffff',
  border: '1px solid #e2dfd6',
  borderRadius: 8,
  color: '#202522',
  fontSize: 12,
  boxShadow: '0 1px 2px rgba(32,37,34,0.06)',
}
