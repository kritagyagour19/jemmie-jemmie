import { useEffect, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { incomingReferral, officialReferralUrl } from './domain.ts'
import { startAnalytics, recordEvent } from './session.ts'
import { studioApi } from './studio/client.ts'
import { parseStudioSharePath, type StudioScreenProps } from './studio/contract.ts'
import './styles.css'

const components = import.meta.glob<{ default: ComponentType<StudioScreenProps> }>('./studio/ui/StudioScreen.tsx', { eager: true })
const StudioScreen = components['./studio/ui/StudioScreen.tsx']?.default
const page = new URL(location.href)
const legacy = page.pathname.replace(/\/$/, '') === '/lab' || Boolean(incomingReferral(page))

function BrandStudio({ Screen }: { Screen: ComponentType<StudioScreenProps> }) {
  useEffect(() => { startAnalytics() }, [])
  return <Screen
    api={studioApi}
    shareRoute={parseStudioSharePath(page.pathname)}
    referralUrl={officialReferralUrl(import.meta.env.VITE_JAMMIE_REFERRAL_URL)}
    createBrandHref={parseStudioSharePath(page.pathname) ? '/?from=share' : '/'}
    onJammieClick={() => recordEvent('waitlist_clicked')}
  />
}

createRoot(document.getElementById('root')!).render(StudioScreen && !legacy ? <BrandStudio Screen={StudioScreen} /> : <App />)
