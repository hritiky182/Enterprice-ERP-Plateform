import { useMemo, useState } from 'react'
import { Plus, ShieldAlert } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type ColumnDef } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Modal,
  Select,
  TabsBar,
  Textarea,
} from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'
import type { AuditFinding, ComplianceObligation, IncidentRecord, RiskItem } from '@/types/erp'

export function RiskAuditPage() {
  const {
    db,
    can,
    createRiskItem,
    updateRiskStatus,
    createAuditFinding,
    advanceAuditFinding,
    createIncident,
    updateIncidentStatus,
  } = useErp()
  const [tab, setTab] = useState('dashboard')

  // Risk Modal
  const [riskModal, setRiskModal] = useState(false)
  const [rkTitle, setRkTitle] = useState('')
  const [rkCat, setRkCat] = useState<RiskItem['category']>('Operational')
  const [rkDept, setRkDept] = useState(db.config.departments[0])
  const [rkLike, setRkLike] = useState('3')
  const [rkImp, setRkImp] = useState('4')
  const [rkMit, setRkMit] = useState('')

  // Finding Modal
  const [findingModal, setFindingModal] = useState(false)
  const [fTitle, setFTitle] = useState('')
  const [fSev, setFSev] = useState<AuditFinding['severity']>('High')
  const [fDept, setFDept] = useState(db.config.departments[0])
  const [fOwner, setFOwner] = useState(db.users[2]?.fullName || 'Elena Mercer')
  const [fAction, setFAction] = useState('')

  // Incident Modal
  const [incModal, setIncModal] = useState(false)
  const [iTitle, setITitle] = useState('')
  const [iCat, setICat] = useState<IncidentRecord['category']>('Operational')
  const [iPrio, setIPrio] = useState<IncidentRecord['priority']>('High')

  const canCreateRisk = can('risk', 'create')
  const canCreateAudit = can('audit', 'create')
  const canApproveAudit = can('audit', 'approve')

  // 5x5 Heatmap matrix count
  const heatmapGrid = useMemo(() => {
    const grid: number[][] = Array.from({ length: 5 }, () => Array(5).fill(0))
    db.risks.forEach((r) => {
      const row = 5 - r.likelihood
      const col = r.impact - 1
      if (grid[row] && grid[row][col] !== undefined) grid[row][col] += 1
    })
    return grid
  }, [db.risks])

  const highRisks = db.risks.filter((r) => r.score >= 15).length
  const openFindings = db.auditFindings.filter((f) => f.status !== 'Closed').length

  const riskColumns: ColumnDef<RiskItem>[] = [
    { key: 'code', header: 'Risk Code', render: (r) => <span className="font-mono text-xs font-semibold">{r.riskCode}</span> },
    { key: 'title', header: 'Risk & Department', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.title}</div><div className="text-[11px] text-slate-500">{r.category} • Owner: {r.owner}</div></div> },
    { key: 'score', header: 'Score (L×I)', align: 'right', sortable: true, sortValue: (r) => r.score, render: (r) => <span className={`text-xs font-bold tabular-nums ${r.score >= 15 ? 'text-rose-600' : 'text-slate-800'}`}>{r.score} ({r.likelihood}×{r.impact})</span> },
    { key: 'due', header: 'Due Date', render: (r) => <span className="text-xs">{formatDate(r.dueDate)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      render: (r) =>
        canCreateRisk && r.status !== 'Closed' ? (
          <Button size="sm" variant="outline" onClick={() => updateRiskStatus(r.id, 'Monitoring')}>
            Monitor
          </Button>
        ) : null,
    },
  ]

  const findingColumns: ColumnDef<AuditFinding>[] = [
    { key: 'num', header: 'Finding #', render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.findingNumber}</span> },
    { key: 'title', header: 'Finding & Owner', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.title}</div><div className="text-[11px] text-slate-500">{r.department} • Owner: {r.owner}</div></div> },
    { key: 'sev', header: 'Severity', render: (r) => <StatusBadge status={r.severity} /> },
    { key: 'due', header: 'Due Date', render: (r) => <span className="text-xs">{formatDate(r.dueDate)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Workflow',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {r.status === 'Assigned' && (
            <Button size="sm" variant="outline" onClick={() => advanceAuditFinding(r.id, 'Action in Progress')}>
              Start Action
            </Button>
          )}
          {r.status === 'Action in Progress' && (
            <Button size="sm" onClick={() => advanceAuditFinding(r.id, 'Submitted for Review', 'Corrective evidence attached')}>
              Submit Evidence
            </Button>
          )}
          {r.status === 'Submitted for Review' && canApproveAudit && (
            <>
              <Button size="sm" variant="success" onClick={() => advanceAuditFinding(r.id, 'Closed')}>Close</Button>
              <Button size="sm" variant="outline" onClick={() => advanceAuditFinding(r.id, 'Action in Progress')}>Return</Button>
            </>
          )}
        </div>
      ),
    },
  ]

  const complianceColumns: ColumnDef<ComplianceObligation>[] = [
    { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
    { key: 'title', header: 'Obligation', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.title}</div><div className="text-[11px] text-slate-500">{r.category} • {r.owner}</div></div> },
    { key: 'due', header: 'Due Date', render: (r) => <span className="text-xs">{formatDate(r.dueDate)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]

  const incidentColumns: ColumnDef<IncidentRecord>[] = [
    { key: 'num', header: 'Incident #', render: (r) => <span className="font-mono text-xs font-semibold">{r.incidentNumber}</span> },
    { key: 'title', header: 'Summary', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.title}</div><div className="text-[11px] text-slate-500">{r.category} • {r.owner}</div></div> },
    { key: 'prio', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      render: (r) =>
        r.status !== 'Resolved' && r.status !== 'Closed' ? (
          <Button size="sm" variant="outline" onClick={() => updateIncidentStatus(r.id, 'Resolved', 'Mitigated and closed')}>
            Resolve
          </Button>
        ) : null,
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Risk, Compliance & Internal Audit"
        description="Enterprise risk register with 5×5 heatmap, regulatory compliance tracking, audit engagements & findings remediation, and incident management."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Risk & Audit' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            {canCreateRisk && (
              <Button variant="outline" size="sm" onClick={() => setRiskModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Log Risk
              </Button>
            )}
            {canCreateAudit && (
              <Button size="sm" onClick={() => setFindingModal(true)}>
                <ShieldAlert className="h-3.5 w-3.5" /> Issue Audit Finding
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setIncModal(true)}>
              Report Incident
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4"><div className="text-xs text-slate-500">Total Risks</div><div className="mt-1 text-lg font-bold tabular-nums">{db.risks.length}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">High / Critical Risks</div><div className="mt-1 text-lg font-bold text-rose-600 tabular-nums">{highRisks}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Open Audit Findings</div><div className="mt-1 text-lg font-bold text-amber-700 tabular-nums">{openFindings}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Active Incidents</div><div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">{db.incidents.filter((i) => i.status !== 'Resolved' && i.status !== 'Closed').length}</div></Card>
      </div>

      <TabsBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'dashboard', label: 'Risk Heatmap & Overview' },
          { id: 'risks', label: 'Risk Register', badge: db.risks.length },
          { id: 'audit', label: 'Audit Findings', badge: openFindings },
          { id: 'compliance', label: 'Compliance Obligations', badge: db.complianceObligations.length },
          { id: 'incidents', label: 'Incidents', badge: db.incidents.length },
        ]}
      />

      {tab === 'dashboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>5×5 Configurable Enterprise Risk Matrix (Likelihood vs Impact)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-6 gap-1.5 text-center text-xs">
                <div />
                {[1, 2, 3, 4, 5].map((imp) => (
                  <div key={imp} className="font-semibold text-slate-500 py-1">Imp {imp}</div>
                ))}
                {heatmapGrid.map((row, rIdx) => {
                  const likelihood = 5 - rIdx
                  return (
                    <>
                      <div key={`lbl-${likelihood}`} className="flex items-center justify-end pr-2 font-semibold text-slate-500">
                        Lik {likelihood}
                      </div>
                      {row.map((count, cIdx) => {
                        const score = likelihood * (cIdx + 1)
                        const bg =
                          score >= 15
                            ? 'bg-rose-100 text-rose-800 border-rose-200'
                            : score >= 8
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        return (
                          <div
                            key={`${rIdx}-${cIdx}`}
                            className={`rounded border p-3 font-bold tabular-nums ${bg}`}
                            title={`Score ${score}: ${count} risk(s)`}
                          >
                            {count}
                          </div>
                        )
                      })}
                    </>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Audit Engagements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {db.auditEngagements.map((eng) => (
                <div key={eng.id} className="rounded-md border border-slate-200 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[#0f4c81]">{eng.code}</span>
                    <StatusBadge status={eng.status} />
                  </div>
                  <div className="mt-1 font-semibold text-slate-900">{eng.title}</div>
                  <div className="mt-0.5 text-slate-500">{eng.scope} • Lead: {eng.leadAuditor}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'risks' && <DataTable data={db.risks} columns={riskColumns} rowKey={(r) => r.id} exportFilename="nexora-risk-register" />}
      {tab === 'audit' && <DataTable data={db.auditFindings} columns={findingColumns} rowKey={(r) => r.id} exportFilename="nexora-audit-findings" />}
      {tab === 'compliance' && <DataTable data={db.complianceObligations} columns={complianceColumns} rowKey={(r) => r.id} exportFilename="nexora-compliance-status" />}
      {tab === 'incidents' && <DataTable data={db.incidents} columns={incidentColumns} rowKey={(r) => r.id} exportFilename="nexora-incidents" />}

      {/* Log Risk Modal */}
      <Modal open={riskModal} onOpenChange={setRiskModal} title="Register Enterprise Risk" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createRiskItem({
              title: rkTitle,
              category: rkCat,
              description: rkTitle,
              likelihood: Number(rkLike) as 1 | 2 | 3 | 4 | 5,
              impact: Number(rkImp) as 1 | 2 | 3 | 4 | 5,
              owner: 'Maya Prescott',
              department: rkDept,
              mitigationPlan: rkMit,
              dueDate: '2026-12-30',
              status: 'Open',
            })
            setRiskModal(false)
            setRkTitle('')
          }}
          className="space-y-3"
        >
          <div><Label>Risk Title</Label><Input value={rkTitle} onChange={(e) => setRkTitle(e.target.value)} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={rkCat} onChange={(e) => setRkCat(e.target.value as RiskItem['category'])}>
                {['Operational', 'Financial', 'Compliance', 'Strategic', 'Cyber', 'Supply Chain'].map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div>
              <Label>Department</Label>
              <Select value={rkDept} onChange={(e) => setRkDept(e.target.value)}>
                {db.config.departments.map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </div>
            <div><Label>Likelihood (1-5)</Label><Input type="number" min="1" max="5" value={rkLike} onChange={(e) => setRkLike(e.target.value)} /></div>
            <div><Label>Impact (1-5)</Label><Input type="number" min="1" max="5" value={rkImp} onChange={(e) => setRkImp(e.target.value)} /></div>
          </div>
          <div><Label>Mitigation Action</Label><Textarea value={rkMit} onChange={(e) => setRkMit(e.target.value)} required /></div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setRiskModal(false)}>Cancel</Button><Button type="submit">Save Risk</Button></div>
        </form>
      </Modal>

      {/* Audit Finding Modal */}
      <Modal open={findingModal} onOpenChange={setFindingModal} title="Issue Audit Finding" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createAuditFinding({
              engagementId: db.auditEngagements[0].id,
              title: fTitle,
              severity: fSev,
              department: fDept,
              owner: fOwner,
              description: fTitle,
              correctiveAction: fAction,
              dueDate: '2026-12-22',
            })
            setFindingModal(false)
            setFTitle('')
          }}
          className="space-y-3"
        >
          <div><Label>Finding Title</Label><Input value={fTitle} onChange={(e) => setFTitle(e.target.value)} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Severity</Label>
              <Select value={fSev} onChange={(e) => setFSev(e.target.value as AuditFinding['severity'])}>
                {['Critical', 'High', 'Medium', 'Low'].map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <Label>Department</Label>
              <Select value={fDept} onChange={(e) => setFDept(e.target.value)}>
                {db.config.departments.map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </div>
          </div>
          <div>
            <Label>Action Owner</Label>
            <Select value={fOwner} onChange={(e) => setFOwner(e.target.value)}>
              {db.users.map((u) => <option key={u.id} value={u.fullName}>{u.fullName} ({u.role})</option>)}
            </Select>
          </div>
          <div><Label>Required Corrective Action</Label><Textarea value={fAction} onChange={(e) => setFAction(e.target.value)} required /></div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setFindingModal(false)}>Cancel</Button><Button type="submit">Issue Finding</Button></div>
        </form>
      </Modal>

      {/* Incident Modal */}
      <Modal open={incModal} onOpenChange={setIncModal} title="Report Operational Incident" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createIncident({
              title: iTitle,
              category: iCat,
              priority: iPrio,
              department: db.config.departments[0],
              owner: 'Maya Prescott',
              reportedDate: '2026-11-30',
            })
            setIncModal(false)
            setITitle('')
          }}
          className="space-y-3"
        >
          <div><Label>Incident Summary</Label><Input value={iTitle} onChange={(e) => setITitle(e.target.value)} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={iCat} onChange={(e) => setICat(e.target.value as IncidentRecord['category'])}>
                {['Operational', 'Security', 'Safety', 'Financial', 'Vendor'].map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={iPrio} onChange={(e) => setIPrio(e.target.value as IncidentRecord['priority'])}>
                {['Critical', 'High', 'Medium', 'Low'].map((p) => <option key={p} value={p}>{p}</option>)}
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setIncModal(false)}>Cancel</Button><Button type="submit">Log Incident</Button></div>
        </form>
      </Modal>
    </div>
  )
}
