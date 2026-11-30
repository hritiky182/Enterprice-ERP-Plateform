import { useState } from 'react'
import { AlertTriangle, CheckCircle2, PackageCheck, Plus, RefreshCw } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type ColumnDef } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import {
  Button,
  Card,
  Input,
  Label,
  Modal,
  Select,
  TabsBar,
  Textarea,
} from '@/components/ui/primitives'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Contract, InventoryItem, PurchaseOrder, Requisition, Supplier } from '@/types/erp'

export function ProcurementPage() {
  const {
    db,
    can,
    createRequisition,
    updateRequisitionStatus,
    convertRequisitionToPO,
    advancePurchaseOrder,
    receivePurchaseOrderGoods,
    createSupplier,
    updateSupplierStatus,
    adjustInventoryStock,
    retryIntegration,
    triggerIntegrationSync,
  } = useErp()
  const sym = db.config.currencySymbol
  const [tab, setTab] = useState('pos')

  // Requisition Modal
  const [reqModal, setReqModal] = useState(false)
  const [rTitle, setRTitle] = useState('')
  const [rDept, setRDept] = useState(db.config.departments[0])
  const [rItemName, setRItemName] = useState(db.inventoryItems[0]?.name || 'Enterprise Workstation Series 1')
  const [rQty, setRQty] = useState('5')
  const [rPrice, setRPrice] = useState('1200')
  const [rDate, setRDate] = useState('2026-12-15')
  const [rJust, setRJust] = useState('')

  // Convert Req -> PO Modal
  const [convertReqId, setConvertReqId] = useState<string | null>(null)
  const [convertSupplierId, setConvertSupplierId] = useState(db.suppliers[0]?.id || '')

  // Receive Goods Modal
  const [receivePo, setReceivePo] = useState<PurchaseOrder | null>(null)
  const [receiveQty, setReceiveQty] = useState('5')

  // New Vendor Modal
  const [supModal, setSupModal] = useState(false)
  const [sName, setSName] = useState('')
  const [sCat, setSCat] = useState('IT & Cloud Services')
  const [sContact, setSContact] = useState('')
  const [sEmail, setSEmail] = useState('')

  const canCreate = can('procurement', 'create')
  const canApprove = can('procurement', 'approve')
  const procPortal = db.integrations.find((i) => i.id === 'INT-PROC')
  const lowStockCount = db.inventoryItems.filter((i) => i.quantityOnHand <= i.reorderLevel).length

  const poColumns: ColumnDef<PurchaseOrder>[] = [
    { key: 'num', header: 'PO #', sortable: true, sortValue: (r) => r.poNumber, render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.poNumber}</span> },
    { key: 'sup', header: 'Supplier & Dept', sortable: true, sortValue: (r) => r.supplierName, render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.supplierName}</div><div className="text-[11px] text-slate-500">{r.department} • {r.items[0]?.name}</div></div> },
    { key: 'del', header: 'Delivery Date', sortable: true, sortValue: (r) => r.deliveryDate, render: (r) => <span className="text-xs">{formatDate(r.deliveryDate)}</span> },
    { key: 'rcvd', header: 'Receipt Progress', render: (r) => <span className="text-xs tabular-nums">{r.items[0]?.receivedQty || 0} / {r.items[0]?.quantity || 0}</span> },
    { key: 'tot', header: 'Total', align: 'right', sortable: true, sortValue: (r) => r.totalAmount, render: (r) => <span className="text-xs font-semibold tabular-nums">{formatCurrency(r.totalAmount, sym)}</span> },
    { key: 'st', header: 'Status', sortable: true, sortValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Workflow',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {r.status === 'Submitted' && canApprove && (
            <Button size="sm" variant="success" onClick={() => advancePurchaseOrder(r.id, 'Approved')}>Approve</Button>
          )}
          {r.status === 'Approved' && canCreate && (
            <Button size="sm" variant="outline" onClick={() => advancePurchaseOrder(r.id, 'Issued')}>Issue PO</Button>
          )}
          {(r.status === 'Issued' || r.status === 'Partially Received') && canCreate && (
            <Button
              size="sm"
              onClick={() => {
                setReceivePo(r)
                setReceiveQty(String(Math.max(1, (r.items[0]?.quantity || 1) - (r.items[0]?.receivedQty || 0))))
              }}
            >
              <PackageCheck className="h-3.5 w-3.5" /> Receive Goods
            </Button>
          )}
        </div>
      ),
    },
  ]

  const reqColumns: ColumnDef<Requisition>[] = [
    { key: 'num', header: 'Req #', render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.reqNumber}</span> },
    { key: 'title', header: 'Title & Dept', render: (r) => <div><div className="text-xs font-medium text-slate-900">{r.title}</div><div className="text-[11px] text-slate-500">{r.department} • {r.requestedBy}</div></div> },
    { key: 'est', header: 'Est. Total', align: 'right', render: (r) => <span className="text-xs font-semibold tabular-nums">{formatCurrency(r.estimatedTotal, sym)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {(r.status === 'Submitted' || r.status === 'Under Review') && canApprove && (
            <Button size="sm" variant="success" onClick={() => updateRequisitionStatus(r.id, 'Approved')}>Approve</Button>
          )}
          {r.status === 'Approved' && canCreate && (
            <Button size="sm" onClick={() => setConvertReqId(r.id)}>Convert to PO</Button>
          )}
        </div>
      ),
    },
  ]

  const invColumns: ColumnDef<InventoryItem>[] = [
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs font-semibold">{r.sku}</span> },
    { key: 'name', header: 'Item & Warehouse', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.name}</div><div className="text-[11px] text-slate-500">{r.warehouse} • {r.category}</div></div> },
    { key: 'qty', header: 'On Hand', align: 'right', sortable: true, sortValue: (r) => r.quantityOnHand, render: (r) => <span className="text-xs font-bold tabular-nums">{r.quantityOnHand} {r.unit}</span> },
    { key: 'reo', header: 'Reorder Level', align: 'right', render: (r) => <span className="text-xs tabular-nums text-slate-500">{r.reorderLevel}</span> },
    { key: 'val', header: 'Stock Value', align: 'right', render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.totalValue, sym)}</span> },
    {
      key: 'alert',
      header: 'Alert',
      render: (r) =>
        r.quantityOnHand <= r.reorderLevel ? <StatusBadge status="Overdue" /> : <StatusBadge status="Active" />,
    },
    {
      key: 'adj',
      header: 'Quick Issue',
      render: (r) =>
        canCreate && r.quantityOnHand > 0 ? (
          <Button size="sm" variant="outline" onClick={() => adjustInventoryStock(r.id, -1, 'Issue', 'Department store issue')}>
            Issue -1
          </Button>
        ) : null,
    },
  ]

  const supColumns: ColumnDef<Supplier>[] = [
    { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
    { key: 'name', header: 'Vendor Name', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.name}</div><div className="text-[11px] text-slate-500">{r.category} • {r.location}</div></div> },
    { key: 'contact', header: 'Contact', render: (r) => <span className="text-xs text-slate-600">{r.contactPerson}</span> },
    { key: 'spend', header: 'YTD Spend', align: 'right', sortable: true, sortValue: (r) => r.totalSpend, render: (r) => <span className="text-xs font-medium tabular-nums">{formatCurrency(r.totalSpend, sym)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Approval',
      render: (r) =>
        r.status === 'Pending' && canApprove ? (
          <Button size="sm" variant="success" onClick={() => updateSupplierStatus(r.id, 'Active')}>
            Approve Vendor
          </Button>
        ) : null,
    },
  ]

  const contractColumns: ColumnDef<Contract>[] = [
    { key: 'num', header: 'Contract #', render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.contractNumber}</span> },
    { key: 'title', header: 'Title & Supplier', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.title}</div><div className="text-[11px] text-slate-500">Owner: {r.owner}</div></div> },
    { key: 'end', header: 'End Date', render: (r) => <span className="text-xs">{formatDate(r.endDate)}</span> },
    { key: 'val', header: 'Contract Value', align: 'right', render: (r) => <span className="text-xs font-medium tabular-nums">{formatCurrency(r.value, sym)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Procurement & Supply Chain"
        description="Requisitions, vendor onboarding, purchase orders, goods receipt into inventory, supplier contracts, and simulated portal sync."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Procurement' }]}
        actions={
          canCreate && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setSupModal(true)}>Onboard Vendor</Button>
              <Button size="sm" onClick={() => setReqModal(true)}>
                <Plus className="h-3.5 w-3.5" /> New Requisition
              </Button>
            </div>
          )
        }
      />

      {lowStockCount > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            <strong>Inventory Alert:</strong> {lowStockCount} item(s) are at or below reorder threshold.
          </span>
        </div>
      )}

      <TabsBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'pos', label: 'Purchase Orders', badge: db.purchaseOrders.length },
          { id: 'reqs', label: 'Requisitions', badge: db.requisitions.length },
          { id: 'inventory', label: 'Inventory & Stores', badge: lowStockCount },
          { id: 'vendors', label: 'Vendors', badge: db.suppliers.length },
          { id: 'contracts', label: 'Contracts', badge: db.contracts.length },
          { id: 'portal', label: 'Procurement Portal (Sim)' },
        ]}
      />

      {tab === 'pos' && <DataTable data={db.purchaseOrders} columns={poColumns} rowKey={(r) => r.id} exportFilename="nexora-purchase-orders" />}
      {tab === 'reqs' && <DataTable data={db.requisitions} columns={reqColumns} rowKey={(r) => r.id} exportFilename="nexora-requisitions" />}
      {tab === 'inventory' && <DataTable data={db.inventoryItems} columns={invColumns} rowKey={(r) => r.id} exportFilename="nexora-inventory" />}
      {tab === 'vendors' && <DataTable data={db.suppliers} columns={supColumns} rowKey={(r) => r.id} exportFilename="nexora-vendors" />}
      {tab === 'contracts' && <DataTable data={db.contracts} columns={contractColumns} rowKey={(r) => r.id} exportFilename="nexora-contracts" />}

      {tab === 'portal' && procPortal && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{procPortal.name}</h3>
                <StatusBadge status={procPortal.status} />
                <span className="rounded bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-medium text-teal-800">
                  Simulated Integration
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{procPortal.description}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => triggerIntegrationSync(procPortal.id)}>
                <RefreshCw className="h-3.5 w-3.5" /> Sync Now
              </Button>
              {procPortal.failedMessages > 0 && (
                <Button size="sm" onClick={() => retryIntegration(procPortal.id)}>
                  Retry {procPortal.failedMessages} Failed
                </Button>
              )}
            </div>
          </div>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-md text-xs">
            {procPortal.logs.map((l) => (
              <div key={l.id} className="flex items-center justify-between px-4 py-2.5">
                <div>
                  <span className="font-mono font-semibold mr-2">{l.reference}</span>
                  <span className="text-slate-600">{l.message}</span>
                </div>
                <StatusBadge status={l.status} />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* New Requisition Modal */}
      <Modal open={reqModal} onOpenChange={setReqModal} title="Create Purchase Requisition" maxWidth="max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createRequisition({
              title: rTitle,
              department: rDept,
              requiredDate: rDate,
              items: [{ name: rItemName, quantity: Number(rQty) || 1, unitPrice: Number(rPrice) || 100 }],
              justification: rJust,
            })
            setReqModal(false)
            setRTitle('')
            setRJust('')
          }}
          className="space-y-3"
        >
          <div>
            <Label>Requisition Title</Label>
            <Input value={rTitle} onChange={(e) => setRTitle(e.target.value)} placeholder="e.g., Q4 Hardware Replenishment" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Department</Label>
              <Select value={rDept} onChange={(e) => setRDept(e.target.value)}>
                {db.config.departments.map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </div>
            <div>
              <Label>Required By</Label>
              <Input type="date" value={rDate} onChange={(e) => setRDate(e.target.value)} required />
            </div>
          </div>
          <div>
            <Label>Catalogue Item</Label>
            <Select value={rItemName} onChange={(e) => setRItemName(e.target.value)}>
              {db.inventoryItems.slice(0, 20).map((it) => (
                <option key={it.id} value={it.name}>{it.name} ({formatCurrency(it.unitCost, sym)})</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Quantity</Label>
              <Input type="number" min="1" value={rQty} onChange={(e) => setRQty(e.target.value)} required />
            </div>
            <div>
              <Label>Estimated Unit Price ({sym})</Label>
              <Input type="number" min="1" value={rPrice} onChange={(e) => setRPrice(e.target.value)} required />
            </div>
          </div>
          <div>
            <Label>Business Justification</Label>
            <Textarea value={rJust} onChange={(e) => setRJust(e.target.value)} required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setReqModal(false)}>Cancel</Button>
            <Button type="submit">Submit Requisition</Button>
          </div>
        </form>
      </Modal>

      {/* Convert Requisition to PO */}
      <Modal open={Boolean(convertReqId)} onOpenChange={(v) => !v && setConvertReqId(null)} title="Convert Approved Requisition to PO" maxWidth="max-w-md">
        <div className="space-y-3">
          <Label>Select Approved Supplier</Label>
          <Select value={convertSupplierId} onChange={(e) => setConvertSupplierId(e.target.value)}>
            {db.suppliers.filter((s) => s.status === 'Active').map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.category})</option>
            ))}
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setConvertReqId(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (convertReqId) convertRequisitionToPO(convertReqId, convertSupplierId)
                setConvertReqId(null)
              }}
            >
              Generate Purchase Order
            </Button>
          </div>
        </div>
      </Modal>

      {/* Goods Receipt Modal */}
      <Modal
        open={Boolean(receivePo)}
        onOpenChange={(v) => !v && setReceivePo(null)}
        title={receivePo ? `Receive Goods — ${receivePo.poNumber}` : ''}
        description="Receiving goods automatically updates Inventory & Stores stock levels."
        maxWidth="max-w-sm"
      >
        {receivePo && (
          <div className="space-y-3">
            <div className="text-xs text-slate-600">
              Item: <strong>{receivePo.items[0]?.name}</strong> (Ordered: {receivePo.items[0]?.quantity}, Received:{' '}
              {receivePo.items[0]?.receivedQty})
            </div>
            <div>
              <Label>Quantity Received Now</Label>
              <Input type="number" min="1" value={receiveQty} onChange={(e) => setReceiveQty(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setReceivePo(null)}>Cancel</Button>
              <Button
                onClick={() => {
                  receivePurchaseOrderGoods(receivePo.id, Number(receiveQty) || 1)
                  setReceivePo(null)
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Vendor Modal */}
      <Modal open={supModal} onOpenChange={setSupModal} title="Onboard Fictional Supplier" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createSupplier({
              name: sName,
              category: sCat,
              contactPerson: sContact,
              email: sEmail,
              phone: '+1-555-390-4820',
              location: 'Northbridge Metro',
              status: 'Pending',
              rating: 4.2,
              bankName: 'Meridian Commercial Bank',
              bankAccount: 'MCB-901234',
            })
            setSupModal(false)
            setSName('')
          }}
          className="space-y-3"
        >
          <div>
            <Label>Supplier Name</Label>
            <Input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="e.g., Clearview Equipment Partners" required />
          </div>
          <div>
            <Label>Category</Label>
            <Input value={sCat} onChange={(e) => setSCat(e.target.value)} required />
          </div>
          <div>
            <Label>Contact Person</Label>
            <Input value={sContact} onChange={(e) => setSContact(e.target.value)} required />
          </div>
          <div>
            <Label>Billing Email</Label>
            <Input type="email" value={sEmail} onChange={(e) => setSEmail(e.target.value)} placeholder="billing@vendor.example" required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setSupModal(false)}>Cancel</Button>
            <Button type="submit">Submit Vendor</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
