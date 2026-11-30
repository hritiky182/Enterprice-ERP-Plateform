import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, UserMinus, UserPlus } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type ColumnDef } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import {
  Button,
  Card,
  ConfirmDialog,
  Input,
  Label,
  Modal,
  Select,
  TabsBar,
} from '@/components/ui/primitives'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Employee, LeaveRequest } from '@/types/erp'

const employeeSchema = z.object({
  firstName: z.string().min(2, 'First name required'),
  lastName: z.string().min(2, 'Last name required'),
  email: z.string().email('Valid email required'),
  phone: z.string().min(6, 'Phone required'),
  department: z.string().min(2),
  costCentre: z.string().min(2),
  jobTitle: z.string().min(2),
  location: z.string().min(2),
  employmentType: z.enum(['Full-Time', 'Contract', 'Part-Time']),
  joiningDate: z.string().min(4),
  managerName: z.string().min(2),
  basicSalary: z.coerce.number().min(1000, 'Salary must be at least 1000'),
  allowances: z.coerce.number().min(0),
  benefitsTotal: z.coerce.number().min(0),
})

type EmployeeFormValues = z.infer<typeof employeeSchema>

export function HrPage() {
  const { db, can, createEmployee, updateEmployee, reviewLeaveRequest } = useErp()
  const sym = db.config.currencySymbol
  const [tab, setTab] = useState('directory')
  const [empModal, setEmpModal] = useState(false)
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null)
  const [separateEmpId, setSeparateEmpId] = useState<string | null>(null)
  const [deptFilter, setDeptFilter] = useState('ALL')

  const canCreate = can('hr', 'create')
  const canApprove = can('hr', 'approve')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      department: db.config.departments[0],
      costCentre: db.config.costCentres[0],
      jobTitle: db.config.jobTitles[0],
      location: db.config.locations[0],
      employmentType: 'Full-Time',
      joiningDate: '2026-11-30',
      managerName: 'Elena Mercer',
      basicSalary: 6500,
      allowances: 750,
      benefitsTotal: 450,
    },
  })

  const onSubmitEmployee = (data: EmployeeFormValues) => {
    createEmployee({
      ...data,
      status: 'Onboarding',
      bankAccountName: `${data.firstName} ${data.lastName}`,
      bankAccountNumber: '****9921',
      leaveBalances: { annual: 20, sick: 10, personal: 5 },
    })
    reset()
    setEmpModal(false)
  }

  const filteredEmployees = db.employees.filter(
    (e) => deptFilter === 'ALL' || e.department === deptFilter
  )

  const employeeColumns: ColumnDef<Employee>[] = [
    {
      key: 'num',
      header: 'Emp #',
      sortable: true,
      sortValue: (r) => r.employeeNumber,
      render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.employeeNumber}</span>,
    },
    {
      key: 'name',
      header: 'Employee',
      sortable: true,
      sortValue: (r) => r.fullName,
      render: (r) => (
        <div>
          <div className="text-xs font-semibold text-slate-900">{r.fullName}</div>
          <div className="text-[11px] text-slate-500">{r.email}</div>
        </div>
      ),
    },
    {
      key: 'dept',
      header: 'Department & Role',
      sortable: true,
      sortValue: (r) => r.department,
      render: (r) => (
        <div>
          <div className="text-xs text-slate-800">{r.department}</div>
          <div className="text-[11px] text-slate-500">{r.jobTitle}</div>
        </div>
      ),
    },
    {
      key: 'loc',
      header: 'Location',
      sortable: true,
      sortValue: (r) => r.location,
      render: (r) => <span className="text-xs">{r.location}</span>,
    },
    {
      key: 'salary',
      header: 'Basic Salary',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.basicSalary,
      render: (r) => <span className="text-xs font-medium tabular-nums">{formatCurrency(r.basicSalary, sym)}</span>,
    },
    {
      key: 'status',
      header: 'Lifecycle',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} />,
    },
  ]

  const leaveColumns: ColumnDef<LeaveRequest>[] = [
    {
      key: 'emp',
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
    {
      key: 'type',
      header: 'Leave Type',
      sortable: true,
      sortValue: (r) => r.leaveType,
      render: (r) => <span className="text-xs font-medium">{r.leaveType}</span>,
    },
    {
      key: 'dates',
      header: 'Period',
      render: (r) => (
        <span className="text-xs">
          {formatDate(r.startDate)} → {formatDate(r.endDate)} ({r.days}d)
        </span>
      ),
    },
    { key: 'reason', header: 'Reason', render: (r) => <span className="text-xs text-slate-600">{r.reason}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      render: (r) =>
        (r.status === 'Applied' || r.status === 'Manager Review') && canApprove ? (
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="success" onClick={() => reviewLeaveRequest(r.id, 'Approved')}>
              Approve
            </Button>
            <Button size="sm" variant="outline" onClick={() => reviewLeaveRequest(r.id, 'Rejected')}>
              Reject
            </Button>
          </div>
        ) : (
          <span className="text-[11px] text-slate-400">{r.reviewedBy || '—'}</span>
        ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Human Resources Management"
        description="Workforce directory, employee lifecycle controls, leave administration, and employee benefit plans."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Human Resources' }]}
        actions={
          canCreate && (
            <Button size="sm" onClick={() => setEmpModal(true)}>
              <UserPlus className="h-3.5 w-3.5" />
              Add Employee
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="text-xs text-slate-500">Total Workforce</div>
          <div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">{db.employees.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Active Staff</div>
          <div className="mt-1 text-lg font-bold text-emerald-700 tabular-nums">
            {db.employees.filter((e) => e.status === 'Active').length}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Onboarding</div>
          <div className="mt-1 text-lg font-bold text-sky-700 tabular-nums">
            {db.employees.filter((e) => e.status === 'Onboarding').length}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Pending Leave Requests</div>
          <div className="mt-1 text-lg font-bold text-amber-700 tabular-nums">
            {db.leaveRequests.filter((l) => l.status === 'Applied' || l.status === 'Manager Review').length}
          </div>
        </Card>
      </div>

      <TabsBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'directory', label: 'Employee Directory', badge: db.employees.length },
          { id: 'leave', label: 'Leave Management', badge: db.leaveRequests.length },
          { id: 'benefits', label: 'Benefits Administration', badge: db.benefitPlans.length },
        ]}
      />

      {tab === 'directory' && (
        <DataTable
          data={filteredEmployees}
          columns={employeeColumns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search name, employee #, department, job title..."
          exportFilename="nexora-employee-directory"
          onRowClick={(e) => setSelectedEmp(e)}
          toolbarExtra={
            <Select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="h-8 w-44 text-xs"
            >
              <option value="ALL">All Departments</option>
              {db.config.departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          }
        />
      )}

      {tab === 'leave' && (
        <DataTable
          data={db.leaveRequests}
          columns={leaveColumns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search employee, leave type..."
          exportFilename="nexora-leave-requests"
        />
      )}

      {tab === 'benefits' && (
        <DataTable
          data={db.benefitPlans}
          rowKey={(r) => r.id}
          exportFilename="nexora-benefit-plans"
          columns={[
            { key: 'name', header: 'Benefit Plan', render: (r) => <span className="text-xs font-semibold text-slate-900">{r.name}</span> },
            { key: 'cat', header: 'Category', render: (r) => <StatusBadge status={r.category} /> },
            { key: 'elig', header: 'Eligibility', render: (r) => <span className="text-xs">{r.eligibility}</span> },
            { key: 'empC', header: 'Employer / Mo', align: 'right', render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.employerContribution, sym)}</span> },
            { key: 'eeC', header: 'Employee / Mo', align: 'right', render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.employeeContribution, sym)}</span> },
            { key: 'tax', header: 'Payroll Treatment', render: (r) => <span className="text-xs">{r.payrollTreatment}</span> },
            { key: 'enr', header: 'Enrolled', align: 'right', render: (r) => <span className="text-xs font-medium tabular-nums">{r.enrolledCount}</span> },
          ]}
        />
      )}

      {/* Add Employee Modal */}
      <Modal
        open={empModal}
        onOpenChange={setEmpModal}
        title="Add New Employee"
        description="Creates an employee record with salary structure for Payroll integration."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmitEmployee)} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>First Name</Label>
              <Input {...register('firstName')} />
              {errors.firstName && <p className="text-[11px] text-rose-600 mt-0.5">{errors.firstName.message}</p>}
            </div>
            <div>
              <Label>Last Name</Label>
              <Input {...register('lastName')} />
              {errors.lastName && <p className="text-[11px] text-rose-600 mt-0.5">{errors.lastName.message}</p>}
            </div>
            <div>
              <Label>Email</Label>
              <Input {...register('email')} placeholder="name@nexora-demo.example" />
              {errors.email && <p className="text-[11px] text-rose-600 mt-0.5">{errors.email.message}</p>}
            </div>
            <div>
              <Label>Phone</Label>
              <Input {...register('phone')} placeholder="+1-555-019-2834" />
            </div>
            <div>
              <Label>Department</Label>
              <Select {...register('department')}>
                {db.config.departments.map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </div>
            <div>
              <Label>Cost Centre</Label>
              <Select {...register('costCentre')}>
                {db.config.costCentres.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div>
              <Label>Job Title</Label>
              <Select {...register('jobTitle')}>
                {db.config.jobTitles.map((j) => <option key={j} value={j}>{j}</option>)}
              </Select>
            </div>
            <div>
              <Label>Location</Label>
              <Select {...register('location')}>
                {db.config.locations.map((l) => <option key={l} value={l}>{l}</option>)}
              </Select>
            </div>
            <div>
              <Label>Employment Type</Label>
              <Select {...register('employmentType')}>
                <option value="Full-Time">Full-Time</option>
                <option value="Contract">Contract</option>
                <option value="Part-Time">Part-Time</option>
              </Select>
            </div>
            <div>
              <Label>Joining Date</Label>
              <Input type="date" {...register('joiningDate')} />
            </div>
            <div>
              <Label>Basic Monthly Salary ({sym})</Label>
              <Input type="number" {...register('basicSalary')} />
            </div>
            <div>
              <Label>Allowances ({sym})</Label>
              <Input type="number" {...register('allowances')} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEmpModal(false)}>Cancel</Button>
            <Button type="submit">
              <Plus className="h-3.5 w-3.5" /> Save Employee
            </Button>
          </div>
        </form>
      </Modal>

      {/* Employee Profile & Lifecycle Modal */}
      <Modal
        open={Boolean(selectedEmp)}
        onOpenChange={(v) => !v && setSelectedEmp(null)}
        title={selectedEmp ? `${selectedEmp.fullName} (${selectedEmp.employeeNumber})` : ''}
        description={selectedEmp ? `${selectedEmp.jobTitle} • ${selectedEmp.department}` : ''}
        maxWidth="max-w-xl"
      >
        {selectedEmp && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedEmp.status} />
              <span className="text-slate-500">Joined {formatDate(selectedEmp.joiningDate)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-md border border-slate-200 bg-slate-50 p-3">
              <div><span className="text-slate-500">Email:</span> <div className="font-medium">{selectedEmp.email}</div></div>
              <div><span className="text-slate-500">Location:</span> <div className="font-medium">{selectedEmp.location}</div></div>
              <div><span className="text-slate-500">Basic Salary:</span> <div className="font-medium tabular-nums">{formatCurrency(selectedEmp.basicSalary, sym)}</div></div>
              <div><span className="text-slate-500">Allowances + Benefits:</span> <div className="font-medium tabular-nums">{formatCurrency(selectedEmp.allowances + selectedEmp.benefitsTotal, sym)}</div></div>
              <div><span className="text-slate-500">Annual Leave Balance:</span> <div className="font-medium">{selectedEmp.leaveBalances.annual} days</div></div>
              <div><span className="text-slate-500">Manager:</span> <div className="font-medium">{selectedEmp.managerName}</div></div>
            </div>

            {can('hr', 'edit') && (
              <div className="flex flex-wrap gap-2">
                {selectedEmp.status === 'Onboarding' && (
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() => {
                      updateEmployee(selectedEmp.id, { status: 'Active' })
                      setSelectedEmp(null)
                    }}
                  >
                    Activate Employee
                  </Button>
                )}
                {selectedEmp.status === 'Active' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      updateEmployee(selectedEmp.id, { status: 'Employment Changes' })
                      setSelectedEmp(null)
                    }}
                  >
                    Record Employment Change
                  </Button>
                )}
                {selectedEmp.status !== 'Separation' && (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      setSeparateEmpId(selectedEmp.id)
                      setSelectedEmp(null)
                    }}
                  >
                    <UserMinus className="h-3.5 w-3.5" /> Record Separation
                  </Button>
                )}
              </div>
            )}

            <div>
              <div className="font-semibold text-slate-800 mb-1.5">Employment History</div>
              <div className="space-y-1">
                {selectedEmp.history.map((h, i) => (
                  <div key={i} className="flex justify-between rounded bg-slate-50 px-3 py-1.5">
                    <span>{h.change}</span>
                    <span className="text-slate-400">{h.date} • {h.actor}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(separateEmpId)}
        onOpenChange={(v) => !v && setSeparateEmpId(null)}
        title="Confirm Employee Separation"
        message="Marking this employee as Separated will exclude them from future payroll calculation runs and preserve their historical records."
        confirmLabel="Confirm Separation"
        onConfirm={() => {
          if (separateEmpId) updateEmployee(separateEmpId, { status: 'Separation' })
        }}
      />
    </div>
  )
}
