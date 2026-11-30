import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Plus, ShieldCheck, Wallet } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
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
} from '@/components/ui/primitives'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { PaymentBatch } from '@/types/erp'

export function TreasuryPage() {
  const { db, can, createPaymentBatchFromInvoices, advancePaymentBatch } = useErp()
  const sym = db.config.currencySymbol

  const [batchModal, setBatchModal] = useState(false)
  const [bTitle, setBTitle] = useState('Supplier Settlement Run')
  const [bBankId, setBBankId] = useState(db.bankAccounts[0]?.id || 'BNK-001')
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>([])

  const canCreate = can('treasury', 'create')
  const canApprove = can('treasury', 'approve')

  const totalLiquidity = useMemo(
    () => db.bankAccounts.reduce((s, b) => s + b.balance, 0),
    [db.bankAccounts]
  )

  const payableCandidates = useMemo(
    () => db.supplierInvoices.filter((i) => i.status === 'Approved' || i.status === 'Reviewed'),
    [db.supplierInvoices]
  )

  const toggleInvoice = (id: string) => {
    setSelectedInvoiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const batchColumns: ColumnDef<PaymentBatch>[] = [
    { key: 'num', header: 'Batch #', render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.batchNumber}</span> },
    {
      key: 'title',
      header: 'Batch & Bank Account',
      render: (r) => (
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
            <span>{r.title}</span>
            {r.duplicateWarning && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] text-amber-800">
                <AlertTriangle className="h-3 w-3" /> Duplicate Ref Warning
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500">{r.bankAccountName} • Prepared by {r.preparedBy}</div>
        </div>
      ),
    },
    { key: 'date', header: 'Date', render: (r) => <span className="text-xs">{formatDate(r.paymentDate)}</span> },
    { key: 'items', header: 'Items', align: 'right', render: (r) => <span className="text-xs tabular-nums">{r.itemCount}</span> },
    { key: 'amt', header: 'Total Amount', align: 'right', render: (r) => <span className="text-xs font-bold tabular-nums">{formatCurrency(r.totalAmount, sym)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Controls & Release',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {r.status === 'Prepared' && canCreate && (
            <Button size="sm" variant="outline" onClick={() => advancePaymentBatch(r.id, 'Submitted')}>Submit</Button>
          )}
          {r.status === 'Submitted' && canApprove && (
            <Button size="sm" variant="outline" onClick={() => advancePaymentBatch(r.id, 'Checked')}>Check</Button>
          )}
          {r.status === 'Checked' && canApprove && (
            <Button size="sm" variant="success" onClick={() => advancePaymentBatch(r.id, 'Approved')}>Approve</Button>
          )}
          {r.status === 'Approved' && canApprove && (
            <Button size="sm" onClick={() => advancePaymentBatch(r.id, 'Released')}>
              <CheckCircle2 className="h-3.5 w-3.5" /> Simulate Release
            </Button>
          )}
          {r.status === 'Released' && canCreate && (
            <Button size="sm" variant="outline" onClick={() => advancePaymentBatch(r.id, 'Reconciled')}>Reconcile</Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Treasury & Cash Management"
        description="Enterprise cash position, liquidity forecasting, centralised maker-checker payment preparation, and simulated payment release."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Treasury' }]}
        simulationTag="Simulated Banking & Payment Release"
        actions={
          canCreate && (
            <Button size="sm" onClick={() => setBatchModal(true)}>
              <Plus className="h-3.5 w-3.5" /> Prepare Payment Batch
            </Button>
          )
        }
      />

      {/* Bank Accounts Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 bg-[#0f172a] text-white border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>Consolidated Cash Position</span>
            <Wallet className="h-4 w-4 text-teal-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{formatCurrency(totalLiquidity, sym)}</div>
          <div className="mt-1 text-[11px] text-slate-400">Across {db.bankAccounts.length} active bank accounts</div>
        </Card>
        {db.bankAccounts.map((b) => (
          <Card key={b.id} className="p-4">
            <div className="text-xs font-semibold text-slate-900">{b.bankName}</div>
            <div className="text-[11px] text-slate-500">{b.accountName} ({b.accountNumber})</div>
            <div className="mt-2 text-lg font-bold text-[#0f4c81] tabular-nums">{formatCurrency(b.balance, sym)}</div>
            <div className="mt-1 text-[11px] text-slate-400">Last reconciled {formatDate(b.lastReconciledDate)}</div>
          </Card>
        ))}
      </div>

      {/* Cash Flow Forecast */}
      <Card>
        <CardHeader>
          <CardTitle>12-Month Cash Flow Inflow vs Outflow ({sym})</CardTitle>
        </CardHeader>
        <CardContent className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={db.monthlyFinancials}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
              <Tooltip formatter={(val: number) => formatCurrency(val, sym)} />
              <Area type="monotone" dataKey="cashInflow" name="Cash Inflows" stroke="#0f4c81" fill="#0f4c81" fillOpacity={0.15} />
              <Area type="monotone" dataKey="cashOutflow" name="Cash Outflows" stroke="#0d9488" fill="#0d9488" fillOpacity={0.15} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Maker-Checker Notice */}
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-700">
        <ShieldCheck className="h-4 w-4 text-[#0f4c81] shrink-0" />
        <span>
          <strong>Treasury Segregation Control:</strong> Payment batch preparers cannot check or approve
          their own batches. Releasing a batch updates Accounts Payable, Bank Balance, General Ledger, and
          queues a simulated payment file.
        </span>
      </div>

      <DataTable
        data={db.paymentBatches}
        columns={batchColumns}
        rowKey={(r) => r.id}
        exportFilename="nexora-payment-batches"
        searchPlaceholder="Search payment batch #, title, bank..."
      />

      {/* Prepare Payment Batch Modal */}
      <Modal
        open={batchModal}
        onOpenChange={setBatchModal}
        title="Prepare Centralised Payment Batch"
        description="Select approved/reviewed supplier invoices to bundle into a treasury payment run."
        maxWidth="max-w-xl"
      >
        <div className="space-y-3">
          <div>
            <Label>Batch Title</Label>
            <Input value={bTitle} onChange={(e) => setBTitle(e.target.value)} />
          </div>
          <div>
            <Label>Funding Bank Account</Label>
            <Select value={bBankId} onChange={(e) => setBBankId(e.target.value)}>
              {db.bankAccounts.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bankName} — {b.accountName} ({formatCurrency(b.balance, sym)})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Eligible Supplier Invoices ({payableCandidates.length})</Label>
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 rounded border border-slate-200">
              {payableCandidates.slice(0, 20).map((inv) => (
                <label
                  key={inv.id}
                  className="flex items-center justify-between px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedInvoiceIds.includes(inv.id)}
                      onChange={() => toggleInvoice(inv.id)}
                    />
                    <span className="font-mono font-semibold">{inv.invoiceNumber}</span>
                    <span className="text-slate-600">{inv.supplierName}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatCurrency(inv.totalAmount, sym)}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setBatchModal(false)}>Cancel</Button>
            <Button
              disabled={selectedInvoiceIds.length === 0}
              onClick={() => {
                createPaymentBatchFromInvoices(bTitle, bBankId, selectedInvoiceIds)
                setSelectedInvoiceIds([])
                setBatchModal(false)
              }}
            >
              Create Batch ({selectedInvoiceIds.length})
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
