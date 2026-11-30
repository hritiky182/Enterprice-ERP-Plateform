import { useMemo, useState } from 'react'
import { Calendar, CheckCircle2, FileText, Mail, MapPin, Phone, Shield, User } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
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
  Textarea,
} from '@/components/ui/primitives'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { PayrollLine, PayrollRun } from '@/types/erp'

export function EssPortalPage() {
  const { db, currentUser, submitLeaveRequest, updateEmployee } = useErp()
  const sym = db.config.currencySymbol

  const myEmployee = useMemo(() => {
    return (
      db.employees.find((e) => e.id === currentUser?.employeeId) ||
      db.employees.find((e) => e.email === currentUser?.email) ||
      db.employees[0]
    )
  }, [db.employees, currentUser])

  const myLeaveRequests = useMemo(
    () => db.leaveRequests.filter((l) => l.employeeId === myEmployee?.id),
    [db.leaveRequests, myEmployee]
  )

  const myPayslips = useMemo(() => {
    if (!myEmployee) return []
    const items: { run: PayrollRun; line: PayrollLine }[] = []
    db.payrollRuns
      .filter((r) => r.status === 'Completed' || r.status === 'Payment Preparation')
      .forEach((run) => {
        const line = run.lines.find((l) => l.employeeId === myEmployee.id)
        if (line) items.push({ run, line })
      })
    return items
  }, [db.payrollRuns, myEmployee])

  const [leaveModal, setLeaveModal] = useState(false)
  const [leaveType, setLeaveType] = useState<'Annual' | 'Sick' | 'Personal' | 'Study'>('Annual')
  const [startDate, setStartDate] = useState('2026-12-10')
  const [endDate, setEndDate] = useState('2026-12-12')
  const [days, setDays] = useState('3')
  const [reason, setReason] = useState('')

  const [editContact, setEditContact] = useState(false)
  const [phoneInput, setPhoneInput] = useState(myEmployee?.phone || '')
  const [selectedSlip, setSelectedSlip] = useState<{ run: PayrollRun; line: PayrollLine } | null>(null)

  const handleApplyLeave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!myEmployee) return
    submitLeaveRequest({
      employeeId: myEmployee.id,
      leaveType,
      startDate,
      endDate,
      days: Number(days) || 1,
      reason: reason || 'Personal scheduled leave',
    })
    setLeaveModal(false)
    setReason('')
  }

  if (!myEmployee) return null

  return (
    <div className="space-y-5">
      <PageHeader
        title="Employee Self-Service Portal"
        description="Scoped strictly to your personal employment record, leave balances, and released payslips."
        breadcrumbs={[{ label: 'Human Resources', to: '/hr' }, { label: 'Self-Service' }]}
        actions={
          <Button size="sm" onClick={() => setLeaveModal(true)}>
            <Calendar className="h-3.5 w-3.5" />
            Apply for Leave
          </Button>
        }
      />

      {/* Access Scope Banner */}
      <div className="flex items-center gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
        <Shield className="h-4 w-4 text-[#0f4c81] shrink-0" />
        <span>
          Privacy Control Active: Viewing records exclusively for{' '}
          <strong>{myEmployee.fullName}</strong> ({myEmployee.employeeNumber}). Confidential records of
          other employees are restricted.
        </span>
      </div>

      {/* Leave Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4">
          <div className="text-xs text-slate-500">Annual Leave Balance</div>
          <div className="mt-1 text-2xl font-bold text-[#0f4c81] tabular-nums">
            {myEmployee.leaveBalances.annual} <span className="text-xs font-normal text-slate-500">days</span>
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Sick Leave Balance</div>
          <div className="mt-1 text-2xl font-bold text-teal-700 tabular-nums">
            {myEmployee.leaveBalances.sick} <span className="text-xs font-normal text-slate-500">days</span>
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Personal Leave Balance</div>
          <div className="mt-1 text-2xl font-bold text-slate-800 tabular-nums">
            {myEmployee.leaveBalances.personal} <span className="text-xs font-normal text-slate-500">days</span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Personal & Employment Details */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#0f4c81]" />
              My Employment Profile
            </CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPhoneInput(myEmployee.phone)
                setEditContact(true)
              }}
            >
              Update Contact
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Employee Number</span>
              <span className="font-mono font-semibold">{myEmployee.employeeNumber}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Department</span>
              <span className="font-medium">{myEmployee.department}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Job Title</span>
              <span className="font-medium">{myEmployee.jobTitle}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Reporting Manager</span>
              <span className="font-medium">{myEmployee.managerName}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500 flex items-center gap-1"><Mail className="h-3 w-3" /> Email</span>
              <span className="font-medium">{myEmployee.email}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500 flex items-center gap-1"><Phone className="h-3 w-3" /> Phone</span>
              <span className="font-medium">{myEmployee.phone}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 flex items-center gap-1"><MapPin className="h-3 w-3" /> Location</span>
              <span className="font-medium">{myEmployee.location}</span>
            </div>
          </CardContent>
        </Card>

        {/* My Payslips */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#0f4c81]" />
              My Payslips
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {myPayslips.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No completed payroll periods released yet.
              </p>
            ) : (
              myPayslips.map(({ run, line }) => (
                <div
                  key={run.id}
                  className="flex items-center justify-between rounded-md border border-slate-200 p-3 hover:bg-slate-50"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900">{run.periodLabel}</div>
                    <div className="text-[11px] text-slate-500">
                      Net Pay: <strong className="text-teal-700">{formatCurrency(line.netSalary, sym)}</strong>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setSelectedSlip({ run, line })}>
                    View Payslip
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* My Leave Requests */}
        <Card>
          <CardHeader>
            <CardTitle>My Leave Requests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {myLeaveRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No leave requests submitted.</p>
            ) : (
              myLeaveRequests.map((lr) => (
                <div key={lr.id} className="flex items-center justify-between rounded-md border border-slate-200 p-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      {lr.leaveType} ({lr.days}d)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {formatDate(lr.startDate)} → {formatDate(lr.endDate)}
                    </div>
                  </div>
                  <StatusBadge status={lr.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Apply Leave Modal */}
      <Modal open={leaveModal} onOpenChange={setLeaveModal} title="Apply for Leave" maxWidth="max-w-md">
        <form onSubmit={handleApplyLeave} className="space-y-3">
          <div>
            <Label>Leave Type</Label>
            <Select value={leaveType} onChange={(e) => setLeaveType(e.target.value as typeof leaveType)}>
              <option value="Annual">Annual Leave</option>
              <option value="Sick">Sick Leave</option>
              <option value="Personal">Personal Leave</option>
              <option value="Study">Study Leave</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Start Date</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </div>
            <div>
              <Label>End Date</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </div>
          </div>
          <div>
            <Label>Number of Working Days</Label>
            <Input type="number" min="1" max="30" value={days} onChange={(e) => setDays(e.target.value)} required />
          </div>
          <div>
            <Label>Reason</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Brief leave reason..." required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setLeaveModal(false)}>Cancel</Button>
            <Button type="submit">Submit Leave Request</Button>
          </div>
        </form>
      </Modal>

      {/* Update Permitted Contact Info */}
      <Modal open={editContact} onOpenChange={setEditContact} title="Update Personal Contact Details" maxWidth="max-w-sm">
        <div className="space-y-3">
          <div>
            <Label>Mobile / Direct Phone</Label>
            <Input value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditContact(false)}>Cancel</Button>
            <Button
              onClick={() => {
                updateEmployee(myEmployee.id, { phone: phoneInput })
                setEditContact(false)
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Save Changes
            </Button>
          </div>
        </div>
      </Modal>

      {/* Payslip Detail Modal */}
      <Modal
        open={Boolean(selectedSlip)}
        onOpenChange={(v) => !v && setSelectedSlip(null)}
        title={selectedSlip ? `Payslip — ${selectedSlip.run.periodLabel}` : ''}
        description={`${myEmployee.fullName} (${myEmployee.employeeNumber}) • ${myEmployee.department}`}
        maxWidth="max-w-lg"
      >
        {selectedSlip && (
          <div className="space-y-3 text-xs">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-1.5">
              <div className="flex justify-between"><span>Basic Salary</span><span className="tabular-nums">{formatCurrency(selectedSlip.line.basicSalary, sym)}</span></div>
              <div className="flex justify-between"><span>Allowances</span><span className="tabular-nums">{formatCurrency(selectedSlip.line.allowances, sym)}</span></div>
              <div className="flex justify-between"><span>Benefits</span><span className="tabular-nums">{formatCurrency(selectedSlip.line.benefits, sym)}</span></div>
              {selectedSlip.line.performanceBonus > 0 && (
                <div className="flex justify-between text-teal-700 font-medium">
                  <span>Performance Incentive</span>
                  <span className="tabular-nums">{formatCurrency(selectedSlip.line.performanceBonus, sym)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-semibold">
                <span>Gross Salary</span>
                <span className="tabular-nums">{formatCurrency(selectedSlip.line.grossSalary, sym)}</span>
              </div>
            </div>

            <div className="rounded-md border border-slate-200 p-3 space-y-1.5">
              <div className="flex justify-between text-rose-700"><span>Applicable Statutory Deductions</span><span className="tabular-nums">-{formatCurrency(selectedSlip.line.statutoryDeduction, sym)}</span></div>
              <div className="flex justify-between text-rose-700"><span>Other / Benefit Co-Contributions</span><span className="tabular-nums">-{formatCurrency(selectedSlip.line.otherDeductions, sym)}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-sm text-emerald-700">
                <span>Net Salary Disbursed</span>
                <span className="tabular-nums">{formatCurrency(selectedSlip.line.netSalary, sym)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
