import { useMemo, useState } from 'react'
import { Award, CheckCircle2, Plus, Target } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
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
} from '@/components/ui/primitives'
import { formatCurrency } from '@/lib/utils'
import type { Appraisal, PerformanceGoal, TrainingProgram } from '@/types/erp'

export function PerformancePage() {
  const {
    db,
    can,
    createPerformanceCycle,
    createPerformanceGoal,
    updateGoalProgress,
    createAppraisal,
    approveAppraisal,
  } = useErp()
  const sym = db.config.currencySymbol
  const [tab, setTab] = useState('dashboard')

  const [goalModal, setGoalModal] = useState(false)
  const [gEmpId, setGEmpId] = useState(db.employees[0]?.id || '')
  const [gTitle, setGTitle] = useState('')
  const [gMetric, setGMetric] = useState('SLA Adherence %')
  const [gTarget, setGTarget] = useState('95%')
  const [gWeight, setGWeight] = useState('25')

  const [aprModal, setAprModal] = useState(false)
  const [aEmpId, setAEmpId] = useState(db.employees[0]?.id || '')
  const [aScore, setAScore] = useState('4.4')
  const [aTrain, setATrain] = useState('Strategic Operations Leadership')
  const [aIncentive, setAIncentive] = useState(true)
  const [aAmount, setAAmount] = useState('1500')

  const [cycleModal, setCycleModal] = useState(false)
  const [cTitle, setCTitle] = useState('FY2027 Mid-Year Review')

  const canCreate = can('performance', 'create') || can('performance', 'edit')
  const canApprove = can('performance', 'approve')

  const ratingChart = useMemo(() => {
    const counts: Record<string, number> = {
      Outstanding: 0,
      'Exceeds Expectations': 0,
      'Meets Expectations': 0,
      'Needs Improvement': 0,
    }
    db.appraisals.forEach((a) => {
      counts[a.ratingLabel] = (counts[a.ratingLabel] || 0) + 1
    })
    return Object.entries(counts).map(([rating, count]) => ({ rating, count }))
  }, [db.appraisals])

  const deptScorecards = useMemo(() => {
    const map: Record<string, { sum: number; count: number }> = {}
    db.appraisals.forEach((a) => {
      if (!map[a.department]) map[a.department] = { sum: 0, count: 0 }
      map[a.department].sum += a.overallScore
      map[a.department].count += 1
    })
    return Object.entries(map).map(([department, v]) => ({
      department,
      avgScore: Number((v.sum / v.count).toFixed(2)),
      appraisals: v.count,
    }))
  }, [db.appraisals])

  const goalColumns: ColumnDef<PerformanceGoal>[] = [
    { key: 'emp', header: 'Employee', sortable: true, sortValue: (r) => r.employeeName, render: (r) => <span className="text-xs font-semibold text-slate-900">{r.employeeName}</span> },
    { key: 'title', header: 'Goal & KPI', render: (r) => <div><div className="text-xs font-medium">{r.title}</div><div className="text-[11px] text-slate-500">{r.kpiMetric} (Target: {r.targetValue})</div></div> },
    {
      key: 'prog',
      header: 'Progress',
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="h-2 w-20 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-teal-600" style={{ width: `${r.progressPercent}%` }} />
          </div>
          <span className="text-xs tabular-nums">{r.progressPercent}%</span>
        </div>
      ),
    },
    { key: 'st', header: 'Workflow Stage', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Update',
      render: (r) =>
        r.progressPercent < 100 && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => updateGoalProgress(r.id, Math.min(100, r.progressPercent + 20), 'Updated milestone')}
          >
            +20% Progress
          </Button>
        ),
    },
  ]

  const appraisalColumns: ColumnDef<Appraisal>[] = [
    { key: 'emp', header: 'Employee', sortable: true, sortValue: (r) => r.employeeName, render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.employeeName}</div><div className="text-[11px] text-slate-500">{r.department}</div></div> },
    { key: 'score', header: 'Score', align: 'right', sortable: true, sortValue: (r) => r.overallScore, render: (r) => <span className="font-bold text-xs tabular-nums">{r.overallScore} / 5.0</span> },
    { key: 'rating', header: 'Rating Band', render: (r) => <StatusBadge status={r.ratingLabel === 'Outstanding' ? 'Approved' : 'Submitted'} /> },
    { key: 'inc', header: 'Payroll Incentive', align: 'right', render: (r) => <span className="text-xs tabular-nums">{r.incentiveRecommended ? formatCurrency(r.incentiveAmount, sym) : '—'}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      render: (r) =>
        r.status !== 'Approved' && canApprove ? (
          <Button size="sm" variant="success" onClick={() => approveAppraisal(r.id)}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Link
          </Button>
        ) : (
          <span className="text-[11px] text-emerald-700 font-medium">
            {r.incentiveApprovedForPayroll ? 'Linked to Payroll' : 'Finalized'}
          </span>
        ),
    },
  ]

  const trainingColumns: ColumnDef<TrainingProgram>[] = [
    { key: 'emp', header: 'Employee', render: (r) => <span className="text-xs font-semibold text-slate-900">{r.employeeName}</span> },
    { key: 'title', header: 'Recommended Training', render: (r) => <span className="text-xs">{r.title}</span> },
    { key: 'prov', header: 'Provider', render: (r) => <span className="text-xs text-slate-500">{r.provider}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Employee Performance Management"
        description="Performance cycles, individual & department KPIs, balanced scorecards, appraisal workflows, and linked training/incentives."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Performance' }]}
        actions={
          canCreate && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setCycleModal(true)}>
                New Cycle
              </Button>
              <Button variant="outline" size="sm" onClick={() => setGoalModal(true)}>
                <Target className="h-3.5 w-3.5" /> Assign Goal
              </Button>
              <Button size="sm" onClick={() => setAprModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Submit Appraisal
              </Button>
            </div>
          )
        }
      />

      <TabsBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'dashboard', label: 'Scorecards & Analytics' },
          { id: 'goals', label: 'Goals & KPIs', badge: db.performanceGoals.length },
          { id: 'appraisals', label: 'Appraisal Workflows', badge: db.appraisals.length },
          { id: 'training', label: 'Training & Development', badge: db.trainingPrograms.length },
        ]}
      />

      {tab === 'dashboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Appraisal Rating Distribution</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ratingChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="rating" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Employees" fill="#0f4c81" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Department Balanced Scorecard Averages</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {deptScorecards.map((d) => (
                <div key={d.department} className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <div className="font-semibold text-slate-900">{d.department}</div>
                    <div className="text-[11px] text-slate-500">{d.appraisals} appraisals evaluated</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-teal-600" />
                    <span className="text-sm font-bold tabular-nums">{d.avgScore} / 5.0</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'goals' && (
        <DataTable
          data={db.performanceGoals}
          columns={goalColumns}
          rowKey={(r) => r.id}
          exportFilename="nexora-performance-goals"
        />
      )}

      {tab === 'appraisals' && (
        <DataTable
          data={db.appraisals}
          columns={appraisalColumns}
          rowKey={(r) => r.id}
          exportFilename="nexora-appraisals"
        />
      )}

      {tab === 'training' && (
        <DataTable
          data={db.trainingPrograms}
          columns={trainingColumns}
          rowKey={(r) => r.id}
          exportFilename="nexora-training-recommendations"
        />
      )}

      {/* Assign Goal Modal */}
      <Modal open={goalModal} onOpenChange={setGoalModal} title="Assign Performance KPI Goal" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createPerformanceGoal({
              cycleId: db.performanceCycles[0]?.id || 'CYC-2026-H2',
              employeeId: gEmpId,
              title: gTitle,
              kpiMetric: gMetric,
              targetValue: gTarget,
              weight: Number(gWeight) || 25,
            })
            setGoalModal(false)
            setGTitle('')
          }}
          className="space-y-3"
        >
          <div>
            <Label>Employee</Label>
            <Select value={gEmpId} onChange={(e) => setGEmpId(e.target.value)}>
              {db.employees.slice(0, 40).map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.fullName} ({emp.department})</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Goal Objective</Label>
            <Input value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="e.g., Reduce month-end close cycle by 2 days" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>KPI Metric</Label>
              <Input value={gMetric} onChange={(e) => setGMetric(e.target.value)} required />
            </div>
            <div>
              <Label>Target</Label>
              <Input value={gTarget} onChange={(e) => setGTarget(e.target.value)} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setGoalModal(false)}>Cancel</Button>
            <Button type="submit">Assign Goal</Button>
          </div>
        </form>
      </Modal>

      {/* Submit Appraisal Modal */}
      <Modal open={aprModal} onOpenChange={setAprModal} title="Submit Employee Appraisal" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createAppraisal({
              cycleId: db.performanceCycles[0]?.id || 'CYC-2026-H2',
              employeeId: aEmpId,
              overallScore: Number(aScore) || 4.0,
              recommendedTraining: aTrain,
              incentiveRecommended: aIncentive,
              incentiveAmount: Number(aAmount) || 0,
            })
            setAprModal(false)
          }}
          className="space-y-3"
        >
          <div>
            <Label>Employee</Label>
            <Select value={aEmpId} onChange={(e) => setAEmpId(e.target.value)}>
              {db.employees.slice(0, 40).map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.fullName} ({emp.department})</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Overall Rating (1.0 – 5.0)</Label>
            <Input type="number" step="0.1" min="1" max="5" value={aScore} onChange={(e) => setAScore(e.target.value)} required />
          </div>
          <div>
            <Label>Recommended Training Program</Label>
            <Input value={aTrain} onChange={(e) => setATrain(e.target.value)} />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <input type="checkbox" checked={aIncentive} onChange={(e) => setAIncentive(e.target.checked)} id="inc-chk" />
            <Label htmlFor="inc-chk" className="mb-0">Recommend Performance Incentive for Payroll</Label>
          </div>
          {aIncentive && (
            <div>
              <Label>Incentive Amount ({sym})</Label>
              <Input type="number" min="0" value={aAmount} onChange={(e) => setAAmount(e.target.value)} />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAprModal(false)}>Cancel</Button>
            <Button type="submit">Submit Appraisal</Button>
          </div>
        </form>
      </Modal>

      {/* New Cycle Modal */}
      <Modal open={cycleModal} onOpenChange={setCycleModal} title="Create Performance Cycle" maxWidth="max-w-sm">
        <div className="space-y-3">
          <div>
            <Label>Cycle Title</Label>
            <Input value={cTitle} onChange={(e) => setCTitle(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCycleModal(false)}>Cancel</Button>
            <Button
              onClick={() => {
                createPerformanceCycle(cTitle, '2027', '2027-01-01', '2027-06-30')
                setCycleModal(false)
              }}
            >
              Launch Cycle
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
