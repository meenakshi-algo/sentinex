import { NavLink } from 'react-router-dom'
import { NAV_GROUPS } from '../../data/navigation'
import { BrandLockup } from '../brand/BrandMark'
import './Sidebar.css'

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <BrandLockup size={30} onDark />
      </div>

      <nav className="sidebar__nav">
        {NAV_GROUPS.map((group) => (
          <div key={group.group} className="sidebar__group">
            <div className="sidebar__group-label">{group.group}</div>
            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/dashboard'}
                className={({ isActive }) =>
                  `sidebar__link${isActive ? ' sidebar__link--active' : ''}`
                }
              >
                <item.Icon size={15} />
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar__foot">
        Turning cyber risk into business decisions
      </div>
    </aside>
  )
}
