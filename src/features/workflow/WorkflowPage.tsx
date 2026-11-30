import { useState } from 'react'
import { CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type ColumnDef } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import {
  Button,
  Card,
  Label,
  Modal,
  Select,
  TabsBar,
  Textarea,
} from '@/components/ui/primitives'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { WorkflowTask } from '@/types/erp'

export function WorkflowPage() {
  const { db, can, actOnWorkflowTask } = useErp()
  const sym = db.config.currencySymbol
  const [tab, setTab] = useState('pending')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedTask, setSelectedTask] = useState<WorkflowTask | null>(null)
  const [comment, setComment] = useState('')

  const canApprove = can('workflow', 'approve')
  const pendingTasks = db.workflowTasks.filter((t) => t.status === 'Pending')
  const overdueTasks = pendingTasks.filter((t) => t.isOverdue)

  const filteredTasks = db.workflowTasks.filter((t) => {
    if (tab === 'pending') return t.status === 'Pending'
    if (statusFilter !== 'ALL') return t.status === statusFilter
    return true
  })

  const columns: ColumnDef<WorkflowTask>[] = [
    { key: 'ref', header: 'Record Ref', sortable: true, sortValue: (r) => r.recordRef, render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.recordRef}</span> },
    {
      key: 'title',
      header: 'Workflow Task',
      sortable: true,
      sortValue: (r) => r.title,
      render: (r) => (
        <div>
          <div className="text-xs font-semibold text-slate-900">{r.title}</div>
          <div className="text-[11px] text-slate-500">
            {r.module} • Requested by {r.requestedBy} • Assigned: {r.assignedRole}
          </div>
        </div>
      ),
    },
    {
      key: 'amt',
      header: 'Value',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.amount || 0,
      render: (r) => <span className="text-xs font-medium tabular-nums">{r.amount ? formatCurrency(r.amount, sym) : '—'}</span>,
    },
    {
      key: 'due',
      header: 'SLA / Due',
      render: (r) => (
        <div className="text-xs">
          <span>{formatDate(r.dueDate)}</span>
          {r.isOverdue && r.status === 'Pending' && (
            <div className="text-[10px] font-semibold text-rose-600">SLA Breached</div>
          )}
        </div>
      ),
    },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.isOverdue && r.status === 'Pending' ? 'Overdue' : r.status} /> },
  ]

  const workflowDefinitions = [
    { name: 'Journal Entry Approval', stages: 'Draft → Submitted → Under Review → Approved → Posted', sla: '48 Hours', escalation: 'Finance Manager → Executive' },
    { name: 'Purchase-to-Payment Gate', stages: 'Requisition → PO Approval → Goods Receipt → Invoice Validation → Payment Release', sla: '72 Hours', escalation: 'Procurement Manager → Finance Manager' },
    { name: 'Payroll Release Control', stages: 'Draft → Calculation → Validation → Approval → Payment Preparation → Completed', sla: '24 Hours', escalation: 'HR Manager → Payroll Approver' },
    { name: 'Audit Finding Remediation', stages: 'Open → Assigned → Action in Progress → Submitted for Review → Closed', sla: '14 Days', escalation: 'Owner → Lead Auditor' },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Workflow & Process Automation"
        description="Centralised My Tasks approval inbox, SLA escalation tracking, and cross-module workflow orchestration."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'My Tasks & Workflows' }]}
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4"><div className="text-xs text-slate-500">Pending My Review</div><div className="mt-1 text-lg font-bold text-[#0f4c81] tabular-nums">{pendingTasks.length}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Overdue SLA Tasks</div><div className="mt-1 text-lg font-bold text-rose-600 tabular-nums">{overdueTasks.length}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Approved Tasks</div><div className="mt-1 text-lg font-bold text-emerald-700 tabular-nums">{db.workflowTasks.filter((t) => t.status === 'Approved').length}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Returned / Rejected</div><div className="mt-1 text-lg font-bold text-slate-700 tabular-nums">{db.workflowTasks.filter((t) => t.status === 'Returned' || t.status === 'Rejected').length}</div></Card>
      </div>

      <TabsBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'pending', label: 'My Tasks (Pending)', badge: pendingTasks.length },
          { id: 'all', label: 'All Workflow History', badge: db.workflowTasks.length },
          { id: 'definitions', label: 'Workflow Definitions & SLAs' },
        ]}
      />

      {tab !== 'definitions' ? (
        <DataTable
          data={filteredTasks}
          columns={columns}
          rowKey={(r) => r.id}
          exportFilename="nexora-workflow-tasks"
          onRowClick={(t) => {
            setSelectedTask(t)
            setComment('')
          }}
          toolbarExtra={
            tab === 'all' && (
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 w-36 text-xs">
                <option value="ALL">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Returned">Returned</option>
                <option value="Rejected">Rejected</option>
              </Select>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {workflowDefinitions.map((wf) => (
            <Card key={wf.name} className="p-5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">{wf.name}</span>
                <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  <Clock className="h-3 w-3" /> SLA: {wf.sla}
                </span>
              </div>
              <div className="text-slate-600"><strong>Stages:</strong> {wf.stages}</div>
              <div className="text-slate-500"><strong>Escalation Path:</strong> {wf.escalation}</div>
            </Card>
          ))}
        </div>
      )}

      {/* Task Action Modal */}
      <Modal
        open={Boolean(selectedTask)}
        onOpenChange={(v) => !v && setSelectedTask(null)}
        title={selectedTask ? selectedTask.title : ''}
        description={selectedTask ? `${selectedTask.module} • ${selectedTask.recordType} • Requested by ${selectedTask.requestedBy}` : ''}
        maxWidth="max-w-lg"
      >
        {selectedTask && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedTask.status} />
              <span className="text-slate-500">Due {formatDate(selectedTask.dueDate)} • SLA {selectedTask.slaHours}h</span>
            </div>

            <div>
              <div className="font-semibold text-slate-800 mb-1.5">Approval History &amp; Comments</div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {selectedTask.comments.map((c, idx) => (
                  <div key={idx} className="rounded border border-slate-200 bg-slate-50 p-2.5">
                    <div className="flex justify-between font-medium text-slate-900">
                      <span>{c.actor} ({c.action})</span>
                      <span className="text-slate-400">{formatDate(c.timestamp)}</span>
                    </div>
                    <div className="mt-0.5 text-slate-600">{c.comment}</div>
                  </div>
                ))}
              </div>
            </div>

            {selectedTask.status === 'Pending' && canApprove && (
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <div>
                  <Label>Review Comment</Label>
                  <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Add approval decision notes or correction instructions..."
                  />
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      actOnWorkflowTask(selectedTask.id, 'Returned', comment || 'Returned for correction')
                      setSelectedTask(null)
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Return
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      actOnWorkflowTask(selectedTask.id, 'Rejected', comment || 'Rejected')
                      setSelectedTask(null)
                    }}
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() => {
                      actOnWorkflowTask(selectedTask.id, 'Approved', comment || 'Approved')
                      setSelectedTask(null)
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Update Record
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
