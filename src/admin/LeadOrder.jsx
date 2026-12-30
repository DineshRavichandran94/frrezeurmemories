import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import {
  ArrowRight, CalendarDays, Check, Clock3, Download, FileSpreadsheet, Filter,
  Lock, Phone, Plus, Search, Trash2, UserCheck, Users
} from 'lucide-react'
import { api, errorMessage, getPagination, getResourceRows, unwrap } from './api'

const statusOptions = ['New Lead', 'Assigned', 'Call Attempted', 'Not Reachable', 'No Response', 'Switched Off', 'Busy', 'Interested', 'Not Interested', 'Call Back Requested', 'Follow-up Required', 'Quotation Shared', 'Waiting for Confirmation', 'Order Confirmed', 'Lost Lead', 'Invalid Number', 'Converted']
const callStatuses = statusOptions.filter((status) => !['New Lead', 'Assigned', 'Converted'].includes(status))
const stageStatuses = ['Locked', 'Pending', 'In Progress', 'Completed', 'Overdue']
const stageLabels = {
  impression_appointment: 'Impression appointment',
  drying_process: 'Drying process',
  painting_work: 'Painting work',
  photo_designing: 'Photo designing',
  required_items: 'Required items',
  frame_work: 'Frame work',
  ready_to_deliver: 'Ready to deliver',
  order_delivered: 'Order delivered'
}
const workflowStageKeys = Object.keys(stageLabels)

function titleCase(value) {
  return String(value || '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString()
}

function formatMoney(value) {
  const number = Number(value)
  return Number.isFinite(number) ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(number) : '—'
}

async function downloadFile(path, filename) {
  try {
    const response = await api.get(path, { responseType: 'blob' })
    const url = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch (error) {
    toast.error(errorMessage(error))
  }
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
    <div><p className="mb-2 text-xs font-medium text-muted">{eyebrow}</p><h1 className="page-title">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p>}</div>
    {action && <div className="flex shrink-0">{action}</div>}
  </div>
}

function LoadingPanel() {
  return <div className="panel p-6 text-sm text-muted">Loading live data…</div>
}

function ErrorPanel({ message, retry }) {
  return <div className="panel p-6"><p className="text-sm font-semibold text-ink">Could not load this data</p><p className="mt-1 text-xs text-muted">{message}</p>{retry && <button className="secondary-button mt-4" onClick={retry}>Try again</button>}</div>
}

function StatusBadge({ value }) {
  const lower = String(value || '').toLowerCase()
  const color = lower.includes('lost') || lower.includes('invalid') || lower.includes('overdue') ? 'bg-[#f8e4e1] text-[#9a554f]'
    : lower.includes('completed') || lower.includes('converted') || lower.includes('confirmed') || lower.includes('delivered') ? 'bg-[#e7eee2] text-[#617158]'
      : lower.includes('pending') || lower.includes('follow') || lower.includes('today') ? 'bg-[#f6eddd] text-[#87683d]'
        : 'bg-[#e8edf2] text-[#60718a]'
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${color}`}>{value || '—'}</span>
}

function useList(path, params = {}) {
  const [state, setState] = useState({ loading: true, error: '', rows: [], pagination: null })
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    let alive = true
    setState((current) => ({ ...current, loading: true, error: '' }))
    api.get(path, { params }).then((response) => {
      const data = unwrap(response)
      if (alive) setState({ loading: false, error: '', rows: getResourceRows(data), pagination: getPagination(response, data, params.page || 1, params.limit || 20, getResourceRows(data).length) })
    }).catch((error) => {
      if (alive) setState({ loading: false, error: errorMessage(error), rows: [], pagination: null })
    })
    return () => { alive = false }
  }, [path, JSON.stringify(params), refresh])
  return { ...state, retry: () => setRefresh((value) => value + 1) }
}

function ListToolbar({ search, setSearch, status, setStatus, statuses, onRefresh }) {
  return <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
    <div className="relative w-full sm:max-w-[340px]"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="field-input !h-10 !pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search…" /></div>
    <div className="flex gap-2">
      {statuses && <label className="relative flex h-10 items-center gap-2 rounded-lg border border-line px-3 text-xs text-muted"><Filter size={14} /><select className="appearance-none bg-transparent pr-4 text-xs text-ink outline-none" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>}
      <button className="secondary-button !h-10" onClick={onRefresh}>Refresh</button>
    </div>
  </div>
}

export function LeadList({ converted = false, telecalling = false }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState(converted ? 'Converted' : '')
  const [page, setPage] = useState(1)
  const [deletingId, setDeletingId] = useState(null)
  const params = useMemo(() => ({ page, limit: 20, search, ...(status && { status }) }), [page, search, status])
  const state = useList('/admin/leads', params)

  async function deleteLead(lead) {
    if (!window.confirm(`Delete lead ${lead.leadId} for ${lead.customerName}? This cannot be undone.`)) return
    setDeletingId(lead.id)
    try {
      await api.delete(`/admin/leads/${lead.id}`)
      toast.success('Lead deleted.')
      state.retry()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setDeletingId(null)
    }
  }

  return <div className="space-y-6">
    <PageHeading eyebrow="Lead Management" title={converted ? 'Converted leads' : telecalling ? 'Telecalling' : 'All leads'} description={converted ? 'Leads already converted to orders.' : telecalling ? 'Manage assigned leads, call outcomes and follow-ups.' : 'Search, filter, edit and export live lead records.'} action={!converted && <div className="flex gap-2"><button className="secondary-button" onClick={() => downloadFile('/admin/leads/export?format=xlsx', 'leads.xlsx')}><Download size={15} /> Excel</button><Link className="secondary-button" to="/leads/import"><FileSpreadsheet size={15} /> Bulk upload</Link><Link className="primary-button" to="/leads/new"><Plus size={15} /> Add lead</Link></div>} />
    <div className="panel overflow-hidden">
      <ListToolbar search={search} setSearch={setSearch} status={status} setStatus={setStatus} statuses={converted ? null : statusOptions} onRefresh={state.retry} />
      {state.loading ? <LoadingPanel /> : state.error ? <ErrorPanel message={state.error} retry={state.retry} /> : <div className="overflow-x-auto">
        <table className="w-full min-w-[850px]"><thead><tr>{['Lead', 'Customer', 'Mobile', 'Product', 'Source', 'Status', 'Follow-up', ''].map((heading) => <th key={heading} className="table-head">{heading}</th>)}</tr></thead>
          <tbody>{state.rows.map((lead) => <tr key={lead.id} className="table-row">
            <td className="table-cell font-medium">{lead.leadId}</td><td className="table-cell">{lead.customerName}</td><td className="table-cell">{lead.mobile}</td><td className="table-cell">{lead.requiredProduct}</td><td className="table-cell">{lead.leadSource}</td><td className="table-cell"><StatusBadge value={lead.status} /></td><td className="table-cell">{formatDate(lead.nextFollowUpAt)}</td>
            <td className="table-cell">
              <div className="flex items-center justify-end gap-1">
                <button type="button" className="icon-button !h-8 !w-8 text-[#ad6049]" onClick={() => deleteLead(lead)} disabled={deletingId === lead.id} aria-label={`Delete ${lead.customerName}`}>
                  {deletingId === lead.id ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Trash2 size={14} />}
                </button>
                <Link className="icon-button !h-8 !w-8" to={`/leads/${lead.id}`} aria-label={`Open ${lead.customerName}`}><ArrowRight size={14} /></Link>
              </div>
            </td>
          </tr>)}</tbody>
        </table>
        {!state.rows.length && <p className="p-6 text-sm text-muted">No leads match these filters.</p>}
      </div>}
    </div>
  </div>
}

export function LeadForm() {
  const { recordId } = useParams()
  const editing = Boolean(recordId)
  const navigate = useNavigate()
  const [staff, setStaff] = useState([])
  const [saving, setSaving] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: { status: 'New Lead' } })
  useEffect(() => {
    Promise.all([
      api.get('/admin/staff'),
      editing ? api.get(`/admin/leads/${recordId}`) : Promise.resolve(null)
    ]).then(([staffResponse, leadResponse]) => {
      setStaff(getResourceRows(unwrap(staffResponse)))
      if (leadResponse) reset(unwrap(leadResponse))
    }).catch((error) => toast.error(errorMessage(error)))
  }, [editing, recordId, reset])
  const submit = async (values) => {
    setSaving(true)
    try {
      if (editing) await api.patch(`/admin/leads/${recordId}`, values)
      else await api.post('/admin/leads', values)
      toast.success(editing ? 'Lead updated.' : 'Lead created.')
      navigate('/leads')
    } catch (error) { toast.error(errorMessage(error)) } finally { setSaving(false) }
  }
  return <div className="space-y-6">
    <PageHeading eyebrow="Lead Management" title={editing ? 'Edit lead' : 'Add new lead'} description="Create or update a lead for telecalling and follow-up." />
    <form onSubmit={handleSubmit(submit)} className="panel max-w-[900px] p-5 sm:p-7">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="field-label">Customer name<input className="field-input mt-2" {...register('customerName', { required: true })} />{errors.customerName && <span className="field-error">Customer name is required.</span>}</label>
        <label className="field-label">Mobile number<input className="field-input mt-2" {...register('mobile', { required: true })} />{errors.mobile && <span className="field-error">Mobile number is required.</span>}</label>
        <label className="field-label">Alternative mobile<input className="field-input mt-2" {...register('alternateMobile')} /></label>
        <label className="field-label">WhatsApp number<input className="field-input mt-2" {...register('whatsapp')} /></label>
        <label className="field-label">Email address<input className="field-input mt-2" type="email" {...register('email')} /></label>
        <label className="field-label">Location / address<input className="field-input mt-2" {...register('address')} /></label>
        <label className="field-label">Required product / service<input className="field-input mt-2" {...register('requiredProduct', { required: true })} /></label>
        <label className="field-label">Lead source<input className="field-input mt-2" {...register('leadSource', { required: true })} /></label>
        <label className="field-label">Assigned telecaller<select className="field-input mt-2" {...register('assignedTo')}><option value="">Unassigned</option>{staff.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></label>
        <label className="field-label">Lead status<select className="field-input mt-2" {...register('status')}>{statusOptions.map((status) => <option key={status}>{status}</option>)}</select></label>
        <label className="field-label">Next follow-up<input className="field-input mt-2" type="datetime-local" {...register('nextFollowUpAt')} /></label>
        <label className="field-label sm:col-span-2">Customer requirements<textarea className="field-input mt-2 !h-auto py-3" rows="4" {...register('requirements')} /></label>
        <label className="field-label sm:col-span-2">Remarks / notes<textarea className="field-input mt-2 !h-auto py-3" rows="3" {...register('remarks')} /></label>
      </div>
      <div className="mt-6 flex justify-end gap-2 border-t border-line pt-5"><button type="button" className="secondary-button" onClick={() => navigate(-1)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create lead'}</button></div>
    </form>
  </div>
}

export function LeadDetail() {
  const { recordId } = useParams()
  const [lead, setLead] = useState(null)
  const [staff, setStaff] = useState([])
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const callForm = useForm()
  const orderForm = useForm({ defaultValues: { customerName: lead?.customerName || '', mobile: lead?.mobile || '', productService: lead?.requiredProduct || '' } })
  useEffect(() => {
    let alive = true
    Promise.all([api.get(`/admin/leads/${recordId}`), api.get('/admin/staff')]).then(([leadResponse, staffResponse]) => {
      if (alive) {
        const data = unwrap(leadResponse)
        setLead(data)
        setStaff(getResourceRows(unwrap(staffResponse)))
        orderForm.reset({ customerName: data.customerName, mobile: data.mobile, productService: data.requiredProduct })
      }
    }).catch((failure) => { if (alive) setError(errorMessage(failure)) })
    return () => { alive = false }
  }, [recordId, refresh])
  const saveCall = async (values) => {
    const { followUpAt: _followUpAt, ...call } = values
    try { await api.post(`/admin/leads/${recordId}/calls`, call); toast.success('Call recorded.'); setRefresh((value) => value + 1); callForm.reset() } catch (failure) { toast.error(errorMessage(failure)) }
  }
  const scheduleFollowup = async () => {
    const followUpAt = callForm.getValues('followUpAt')
    try {
      const date = new Date(followUpAt)
      if (!followUpAt || Number.isNaN(date.getTime())) throw new Error('Choose a valid date and time.')
      await api.post(`/admin/leads/${recordId}/followups`, { followUpAt: date.toISOString() })
      toast.success('Follow-up scheduled.')
      setRefresh((value) => value + 1)
      callForm.setValue('followUpAt', '')
    } catch (failure) { toast.error(errorMessage(failure)) }
  }
  const convert = async (values) => {
    try { const response = await api.post(`/admin/leads/${recordId}/convert`, values); const order = unwrap(response); toast.success('Lead converted to order.'); window.location.assign(`/admin/orders/${order.id}`) } catch (failure) { toast.error(errorMessage(failure)) }
  }
  if (error) return <ErrorPanel message={error} retry={() => setRefresh((value) => value + 1)} />
  if (!lead) return <LoadingPanel />
  return <div className="space-y-6">
    <PageHeading eyebrow="Lead details" title={lead.customerName} description={`${lead.leadId} · ${lead.mobile}`} action={<div className="flex gap-2"><Link className="secondary-button" to={`/leads/${recordId}/edit`}>Edit lead</Link><button className="danger-button" onClick={async () => { if (!window.confirm('Delete this lead?')) return; try { await api.delete(`/admin/leads/${recordId}`); toast.success('Lead deleted.'); window.location.assign('/admin/leads') } catch (failure) { toast.error(errorMessage(failure)) } }}>Delete</button><Link className="secondary-button" to="/leads">Back to leads</Link></div>} />
    <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
      <div className="panel p-5"><h2 className="section-title">Customer information</h2><dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2"><Info label="Mobile" value={lead.mobile} /><Info label="WhatsApp" value={lead.whatsapp} /><Info label="Email" value={lead.email} /><Info label="Source" value={lead.leadSource} /><Info label="Product" value={lead.requiredProduct} /><Info label="Status" value={lead.status} /><Info label="Address" value={lead.address} /><Info label="Next follow-up" value={formatDate(lead.nextFollowUpAt)} /></dl></div>
      <form onSubmit={callForm.handleSubmit(saveCall)} className="panel p-5"><h2 className="section-title">Record call</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="field-label">Call status<select className="field-input mt-2" {...callForm.register('callStatus', { required: true })}><option value="">Choose status</option>{callStatuses.map((status) => <option key={status}>{status}</option>)}</select></label><label className="field-label sm:col-span-2">Remarks<textarea className="field-input mt-2 !h-auto py-3" rows="3" {...callForm.register('remarks')} /></label><label className="field-label sm:col-span-2">Schedule follow-up<input className="field-input mt-2" type="datetime-local" {...callForm.register('followUpAt')} /></label></div><div className="mt-4 flex flex-wrap gap-2"><button type="button" className="secondary-button" onClick={scheduleFollowup}><CalendarDays size={15} /> Schedule follow-up</button><button className="primary-button"><Phone size={15} /> Save call</button></div></form>
    </section>
    <section>
      <div className="panel p-5"><h2 className="section-title">Call history</h2><div className="mt-4 space-y-3">{lead.calls?.length ? lead.calls.map((call) => <div key={call.id} className="rounded-lg border border-line p-3"><div className="flex items-center justify-between"><StatusBadge value={call.callStatus} /><span className="text-[10px] text-muted">{formatDate(call.callAt)}</span></div><p className="mt-2 text-xs text-muted">{call.remarks || 'No remarks.'}</p></div>) : <p className="text-xs text-muted">No calls recorded.</p>}</div></div>
    </section>
    {lead.status !== 'Converted' && <form onSubmit={orderForm.handleSubmit(convert)} className="panel p-5"><h2 className="section-title">Convert to order</h2><p className="mt-1 text-xs text-muted">Confirm the order details to create a unique order and preserve the lead history.</p><input type="hidden" {...orderForm.register('customerName')} /><input type="hidden" {...orderForm.register('mobile')} /><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="field-label">Product / service<input className="field-input mt-2" defaultValue={lead.requiredProduct} {...orderForm.register('productService', { required: true })} /></label><label className="field-label">Order amount<input className="field-input mt-2" type="number" min="0" step="0.01" {...orderForm.register('orderAmount', { required: true })} /></label><label className="field-label">Discount<input className="field-input mt-2" type="number" min="0" step="0.01" {...orderForm.register('discount')} /></label><label className="field-label">Final amount<input className="field-input mt-2" type="number" min="0" step="0.01" {...orderForm.register('finalAmount', { required: true })} /></label><label className="field-label">Advance payment<input className="field-input mt-2" type="number" min="0" step="0.01" {...orderForm.register('advancePayment')} /></label><label className="field-label">Balance amount<input className="field-input mt-2" type="number" min="0" step="0.01" {...orderForm.register('balanceAmount')} /></label><label className="field-label">Payment method<input className="field-input mt-2" {...orderForm.register('paymentMethod')} /></label><label className="field-label">Impression date and time<input className="field-input mt-2" type="datetime-local" {...orderForm.register('impressionAt')} /></label><label className="field-label">Expected delivery<input className="field-input mt-2" type="datetime-local" {...orderForm.register('expectedDeliveryAt')} /></label><label className="field-label sm:col-span-2">Special requirements<textarea className="field-input mt-2 !h-auto py-3" rows="3" {...orderForm.register('specialRequirements')} /></label></div><button className="primary-button mt-5"><Check size={15} /> Confirm and create order</button></form>}
  </div>
}

function Info({ label, value }) {
  return <div><dt className="text-muted">{label}</dt><dd className="mt-1 break-words font-medium text-ink">{value || '—'}</dd></div>
}

export function LeadImport() {
  const [file, setFile] = useState(null)
  const [mapping, setMapping] = useState({})
  const [preview, setPreview] = useState(null)
  const [duplicateMode, setDuplicateMode] = useState('skip')
  const [busy, setBusy] = useState(false)
  const fields = ['customerName', 'mobile', 'alternateMobile', 'whatsapp', 'email', 'address', 'requiredProduct', 'leadSource', 'assignedTo', 'status', 'nextFollowUpAt', 'requirements', 'remarks']
  const previewImport = async () => {
    if (!file) return toast.error('Choose a CSV, XLS, or XLSX file.')
    const payload = new FormData()
    payload.append('file', file)
    payload.append('mapping', JSON.stringify(mapping))
    setBusy(true)
    try { const response = await api.post('/admin/leads/import-preview', payload); setPreview(unwrap(response)); toast.success('Preview generated.') } catch (error) { toast.error(errorMessage(error)) } finally { setBusy(false) }
  }
  const commitImport = async () => {
    if (!preview) return
    const payload = new FormData()
    payload.append('file', file)
    payload.append('mapping', JSON.stringify(mapping))
    payload.append('duplicateMode', duplicateMode)
    setBusy(true)
    try { const response = await api.post('/admin/leads/import', payload); const result = unwrap(response); toast.success(`${result.created} created, ${result.updated} updated, ${result.failed} failed.`) } catch (error) { toast.error(errorMessage(error)) } finally { setBusy(false) }
  }
  return <div className="space-y-6">
    <PageHeading eyebrow="Lead Management" title="Bulk lead upload" description="Upload CSV, XLS, or XLSX. Preview and validate records before importing." action={<button className="secondary-button" onClick={() => downloadFile('/admin/leads/template', 'lead-import-template.xlsx')}><Download size={15} /> Download template</button>} />
    <div className="panel max-w-[900px] p-5 sm:p-7">
      <label className="field-label">Excel or CSV file<input className="field-input mt-2 !h-auto py-3" type="file" accept=".csv,.xls,.xlsx" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">{fields.map((field) => <label key={field} className="field-label">{titleCase(field)}<input className="field-input mt-2" placeholder="Column name" value={mapping[field] || ''} onChange={(event) => setMapping((current) => ({ ...current, [field]: event.target.value }))} /></label>)}</div>
      <div className="mt-5 flex flex-wrap gap-2"><button className="primary-button" disabled={busy} onClick={previewImport}><FileSpreadsheet size={15} /> Preview import</button><select className="field-input !w-auto" value={duplicateMode} onChange={(event) => setDuplicateMode(event.target.value)}><option value="skip">Skip duplicate leads</option><option value="update">Update duplicate leads</option></select>{preview && <button className="secondary-button" disabled={busy} onClick={commitImport}><Check size={15} /> Import records</button>}</div>
      {preview && <div className="mt-6 rounded-lg border border-line p-4"><p className="text-sm font-semibold">{preview.total} rows · {preview.valid} valid · {preview.duplicates} duplicates</p><div className="mt-3 max-h-72 overflow-auto">{preview.rows.map((row) => <div key={row.row} className="border-t border-line py-3 text-xs"><span className="font-semibold">Row {row.row}</span><span className="ml-3 text-muted">{row.errors.length ? row.errors.join(', ') : row.duplicate ? 'Duplicate mobile number' : 'Ready'}</span></div>)}</div></div>}
    </div>
  </div>
}

export function Followups() {
  const [bucket, setBucket] = useState('today')
  const [page, setPage] = useState(1)
  const params = useMemo(() => ({ page, limit: 20, bucket, ...(bucket === 'completed' && { status: 'completed' }) }), [page, bucket])
  const state = useList('/admin/followups', params)
  const update = async (id, status) => {
    try { await api.patch(`/admin/followups/${id}`, { status }); toast.success('Follow-up updated.'); state.retry() } catch (error) { toast.error(errorMessage(error)) }
  }
  return <div className="space-y-6">
    <PageHeading eyebrow="Lead Management" title="Follow-up & reminders" description="Stored reminders remain available after refresh." />
    <div className="panel overflow-hidden"><div className="flex flex-wrap gap-2 border-b border-line p-4">{['today', 'upcoming', 'overdue', 'completed'].map((item) => <button key={item} className={bucket === item ? 'primary-button' : 'secondary-button'} onClick={() => setBucket(item)}>{titleCase(item)}</button>)}</div>
      {state.loading ? <LoadingPanel /> : state.error ? <ErrorPanel message={state.error} retry={state.retry} /> : <div className="divide-y divide-line">{state.rows.map((item) => <div key={item.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold">{item.lead?.customerName || 'Lead'}</p><p className="mt-1 text-xs text-muted">{item.lead?.mobile} · {formatDate(item.followUpAt)}</p><p className="mt-1 text-xs text-muted">{item.notes || 'No notes.'}</p></div><div className="flex gap-2"><button className="secondary-button" onClick={() => update(item.id, 'completed')}><Check size={14} /> Complete</button><button className="secondary-button" onClick={() => update(item.id, 'snoozed')}>Snooze</button></div></div>)}</div>}
    </div>
  </div>
}

export function OrderList({ view = 'all' }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const params = useMemo(() => ({
    page, limit: 20, search,
    ...(status && { status }),
    ...(view === 'impression' && { stage: 'impression_appointment' }),
    ...(view === 'production' && { status: 'In Production' }),
    ...(view === 'upcoming' && { status: 'Ready to Deliver' }),
    ...(view === 'completed' && { status: 'Completed' })
  }), [page, search, status, view])
  const state = useList('/admin/orders', params)
  const title = view === 'impression' ? 'Impression appointments' : view === 'production' ? 'Production tracking' : view === 'upcoming' ? 'Upcoming deliveries' : view === 'completed' ? 'Completed orders' : 'All orders'
  return <div className="space-y-6">
    <PageHeading eyebrow="Order Management" title={title} description="Live order records and stage tracking." action={<Link className="primary-button" to="/orders/new"><Plus size={15} /> Add order</Link>} />
    <div className="panel overflow-hidden"><ListToolbar search={search} setSearch={setSearch} status={status} setStatus={setStatus} statuses={['In Production', 'Ready to Deliver', 'Completed', 'Cancelled']} onRefresh={state.retry} />
      {state.loading ? <LoadingPanel /> : state.error ? <ErrorPanel message={state.error} retry={state.retry} /> : <div className="overflow-x-auto"><table className="w-full min-w-[850px]"><thead><tr>{['Order', 'Customer', 'Product', 'Amount', 'Stage', 'Progress', 'Delivery', ''].map((heading) => <th key={heading} className="table-head">{heading}</th>)}</tr></thead><tbody>{state.rows.map((order) => <tr key={order.id} className="table-row"><td className="table-cell font-medium">{order.orderId}</td><td className="table-cell">{order.customerName}</td><td className="table-cell">{order.productService}</td><td className="table-cell">{formatMoney(order.finalAmount)}</td><td className="table-cell">{stageLabels[order.currentStage] || titleCase(order.currentStage)}</td><td className="table-cell">{order.progress}%</td><td className="table-cell">{formatDate(order.expectedDeliveryAt)}</td><td className="table-cell"><Link className="icon-button !h-8 !w-8" to={`/orders/${order.id}`}><ArrowRight size={14} /></Link></td></tr>)}</tbody></table></div>}
    </div>
  </div>
}

export function OrderForm() {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const { register, handleSubmit } = useForm()
  const submit = async (values) => {
    setSaving(true)
    try {
      await api.post('/admin/orders', values)
      toast.success('Order created.')
      navigate('/orders')
    } catch (error) { toast.error(errorMessage(error)) } finally { setSaving(false) }
  }
  return <div className="space-y-6"><PageHeading eyebrow="Order Management" title="Add order" description="Create an order and start its production stages." /><form onSubmit={handleSubmit(submit)} className="panel max-w-[900px] p-5 sm:p-7"><div className="grid gap-5 sm:grid-cols-2"><label className="field-label">Customer name<input className="field-input mt-2" {...register('customerName', { required: true })} /></label><label className="field-label">Mobile number<input className="field-input mt-2" {...register('mobile', { required: true })} /></label><label className="field-label">Email<input className="field-input mt-2" type="email" {...register('email')} /></label><label className="field-label">WhatsApp<input className="field-input mt-2" {...register('whatsapp')} /></label><label className="field-label sm:col-span-2">Address<input className="field-input mt-2" {...register('address')} /></label><label className="field-label">Product / service<input className="field-input mt-2" {...register('productService', { required: true })} /></label><label className="field-label">Payment method<input className="field-input mt-2" {...register('paymentMethod')} /></label><label className="field-label">Order amount<input className="field-input mt-2" type="number" min="0" step="0.01" {...register('orderAmount')} /></label><label className="field-label">Discount<input className="field-input mt-2" type="number" min="0" step="0.01" {...register('discount')} /></label><label className="field-label">Final amount<input className="field-input mt-2" type="number" min="0" step="0.01" {...register('finalAmount')} /></label><label className="field-label">Advance payment<input className="field-input mt-2" type="number" min="0" step="0.01" {...register('advancePayment')} /></label><label className="field-label">Balance amount<input className="field-input mt-2" type="number" min="0" step="0.01" {...register('balanceAmount')} /></label><label className="field-label">Impression date and time<input className="field-input mt-2" type="datetime-local" {...register('impressionAt')} /></label><label className="field-label">Expected delivery<input className="field-input mt-2" type="datetime-local" {...register('expectedDeliveryAt')} /></label><label className="field-label sm:col-span-2">Order description<textarea className="field-input mt-2 !h-auto py-3" rows="3" {...register('orderDescription')} /></label><label className="field-label sm:col-span-2">Special requirements<textarea className="field-input mt-2 !h-auto py-3" rows="3" {...register('specialRequirements')} /></label></div><div className="mt-6 flex justify-end gap-2 border-t border-line pt-5"><button type="button" className="secondary-button" onClick={() => navigate(-1)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Create order'}</button></div></form></div>
}

export function OrderDetail() {
  const { recordId } = useParams()
  const [order, setOrder] = useState(null)
  const [staff, setStaff] = useState([])
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    let alive = true
    Promise.all([api.get(`/admin/orders/${recordId}`), api.get('/admin/staff')]).then(([orderResponse, staffResponse]) => {
      if (alive) {
        setOrder(unwrap(orderResponse))
        setStaff(getResourceRows(unwrap(staffResponse)))
      }
    }).catch((failure) => { if (alive) setError(errorMessage(failure)) })
    return () => { alive = false }
  }, [recordId, refresh])
  const updateStage = async (stageKey, values) => {
    const payload = { ...values }
    for (const field of ['assignedTo', 'startAt', 'completionAt', 'remarks']) {
      if (payload[field] === '' || payload[field] === undefined) delete payload[field]
    }
    for (const field of ['startAt', 'completionAt']) {
      if (payload[field]) payload[field] = new Date(payload[field]).toISOString()
    }
    payload.data = Object.fromEntries(Object.entries(payload.data || {}).map(([key, value]) => [
      key,
      typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
        ? new Date(value).toISOString()
        : value
    ]))
    try { await api.patch(`/admin/orders/${recordId}/stages/${stageKey}`, payload); toast.success('Stage updated.'); setRefresh((value) => value + 1) } catch (failure) { toast.error(errorMessage(failure)) }
  }
  if (error) return <ErrorPanel message={error} retry={() => setRefresh((value) => value + 1)} />
  if (!order) return <LoadingPanel />
  return <div className="space-y-6">
    <PageHeading eyebrow="Order Management" title={order.orderId} description={`${order.customerName} · ${order.mobile}`} action={<Link className="secondary-button" to="/orders">Back to orders</Link>} />
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Status', order.status], ['Progress', `${order.progress}%`], ['Final amount', formatMoney(order.finalAmount)], ['Balance', formatMoney(order.balanceAmount)]].map(([label, value]) => <div key={label} className="panel p-4"><p className="text-xs text-muted">{label}</p><p className="mt-2 text-lg font-semibold">{value}</p></div>)}</section>
    <section className="panel p-5">
      <div className="mb-5 flex items-center justify-between"><div><h2 className="section-title">Order progress</h2><p className="mt-1 text-xs text-muted">Complete stages in sequence to move this order forward.</p></div><strong className="text-sm text-forest">{order.progress}%</strong></div>
      <div className="grid gap-2 sm:grid-cols-4 xl:grid-cols-8">
        {workflowStageKeys.map((key, index) => {
          const stage = order.stages?.find((item) => item.stageKey === key)
          const completed = stage?.status === 'Completed'
          const active = order.currentStage === key && !completed
          return <div key={key} className={`rounded-lg border p-3 text-center ${completed ? 'border-[#bcd2bd] bg-[#eef5ed]' : active ? 'border-[#99bcc5] bg-[#edf5f7]' : 'border-line bg-[#f7f7f5]'}`}>
            <div className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full ${completed ? 'bg-[#617158] text-white' : active ? 'bg-forest text-white' : 'bg-[#dfe3e4] text-[#7a858a]'}`}>{completed ? <Check size={14} /> : stage?.status === 'Locked' ? <Lock size={12} /> : index + 1}</div>
            <p className="mt-2 text-[10px] font-semibold leading-tight">{stageLabels[key]}</p>
          </div>
        })}
      </div>
    </section>
    <section className="grid gap-5 xl:grid-cols-2"><div className="panel p-5"><h2 className="section-title">Customer information</h2><dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2"><Info label="Mobile" value={order.mobile} /><Info label="Email" value={order.email} /><Info label="Address" value={order.address} /><Info label="Product" value={order.productService} /><Info label="Impression" value={formatDate(order.impressionAt)} /><Info label="Expected delivery" value={formatDate(order.expectedDeliveryAt)} /></dl></div><div className="panel p-5"><h2 className="section-title">Payment summary</h2><dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2"><Info label="Order amount" value={formatMoney(order.orderAmount)} /><Info label="Discount" value={formatMoney(order.discount)} /><Info label="Final amount" value={formatMoney(order.finalAmount)} /><Info label="Advance" value={formatMoney(order.advancePayment)} /><Info label="Balance" value={formatMoney(order.balanceAmount)} /><Info label="Method" value={order.paymentMethod} /></dl></div></section>
    <section className="space-y-4"><h2 className="section-title">Production stages</h2>{workflowStageKeys.map((key) => {
      const stage = order.stages?.find((item) => item.stageKey === key)
      return stage ? <StageCard key={key} stage={stage} staff={staff} active={order.currentStage === key} onSave={updateStage} /> : null
    })}</section>
    <OrderTools order={order} onUpdated={() => setRefresh((value) => value + 1)} />
  </div>
}

function OrderTools({ order, onUpdated }) {
  const itemForm = useForm()
  const paymentForm = useForm()
  const deliveryForm = useForm()
  const attachmentForm = useForm()
  const post = async (path, values, success) => {
    try { await api.post(path, values); toast.success(success); onUpdated() } catch (error) { toast.error(errorMessage(error)) }
  }
  return <section className="grid gap-5 xl:grid-cols-2">
    <form onSubmit={itemForm.handleSubmit((values) => post(`/admin/orders/${order.id}/items`, values, 'Required item added.'))} className="panel p-5"><h2 className="section-title">Required items</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="field-label sm:col-span-2">Item name<input className="field-input mt-2" {...itemForm.register('itemName', { required: true })} /></label><label className="field-label">Required quantity<input className="field-input mt-2" type="number" min="1" {...itemForm.register('requiredQuantity')} /></label><label className="field-label">Available quantity<input className="field-input mt-2" type="number" min="0" {...itemForm.register('availableQuantity')} /></label><label className="field-label sm:col-span-2">Status<select className="field-input mt-2" {...itemForm.register('status')}><option>Pending</option><option>Available</option><option>Ordered</option><option>Received</option></select></label></div><button className="secondary-button mt-4"><Plus size={14} /> Add item</button><div className="mt-4 space-y-2">{order.items?.map((item) => <div key={item.id} className="rounded-lg border border-line p-3 text-xs"><strong>{item.itemName}</strong><span className="ml-2 text-muted">{item.availableQuantity}/{item.requiredQuantity} available</span></div>)}</div></form>
    <form onSubmit={paymentForm.handleSubmit((values) => post(`/admin/orders/${order.id}/payments`, values, 'Payment recorded.'))} className="panel p-5"><h2 className="section-title">Payments</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="field-label">Amount<input className="field-input mt-2" type="number" min="0.01" step="0.01" {...paymentForm.register('amount', { required: true })} /></label><label className="field-label">Method<select className="field-input mt-2" {...paymentForm.register('method', { required: true })}><option>UPI</option><option>Cash</option><option>Card</option><option>Bank Transfer</option></select></label><label className="field-label sm:col-span-2">Reference<input className="field-input mt-2" {...paymentForm.register('reference')} /></label></div><button className="secondary-button mt-4"><Plus size={14} /> Record payment</button><div className="mt-4 space-y-2">{order.payments?.map((payment) => <div key={payment.id} className="rounded-lg border border-line p-3 text-xs"><strong>{formatMoney(payment.amount)}</strong><span className="ml-2 text-muted">{payment.method} · {formatDate(payment.paidAt)}</span></div>)}</div></form>
    <form onSubmit={deliveryForm.handleSubmit((values) => post(`/admin/orders/${order.id}/deliveries`, values, 'Delivery details saved.'))} className="panel p-5"><h2 className="section-title">Delivery scheduling</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="field-label">Scheduled date and time<input className="field-input mt-2" type="datetime-local" {...deliveryForm.register('scheduledAt')} /></label><label className="field-label">Delivery method<select className="field-input mt-2" {...deliveryForm.register('method')}><option>Direct Delivery</option><option>Courier</option><option>Customer Pickup</option></select></label><label className="field-label">Status<select className="field-input mt-2" {...deliveryForm.register('status')}><option>Scheduled</option><option>In Transit</option><option>Delivered</option><option>Cancelled</option></select></label><label className="field-label">Pending balance<input className="field-input mt-2" type="number" min="0" step="0.01" {...deliveryForm.register('pendingBalance')} /></label><label className="field-label sm:col-span-2">Delivery address<input className="field-input mt-2" {...deliveryForm.register('address')} /></label></div><button className="secondary-button mt-4"><CalendarDays size={14} /> Save delivery</button></form>
    <form onSubmit={attachmentForm.handleSubmit((values) => post(`/admin/orders/${order.id}/attachments`, values, 'Attachment added.'))} className="panel p-5"><h2 className="section-title">Images & documents</h2><div className="mt-4 grid gap-3"><label className="field-label">Name<input className="field-input mt-2" {...attachmentForm.register('name', { required: true })} /></label><label className="field-label">URL<input className="field-input mt-2" type="url" {...attachmentForm.register('url', { required: true })} /></label><label className="field-label">Stage<select className="field-input mt-2" {...attachmentForm.register('stageKey')}><option value="">General</option>{Object.entries(stageLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label></div><button className="secondary-button mt-4"><Plus size={14} /> Add attachment</button><div className="mt-4 space-y-2">{order.attachments?.map((attachment) => <a key={attachment.id} className="block rounded-lg border border-line p-3 text-xs text-ink hover:bg-[#faf7f2]" href={attachment.url} target="_blank" rel="noreferrer">{attachment.name}</a>)}</div></form>
  </section>
}

function StageCard({ stage, staff, active, onSave }) {
  const completed = stage.status === 'Completed'
  const locked = stage.status === 'Locked'
  const normalizedStatus = stageStatuses.includes(stage.status) ? stage.status : 'Pending'
  const effectiveStatus = stage.status === 'Pending' && stage.data?.expectedCompletionAt && new Date(stage.data.expectedCompletionAt) < new Date() ? 'Overdue' : stage.status
  const { register, handleSubmit } = useForm({
    defaultValues: {
      status: normalizedStatus,
      assignedTo: stage.assignedTo || '',
      startAt: stage.startAt ? new Date(stage.startAt).toISOString().slice(0, 16) : '',
      completionAt: stage.completionAt ? new Date(stage.completionAt).toISOString().slice(0, 16) : '',
      remarks: stage.remarks || '',
      data: stage.data || {}
    }
  })
  const submit = async (values) => {
    if (completed || locked) return
    await onSave(stage.stageKey, values)
  }
  const complete = async () => {
    if (!window.confirm(`Mark ${stageLabels[stage.stageKey]} as completed?`)) return
    const values = handleSubmit((data) => onSave(stage.stageKey, { ...data, status: 'Completed', completionAt: data.completionAt || new Date().toISOString() }))
    await values()
  }
  const reopen = async () => {
    const reason = window.prompt(`Reason for reopening ${stageLabels[stage.stageKey]}:`)
    if (!reason || reason.trim().length < 10) {
      if (reason !== null) toast.error('Enter a reason of at least 10 characters.')
      return
    }
    await onSave(stage.stageKey, { action: 'reopen', reopenReason: reason.trim() })
  }
  return <form onSubmit={handleSubmit(submit)} className={`panel p-5 ${active ? 'ring-2 ring-[#99bcc5]/60' : ''}`}>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h3 className="text-sm font-semibold">{stageLabels[stage.stageKey] || titleCase(stage.stageKey)}</h3><p className="mt-1 text-xs text-muted">{completed ? 'Completed — read-only' : locked ? 'Locked until the previous stage is completed' : active ? 'Current active stage' : 'Upcoming stage'}</p></div>
      <StatusBadge value={effectiveStatus} />
    </div>
    <fieldset disabled={completed || locked} className="mt-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="field-label">Assigned employee<select className="field-input mt-2" {...register('assignedTo')}><option value="">Unassigned</option>{staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        <label className="field-label">Start date and time<input className="field-input mt-2" type="datetime-local" {...register('startAt')} /></label>
        <label className="field-label">Expected completion date<input className="field-input mt-2" type="datetime-local" {...register('data.expectedCompletionAt')} /></label>
        <label className="field-label">Actual completion date and time<input className="field-input mt-2" type="datetime-local" disabled={!active} {...register('completionAt')} /></label>
        <label className="field-label">Status<select className="field-input mt-2" {...register('status')}>{stageStatuses.filter((status) => status !== 'Locked').map((status) => <option key={status}>{status}</option>)}</select></label>
        <label className="field-label sm:col-span-2">Remarks<textarea className="field-input mt-2 !h-auto py-3" rows="2" {...register('remarks')} /></label>
      </div>
      {stage.stageKey === 'impression_appointment' && <label className="field-label mt-3 block">Impression appointment date and time<input className="field-input mt-2" type="datetime-local" {...register('data.appointmentAt')} /></label>}
      {stage.stageKey === 'required_items' && <label className="field-label mt-3 block">Required materials checklist<textarea className="field-input mt-2 !h-auto py-3" rows="3" {...register('data.materialChecklist')} /></label>}
      {stage.stageKey === 'ready_to_deliver' && <label className="field-label mt-3 block">Expected delivery date and time<input className="field-input mt-2" type="datetime-local" {...register('data.expectedDeliveryAt')} /></label>}
      {stage.stageKey === 'order_delivered' && <label className="field-label mt-3 block">Delivery confirmation<textarea className="field-input mt-2 !h-auto py-3" rows="2" {...register('data.deliveryConfirmation')} /></label>}
    </fieldset>
    <div className="mt-4 flex flex-wrap gap-2">
      {!completed && !locked && <><button type="button" className="secondary-button" onClick={() => handleSubmit(submit)()}><Check size={14} /> Save stage</button><button type="button" className="primary-button" onClick={complete}><Check size={14} /> Mark as completed</button></>}
      {completed && <button type="button" className="danger-button" onClick={reopen}>Reopen stage</button>}
    </div>
  </form>
}

export function Reports() {
  const [type, setType] = useState('leads')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const load = async () => {
    setLoading(true)
    try { const response = await api.get('/admin/reports', { params: { type, ...(from && { from }), ...(to && { to }) } }); setRows(getResourceRows(unwrap(response))) } catch (error) { toast.error(errorMessage(error)) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [type])
  const columns = useMemo(() => rows.length ? Object.keys(rows[0]).slice(0, 8) : [], [rows])
  return <div className="space-y-6"><PageHeading eyebrow="Reports & Analytics" title="Reports & analytics" description="Generate live reports and export Excel or CSV." />
    <div className="panel p-5"><div className="flex flex-wrap gap-3"><select className="field-input !w-auto" value={type} onChange={(event) => setType(event.target.value)}>{['leads', 'telecaller', 'followups', 'conversion', 'orders', 'impression', 'production', 'materials', 'deliveries', 'payments', 'employee'].map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}</select><input className="field-input !w-auto" type="date" value={from} onChange={(event) => setFrom(event.target.value)} /><input className="field-input !w-auto" type="date" value={to} onChange={(event) => setTo(event.target.value)} /><button className="primary-button" onClick={load}>Generate</button><button className="secondary-button" onClick={() => downloadFile(`/admin/reports/export?type=${type}&format=xlsx${from ? `&from=${from}` : ''}${to ? `&to=${to}` : ''}`, `${type}.xlsx`)}><Download size={15} /> Excel</button><button className="secondary-button" onClick={() => downloadFile(`/admin/reports/export?type=${type}&format=csv${from ? `&from=${from}` : ''}${to ? `&to=${to}` : ''}`, `${type}.csv`)}><Download size={15} /> CSV</button></div></div>
    <div className="panel overflow-x-auto">{loading ? <LoadingPanel /> : rows.length ? <table className="w-full min-w-[700px]"><thead><tr>{columns.map((column) => <th key={column} className="table-head">{titleCase(column)}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={row.id || index} className="table-row">{columns.map((column) => <td key={column} className="table-cell">{typeof row[column] === 'object' ? JSON.stringify(row[column]) : String(row[column] ?? '—')}</td>)}</tr>)}</tbody></table> : <p className="p-6 text-sm text-muted">No report rows returned.</p>}</div>
  </div>
}
