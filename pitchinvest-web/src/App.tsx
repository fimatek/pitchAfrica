import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AuthProvider } from './context/AuthContext'
import { EntrepreneurDashboardPage } from './pages/EntrepreneurDashboardPage'
import { InvestorDashboardPage } from './pages/InvestorDashboardPage'
import { InvestorFeedPage } from './pages/InvestorFeedPage'
import { LandingPage } from './pages/LandingPage'
import { LivePitchPage } from './pages/LivePitchPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { PaymentEscrowPage } from './pages/PaymentEscrowPage'
import { ProjectDetailPage } from './pages/ProjectDetailPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<LandingPage />} path="/" />
          <Route element={<InvestorFeedPage />} path="/feed" />
          <Route element={<ProjectDetailPage />} path="/projet/:id" />
          <Route element={<LivePitchPage />} path="/live/:id" />
          <Route element={<EntrepreneurDashboardPage />} path="/entreprise" />
          <Route element={<InvestorDashboardPage />} path="/investisseur" />
          <Route element={<PaymentEscrowPage />} path="/paiement/:id" />
          <Route element={<OnboardingPage />} path="/inscription" />
          <Route element={<Navigate to="/" replace />} path="*" />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
