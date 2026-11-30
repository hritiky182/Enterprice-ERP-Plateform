import { useState } from 'react'
import { CheckCircle2, Plus, Truck } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type ColumnDef } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button, Card, Input, Label, Modal, Select, TabsBar } from '@/components/ui/primitives'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { LogisticsShipment, VehicleRecord } from '@/types/erp'

export function LogisticsPage() {
  const { db, can, createVehicle, createShipment, updateShipmentStatus } = useErp()
  const sym = db.config.currencySymbol
  const [tab, setTab] = useState('shipments')

  const [shipModal, setShipModal] = useState(false)
  const [origin, setOrigin] = useState(db.config.locations[0])
  const [dest, setDest] = useState(db.config.locations[1])
  const [carrier, setCarrier] = useState('Nexora Internal Fleet')
  const [itemsSummary, setItemsSummary] = useState('')
  const [weightKg, setWeightKg] = useState('320')

  const [vehModal, setVehModal] = useState(false)
  const [plate, setPlate] = useState('NX-882-EV')
  const [model, setModel] = useState('Commercial Van E-Transit')
  const [driver, setDriver] = useState(db.employees[15]?.fullName || 'Lucas Dalton')

  const canCreate = can('logistics', 'create')

  const shipmentColumns: ColumnDef<LogisticsShipment>[] = [
    { key: 'num', header: 'Shipment #', render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.shipmentNumber}</span> },
    { key: 'route', header: 'Route & Contents', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.origin} → {r.destination}</div><div className="text-[11px] text-slate-500">{r.itemsSummary} ({r.weightKg} kg)</div></div> },
    { key: 'car', header: 'Carrier & Owner', render: (r) => <div><div className="text-xs">{r.carrier}</div><div className="text-[11px] text-slate-500">{r.responsiblePerson}</div></div> },
    { key: 'eta', header: 'ETA', render: (r) => <span className="text-xs">{formatDate(r.etaDate)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      render: (r) =>
        r.status !== 'Delivered' && canCreate ? (
          <Button
            size="sm"
            variant="success"
            onClick={() => updateShipmentStatus(r.id, r.status === 'Dispatched' ? 'In Transit' : 'Delivered')}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {r.status === 'Dispatched' ? 'Mark In Transit' : 'Confirm Delivery'}
          </Button>
        ) : null,
    },
  ]

  const vehicleColumns: ColumnDef<VehicleRecord>[] = [
    { key: 'plate', header: 'Plate #', render: (r) => <span className="font-mono text-xs font-semibold">{r.plateNumber}</span> },
    { key: 'model', header: 'Vehicle Model', render: (r) => <div><div className="text-xs font-semibold text-slate-900">{r.model}</div><div className="text-[11px] text-slate-500">{r.category}</div></div> },
    { key: 'drv', header: 'Assigned Driver', render: (r) => <span className="text-xs">{r.assignedDriver}</span> },
    { key: 'mil', header: 'Mileage', align: 'right', render: (r) => <span className="text-xs tabular-nums">{r.mileage.toLocaleString()} km</span> },
    { key: 'fuel', header: 'Fuel Spend YTD', align: 'right', render: (r) => <span className="text-xs tabular-nums">{formatCurrency(r.fuelSpendYtd, sym)}</span> },
    { key: 'srv', header: 'Next Service', render: (r) => <span className="text-xs">{formatDate(r.nextServiceDate)}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Fleet & Logistics Management"
        description="Corporate vehicle register, service & fuel tracking, dispatch orders, and delivery confirmation."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Fleet & Logistics' }]}
        actions={
          canCreate && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setVehModal(true)}>Register Vehicle</Button>
              <Button size="sm" onClick={() => setShipModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Dispatch Shipment
              </Button>
            </div>
          )
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4"><div className="text-xs text-slate-500">Fleet Vehicles</div><div className="mt-1 text-lg font-bold tabular-nums">{db.vehicles.length}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Available Vehicles</div><div className="mt-1 text-lg font-bold text-emerald-700 tabular-nums">{db.vehicles.filter((v) => v.status === 'Available').length}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Active Shipments</div><div className="mt-1 text-lg font-bold text-[#0f4c81] tabular-nums">{db.shipments.filter((s) => s.status !== 'Delivered').length}</div></Card>
        <Card className="p-4"><div className="text-xs text-slate-500">Delivered Shipments</div><div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">{db.shipments.filter((s) => s.status === 'Delivered').length}</div></Card>
      </div>

      <TabsBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'shipments', label: 'Logistics & Shipments', badge: db.shipments.length },
          { id: 'fleet', label: 'Fleet Register', badge: db.vehicles.length },
        ]}
      />

      {tab === 'shipments' && <DataTable data={db.shipments} columns={shipmentColumns} rowKey={(r) => r.id} exportFilename="nexora-logistics-shipments" />}
      {tab === 'fleet' && <DataTable data={db.vehicles} columns={vehicleColumns} rowKey={(r) => r.id} exportFilename="nexora-fleet-vehicles" />}

      <Modal open={shipModal} onOpenChange={setShipModal} title="Dispatch Logistics Shipment" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createShipment({
              origin,
              destination: dest,
              carrier,
              responsiblePerson: 'Rachel Fletcher',
              dispatchDate: '2026-11-30',
              etaDate: '2026-12-03',
              itemsSummary,
              weightKg: Number(weightKg) || 100,
            })
            setShipModal(false)
            setItemsSummary('')
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Origin</Label><Select value={origin} onChange={(e) => setOrigin(e.target.value)}>{db.config.locations.map((l) => <option key={l} value={l}>{l}</option>)}</Select></div>
            <div><Label>Destination</Label><Select value={dest} onChange={(e) => setDest(e.target.value)}>{db.config.locations.map((l) => <option key={l} value={l}>{l}</option>)}</Select></div>
          </div>
          <div><Label>Carrier</Label><Input value={carrier} onChange={(e) => setCarrier(e.target.value)} required /></div>
          <div><Label>Items Summary</Label><Input value={itemsSummary} onChange={(e) => setItemsSummary(e.target.value)} placeholder="e.g., Network Firewall Appliances (x4)" required /></div>
          <div><Label>Weight (kg)</Label><Input type="number" min="1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} required /></div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setShipModal(false)}>Cancel</Button><Button type="submit"><Truck className="h-3.5 w-3.5" /> Dispatch</Button></div>
        </form>
      </Modal>

      <Modal open={vehModal} onOpenChange={setVehModal} title="Register Fleet Vehicle" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createVehicle({
              plateNumber: plate,
              model,
              category: 'Logistics Cargo',
              assignedDriver: driver,
              department: 'Operations & Logistics',
              status: 'Available',
              mileage: 1200,
              nextServiceDate: '2027-03-15',
              fuelSpendYtd: 0,
            })
            setVehModal(false)
          }}
          className="space-y-3"
        >
          <div><Label>Plate Number</Label><Input value={plate} onChange={(e) => setPlate(e.target.value)} required /></div>
          <div><Label>Model</Label><Input value={model} onChange={(e) => setModel(e.target.value)} required /></div>
          <div><Label>Assigned Driver</Label><Input value={driver} onChange={(e) => setDriver(e.target.value)} required /></div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setVehModal(false)}>Cancel</Button><Button type="submit">Register</Button></div>
        </form>
      </Modal>
    </div>
  )
}
