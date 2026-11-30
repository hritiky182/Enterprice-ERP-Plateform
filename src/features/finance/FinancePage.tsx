import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Download,
  FilePlus2,
  Landmark,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react'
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
  ConfirmDialog,
  Input,
  Label,
  Modal,
  Select,
  TabsBar,
} from '@/components/ui/primitives'
import { exportToCsv, formatCurrency, formatDate, generateId } from '@/lib/utils'
import type { Budget, JournalEntry, JournalLine, SupplierInvoice } from '@/types/erp'

export function FinancePage() {
  const {
    db,
    can,
    createJournalEntry,
    advanceJournalStatus,
    reverseJournalEntry,
    registerSupplierInvoice,
    advanceSupplierInvoice,
    autoMatchBankStatements,
    manualMatchBankLine,
  } = useErp()

  const sym = db.config.currencySymbol
  const [tab, setTab] = useState('gl')

  // Journal Modal State
  const [journalModal, setJournalModal] = useState(false)
  const [jDate, setJDate] = useState('2026-11-30')
  const [jDept, setJDept] = useState(db.config.departments[0])
  const [jDesc, setJDesc] = useState('')
  const [jLines, setJLines] = useState<JournalLine[]>([
    { id: 'L1', accountCode: '5100', accountName: 'Procurement & Supplies Expense', description: '', debit: 0, credit: 0 },
    { id: 'L2', accountCode: '1010', accountName: 'Operating Bank Account', description: '', debit: 0, credit: 0 },
  ])
  const [selectedJournal, setSelectedJournal] = useState<JournalEntry | null>(null)
  const [reverseConfirmId, setReverseConfirmId] = useState<string | null>(null)

  // AP Invoice Modal State
  const [apModal, setApModal] = useState(false)
  const [apSupplierId, setApSupplierId] = useState(db.suppliers[0]?.id || '')
  const [apPoId, setApPoId] = useState('')
  const [apDept, setApDept] = useState(db.config.departments[0])
  const [apDue, setApDue] = useState('2026-12-20')
  const [apAmount, setApAmount] = useState('4500')
  const [apTax, setApTax] = useState('360')
  const [apDesc, setApDesc] = useState('')

  // Budget Detail Modal
  const [selectedBudget, setSelectedBudget] = useState<Budget | null>(null)

  // Bank Recon Match Modal
  const [reconLineId, setReconLineId] = useState<string | null>(null)
  const [reconTxRef, setReconTxRef] = useState(db.transactions[0]?.reference || '')

  const totalDebit = jLines.reduce((s, l) => s + (Number(l.debit) || 0), 0)
  const totalCredit = jLines.reduce((s, l) => s + (Number(l.credit) || 0), 0)
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0

  const canCreate = can('finance', 'create')
  const canApprove = can('finance', 'approve')

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault()
    const ok = createJournalEntry({
      date: jDate,
      department: jDept,
      description: jDesc,
      lines: jLines.map((l) => ({
        ...l,
        debit: Number(l.debit) || 0,
        credit: Number(l.credit) || 0,
      })),
      totalDebit,
      totalCredit,
      sourceModule: 'General Ledger',
    })
    if (ok) {
      setJournalModal(false)
      setJDesc('')
    }
  }

  const handleSaveApInvoice = (e: React.FormEvent) => {
    e.preventDefault()
    registerSupplierInvoice({
      supplierId: apSupplierId,
      poId: apPoId || undefined,
      department: apDept,
      dueDate: apDue,
      amount: Number(apAmount) || 0,
      taxAmount: Number(apTax) || 0,
      description: apDesc || 'Supplier service billing',
    })
    setApModal(false)
    setApDesc('')
  }

  // Derived Financial Statements
  const statements = useMemo(() => {
    const rev = db.accounts.filter((a) => a.category === 'Revenue').reduce((s, a) => s + a.balance, 0)
    const exp = db.accounts.filter((a) => a.category === 'Expense').reduce((s, a) => s + a.balance, 0)
    const assets = db.accounts.filter((a) => a.category === 'Asset').reduce((s, a) => s + a.balance, 0)
    const liabilities = db.accounts.filter((a) => a.category === 'Liability').reduce((s, a) => s + a.balance, 0)
    const equity = db.accounts.filter((a) => a.category === 'Equity').reduce((s, a) => s + a.balance, 0)
    return { rev, exp, netIncome: rev - exp, assets, liabilities, equity }
  }, [db.accounts])

  const journalColumns: ColumnDef<JournalEntry>[] = [
    {
      key: 'ref',
      header: 'Reference',
      sortable: true,
      sortValue: (r) => r.reference,
      render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.reference}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      sortValue: (r) => r.date,
      render: (r) => <span className="text-xs">{formatDate(r.date)}</span>,
    },
    {
      key: 'desc',
      header: 'Description & Dept',
      sortable: true,
      sortValue: (r) => r.description,
      render: (r) => (
        <div>
          <div className="text-xs font-medium text-slate-900">{r.description}</div>
          <div className="text-[11px] text-slate-500">{r.department} • {r.sourceModule || 'GL'}</div>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.totalDebit,
      render: (r) => <span className="font-medium tabular-nums">{formatCurrency(r.totalDebit, sym)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      header: 'Workflow',
      render: (r) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          {r.status === 'Draft' && canCreate && (
            <Button size="sm" variant="outline" onClick={() => advanceJournalStatus(r.id, 'Submitted')}>
              Submit
            </Button>
          )}
          {r.status === 'Submitted' && canApprove && (
            <Button size="sm" variant="outline" onClick={() => advanceJournalStatus(r.id, 'Under Review')}>
              Review
            </Button>
          )}
          {r.status === 'Under Review' && canApprove && (
            <Button size="sm" variant="success" onClick={() => advanceJournalStatus(r.id, 'Approved')}>
              Approve
            </Button>
          )}
          {r.status === 'Approved' && canApprove && (
            <Button size="sm" onClick={() => advanceJournalStatus(r.id, 'Posted')}>
              Post to GL
            </Button>
          )}
          {r.status === 'Posted' && canApprove && (
            <Button size="sm" variant="ghost" onClick={() => setReverseConfirmId(r.id)} title="Reverse Entry">
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ]

  const apColumns: ColumnDef<SupplierInvoice>[] = [
    {
      key: 'inv',
      header: 'Invoice #',
      sortable: true,
      sortValue: (r) => r.invoiceNumber,
      render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.invoiceNumber}</span>,
    },
    {
      key: 'sup',
      header: 'Supplier & PO',
      sortable: true,
      sortValue: (r) => r.supplierName,
      render: (r) => (
        <div>
          <div className="text-xs font-medium text-slate-900">{r.supplierName}</div>
          <div className="text-[11px] text-slate-500">{r.poNumber || 'Direct Invoice'} • {r.department}</div>
        </div>
      ),
    },
    {
      key: 'due',
      header: 'Due Date',
      sortable: true,
      sortValue: (r) => r.dueDate,
      render: (r) => <span className="text-xs">{formatDate(r.dueDate)}</span>,
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.totalAmount,
      render: (r) => <span className="font-medium tabular-nums">{formatCurrency(r.totalAmount, sym)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'act',
      header: 'Action',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {r.status === 'Draft' && canCreate && (
            <Button size="sm" variant="outline" onClick={() => advanceSupplierInvoice(r.id, 'Submitted')}>
              Submit
            </Button>
          )}
          {r.status === 'Submitted' && canCreate && (
            <Button size="sm" variant="outline" onClick={() => advanceSupplierInvoice(r.id, 'Reviewed')}>
              Validate
            </Button>
          )}
          {r.status === 'Reviewed' && canApprove && (
            <Button size="sm" variant="success" onClick={() => advanceSupplierInvoice(r.id, 'Approved')}>
              Approve &amp; Post GL
            </Button>
          )}
        </div>
      ),
    },
  ]

  const totalApOutstanding = db.supplierInvoices
    .filter((i) => i.status !== 'Paid')
    .reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0)
  const totalArOutstanding = db.customerInvoices
    .filter((i) => i.status !== 'Paid')
    .reduce((s, i) => s + (i.amount - i.paidAmount), 0)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financial Management"
        description="General Ledger, Chart of Accounts, Accounts Payable, Accounts Receivable, Budgeting, Bank Reconciliation, and Financial Statements."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Financial Management' }]}
        actions={
          <div className="flex items-center gap-2">
            {canCreate && (
              <>
                <Button variant="outline" size="sm" onClick={() => setApModal(true)}>
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Register AP Invoice
                </Button>
                <Button size="sm" onClick={() => setJournalModal(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  New Journal Entry
                </Button>
              </>
            )}
          </div>
        }
      />

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="text-xs text-slate-500">YTD Total Revenue</div>
          <div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">{formatCurrency(statements.rev, sym)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">YTD Operating Expenses</div>
          <div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">{formatCurrency(statements.exp, sym)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Open Accounts Payable</div>
          <div className="mt-1 text-lg font-bold text-amber-700 tabular-nums">{formatCurrency(totalApOutstanding, sym)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500">Open Accounts Receivable</div>
          <div className="mt-1 text-lg font-bold text-teal-700 tabular-nums">{formatCurrency(totalArOutstanding, sym)}</div>
        </Card>
      </div>

      <TabsBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'gl', label: 'General Ledger & Journals', badge: db.journalEntries.length },
          { id: 'coa', label: 'Chart of Accounts & Trial Balance', badge: db.accounts.length },
          { id: 'ap', label: 'Accounts Payable', badge: db.supplierInvoices.length },
          { id: 'ar', label: 'Accounts Receivable', badge: db.customerInvoices.length },
          { id: 'budget', label: 'Budgeting & Variance', badge: db.budgets.length },
          { id: 'recon', label: 'Bank Reconciliation', badge: db.bankStatementLines.filter((l) => l.status !== 'Matched').length },
          { id: 'reports', label: 'Financial Statements' },
        ]}
      />

      {tab === 'gl' && (
        <DataTable
          data={db.journalEntries}
          columns={journalColumns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search journal reference, description, department..."
          exportFilename="nexora-journal-entries"
          onRowClick={(r) => setSelectedJournal(r)}
        />
      )}

      {tab === 'coa' && (
        <DataTable
          data={db.accounts}
          rowKey={(r) => r.id}
          exportFilename="nexora-trial-balance"
          searchPlaceholder="Search account code, name, category..."
          columns={[
            { key: 'code', header: 'Code', sortable: true, sortValue: (r) => r.code, render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
            { key: 'name', header: 'Account Name', sortable: true, sortValue: (r) => r.name, render: (r) => <span className="font-medium text-slate-900 text-xs">{r.name}</span> },
            { key: 'cat', header: 'Category', sortable: true, sortValue: (r) => r.category, render: (r) => <StatusBadge status={r.category} /> },
            {
              key: 'debit',
              header: 'Debit Balance',
              align: 'right',
              sortValue: (r) => (r.category === 'Asset' || r.category === 'Expense' ? r.balance : 0),
              render: (r) => (
                <span className="tabular-nums text-xs">
                  {r.category === 'Asset' || r.category === 'Expense' ? formatCurrency(r.balance, sym) : '—'}
                </span>
              ),
            },
            {
              key: 'credit',
              header: 'Credit Balance',
              align: 'right',
              sortValue: (r) => (['Liability', 'Equity', 'Revenue'].includes(r.category) ? r.balance : 0),
              render: (r) => (
                <span className="tabular-nums text-xs">
                  {['Liability', 'Equity', 'Revenue'].includes(r.category) ? formatCurrency(r.balance, sym) : '—'}
                </span>
              ),
            },
          ]}
        />
      )}

      {tab === 'ap' && (
        <DataTable
          data={db.supplierInvoices}
          columns={apColumns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search AP invoice #, supplier, PO #..."
          exportFilename="nexora-accounts-payable"
        />
      )}

      {tab === 'ar' && (
        <DataTable
          data={db.customerInvoices}
          rowKey={(r) => r.id}
          searchPlaceholder="Search AR invoice #, customer..."
          exportFilename="nexora-accounts-receivable"
          columns={[
            { key: 'inv', header: 'Invoice #', sortable: true, sortValue: (r) => r.invoiceNumber, render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.invoiceNumber}</span> },
            { key: 'cust', header: 'Customer', sortable: true, sortValue: (r) => r.customerName, render: (r) => <span className="text-xs font-medium text-slate-900">{r.customerName}</span> },
            { key: 'due', header: 'Due Date', sortable: true, sortValue: (r) => r.dueDate, render: (r) => <span className="text-xs">{formatDate(r.dueDate)}</span> },
            { key: 'amt', header: 'Billed', align: 'right', sortable: true, sortValue: (r) => r.amount, render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.amount, sym)}</span> },
            { key: 'bal', header: 'Outstanding', align: 'right', sortable: true, sortValue: (r) => r.amount - r.paidAmount, render: (r) => <span className="text-xs font-semibold tabular-nums">{formatCurrency(r.amount - r.paidAmount, sym)}</span> },
            { key: 'st', header: 'Status', sortable: true, sortValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      )}

      {tab === 'budget' && (
        <DataTable
          data={db.budgets}
          rowKey={(r) => r.id}
          exportFilename="nexora-department-budgets"
          onRowClick={(b) => setSelectedBudget(b)}
          columns={[
            { key: 'dept', header: 'Department', sortable: true, sortValue: (r) => r.department, render: (r) => <span className="text-xs font-semibold text-slate-900">{r.department}</span> },
            { key: 'cc', header: 'Cost Centre', render: (r) => <span className="text-xs text-slate-600">{r.costCentre}</span> },
            { key: 'alloc', header: 'Approved Budget', align: 'right', sortable: true, sortValue: (r) => r.allocatedAmount, render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.allocatedAmount, sym)}</span> },
            { key: 'act', header: 'Actual Spend', align: 'right', sortable: true, sortValue: (r) => r.actualAmount, render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.actualAmount, sym)}</span> },
            {
              key: 'var',
              header: 'Remaining',
              align: 'right',
              sortValue: (r) => r.allocatedAmount - r.actualAmount,
              render: (r) => (
                <span className="text-xs font-medium text-teal-700 tabular-nums">
                  {formatCurrency(r.allocatedAmount - r.actualAmount, sym)}
                </span>
              ),
            },
            {
              key: 'util',
              header: 'Utilisation',
              render: (r) => {
                const pct = Math.round((r.actualAmount / r.allocatedAmount) * 100)
                return (
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-20 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#0f4c81]" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                    <span className="text-xs tabular-nums">{pct}%</span>
                  </div>
                )
              },
            },
          ]}
        />
      )}

      {tab === 'recon' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-4">
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Simulated Bank Statement Feed &amp; Matching
              </div>
              <div className="text-xs text-slate-500">
                Matched: {db.bankStatementLines.filter((l) => l.status === 'Matched').length} • Unmatched:{' '}
                {db.bankStatementLines.filter((l) => l.status === 'Unmatched').length} • Exceptions:{' '}
                {db.bankStatementLines.filter((l) => l.status === 'Exception').length}
              </div>
            </div>
            <Button size="sm" onClick={autoMatchBankStatements}>
              <RefreshCw className="h-3.5 w-3.5" />
              Run Auto-Match Simulation
            </Button>
          </div>
          <DataTable
            data={db.bankStatementLines}
            rowKey={(r) => r.id}
            exportFilename="nexora-bank-reconciliation"
            columns={[
              { key: 'ref', header: 'Bank Ref', render: (r) => <span className="font-mono text-xs">{r.reference}</span> },
              { key: 'date', header: 'Date', render: (r) => <span className="text-xs">{formatDate(r.date)}</span> },
              { key: 'desc', header: 'Description', render: (r) => <span className="text-xs text-slate-800">{r.description}</span> },
              { key: 'amt', header: 'Amount', align: 'right', render: (r) => <span className="text-xs font-medium tabular-nums">{formatCurrency(r.amount, sym)}</span> },
              { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              {
                key: 'match',
                header: 'Ledger Match',
                render: (r) =>
                  r.matchedTransactionRef ? (
                    <span className="font-mono text-xs text-emerald-700">{r.matchedTransactionRef}</span>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setReconLineId(r.id)}>
                      Manual Match
                    </Button>
                  ),
              },
            ]}
          />
        </div>
      )}

      {tab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Income Statement (FY2026 Summary)</CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  exportToCsv('nexora-income-statement', [
                    { Line: 'Total Operating Revenue', Amount: statements.rev },
                    { Line: 'Total Operating Expenses', Amount: statements.exp },
                    { Line: 'Net Operating Surplus', Amount: statements.netIncome },
                  ])
                }
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              {db.accounts
                .filter((a) => a.category === 'Revenue' || a.category === 'Expense')
                .map((a) => (
                  <div key={a.id} className="flex items-center justify-between border-b border-slate-100 pb-1.5 text-xs">
                    <span className="text-slate-600">
                      {a.code} — {a.name}
                    </span>
                    <span className="font-medium tabular-nums">{formatCurrency(a.balance, sym)}</span>
                  </div>
                ))}
              <div className="flex items-center justify-between pt-2 font-semibold text-slate-900">
                <span>Net Operating Income</span>
                <span className="tabular-nums text-teal-700">{formatCurrency(statements.netIncome, sym)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Balance Sheet Position (FY2026)</CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  exportToCsv('nexora-balance-sheet', [
                    { Section: 'Total Assets', Amount: statements.assets },
                    { Section: 'Total Liabilities', Amount: statements.liabilities },
                    { Section: 'Total Equity', Amount: statements.equity },
                  ])
                }
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between font-semibold text-slate-900 border-b border-slate-200 pb-2">
                <span>Total Assets</span>
                <span className="tabular-nums">{formatCurrency(statements.assets, sym)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Total Liabilities</span>
                <span className="tabular-nums">{formatCurrency(statements.liabilities, sym)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Retained Equity</span>
                <span className="tabular-nums">{formatCurrency(statements.equity, sym)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#0f4c81] border-t border-slate-200 pt-2">
                <span>Liabilities + Equity + Current Surplus</span>
                <span className="tabular-nums">
                  {formatCurrency(statements.liabilities + statements.equity + statements.netIncome, sym)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Create Journal Entry Modal */}
      <Modal
        open={journalModal}
        onOpenChange={setJournalModal}
        title="Create General Ledger Journal Entry"
        description="Total Debits must equal Total Credits before saving or posting."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveJournal} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Posting Date</Label>
              <Input type="date" value={jDate} onChange={(e) => setJDate(e.target.value)} required />
            </div>
            <div>
              <Label>Department</Label>
              <Select value={jDept} onChange={(e) => setJDept(e.target.value)}>
                {db.config.departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label>Journal Description</Label>
            <Input
              value={jDesc}
              onChange={(e) => setJDesc(e.target.value)}
              placeholder="e.g., Monthly accrued software licensing allocation"
              required
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="mb-0">Journal Lines</Label>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setJLines((prev) => [
                    ...prev,
                    { id: generateId('JL'), accountCode: '5100', accountName: 'Procurement & Supplies Expense', description: '', debit: 0, credit: 0 },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Line
              </Button>
            </div>

            {jLines.map((line, idx) => (
              <div key={line.id} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-5">
                  <Select
                    value={line.accountCode}
                    onChange={(e) => {
                      const acc = db.accounts.find((a) => a.code === e.target.value)
                      setJLines((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, accountCode: e.target.value, accountName: acc?.name || '' } : l
                        )
                      )
                    }}
                  >
                    {db.accounts.map((a) => (
                      <option key={a.id} value={a.code}>
                        {a.code} — {a.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Debit"
                    value={line.debit || ''}
                    onChange={(e) =>
                      setJLines((prev) =>
                        prev.map((l, i) => (i === idx ? { ...l, debit: Number(e.target.value), credit: 0 } : l))
                      )
                    }
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Credit"
                    value={line.credit || ''}
                    onChange={(e) =>
                      setJLines((prev) =>
                        prev.map((l, i) => (i === idx ? { ...l, credit: Number(e.target.value), debit: 0 } : l))
                      )
                    }
                  />
                </div>
                <div className="col-span-1 flex justify-end">
                  {jLines.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setJLines((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
            <div>
              Debits: <strong className="tabular-nums">{formatCurrency(totalDebit, sym)}</strong> • Credits:{' '}
              <strong className="tabular-nums">{formatCurrency(totalCredit, sym)}</strong>
            </div>
            <span className={isBalanced ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
              {isBalanced ? 'Balanced' : 'Unbalanced'}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setJournalModal(false)}>Cancel</Button>
            <Button type="submit" disabled={!isBalanced}>Save Draft Journal</Button>
          </div>
        </form>
      </Modal>

      {/* Register Supplier Invoice Modal */}
      <Modal
        open={apModal}
        onOpenChange={setApModal}
        title="Register Supplier Invoice (Accounts Payable)"
        description="Link to an existing Purchase Order or enter a direct supplier invoice."
      >
        <form onSubmit={handleSaveApInvoice} className="space-y-3">
          <div>
            <Label>Supplier</Label>
            <Select value={apSupplierId} onChange={(e) => setApSupplierId(e.target.value)}>
              {db.suppliers.filter((s) => s.status === 'Active').map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Linked PO (Optional)</Label>
              <Select value={apPoId} onChange={(e) => setApPoId(e.target.value)}>
                <option value="">Direct Invoice</option>
                {db.purchaseOrders.slice(0, 25).map((p) => (
                  <option key={p.id} value={p.id}>{p.poNumber} — {formatCurrency(p.totalAmount, sym)}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Due Date</Label>
              <Input type="date" value={apDue} onChange={(e) => setApDue(e.target.value)} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Net Amount ({sym})</Label>
              <Input type="number" min="1" value={apAmount} onChange={(e) => setApAmount(e.target.value)} required />
            </div>
            <div>
              <Label>Tax Amount ({sym})</Label>
              <Input type="number" min="0" value={apTax} onChange={(e) => setApTax(e.target.value)} required />
            </div>
          </div>
          <div>
            <Label>Department</Label>
            <Select value={apDept} onChange={(e) => setApDept(e.target.value)}>
              {db.config.departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
          <div>
            <Label>Description</Label>
            <Input value={apDesc} onChange={(e) => setApDesc(e.target.value)} placeholder="Invoice description" required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setApModal(false)}>Cancel</Button>
            <Button type="submit">Submit Invoice</Button>
          </div>
        </form>
      </Modal>

      {/* Journal Detail Modal */}
      <Modal
        open={Boolean(selectedJournal)}
        onOpenChange={(v) => !v && setSelectedJournal(null)}
        title={selectedJournal ? `Journal Entry ${selectedJournal.reference}` : ''}
        description={selectedJournal?.description}
        maxWidth="max-w-2xl"
      >
        {selectedJournal && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedJournal.status} />
              <span className="text-slate-500">
                Created by {selectedJournal.createdBy} • {formatDate(selectedJournal.date)}
              </span>
            </div>
            <table className="w-full border border-slate-200 rounded">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-2 text-left">Account</th>
                  <th className="p-2 text-right">Debit</th>
                  <th className="p-2 text-right">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedJournal.lines.map((l) => (
                  <tr key={l.id}>
                    <td className="p-2">{l.accountCode} — {l.accountName}</td>
                    <td className="p-2 text-right tabular-nums">{l.debit ? formatCurrency(l.debit, sym) : '—'}</td>
                    <td className="p-2 text-right tabular-nums">{l.credit ? formatCurrency(l.credit, sym) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div>
              <div className="font-semibold text-slate-800 mb-1.5">Approval &amp; Posting History</div>
              <div className="space-y-1.5">
                {selectedJournal.approvalHistory.map((h, i) => (
                  <div key={i} className="flex justify-between rounded bg-slate-50 px-3 py-1.5">
                    <span><strong>{h.actor}</strong> ({h.role}) — {h.action}</span>
                    <span className="text-slate-400">{formatDate(h.timestamp)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Budget Detail Modal */}
      <Modal
        open={Boolean(selectedBudget)}
        onOpenChange={(v) => !v && setSelectedBudget(null)}
        title={selectedBudget ? `${selectedBudget.department} — Budget Detail` : ''}
        description={selectedBudget?.costCentre}
        maxWidth="max-w-xl"
      >
        {selectedBudget && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-2 rounded-md bg-slate-50 p-3 border border-slate-200">
              <div><div className="text-slate-500">Approved</div><div className="font-semibold text-sm">{formatCurrency(selectedBudget.allocatedAmount, sym)}</div></div>
              <div><div className="text-slate-500">Actual</div><div className="font-semibold text-sm">{formatCurrency(selectedBudget.actualAmount, sym)}</div></div>
              <div><div className="text-slate-500">Remaining</div><div className="font-semibold text-sm text-teal-700">{formatCurrency(selectedBudget.allocatedAmount - selectedBudget.actualAmount, sym)}</div></div>
            </div>
            <div className="max-h-64 overflow-y-auto border border-slate-200 rounded">
              <table className="w-full">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-2 text-left">Month</th>
                    <th className="p-2 text-right">Planned</th>
                    <th className="p-2 text-right">Actual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedBudget.monthlyBreakdown.map((m) => (
                    <tr key={m.month}>
                      <td className="p-2 font-medium">{m.month}</td>
                      <td className="p-2 text-right tabular-nums">{formatCurrency(m.planned, sym)}</td>
                      <td className="p-2 text-right tabular-nums">{formatCurrency(m.actual, sym)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      {/* Manual Bank Match Modal */}
      <Modal
        open={Boolean(reconLineId)}
        onOpenChange={(v) => !v && setReconLineId(null)}
        title="Manual Bank Reconciliation Match"
        maxWidth="max-w-md"
      >
        <div className="space-y-3">
          <Label>Select General Ledger Transaction Reference</Label>
          <Select value={reconTxRef} onChange={(e) => setReconTxRef(e.target.value)}>
            {db.transactions.slice(0, 30).map((t) => (
              <option key={t.id} value={t.reference}>
                {t.reference} — {t.counterparty} ({formatCurrency(t.amount, sym)})
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setReconLineId(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (reconLineId) manualMatchBankLine(reconLineId, reconTxRef)
                setReconLineId(null)
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirm Match
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(reverseConfirmId)}
        onOpenChange={(v) => !v && setReverseConfirmId(null)}
        title="Reverse Posted Journal Entry?"
        message="This will create an offsetting reversal journal entry in the General Ledger and mark the original entry as Reversed."
        confirmLabel="Reverse Journal"
        onConfirm={() => {
          if (reverseConfirmId) reverseJournalEntry(reverseConfirmId)
        }}
      />
    </div>
  )
}
