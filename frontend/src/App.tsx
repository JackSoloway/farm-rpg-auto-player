import { useState } from 'react'
import LoginPage from './pages/LoginPage.tsx'
import CropsPage from './pages/CropsPage.tsx'
import RegisterPage from './pages/RegisterPage.tsx'
import { loadSession } from './session.ts'

type Screen = 'login' | 'register' | 'gameAuth' | 'crops'

export default function App() {
  const [screen, setScreen] = useState<Screen>('login')

  if (screen === 'register') {
    return <RegisterPage onLogin={() => setScreen('login')} />
  }

  const session = screen === 'gameAuth' || screen === 'crops' ? loadSession() : null
  if (session && screen === 'crops') {
    return <CropsPage token={session.token} onBack={() => setScreen('login')} />
  }
  if (session) {
    return <LoginPage key="gameAuth" gameToken={session.token} onBack={() => setScreen('login')} />
  }

  return (
    <LoginPage
      key="login"
      onRegister={() => setScreen('register')}
      onGameAuth={() => setScreen('gameAuth')}
      onCrops={() => setScreen('crops')}
    />
  )
}
