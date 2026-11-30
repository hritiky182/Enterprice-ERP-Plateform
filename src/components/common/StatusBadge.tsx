import { cn } from '@/lib/utils'

const STATUS_STYLES: Record<string, string> = {
  // Positive / Completed
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Posted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Reconciled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Matched: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Compliant: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Connected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 border-slate-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Renewed: 'bg-teal-50 text-teal-700 border-teal-200',
  Success: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // In-progress / Informational
  Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  'Under Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Reviewed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Issued: 'bg-sky-50 text-sky-700 border-sky-200',
  Converted: 'bg-teal-50 text-teal-700 border-teal-200',
  Checked: 'bg-sky-50 text-sky-700 border-sky-200',
  Released: 'bg-teal-50 text-teal-700 border-teal-200',
  Calculation: 'bg-sky-50 text-sky-700 border-sky-200',
  Validation: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  'In Transit': 'bg-sky-50 text-sky-700 border-sky-200',
  Dispatched: 'bg-blue-50 text-blue-700 border-blue-200',
  Enrolled: 'bg-blue-50 text-blue-700 border-blue-200',
  Monitoring: 'bg-sky-50 text-sky-700 border-sky-200',
  Fieldwork: 'bg-blue-50 text-blue-700 border-blue-200',
  Onboarding: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  Scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
  Applied: 'bg-blue-50 text-blue-700 border-blue-200',
  'Manager Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Employee Review': 'bg-sky-50 text-sky-700 border-sky-200',
  'Final Evaluation': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Action in Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  'Submitted for Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',

  // Pending / Warning
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'Payment Pending': 'bg-amber-50 text-amber-800 border-amber-200',
  'Partially Received': 'bg-amber-50 text-amber-800 border-amber-200',
  'Partially Paid': 'bg-amber-50 text-amber-800 border-amber-200',
  'Expiring Soon': 'bg-amber-50 text-amber-800 border-amber-200',
  'Due Soon': 'bg-amber-50 text-amber-800 border-amber-200',
  Approval: 'bg-amber-50 text-amber-800 border-amber-200',
  'Payment Preparation': 'bg-amber-50 text-amber-800 border-amber-200',
  Degraded: 'bg-amber-50 text-amber-800 border-amber-200',
  Mitigating: 'bg-amber-50 text-amber-800 border-amber-200',
  Unmatched: 'bg-amber-50 text-amber-800 border-amber-200',
  'Under Maintenance': 'bg-amber-50 text-amber-800 border-amber-200',
  Maintenance: 'bg-amber-50 text-amber-800 border-amber-200',
  'Pending Disposal': 'bg-amber-50 text-amber-800 border-amber-200',
  'Employment Changes': 'bg-amber-50 text-amber-800 border-amber-200',
  Investigating: 'bg-amber-50 text-amber-800 border-amber-200',
  High: 'bg-amber-50 text-amber-800 border-amber-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',

  // Negative / Critical
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Critical: 'bg-rose-50 text-rose-700 border-rose-200',
  Failed: 'bg-rose-50 text-rose-700 border-rose-200',
  Exception: 'bg-rose-50 text-rose-700 border-rose-200',
  'Non-Compliant': 'bg-rose-50 text-rose-700 border-rose-200',
  Suspended: 'bg-rose-50 text-rose-700 border-rose-200',
  Expired: 'bg-rose-50 text-rose-700 border-rose-200',
  Escalated: 'bg-rose-50 text-rose-700 border-rose-200',
  'Duplicate Blocked': 'bg-rose-50 text-rose-700 border-rose-200',

  // Neutral / Draft
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Prepared: 'bg-slate-100 text-slate-700 border-slate-200',
  Open: 'bg-slate-100 text-slate-700 border-slate-200',
  Assigned: 'bg-slate-100 text-slate-700 border-slate-200',
  Inactive: 'bg-slate-100 text-slate-500 border-slate-200',
  Archived: 'bg-slate-100 text-slate-500 border-slate-200',
  Cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
  Separation: 'bg-slate-100 text-slate-600 border-slate-200',
  Disposed: 'bg-slate-100 text-slate-500 border-slate-200',
  Returned: 'bg-orange-50 text-orange-700 border-orange-200',
}

export function StatusBadge({
  status,
  className,
}: {
  status: string
  className?: string
}) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        style,
        className
      )}
    >
      {status}
    </span>
  )
}
