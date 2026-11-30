import { useMemo, useState } from 'react'
import { Download, FileSpreadsheet } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type ColumnDef } from '@/components/common/DataTable'
import { Button, Card, Label, Select } from '@/components/ui/primitives'
import { exportToCsv, formatCurrency, formatDate } from '@/lib/utils'

type ReportId =
  | 'finance-tx'
  | 'ap-ageing'
  | 'ar-ageing'
  | 'budget-vs-actual'
  | 'hr-register'
  | 'payroll-summary'
  | 'performance-kpi'
  | 'po-register'
  | 'inventory-balances'
  | 'treasury-payments'
  | 'risk-register'
  | 'audit-findings'
  | 'asset-register'

const REPORT_CATALOG: { id: ReportId; group: string; label: string }[] = [
  { id: 'finance-tx', group: 'Finance', label: 'Financial Transaction & GL Report' },
  { id: 'ap-ageing', group: 'Finance', label: 'Accounts Payable Ageing' },
  { id: 'ar-ageing', group: 'Finance', label: 'Accounts Receivable Ageing' },
  { id: 'budget-vs-actual', group: 'Finance', label: 'Budget vs Actual Variance' },
  { id: 'hr-register', group: 'HR & Payroll', label: 'Employee Directory Register' },
  { id: 'payroll-summary', group: 'HR & Payroll', label: 'Payroll Run Summary' },
  { id: 'performance-kpi', group: 'Performance', label: 'KPI & Appraisal Scorecards' },
  { id: 'po-register', group: 'Procurement', label: 'Purchase Order Register' },
  { id: 'inventory-balances', group: 'Procurement', label: 'Inventory Balances & Valuation' },
  { id: 'treasury-payments', group: 'Treasury', label: 'Payment Batch Register' },
  { id: 'risk-register', group: 'Risk & Audit', label: 'Enterprise Risk Register' },
  { id: 'audit-findings', group: 'Risk & Audit', label: 'Audit Findings & Remediation' },
  { id: 'asset-register', group: 'Assets', label: 'Fixed Asset & Depreciation Register' },
]

export function ReportsPage() {
  const { db } = useErp()
  const sym = db.config.currencySymbol

  const [reportId, setReportId] = useState<ReportId>('finance-tx')
  const [deptFilter, setDeptFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [hiddenCols, setHiddenCols] = useState<string[]>([])

  const reportPayload = useMemo(() => {
    let rows: Record<string, string | number>[] = []
    switch (reportId) {
      case 'finance-tx':
        rows = db.transactions.map((t) => ({
          Reference: t.reference,
          Date: formatDate(t.date),
          Type: t.type,
          Department: t.department,
          Counterparty: t.counterparty,
          Amount: t.amount,
          Status: t.status,
        }))
        break
      case 'ap-ageing':
        rows = db.supplierInvoices.map((i) => ({
          Invoice: i.invoiceNumber,
          Supplier: i.supplierName,
          Department: i.department,
          DueDate: formatDate(i.dueDate),
          Total: i.totalAmount,
          Outstanding: i.totalAmount - i.paidAmount,
          Status: i.status,
        }))
        break
      case 'ar-ageing':
        rows = db.customerInvoices.map((i) => ({
          Invoice: i.invoiceNumber,
          Customer: i.customerName,
          Department: i.department,
          DueDate: formatDate(i.dueDate),
          Billed: i.amount,
          Outstanding: i.amount - i.paidAmount,
          Status: i.status,
        }))
        break
      case 'budget-vs-actual':
        rows = db.budgets.map((b) => ({
          Department: b.department,
          CostCentre: b.costCentre,
          Allocated: b.allocatedAmount,
          Actual: b.actualAmount,
          Remaining: b.allocatedAmount - b.actualAmount,
          Status: b.status,
        }))
        break
      case 'hr-register':
        rows = db.employees.map((e) => ({
          EmpNumber: e.employeeNumber,
          Name: e.fullName,
          Department: e.department,
          JobTitle: e.jobTitle,
          Location: e.location,
          BasicSalary: e.basicSalary,
          Status: e.status,
        }))
        break
      case 'payroll-summary':
        rows = db.payrollRuns.map((p) => ({
          Period: p.periodLabel,
          Headcount: p.employeeCount,
          GrossPay: p.totalGross,
          Deductions: p.totalDeductions,
          NetPay: p.totalNet,
          Exceptions: p.exceptionsCount,
          Status: p.status,
        }))
        break
      case 'performance-kpi':
        rows = db.appraisals.map((a) => ({
          Employee: a.employeeName,
          Department: a.department,
          Score: a.overallScore,
          Rating: a.ratingLabel,
          Incentive: a.incentiveAmount,
          Status: a.status,
        }))
        break
      case 'po-register':
        rows = db.purchaseOrders.map((p) => ({
          PONumber: p.poNumber,
          Supplier: p.supplierName,
          Department: p.department,
          OrderDate: formatDate(p.orderDate),
          TotalAmount: p.totalAmount,
          Status: p.status,
        }))
        break
      case 'inventory-balances':
        rows = db.inventoryItems.map((i) => ({
          SKU: i.sku,
          Item: i.name,
          Warehouse: i.warehouse,
          OnHand: i.quantityOnHand,
          ReorderLevel: i.reorderLevel,
          StockValue: i.totalValue,
          Status: i.quantityOnHand <= i.reorderLevel ? 'Low Stock' : 'Healthy',
        }))
        break
      case 'treasury-payments':
        rows = db.paymentBatches.map((b) => ({
          Batch: b.batchNumber,
          Title: b.title,
          BankAccount: b.bankAccountName,
          Date: formatDate(b.paymentDate),
          TotalAmount: b.totalAmount,
          Status: b.status,
        }))
        break
      case 'risk-register':
        rows = db.risks.map((r) => ({
          Code: r.riskCode,
          Category: r.category,
          Department: r.department,
          Owner: r.owner,
          Score: r.score,
          Status: r.status,
        }))
        break
      case 'audit-findings':
        rows = db.auditFindings.map((f) => ({
          Finding: f.findingNumber,
          Severity: f.severity,
          Department: f.department,
          Owner: f.owner,
          DueDate: formatDate(f.dueDate),
          Status: f.status,
        }))
        break
      case 'asset-register':
        rows = db.assets.map((a) => ({
          AssetNumber: a.assetNumber,
          Name: a.name,
          Department: a.department,
          AcquisitionValue: a.acquisitionValue,
          CurrentBookValue: a.currentValue,
          Status: a.status,
        }))
        break
    }

    const filtered = rows.filter((r) => {
      if (deptFilter !== 'ALL' && r.Department && r.Department !== deptFilter) return false
      if (statusFilter !== 'ALL' && r.Status && r.Status !== statusFilter) return false
      return true
    })

    const allCols = rows.length ? Object.keys(rows[0]) : []
    const visibleCols = allCols.filter((c) => !hiddenCols.includes(c))
    const statuses = Array.from(new Set(rows.map((r) => String(r.Status || '')).filter(Boolean)))

    return { filtered, allCols, visibleCols, statuses }
  }, [db, reportId, deptFilter, statusFilter, hiddenCols])

  const columns: ColumnDef<Record<string, string | number>>[] = reportPayload.visibleCols.map((col) => ({
    key: col,
    header: col,
    sortable: true,
    sortValue: (r) => r[col] ?? '',
    align: typeof reportPayload.filtered[0]?.[col] === 'number' && !['Score', 'Headcount', 'OnHand', 'ReorderLevel', 'Exceptions'].includes(col) ? 'right' : 'left',
    render: (r) => {
      const val = r[col]
      if (
        typeof val === 'number' &&
        ['Amount', 'Total', 'Outstanding', 'Billed', 'Allocated', 'Actual', 'Remaining', 'BasicSalary', 'GrossPay', 'Deductions', 'NetPay', 'Incentive', 'TotalAmount', 'StockValue', 'AcquisitionValue', 'CurrentBookValue'].includes(col)
      ) {
        return <span className="tabular-nums text-xs">{formatCurrency(val, sym)}</span>
      }
      return <span className="text-xs">{String(val ?? '—')}</span>
    },
    csvValue: (r) => r[col] ?? '',
  }))

  const toggleCol = (col: string) => {
    setHiddenCols((prev) => (prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]))
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Enterprise Reporting & Analytics"
        description="Dynamic report builder backed directly by live Nexora Enterprise state with column selection, filters, and CSV export."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Reports' }]}
        actions={
          <Button
            size="sm"
            onClick={() => exportToCsv(`nexora-${reportId}`, reportPayload.filtered)}
            disabled={reportPayload.filtered.length === 0}
          >
            <Download className="h-3.5 w-3.5" /> Export Report CSV
          </Button>
        }
      />

      {/* Report Builder Controls */}
      <Card className="p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label>Select Enterprise Report</Label>
            <Select
              value={reportId}
              onChange={(e) => {
                setReportId(e.target.value as ReportId)
                setHiddenCols([])
                setStatusFilter('ALL')
              }}
            >
              {REPORT_CATALOG.map((rep) => (
                <option key={rep.id} value={rep.id}>
                  [{rep.group}] {rep.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Filter by Department</Label>
            <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
              <option value="ALL">All Departments</option>
              {db.config.departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
          <div>
            <Label>Filter by Status</Label>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              {reportPayload.statuses.map((st) => <option key={st} value={st}>{st}</option>)}
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs font-medium text-slate-600 flex items-center gap-1 mr-1">
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#0f4c81]" /> Columns:
          </span>
          {reportPayload.allCols.map((col) => {
            const active = !hiddenCols.includes(col)
            return (
              <button
                key={col}
                type="button"
                onClick={() => toggleCol(col)}
                className={`rounded border px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                  active ? 'border-[#0f4c81] bg-[#0f4c81]/10 text-[#0f4c81]' : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                {col}
              </button>
            )
          })}
        </div>
      </Card>

      <DataTable
        data={reportPayload.filtered}
        columns={columns}
        rowKey={(r) => JSON.stringify(r)}
        exportFilename={`nexora-report-${reportId}`}
        searchPlaceholder="Filter preview rows..."
      />
    </div>
  )
}
