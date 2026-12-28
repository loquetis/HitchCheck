import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { LoadSheetPage } from './pages/LoadSheetPage'
import { ProfilesPage } from './pages/ProfilesPage'
import { SimulatorPage } from './pages/SimulatorPage'
import { SquatPage } from './pages/SquatPage'
import { StoreProvider, useStore } from './state/store'

type Tab = 'rig' | 'profiles' | 'squat' | 'sheet'

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'rig', label: 'Rig' },
  { id: 'profiles', label: 'Profiles' },
  { id: 'squat', label: 'Squat' },
  { id: 'sheet', label: 'Sheet' },
]

function Shell() {
  const { data, ready, setData } = useStore()
  const [tab, setTab] = useState<Tab>('rig')

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    void StatusBar.setStyle({ style: data.settings.theme === 'dark' ? Style.Dark : Style.Light })
  }, [data.settings.theme])

  if (!ready) {
    return (
      <div className="boot">
        <strong>HitchCheck</strong>
        <span>Loading saved rigs…</span>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <strong>HitchCheck</strong>
          <span>Tow & load physics coach · v1.0.0</span>
        </div>
        <button
          className="btn"
          onClick={() =>
            setData((prev) => ({
              ...prev,
              settings: { ...prev.settings, theme: prev.settings.theme === 'dark' ? 'light' : 'dark' },
            }))
          }
        >
          {data.settings.theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </header>
      <main className="workspace">
        {tab === 'rig' ? <SimulatorPage /> : null}
        {tab === 'profiles' ? <ProfilesPage /> : null}
        {tab === 'squat' ? <SquatPage /> : null}
        {tab === 'sheet' ? <LoadSheetPage /> : null}
      </main>
      <nav className="bottom-nav no-print">
        {TABS.map((item) => (
          <button
            key={item.id}
            className={tab === item.id ? 'active' : ''}
            onClick={() => {
              setTab(item.id)
              window.scrollTo(0, 0)
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
