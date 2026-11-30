import { useState } from 'react'
import { Building2, Calculator, CheckCircle2, Plus, Wrench } from 'lucide-react'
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
} from '@/components/ui/primitives'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { AssetRecord, MaintenanceRecord } from '@/types/erp'

export function AssetsPage() {
  const {
    db,
    can,
    createAsset,
    updateAssetStatus,
    runDepreciationSimulation,
    createMaintenanceTicket,
    completeMaintenanceTicket,
  } = useErp()
  const sym = db.config.currencySymbol
  const [tab, setTab] = useState('register')

  const [assetModal, setAssetModal] = useState(false)
  const [aName, setAName] = useState('')
  const [aCat, setACat] = useState(db.config.assetCategories[0])
  const [aSerial, setASerial] = useState('SN-991042')
  const [aVal, setAVal] = useState('18500')
  const [aLoc, setALoc] = useState(db.config.locations[0])
  const [aDept, setADept] = useState(db.config.departments[0])
  const [aEmpId, setAEmpId] = useState(db.employees[0]?.id || '')

  const [selectedAsset, setSelectedAsset] = useState<AssetRecord | null>(null)
  const [maintModal, setMaintModal] = useState(false)
  const [mAssetId, setMAssetId] = useState(db.assets[0]?.id || '')
  const [mType, setMType] = useState<MaintenanceRecord['type']>('Preventive')
  const [mDesc, setMDesc] = useState('')
  const [mTech, setMTech] = useState('Gavin Mercer')
  const [mDate, setMDate] = useState('2026-12-08')
  const [mCost, setMCost] = useState('450')

  const canCreate = can('assets', 'create')
  const canApprove = can('assets', 'approve')

  const totalBookValue = db.assets.reduce((s, a) => s + a.currentValue, 0)

  const assetColumns: ColumnDef<AssetRecord>[] = [
    { key: 'num', header: 'Asset #', sortable: true, sortValue: (r) => r.assetNumber, render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.assetNumber}</span> },
    { key: 'name', header: 'Asset & Serial', sortable: true, sortValue: (r) => r.name, render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.name}</div><div className="text-[11px] text-slate-500">{r.category} • {r.serialNumber}</div></div> },
    { key: 'loc', header: 'Custodian & Location', render: (r) => <div><div className="text-xs text-slate-800">{r.assignedEmployeeName || 'Unassigned'}</div><div className="text-[11px] text-slate-500">{r.location} • {r.department}</div></div> },
    { key: 'acq', header: 'Acquisition', align: 'right', render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.acquisitionValue, sym)}</span> },
    { key: 'cur', header: 'Net Book Value', align: 'right', sortable: true, sortValue: (r) => r.currentValue, render: (r) => <span className="text-xs font-semibold tabular-nums">{formatCurrency(r.currentValue, sym)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]

  const maintColumns: ColumnDef<MaintenanceRecord>[] = [
    { key: 'tkt', header: 'Work Order', render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.ticketNumber}</span> },
    { key: 'ast', header: 'Asset', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.assetName}</div><div className="text-[11px] text-slate-500">{r.type} • {r.description}</div></div> },
    { key: 'tech', header: 'Technician', render: (r) => <span className="text-xs">{r.technician}</span> },
    { key: 'date', header: 'Scheduled', render: (r) => <span className="text-xs">{formatDate(r.scheduledDate)}</span> },
    { key: 'cost', header: 'Cost', align: 'right', render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.cost, sym)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      render: (r) =>
        r.status !== 'Completed' ? (
          <Button size="sm" variant="success" onClick={() => completeMaintenanceTicket(r.id)}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Complete
          </Button>
        ) : null,
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Assets, Facilities & Maintenance"
        description="Fixed asset lifecycle register, GL capitalization & depreciation simulation, custodian transfers, and preventive maintenance work orders."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Assets & Maintenance' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            {canApprove && (
              <Button variant="outline" size="sm" onClick={runDepreciationSimulation}>
                <Calculator className="h-3.5 w-3.5" /> Run Depreciation (Sim)
              </Button>
            )}
            {canCreate && (
              <>
                <Button variant="outline" size="sm" onClick={() => setMaintModal(true)}>
                  <Wrench className="h-3.5 w-3.5" /> Schedule Maintenance
                </Button>
                <Button size="sm" onClick={() => setAssetModal(true)}>
                  <Plus className="h-3.5 w-3.5" /> Acquire Asset
                </Button>
              </>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4"><div className="text-xs text-slate-500">Total Assets</div><div className="mt-1 text-lg font-bold tabular-nums">{db.assets.length}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Net Book Value</div><div className="mt-1 text-lg font-bold text-[#0f4c81] tabular-nums">{formatCurrency(totalBookValue, sym)}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Under Maintenance</div><div className="mt-1 text-lg font-bold text-amber-700 tabular-nums">{db.assets.filter((a) => a.status === 'Under Maintenance').length}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Open Work Orders</div><div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">{db.maintenanceRecords.filter((m) => m.status !== 'Completed').length}</div></Card>
      </div>

      <TabsBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'register', label: 'Asset Register', badge: db.assets.length },
          { id: 'maintenance', label: 'Maintenance Work Orders', badge: db.maintenanceRecords.length },
        ]}
      />

      {tab === 'register' && (
        <DataTable
          data={db.assets}
          columns={assetColumns}
          rowKey={(r) => r.id}
          onRowClick={(a) => setSelectedAsset(a)}
          exportFilename="nexora-asset-register"
        />
      )}

      {tab === 'maintenance' && (
        <DataTable
          data={db.maintenanceRecords}
          columns={maintColumns}
          rowKey={(r) => r.id}
          exportFilename="nexora-maintenance-orders"
        />
      )}

      {/* Acquire Asset Modal */}
      <Modal open={assetModal} onOpenChange={setAssetModal} title="Capitalize New Enterprise Asset" maxWidth="max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createAsset({
              name: aName,
              category: aCat,
              serialNumber: aSerial,
              acquisitionValue: Number(aVal) || 1000,
              location: aLoc,
              department: aDept,
              assignedEmployeeId: aEmpId,
            })
            setAssetModal(false)
            setAName('')
          }}
          className="space-y-3"
        >
          <div><Label>Asset Name</Label><Input value={aName} onChange={(e) => setAName(e.target.value)} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Category</Label><Select value={aCat} onChange={(e) => setACat(e.target.value)}>{db.config.assetCategories.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
            <div><Label>Serial Number</Label><Input value={aSerial} onChange={(e) => setASerial(e.target.value)} required /></div>
            <div><Label>Acquisition Value ({sym})</Label><Input type="number" min="100" value={aVal} onChange={(e) => setAVal(e.target.value)} required /></div>
            <div><Label>Location</Label><Select value={aLoc} onChange={(e) => setALoc(e.target.value)}>{db.config.locations.map((l) => <option key={l} value={l}>{l}</option>)}</Select></div>
            <div><Label>Department</Label><Select value={aDept} onChange={(e) => setADept(e.target.value)}>{db.config.departments.map((d) => <option key={d} value={d}>{d}</option>)}</Select></div>
            <div><Label>Assigned Custodian</Label><Select value={aEmpId} onChange={(e) => setAEmpId(e.target.value)}>{db.employees.slice(0, 30).map((emp) => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}</Select></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setAssetModal(false)}>Cancel</Button><Button type="submit">Capitalize &amp; Post GL</Button></div>
        </form>
      </Modal>

      {/* Schedule Maintenance Modal */}
      <Modal open={maintModal} onOpenChange={setMaintModal} title="Schedule Asset Maintenance" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createMaintenanceTicket({
              assetId: mAssetId,
              type: mType,
              description: mDesc,
              technician: mTech,
              scheduledDate: mDate,
              cost: Number(mCost) || 0,
            })
            setMaintModal(false)
            setMDesc('')
          }}
          className="space-y-3"
        >
          <div><Label>Asset</Label><Select value={mAssetId} onChange={(e) => setMAssetId(e.target.value)}>{db.assets.slice(0, 30).map((a) => <option key={a.id} value={a.id}>{a.assetNumber} — {a.name}</option>)}</Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Maintenance Type</Label><Select value={mType} onChange={(e) => setMType(e.target.value as MaintenanceRecord['type'])}><option value="Preventive">Preventive</option><option value="Corrective">Corrective</option><option value="Inspection">Inspection</option></Select></div>
            <div><Label>Scheduled Date</Label><Input type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} required /></div>
            <div><Label>Technician</Label><Input value={mTech} onChange={(e) => setMTech(e.target.value)} required /></div>
            <div><Label>Estimated Cost ({sym})</Label><Input type="number" min="0" value={mCost} onChange={(e) => setMCost(e.target.value)} /></div>
          </div>
          <div><Label>Scope of Work</Label><Input value={mDesc} onChange={(e) => setMDesc(e.target.value)} required /></div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setMaintModal(false)}>Cancel</Button><Button type="submit">Create Work Order</Button></div>
        </form>
      </Modal>

      {/* Asset Detail & Lifecycle Modal */}
      <Modal
        open={Boolean(selectedAsset)}
        onOpenChange={(v) => !v && setSelectedAsset(null)}
        title={selectedAsset ? `${selectedAsset.assetNumber} — ${selectedAsset.name}` : ''}
        description={selectedAsset ? `${selectedAsset.category} • ${selectedAsset.location}` : ''}
        maxWidth="max-w-lg"
      >
        {selectedAsset && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedAsset.status} />
              <span className="font-semibold">Book Value: {formatCurrency(selectedAsset.currentValue, sym)}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {canApprove && selectedAsset.status !== 'Disposed' && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      updateAssetStatus(selectedAsset.id, 'Transferred', 'Transferred to Harborview Hub')
                      setSelectedAsset(null)
                    }}
                  >
                    <Building2 className="h-3.5 w-3.5" /> Approve Transfer
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      updateAssetStatus(selectedAsset.id, 'Disposed', 'Approved end-of-life disposal')
                      setSelectedAsset(null)
                    }}
                  >
                    Approve Disposal
                  </Button>
                </>
              )}
            </div>
            <div>
              <div className="font-semibold text-slate-800 mb-1.5">Asset Lifecycle History</div>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {selectedAsset.history.map((h, i) => (
                  <div key={i} className="flex justify-between rounded bg-slate-50 px-3 py-1.5">
                    <span>{h.event}</span>
                    <span className="text-slate-400">{formatDate(h.date)} • {h.actor}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
