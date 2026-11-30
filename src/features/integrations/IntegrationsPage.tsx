import { useState } from 'react'
import { AlertCircle, PlugZap, RefreshCw, RotateCw } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button, Card, CardContent, CardHeader, CardTitle, Modal } from '@/components/ui/primitives'
import { formatDateTime } from '@/lib/utils'
import type { IntegrationEndpoint } from '@/types/erp'

export function IntegrationsPage() {
  const { db, can, retryIntegration, triggerIntegrationSync } = useErp()
  const [selectedEndpoint, setSelectedEndpoint] = useState<IntegrationEndpoint | null>(null)
  const canEdit = can('integrations', 'edit') || can('administration', 'configure')

  return (
    <div className="space-y-5">
      <PageHeader
        title="Integration Management Console"
        description="Simulated external system interfaces with message queue metrics, duplicate protection logs, and retry controls."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Integrations' }]}
        simulationTag="All External Connections Simulated"
      />

      <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-900">
        <strong>Demonstration Control Notice:</strong> External banking, payment clearing, procurement
        portals, identity verification, document object storage, and notification gateways run as
        in-browser simulations using generic system labels.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {db.integrations.map((intg) => (
          <Card key={intg.id} className="flex flex-col justify-between">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <PlugZap className="h-4 w-4 text-[#0f4c81]" />
                  <CardTitle>{intg.name}</CardTitle>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{intg.category}</div>
              </div>
              <StatusBadge status={intg.status} />
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="text-slate-600">{intg.description}</p>
              <div className="grid grid-cols-3 gap-2 rounded-md bg-slate-50 p-2.5 border border-slate-200 text-center">
                <div>
                  <div className="text-[10px] text-slate-500">Processed</div>
                  <div className="font-bold text-slate-900 tabular-nums">{intg.messagesProcessed}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Failed</div>
                  <div className={`font-bold tabular-nums ${intg.failedMessages > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                    {intg.failedMessages}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Retries</div>
                  <div className="font-bold text-slate-900 tabular-nums">{intg.retryCount}</div>
                </div>
              </div>

              {intg.lastError && (
                <div className="flex items-start gap-1.5 rounded bg-rose-50 border border-rose-200 p-2 text-[11px] text-rose-800">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{intg.lastError}</span>
                </div>
              )}

              <div className="text-[11px] text-slate-400">
                Last Sync: {formatDateTime(intg.lastSync)}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={() => setSelectedEndpoint(intg)}>
                  View Logs
                </Button>
                {canEdit && (
                  <Button size="sm" variant="outline" onClick={() => triggerIntegrationSync(intg.id)}>
                    <RefreshCw className="h-3.5 w-3.5" /> Sync
                  </Button>
                )}
                {canEdit && intg.failedMessages > 0 && (
                  <Button size="sm" onClick={() => retryIntegration(intg.id)}>
                    <RotateCw className="h-3.5 w-3.5" /> Retry Failed
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal
        open={Boolean(selectedEndpoint)}
        onOpenChange={(v) => !v && setSelectedEndpoint(null)}
        title={selectedEndpoint ? `${selectedEndpoint.name} — Interface Logs` : ''}
        description="Simulated inbound and outbound transmission log"
        maxWidth="max-w-2xl"
      >
        {selectedEndpoint && (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-md text-xs max-h-80 overflow-y-auto">
            {selectedEndpoint.logs.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div>
                  <div className="font-medium text-slate-900">
                    <span className="font-mono text-[#0f4c81] mr-2">{l.reference}</span>
                    <span className="text-[11px] text-slate-500">[{l.direction}]</span>
                  </div>
                  <div className="text-slate-600 mt-0.5">{l.message}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{formatDateTime(l.timestamp)}</div>
                </div>
                <StatusBadge status={l.status} />
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
