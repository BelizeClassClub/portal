import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { FileText, FolderOpen } from 'lucide-react'
import { MembersPage } from '@/features/admin/MembersPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { RequireAdmin, RequireMember } from '@/features/auth/guards'
import { LoginPage } from '@/features/auth/LoginPage'
import { ProfilePage } from '@/features/auth/ProfilePage'
import { PautaDetailPage } from '@/features/pautas/PautaDetailPage'
import { PautasPage } from '@/features/pautas/PautasPage'
import { AppShell } from '@/shared/components/AppShell'
import { ThemeProvider } from '@/shared/theme/ThemeProvider'
import { ComingSoon } from '@/shared/components/ComingSoon'
import { Toaster } from '@/shared/ui/sonner'
import { TooltipProvider } from '@/shared/ui/tooltip'

// HashRouter: GitHub Pages serves only index.html, so routes live after the #.
export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <HashRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                element={
                  <RequireMember>
                    <AppShell />
                  </RequireMember>
                }
              >
                <Route index element={<Navigate to="/inicio" replace />} />
                <Route path="inicio" element={<DashboardPage />} />
                <Route path="pautas" element={<PautasPage />} />
                <Route path="pautas/:id" element={<PautaDetailPage />} />
                <Route
                  path="atas"
                  element={
                    <ComingSoon
                      title="Atas & Reuniões"
                      description="Em breve você poderá consultar as atas e o calendário de assembleias por aqui."
                      icon={FileText}
                    />
                  }
                />
                <Route
                  path="documentos"
                  element={
                    <ComingSoon
                      title="Documentos"
                      description="Em breve: convenção, regimento interno, balancetes e demais documentos do condomínio."
                      icon={FolderOpen}
                    />
                  }
                />
                <Route path="perfil" element={<ProfilePage />} />
                <Route
                  path="admin/moradores"
                  element={
                    <RequireAdmin>
                      <MembersPage />
                    </RequireAdmin>
                  }
                />
                <Route path="*" element={<Navigate to="/inicio" replace />} />
              </Route>
            </Routes>
          </HashRouter>
          <Toaster position="top-center" richColors />
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
