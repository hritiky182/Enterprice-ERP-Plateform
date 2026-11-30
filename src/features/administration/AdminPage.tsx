import { useState } from 'react'
import { Activity, Database, Plus, RotateCcw, Server, Shield, UserPlus } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type ColumnDef } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ALL_ROLES, ROLE_PERMISSIONS } from '@/services/permissions/rbac'
import { getStorageStats } from '@/services/storage/erpStorage'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  Label,
  Modal,
  Select,
  TabsBar,
} from '@/components/ui/primitives'
import { formatDateTime } from '@/lib/utils'
import type { AuditLogEntry, DemoUser, UserRole } from '@/types/erp'

export function AdminPage() {
  const {
    db,
    can,
    createUser,
    updateUserRoleAndStatus,
    updateOrgConfig,
    simulateBackupNow,
    resetAllDemoData,
  } = useErp()
  const [tab, setTab] = useState('users')
  const [resetConfirm, setResetConfirm] = useState(false)

  const [userModal, setUserModal] = useState(false)
  const [uName, setUName] = useState('')
  const [uEmail, setUEmail] = useState('')
  const [uRole, setURole] = useState<UserRole>('Finance Officer')
  const [uDept, setUDept] = useState(db.config.departments[0])

  const [rtoInput, setRtoInput] = useState(String(db.config.rtoHours))
  const [rpoInput, setRpoInput] = useState(String(db.config.rpoMinutes))
  const [fyInput, setFyInput] = useState(db.config.fiscalYear)
  const [currencyInput, setCurrencyInput] = useState(db.config.currencySymbol)

  const canConfigure = can('administration', 'configure')
  const storage = getStorageStats()

  const userColumns: ColumnDef<DemoUser>[] = [
    {
      key: 'name',
      header: 'User Account',
      sortable: true,
      sortValue: (r) => r.fullName,
      render: (r) => (
        <div>
          <div className="text-xs font-semibold text-slate-900">{r.fullName}</div>
          <div className="text-[11px] text-slate-500 font-mono">{r.username} • {r.email}</div>
        </div>
      ),
    },
    { key: 'dept', header: 'Department', render: (r) => <span className="text-xs">{r.department}</span> },
    {
      key: 'role',
      header: 'Assigned Role',
      render: (r) =>
        canConfigure ? (
          <Select
            value={r.role}
            onChange={(e) => updateUserRoleAndStatus(r.id, e.target.value as UserRole, r.active)}
            className="h-8 text-xs w-44"
          >
            {ALL_ROLES.map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </Select>
        ) : (
          <span className="text-xs font-medium">{r.role}</span>
        ),
    },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} /> },
    {
      key: 'act',
      header: 'Access Control',
      render: (r) =>
        canConfigure && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => updateUserRoleAndStatus(r.id, r.role, !r.active)}
          >
            {r.active ? 'Deactivate' : 'Activate'}
          </Button>
        ),
    },
  ]

  const auditColumns: ColumnDef<AuditLogEntry>[] = [
    { key: 'time', header: 'Timestamp', sortable: true, sortValue: (r) => r.timestamp, render: (r) => <span className="text-xs tabular-nums">{formatDateTime(r.timestamp)}</span> },
    { key: 'usr', header: 'User & Role', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.user}</div><div className="text-[11px] text-slate-500">{r.role}</div></div> },
    { key: 'mod', header: 'Module', render: (r) => <span className="text-xs font-medium">{r.module}</span> },
    { key: 'act', header: 'Action', render: (r) => <span className="text-xs text-slate-800">{r.action}</span> },
    { key: 'ref', header: 'Record Ref', render: (r) => <span className="font-mono text-xs text-[#0f4c81]">{r.recordRef}</span> },
    { key: 'chg', header: 'Value Transition', render: (r) => <span className="text-[11px] text-slate-500">{r.previousValue} → <strong>{r.newValue}</strong></span> },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="System Administration & Controls"
        description="User directory, role-based access matrix, organisation configuration, simulated service health, and persistent audit trail."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Administration' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            {canConfigure && (
              <>
                <Button variant="danger" size="sm" onClick={() => setResetConfirm(true)}>
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
                </Button>
                <Button size="sm" onClick={() => setUserModal(true)}>
                  <UserPlus className="h-3.5 w-3.5" /> Create User
                </Button>
              </>
            )}
          </div>
        }
      />

      <TabsBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'users', label: 'User Management', badge: db.users.length },
          { id: 'roles', label: 'Roles & Permissions Matrix' },
          { id: 'config', label: 'Organisation & Recovery Config' },
          { id: 'health', label: 'Simulated Service Health' },
          { id: 'audit', label: 'Audit Trail (Simulated)', badge: db.auditTrail.length },
        ]}
      />

      {tab === 'users' && (
        <DataTable data={db.users} columns={userColumns} rowKey={(r) => r.id} exportFilename="nexora-users" />
      )}

      {tab === 'roles' && (
        <Card className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-3 text-left">Role</th>
                <th className="p-3 text-left">Accessible Modules &amp; Granted Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ALL_ROLES.map((role) => (
                <tr key={role}>
                  <td className="p-3 font-semibold text-slate-900 whitespace-nowrap align-top">{role}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(ROLE_PERMISSIONS[role]).map(([mod, actions]) => (
                        <span key={mod} className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px]">
                          <strong className="text-[#0f4c81]">{mod}:</strong> {(actions || []).join(', ')}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'config' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Enterprise &amp; Recovery Target Configuration (Demo Values)</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Fiscal Year</Label><Input value={fyInput} onChange={(e) => setFyInput(e.target.value)} /></div>
                <div><Label>Currency Symbol</Label><Input value={currencyInput} onChange={(e) => setCurrencyInput(e.target.value)} /></div>
                <div><Label>Recovery Time Objective (Hours)</Label><Input type="number" value={rtoInput} onChange={(e) => setRtoInput(e.target.value)} /></div>
                <div><Label>Recovery Point Objective (Minutes)</Label><Input type="number" value={rpoInput} onChange={(e) => setRpoInput(e.target.value)} /></div>
              </div>
              {canConfigure && (
                <Button
                  size="sm"
                  onClick={() =>
                    updateOrgConfig({
                      fiscalYear: fyInput,
                      currencySymbol: currencyInput,
                      rtoHours: Number(rtoInput) || 2,
                      rpoMinutes: Number(rpoInput) || 15,
                    })
                  }
                >
                  Save Configuration
                </Button>
              )}
              <p className="text-[11px] text-slate-500">
                Note: RTO ({db.config.rtoHours} hours) and RPO ({db.config.rpoMinutes} minutes) are
                demonstration configuration targets, not proof of production disaster recovery.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Configured Departments &amp; Locations</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <div className="font-semibold text-slate-700 mb-1">Departments ({db.config.departments.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {db.config.departments.map((d) => <span key={d} className="rounded bg-slate-100 px-2 py-0.5">{d}</span>)}
                </div>
              </div>
              <div>
                <div className="font-semibold text-slate-700 mb-1">Locations ({db.config.locations.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {db.config.locations.map((l) => <span key={l} className="rounded bg-slate-100 px-2 py-0.5">{l}</span>)}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'health' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between"><span className="text-xs text-slate-500">Application Status</span><Activity className="h-4 w-4 text-emerald-600" /></div>
            <div className="text-lg font-bold text-emerald-700">Operational (Demo Mode)</div>
            <div className="text-xs text-slate-500">Client-side React + localStorage runtime</div>
          </Card>
          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between"><span className="text-xs text-slate-500">Last Backup Simulation</span><Server className="h-4 w-4 text-[#0f4c81]" /></div>
            <div className="text-sm font-bold text-slate-900">{formatDateTime(db.config.lastBackupAt)}</div>
            {canConfigure && <Button size="sm" variant="outline" onClick={simulateBackupNow}>Simulate Snapshot Now</Button>}
          </Card>
          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between"><span className="text-xs text-slate-500">Local Storage Usage</span><Database className="h-4 w-4 text-[#0f4c81]" /></div>
            <div className="text-lg font-bold text-slate-900 tabular-nums">{storage.kbUsed} KB</div>
            <div className="text-xs text-slate-500">RTO Target: {db.config.rtoHours}h • RPO Target: {db.config.rpoMinutes}m</div>
          </Card>
          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between"><span className="text-xs text-slate-500">Integration Failures</span><Shield className="h-4 w-4 text-amber-600" /></div>
            <div className="text-lg font-bold text-amber-700 tabular-nums">
              {db.integrations.reduce((s, i) => s + i.failedMessages, 0)} queued retries
            </div>
            <div className="text-xs text-slate-500">Manage in Integrations Console</div>
          </Card>
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-3">
          <div className="rounded-md border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
            <strong>Simulated Audit Log:</strong> Persists all demonstration logins, record creations,
            approvals, postings, payment releases, and configuration changes in localStorage.
          </div>
          <DataTable data={db.auditTrail} columns={auditColumns} rowKey={(r) => r.id} exportFilename="nexora-audit-trail" />
        </div>
      )}

      <Modal open={userModal} onOpenChange={setUserModal} title="Create Demo User Account" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createUser({
              username: uName.toLowerCase().replace(/\s+/g, '.'),
              fullName: uName,
              email: uEmail,
              role: uRole,
              department: uDept,
              active: true,
            })
            setUserModal(false)
            setUName('')
            setUEmail('')
          }}
          className="space-y-3"
        >
          <div><Label>Full Name</Label><Input value={uName} onChange={(e) => setUName(e.target.value)} required /></div>
          <div><Label>Email</Label><Input type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="user@nexora-demo.example" required /></div>
          <div><Label>Role</Label><Select value={uRole} onChange={(e) => setURole(e.target.value as UserRole)}>{ALL_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select></div>
          <div><Label>Department</Label><Select value={uDept} onChange={(e) => setUDept(e.target.value)}>{db.config.departments.map((d) => <option key={d} value={d}>{d}</option>)}</Select></div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setUserModal(false)}>Cancel</Button><Button type="submit"><Plus className="h-3.5 w-3.5" /> Create User</Button></div>
        </form>
      </Modal>

      <ConfirmDialog
        open={resetConfirm}
        onOpenChange={setResetConfirm}
        title="Reset All Demonstration Data?"
        message="This will clear all custom records and modifications stored in browser localStorage and restore the initial fictional Nexora Enterprise dataset."
        confirmLabel="Reset Demo Data"
        onConfirm={resetAllDemoData}
      />
    </div>
  )
}
