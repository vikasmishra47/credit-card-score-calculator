import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import Calculate from './pages/Calculate'
import Console from './pages/Console'
import Dashboard from './pages/Dashboard'
import Status from './pages/Status'
import Users from './pages/Users'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<AppShell />}>
                <Route index element={<Dashboard />} />
                <Route path="calculate" element={<Calculate />} />
                <Route path="users" element={<Users />} />
                <Route path="status" element={<Status />} />
                <Route path="console" element={<Console />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
