import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Lock, ShieldCheck, UserCheck } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { BrandLogo } from '@/components/common/BrandLogo'
import { Button, Input, Label, Select } from '@/components/ui/primitives'

export function LoginPage() {
  const { db, loginAsUser } = useErp()
  const navigate = useNavigate()
  const activeUsers = db.users.filter((u) => u.active)
  const [selectedUserId, setSelectedUserId] = useState(activeUsers[0]?.id || 'USR-001')
  const [demoPassword, setDemoPassword] = useState('nexora-demo-2026')

  const selectedUser = activeUsers.find((u) => u.id === selectedUserId) || activeUsers[0]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUser) return
    loginAsUser(selectedUser.id)
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      {/* Left Enterprise Overview */}
      <div className="lg:w-[46%] bg-[#0f172a] text-white p-8 lg:p-14 flex flex-col justify-between">
        <div>
          <BrandLogo dark />
          <div className="mt-12 max-w-md">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Interactive Frontend ERP Demonstration
            </div>
            <h1 className="mt-5 text-3xl font-bold tracking-tight leading-tight">
              Unified enterprise operations, controls, and analytics.
            </h1>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed">
              Explore connected workflows across Finance, Human Resources, Payroll, Performance,
              Procurement, Treasury, Risk &amp; Audit, Asset Lifecycle, and Enterprise Reporting.
            </p>
          </div>
        </div>

        <div className="mt-10 space-y-3 border-t border-slate-800 pt-6 text-xs text-slate-400">
          <div className="flex items-start gap-2.5">
            <Lock className="h-4 w-4 text-teal-400 shrink-0 mt-0.5" />
            <span>
              <strong>Simulated Authentication Notice:</strong> This is a browser-based frontend
              demonstration using localStorage and synthetic sample records. Do not treat demo
              sign-in as production authentication.
            </span>
          </div>
        </div>
      </div>

      {/* Right Demo Role Login */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Sign in to Nexora Enterprise</h2>
          <p className="mt-1 text-xs text-slate-500">
            Select any enterprise role below to test role-based dashboards, segregation of duties,
            and route permissions.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="demo-account">Demo Role / Account</Label>
              <Select
                id="demo-account"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                {activeUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.role} — {u.fullName} ({u.department})
                  </option>
                ))}
              </Select>
            </div>

            {selectedUser && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Username</span>
                  <span className="font-mono font-medium text-slate-800">{selectedUser.username}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Department</span>
                  <span className="font-medium text-slate-800">{selectedUser.department}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Assigned Role</span>
                  <span className="font-semibold text-[#0f4c81]">{selectedUser.role}</span>
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="demo-pass">Demo Passphrase (Simulated)</Label>
              <Input
                id="demo-pass"
                type="password"
                value={demoPassword}
                onChange={(e) => setDemoPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full" size="lg">
              <UserCheck className="h-4 w-4" />
              Enter Platform as {selectedUser?.role}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Quick Role Launchers
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['System Administrator', 'Executive', 'Finance Manager', 'HR Manager', 'Payroll Approver', 'Procurement Manager', 'Treasury Officer', 'Auditor', 'Employee'].map(
                (roleName) => {
                  const u = activeUsers.find((usr) => usr.role === roleName)
                  if (!u) return null
                  return (
                    <button
                      key={roleName}
                      type="button"
                      onClick={() => {
                        loginAsUser(u.id)
                        navigate('/dashboard', { replace: true })
                      }}
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-[#0f4c81] hover:text-[#0f4c81] transition-colors cursor-pointer"
                    >
                      {roleName}
                    </button>
                  )
                }
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
