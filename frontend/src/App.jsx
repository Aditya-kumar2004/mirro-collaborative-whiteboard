import { BrowserRouter, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import VerifyOtpPage from './pages/VerifyOtpPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import LegalPage from './pages/LegalPage'
import DashboardPage from './pages/DashboardPage'
import WorkspaceDetailsPage from './pages/WorkspaceDetailsPage'
import BoardsPage from './pages/BoardsPage'
import BoardEditorPage from './pages/BoardEditorPage'
import InviteAcceptPage from './pages/InviteAcceptPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/boards" element={<BoardsPage />} />
        <Route path="/boards/:boardId" element={<BoardEditorPage />} />
        <Route path="/invitations/:token" element={<InviteAcceptPage />} />
        <Route
          path="/workspaces/:workspaceId"
          element={<WorkspaceDetailsPage />}
        />
        <Route
          path="/workspaces/:workspaceId/boards"
          element={<BoardsPage />}
        />
        <Route path="/terms" element={<LegalPage type="terms" />} />
        <Route path="/privacy" element={<LegalPage type="privacy" />} />
        <Route path="/cookies" element={<LegalPage type="cookies" />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
