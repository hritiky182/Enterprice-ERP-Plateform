import { useMemo, useState } from 'react'
import { AlertCircle, Calculator, CheckCircle2, GitCompare, Plus, ShieldCheck } from 'lucide-react'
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
  TabsBar,
} from '@/components/ui/primitives'
import { formatCurrency } from '@/lib/utils'
import type { PayrollLine, PayrollRule } from '@/types/erp'

export function PayrollPage() {
  const { db, can, createPayrollRun, advancePayrollRun, updatePayrollRule } = useErp()
  const sym = db.config.currencySymbol
  const [tab, setTab] = useState('runs')
  const [selectedRunId, setSelectedRunId] = useState(db.payrollRuns[0]?.id || '')
  const [newRunModal, setNewRunModal] = useState(false)
  const [periodLabel, setPeriodLabel] = useState('December 2026')
  const [periodStart, setPeriodStart] = useState('2026-12-01')
  const [periodEnd, setPeriodEnd] = useState('2026-12-31')
  const [editingRule, setEditingRule] = useState<PayrollRule | null>(null)
  const [ruleRate, setRuleRate] = useState('')
  const [ruleFixed, setRuleFixed] = useState('')

  const canCreate = can('payroll', 'create')
  const canApprove = can('payroll', 'approve')
  const canConfigure = can('payroll', 'configure') || can('administration', 'configure')

  const activeRun = useMemo(
    () => db.payrollRuns.find((r) => r.id === selectedRunId) || db.payrollRuns[0],
    [db.payrollRuns, selectedRunId]
  )

  // Parallel Run Comparison (Latest vs Previous)
  const parallelComparison = useMemo(() => {
    const curr = db.payrollRuns[0]
    const prev = db.payrollRuns[1]
    if (!curr || !prev) return null
    const grossDiff = curr.totalGross - prev.totalGross
    const dedDiff = curr.totalDeductions - prev.totalDeductions
    const netDiff = curr.totalNet - prev.totalNet
    return { curr, prev, grossDiff, dedDiff, netDiff }
  }, [db.payrollRuns])

  const handleCreateRun = (e: React.FormEvent) => {
    e.preventDefault()
    createPayrollRun(periodLabel, periodStart, periodEnd)
    setNewRunModal(false)
  }

  const lineColumns: ColumnDef<PayrollLine>[] = [
    { key: 'num', header: 'Emp #', sortable: true, sortValue: (r) => r.employeeNumber, render: (r) => <span className="font-mono text-xs">{r.employeeNumber}</span> },
    {
      key: 'name',
      header: 'Employee',
      sortable: true,
      sortValue: (r) => r.employeeName,
      render: (r) => (
        <div>
          <div className="text-xs font-semibold text-slate-900">{r.employeeName}</div>
          <div className="text-[11px] text-slate-500">{r.department}</div>
        </div>
      ),
    },
    { key: 'basic', header: 'Basic', align: 'right', sortable: true, sortValue: (r) => r.basicSalary, render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.basicSalary, sym)}</span> },
    { key: 'allow', header: 'Allow + Ben', align: 'right', render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.allowances + r.benefits + r.performanceBonus, sym)}</span> },
    { key: 'gross', header: 'Gross', align: 'right', sortable: true, sortValue: (r) => r.grossSalary, render: (r) => <span className="text-xs font-semibold tabular-nums">{formatCurrency(r.grossSalary, sym)}</span> },
    { key: 'ded', header: 'Deductions', align: 'right', sortable: true, sortValue: (r) => r.totalDeductions, render: (r) => <span className="text-xs text-rose-700 tabular-nums">-{formatCurrency(r.totalDeductions, sym)}</span> },
    { key: 'net', header: 'Net Salary', align: 'right', sortable: true, sortValue: (r) => r.netSalary, render: (r) => <span className="text-xs font-bold text-emerald-700 tabular-nums">{formatCurrency(r.netSalary, sym)}</span> },
    {
      key: 'exc',
      header: 'Validation',
      render: (r) =>
        r.hasException ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-800">
            <AlertCircle className="h-3 w-3" /> {r.exceptionReason || 'Exception'}
          </span>
        ) : (
          <StatusBadge status="Active" />
        ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payroll Management & Controls"
        description="Configurable statutory deductions, maker-checker approval workflow, parallel run comparison, and GL/Treasury integration."
        breadcrumbs={[{ label: 'HR & Payroll', to: '/hr' }, { label: 'Payroll' }]}
        simulationTag="Simulated Payment Output"
        actions={
          canCreate && (
            <Button size="sm" onClick={() => setNewRunModal(true)}>
              <Plus className="h-3.5 w-3.5" />
              Calculate New Payroll Period
            </Button>
          )
        }
      />

      <TabsBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'runs', label: 'Payroll Runs & Processing', badge: db.payrollRuns.length },
          { id: 'parallel', label: 'Payroll Parallel Run Comparison' },
          { id: 'rules', label: 'Configurable Deduction Rules', badge: db.payrollRules.length },
        ]}
      />

      {tab === 'runs' && activeRun && (
        <div className="space-y-4">
          {/* Payroll Run Selector & Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle>Payroll Periods</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {db.payrollRuns.map((run) => (
                  <button
                    key={run.id}
                    type="button"
                    onClick={() => setSelectedRunId(run.id)}
                    className={`w-full text-left rounded-md border p-3 transition-colors cursor-pointer ${
                      activeRun.id === run.id
                        ? 'border-[#0f4c81] bg-blue-50/40'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-900">{run.periodLabel}</span>
                      <StatusBadge status={run.status} />
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      Net: {formatCurrency(run.totalNet, sym)} • {run.employeeCount} staff
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>{activeRun.periodLabel} — Control Summary</CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Prepared by {activeRun.preparedBy}
                    {activeRun.approvedBy ? ` • Approved by ${activeRun.approvedBy}` : ''}
                  </p>
                </div>
                <StatusBadge status={activeRun.status} />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-md bg-slate-50 p-3 border border-slate-200">
                    <div className="text-[11px] text-slate-500">Total Gross</div>
                    <div className="text-sm font-bold text-slate-900 tabular-nums">{formatCurrency(activeRun.totalGross, sym)}</div>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3 border border-slate-200">
                    <div className="text-[11px] text-slate-500">Total Deductions</div>
                    <div className="text-sm font-bold text-rose-700 tabular-nums">{formatCurrency(activeRun.totalDeductions, sym)}</div>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3 border border-slate-200">
                    <div className="text-[11px] text-slate-500">Total Net Pay</div>
                    <div className="text-sm font-bold text-emerald-700 tabular-nums">{formatCurrency(activeRun.totalNet, sym)}</div>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3 border border-slate-200">
                    <div className="text-[11px] text-slate-500">Exceptions</div>
                    <div className="text-sm font-bold text-amber-700 tabular-nums">{activeRun.exceptionsCount}</div>
                  </div>
                </div>

                {/* Segregation of Duties & Workflow Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <ShieldCheck className="h-4 w-4 text-[#0f4c81]" />
                    <span>
                      Maker-Checker Rule: Preparer (<strong>{activeRun.preparedBy}</strong>) cannot
                      self-approve release.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeRun.status === 'Calculation' && canCreate && (
                      <Button size="sm" variant="outline" onClick={() => advancePayrollRun(activeRun.id, 'Validation')}>
                        Run Validation
                      </Button>
                    )}
                    {activeRun.status === 'Validation' && canCreate && (
                      <Button size="sm" onClick={() => advancePayrollRun(activeRun.id, 'Approval')}>
                        Submit for Approval
                      </Button>
                    )}
                    {activeRun.status === 'Approval' && canApprove && (
                      <Button size="sm" variant="success" onClick={() => advancePayrollRun(activeRun.id, 'Payment Preparation')}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve Payroll
                      </Button>
                    )}
                    {activeRun.status === 'Payment Preparation' && (canApprove || can('treasury', 'approve')) && (
                      <Button size="sm" onClick={() => advancePayrollRun(activeRun.id, 'Completed')}>
                        Release &amp; Post to GL
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <DataTable
            data={activeRun.lines}
            columns={lineColumns}
            rowKey={(r) => r.employeeId}
            searchPlaceholder="Search employee in payroll run..."
            exportFilename={`nexora-payroll-${activeRun.id}`}
          />
        </div>
      )}

      {tab === 'parallel' && parallelComparison && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-[#0f4c81]" />
              Payroll Parallel Run Variance Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-slate-600">
              Comparing <strong>{parallelComparison.prev.periodLabel}</strong> (Baseline) vs{' '}
              <strong>{parallelComparison.curr.periodLabel}</strong> (Current Period) across gross
              earnings, statutory deductions, net disbursements, and GL totals.
            </p>
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="p-3 text-left">Metric</th>
                    <th className="p-3 text-right">{parallelComparison.prev.periodLabel}</th>
                    <th className="p-3 text-right">{parallelComparison.curr.periodLabel}</th>
                    <th className="p-3 text-right">Variance</th>
                    <th className="p-3 text-left">Control Assessment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-3 font-medium">Headcount Processed</td>
                    <td className="p-3 text-right tabular-nums">{parallelComparison.prev.employeeCount}</td>
                    <td className="p-3 text-right tabular-nums">{parallelComparison.curr.employeeCount}</td>
                    <td className="p-3 text-right tabular-nums">
                      {parallelComparison.curr.employeeCount - parallelComparison.prev.employeeCount}
                    </td>
                    <td className="p-3"><StatusBadge status="Active" /></td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium">Gross Payroll</td>
                    <td className="p-3 text-right tabular-nums">{formatCurrency(parallelComparison.prev.totalGross, sym)}</td>
                    <td className="p-3 text-right tabular-nums">{formatCurrency(parallelComparison.curr.totalGross, sym)}</td>
                    <td className="p-3 text-right tabular-nums font-medium">{formatCurrency(parallelComparison.grossDiff, sym)}</td>
                    <td className="p-3">
                      <StatusBadge status={Math.abs(parallelComparison.grossDiff) > 50000 ? 'Due Soon' : 'Matched'} />
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium">Total Deductions</td>
                    <td className="p-3 text-right tabular-nums">{formatCurrency(parallelComparison.prev.totalDeductions, sym)}</td>
                    <td className="p-3 text-right tabular-nums">{formatCurrency(parallelComparison.curr.totalDeductions, sym)}</td>
                    <td className="p-3 text-right tabular-nums font-medium">{formatCurrency(parallelComparison.dedDiff, sym)}</td>
                    <td className="p-3"><StatusBadge status="Matched" /></td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold">Net Disbursement &amp; GL Total</td>
                    <td className="p-3 text-right tabular-nums">{formatCurrency(parallelComparison.prev.totalNet, sym)}</td>
                    <td className="p-3 text-right tabular-nums">{formatCurrency(parallelComparison.curr.totalNet, sym)}</td>
                    <td className="p-3 text-right tabular-nums font-semibold">{formatCurrency(parallelComparison.netDiff, sym)}</td>
                    <td className="p-3">
                      <StatusBadge status={parallelComparison.curr.exceptionsCount > 0 ? 'Exception' : 'Reconciled'} />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'rules' && (
        <DataTable
          data={db.payrollRules}
          rowKey={(r) => r.id}
          columns={[
            { key: 'code', header: 'Rule Code', render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
            { key: 'name', header: 'Rule Name', render: (r) => <span className="text-xs font-medium text-slate-900">{r.name}</span> },
            { key: 'type', header: 'Type', render: (r) => <StatusBadge status={r.type === 'Statutory Deduction' ? 'Submitted' : 'Active'} /> },
            { key: 'rate', header: 'Rate %', align: 'right', render: (r) => <span className="text-xs tabular-nums">{r.ratePercent}%</span> },
            { key: 'fixed', header: 'Fixed Amount', align: 'right', render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.fixedAmount, sym)}</span> },
            { key: 'desc', header: 'Description', render: (r) => <span className="text-xs text-slate-500">{r.description}</span> },
            {
              key: 'act',
              header: 'Configure',
              render: (r) =>
                canConfigure && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingRule(r)
                      setRuleRate(String(r.ratePercent))
                      setRuleFixed(String(r.fixedAmount))
                    }}
                  >
                    Edit Rule
                  </Button>
                ),
            },
          ]}
        />
      )}

      {/* New Payroll Run Modal */}
      <Modal
        open={newRunModal}
        onOpenChange={setNewRunModal}
        title="Calculate New Payroll Period"
        description="Computes Gross = Basic + Allowances + Benefits + Approved Incentives, and Net = Gross - Configurable Deductions."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateRun} className="space-y-3">
          <div>
            <Label>Period Label</Label>
            <Input value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Period Start</Label>
              <Input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} required />
            </div>
            <div>
              <Label>Period End</Label>
              <Input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setNewRunModal(false)}>Cancel</Button>
            <Button type="submit">
              <Calculator className="h-3.5 w-3.5" /> Calculate Payroll
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Rule Modal */}
      <Modal
        open={Boolean(editingRule)}
        onOpenChange={(v) => !v && setEditingRule(null)}
        title={editingRule ? `Configure ${editingRule.name}` : ''}
        maxWidth="max-w-sm"
      >
        {editingRule && (
          <div className="space-y-3">
            <div>
              <Label>Percentage Rate (%)</Label>
              <Input type="number" step="0.1" min="0" max="50" value={ruleRate} onChange={(e) => setRuleRate(e.target.value)} />
            </div>
            <div>
              <Label>Fixed Deduction ({sym})</Label>
              <Input type="number" min="0" value={ruleFixed} onChange={(e) => setRuleFixed(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditingRule(null)}>Cancel</Button>
              <Button
                onClick={() => {
                  updatePayrollRule(editingRule.id, Number(ruleRate) || 0, Number(ruleFixed) || 0, true)
                  setEditingRule(null)
                }}
              >
                Save Rule
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
