import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { AppShell } from '@/app/layouts/AppShell'
import { LoginPage } from '@/features/auth/LoginPage'
import { ExecutiveDashboardPage } from '@/features/dashboard/ExecutiveDashboardPage'
import { FinancePage } from '@/features/finance/FinancePage'
import { HrPage } from '@/features/hr/HrPage'
import { EssPortalPage } from '@/features/hr/EssPortalPage'
import { PayrollPage } from '@/features/payroll/PayrollPage'
import { PerformancePage } from '@/features/performance/PerformancePage'
import { ProcurementPage } from '@/features/procurement/ProcurementPage'
import { TreasuryPage } from '@/features/treasury/TreasuryPage'
import { RiskAuditPage } from '@/features/risk-audit/RiskAuditPage'
import { WorkflowPage } from '@/features/workflow/WorkflowPage'
import { DocumentsPage } from '@/features/documents/DocumentsPage'
import { AssetsPage } from '@/features/assets/AssetsPage'
import { LogisticsPage } from '@/features/logistics/LogisticsPage'
import { ReportsPage } from '@/features/reports/ReportsPage'
import { IntegrationsPage } from '@/features/integrations/IntegrationsPage'
import { AdminPage } from '@/features/administration/AdminPage'
import type { ModuleKey } from '@/types/erp'
import { Card } from '@/components/ui/primitives'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { currentUser } = useErp()
  if (!currentUser) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RequireModule({
  module,
  altModule,
  children,
}: {
  module: ModuleKey
  altModule?: ModuleKey
  children: React.ReactNode
}) {
  const { can, currentUser } = useErp()
  const allowed = can(module, 'view') || (altModule ? can(altModule, 'view') : false)
  if (!allowed) {
    return (
      <Card className="p-8 text-center max-w-lg mx-auto mt-12">
        <ShieldAlert className="h-8 w-8 text-rose-600 mx-auto mb-2" />
        <h2 className="text-base font-semibold text-slate-900">Access Restricted by Role Policy</h2>
        <p className="mt-1 text-xs text-slate-600">
          Your active demonstration role (<strong>{currentUser?.role}</strong>) does not include view
          permissions for the <strong>{module}</strong> module. Use the top-right role switcher to test
          another role.
        </p>
      </Card>
    )
  }
  return <>{children}</>
}

export function AppRouter() {
  const { currentUser } = useErp()

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={currentUser ? <Navigate to="/dashboard" replace /> : <LoginPage />}
        />
        <Route
          path="/"
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<RequireModule module="dashboard"><ExecutiveDashboardPage /></RequireModule>} />
          <Route path="finance" element={<RequireModule module="finance"><FinancePage /></RequireModule>} />
          <Route path="hr" element={<RequireModule module="hr"><HrPage /></RequireModule>} />
          <Route path="ess" element={<RequireModule module="hr"><EssPortalPage /></RequireModule>} />
          <Route path="payroll" element={<RequireModule module="payroll"><PayrollPage /></RequireModule>} />
          <Route path="performance" element={<RequireModule module="performance"><PerformancePage /></RequireModule>} />
          <Route path="procurement" element={<RequireModule module="procurement"><ProcurementPage /></RequireModule>} />
          <Route path="treasury" element={<RequireModule module="treasury"><TreasuryPage /></RequireModule>} />
          <Route path="risk-audit" element={<RequireModule module="risk" altModule="audit"><RiskAuditPage /></RequireModule>} />
          <Route path="workflow" element={<RequireModule module="workflow"><WorkflowPage /></RequireModule>} />
          <Route path="documents" element={<RequireModule module="documents"><DocumentsPage /></RequireModule>} />
          <Route path="assets" element={<RequireModule module="assets"><AssetsPage /></RequireModule>} />
          <Route path="logistics" element={<RequireModule module="logistics"><LogisticsPage /></RequireModule>} />
          <Route path="reports" element={<RequireModule module="reports"><ReportsPage /></RequireModule>} />
          <Route path="integrations" element={<RequireModule module="integrations"><IntegrationsPage /></RequireModule>} />
          <Route path="admin" element={<RequireModule module="administration"><AdminPage /></RequireModule>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
