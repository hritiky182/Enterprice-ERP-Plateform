import { useState } from 'react'
import { Download, Eye, FileText, Folder, Plus, Upload } from 'lucide-react'
import { useErp } from '@/app/providers/ErpProvider'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type ColumnDef } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button, Input, Label, Modal, Select } from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'
import type { DocumentRecord } from '@/types/erp'

export function DocumentsPage() {
  const { db, can, uploadDocumentSimulation, addDocumentVersion, notifyToast } = useErp()
  const [folderFilter, setFolderFilter] = useState('ALL')
  const [uploadModal, setUploadModal] = useState(false)
  const [dTitle, setDTitle] = useState('')
  const [dFolder, setDFolder] = useState('/Enterprise/Finance')
  const [dCat, setDCat] = useState(db.config.documentCategories[0])
  const [dMod, setDMod] = useState('Finance')
  const [dRef, setDRef] = useState('')
  const [selectedDoc, setSelectedDoc] = useState<DocumentRecord | null>(null)
  const [verNotes, setVerNotes] = useState('')

  const canCreate = can('documents', 'create')
  const folders = Array.from(new Set(db.documents.map((d) => d.folder)))
  const filteredDocs = db.documents.filter((d) => folderFilter === 'ALL' || d.folder === folderFilter)

  const columns: ColumnDef<DocumentRecord>[] = [
    { key: 'num', header: 'Doc #', render: (r) => <span className="font-mono text-xs font-semibold text-[#0f4c81]">{r.docNumber}</span> },
    {
      key: 'title',
      header: 'Document & Folder',
      sortable: true,
      sortValue: (r) => r.title,
      render: (r) => (
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-400 shrink-0" />
          <div>
            <div className="text-xs font-semibold text-slate-900">{r.title}</div>
            <div className="text-[11px] text-slate-500">{r.folder} • {r.mimeLabel} ({r.fileSizeLabel})</div>
          </div>
        </div>
      ),
    },
    { key: 'link', header: 'Linked Record', render: (r) => <span className="text-xs text-slate-600">{r.linkedModule}: {r.linkedRecordRef || '—'}</span> },
    { key: 'ver', header: 'Version', render: (r) => <span className="font-mono text-xs">v{r.version}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="ghost" onClick={() => setSelectedDoc(r)} title="Preview & Versions">
            <Eye className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => notifyToast('Simulated Download', `Downloaded mock file metadata for ${r.docNumber}.`, 'info')}
            title="Download Simulation"
          >
            <Download className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Document Management Repository"
        description="Central controlled document library with folder taxonomy, record linkage, version history, and simulated storage."
        breadcrumbs={[{ label: 'Enterprise', to: '/dashboard' }, { label: 'Documents' }]}
        simulationTag="Simulated Document Storage"
        actions={
          canCreate && (
            <Button size="sm" onClick={() => setUploadModal(true)}>
              <Upload className="h-3.5 w-3.5" /> Upload Document (Simulated)
            </Button>
          )
        }
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFolderFilter('ALL')}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
            folderFilter === 'ALL' ? 'border-[#0f4c81] bg-[#0f4c81] text-white' : 'border-slate-200 bg-white text-slate-700'
          }`}
        >
          <Folder className="h-3.5 w-3.5" /> All Folders ({db.documents.length})
        </button>
        {folders.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFolderFilter(f)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              folderFilter === f ? 'border-[#0f4c81] bg-[#0f4c81] text-white' : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <Folder className="h-3.5 w-3.5" /> {f}
          </button>
        ))}
      </div>

      <DataTable
        data={filteredDocs}
        columns={columns}
        rowKey={(r) => r.id}
        onRowClick={(d) => setSelectedDoc(d)}
        exportFilename="nexora-document-register"
      />

      {/* Upload Simulation Modal */}
      <Modal open={uploadModal} onOpenChange={setUploadModal} title="Upload Document (Simulated)" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            uploadDocumentSimulation({
              title: dTitle,
              folder: dFolder,
              category: dCat,
              linkedModule: dMod,
              linkedRecordRef: dRef || undefined,
              tags: [dMod.toLowerCase(), 'controlled'],
              mimeLabel: 'PDF',
            })
            setUploadModal(false)
            setDTitle('')
          }}
          className="space-y-3"
        >
          <div><Label>Document Title</Label><Input value={dTitle} onChange={(e) => setDTitle(e.target.value)} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Folder</Label>
              <Select value={dFolder} onChange={(e) => setDFolder(e.target.value)}>
                {['/Enterprise/Finance', '/Enterprise/Procurement', '/Enterprise/HR', '/Enterprise/Audit', '/Enterprise/Assets'].map((f) => <option key={f} value={f}>{f}</option>)}
              </Select>
            </div>
            <div>
              <Label>Category</Label>
              <Select value={dCat} onChange={(e) => setDCat(e.target.value)}>
                {db.config.documentCategories.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Linked Module</Label>
              <Select value={dMod} onChange={(e) => setDMod(e.target.value)}>
                {['Finance', 'Procurement', 'HR', 'Audit', 'Assets'].map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
            </div>
            <div><Label>Linked Record Ref</Label><Input value={dRef} onChange={(e) => setDRef(e.target.value)} placeholder="e.g., PO-2026-0001" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setUploadModal(false)}>Cancel</Button>
            <Button type="submit"><Plus className="h-3.5 w-3.5" /> Register Document</Button>
          </div>
        </form>
      </Modal>

      {/* Document Detail & Version History */}
      <Modal
        open={Boolean(selectedDoc)}
        onOpenChange={(v) => !v && setSelectedDoc(null)}
        title={selectedDoc ? `${selectedDoc.docNumber} — ${selectedDoc.title}` : ''}
        description={selectedDoc ? `${selectedDoc.folder} • Version ${selectedDoc.version}` : ''}
        maxWidth="max-w-xl"
      >
        {selectedDoc && (
          <div className="space-y-4 text-xs">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-center">
              <FileText className="h-8 w-8 text-[#0f4c81] mx-auto mb-2" />
              <div className="font-semibold text-slate-900">Simulated Document Preview ({selectedDoc.mimeLabel})</div>
              <div className="text-slate-500 mt-0.5">
                Linked to {selectedDoc.linkedModule} ({selectedDoc.linkedRecordRef || 'General'}) • Uploaded by {selectedDoc.uploadedBy}
              </div>
            </div>

            {canCreate && (
              <div className="flex gap-2">
                <Input
                  value={verNotes}
                  onChange={(e) => setVerNotes(e.target.value)}
                  placeholder="Revision note for new version..."
                  className="h-8 text-xs"
                />
                <Button
                  size="sm"
                  onClick={() => {
                    addDocumentVersion(selectedDoc.id, verNotes || 'Updated revision')
                    setVerNotes('')
                    setSelectedDoc(null)
                  }}
                >
                  Check-in New Version
                </Button>
              </div>
            )}

            <div>
              <div className="font-semibold text-slate-800 mb-1.5">Version History</div>
              <div className="space-y-1">
                {selectedDoc.versions.map((v, i) => (
                  <div key={i} className="flex justify-between rounded bg-slate-50 px-3 py-1.5">
                    <span><strong>v{v.version}</strong> — {v.notes}</span>
                    <span className="text-slate-400">{v.uploadedBy} • {formatDate(v.date)}</span>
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
