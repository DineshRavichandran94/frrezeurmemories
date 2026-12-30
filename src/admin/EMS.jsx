import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { CalendarDays, Check, Clock3, LogIn, LogOut, Plus, Users } from 'lucide-react'
import { api, errorMessage, unwrap } from './api'

export function EmployeeManagement() {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const { register, handleSubmit, reset } = useForm()
  const load = () => api.get('/admin/employees').then((response) => setEmployees(unwrap(response))).catch((error) => toast.error(errorMessage(error))).finally(() => setLoading(false))
  useEffect(() => { load() }, [])
  const submit = async (values) => {
    try {
      await api.post('/admin/employees', values)
      toast.success('Employee created.')
      reset()
      setShowForm(false)
      load()
    } catch (error) { toast.error(errorMessage(error)) }
  }
  const setActive = async (employee, isActive) => {
    try {
      await api.patch(`/admin/employees/${employee.id}/active`, { isActive })
      toast.success(isActive ? 'Employee activated.' : 'Employee deactivated.')
      load()
    } catch (error) { toast.error(errorMessage(error)) }
  }
  return <div className="space-y-6">
    <div className="flex items-end justify-between gap-4"><div><p className="mb-2 text-xs font-medium text-muted">People</p><h1 className="page-title">Employee Management</h1><p className="mt-2 text-sm text-muted">Create and manage employee accounts and role access.</p></div><button className="primary-button" onClick={() => setShowForm((value) => !value)}><Plus size={15} /> Add employee</button></div>
    {showForm && <form onSubmit={handleSubmit(submit)} className="panel p-5"><h2 className="section-title">Register employee</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {['name', 'email', 'mobile', 'password', 'dateOfJoining', 'department', 'designation'].map((name) => <label key={name} className="field-label">{name.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())}<input className="field-input mt-2" type={name === 'email' ? 'email' : name === 'password' ? 'password' : name === 'dateOfJoining' ? 'date' : 'text'} {...register(name, { required: true })} /></label>)}
      <label className="field-label">Employee role<select className="field-input mt-2" {...register('employeeRole', { required: true })}><option>Telecaller</option><option>Digital Marketer</option><option>Business Executive</option><option>Admin</option></select></label>
      <label className="field-label">Employment status<select className="field-input mt-2" {...register('employmentStatus')}><option>Active</option><option>Inactive</option></select></label>
    </div><button className="primary-button mt-5">Create employee</button></form>}
    <div className="panel overflow-hidden">{loading ? <p className="p-5 text-sm text-muted">Loading employees…</p> : <div className="overflow-x-auto"><table className="w-full min-w-[800px]"><thead><tr>{['Employee', 'Department', 'Role', 'Status', 'Joined', ''].map((heading) => <th key={heading} className="table-head">{heading}</th>)}</tr></thead><tbody>{employees.map((employee) => <tr key={employee.id} className="table-row"><td className="table-cell font-medium">{employee.name}<div className="text-[10px] text-muted">{employee.employeeId} · {employee.email}</div></td><td className="table-cell">{employee.department}</td><td className="table-cell">{employee.user?.roles?.map((role) => role.name).join(', ')}</td><td className="table-cell">{employee.employmentStatus}</td><td className="table-cell">{employee.dateOfJoining}</td><td className="table-cell"><button className="secondary-button" onClick={() => setActive(employee, employee.employmentStatus !== 'Active')}>{employee.employmentStatus === 'Active' ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></table></div>}</div>
  </div>
}

export function AttendanceAndLeaves() {
  const [attendance, setAttendance] = useState([])
  const [leaves, setLeaves] = useState([])
  const [today, setToday] = useState(null)
  const load = () => {
    Promise.all([api.get('/admin/attendance'), api.get('/admin/leaves')]).then(([attendanceResponse, leaveResponse]) => {
      const rows = unwrap(attendanceResponse)
      setAttendance(rows)
      setToday(rows.find((row) => row.attendanceDate === new Date().toISOString().slice(0, 10)) || null)
      setLeaves(unwrap(leaveResponse))
    }).catch((error) => toast.error(errorMessage(error)))
  }
  useEffect(() => { load() }, [])
  const punch = async (type) => {
    try { await api.post(`/admin/attendance/punch-${type}`); toast.success(type === 'in' ? 'Punched in.' : 'Punched out.'); load() } catch (error) { toast.error(errorMessage(error)) }
  }
  const leaveForm = useForm()
  const apply = async (values) => {
    try { await api.post('/admin/leaves', values); toast.success('Leave request submitted.'); leaveForm.reset(); load() } catch (error) { toast.error(errorMessage(error)) }
  }
  return <div className="space-y-6">
    <div><p className="mb-2 text-xs font-medium text-muted">My workplace</p><h1 className="page-title">Attendance & Leave</h1></div>
    <section className="grid gap-4 sm:grid-cols-3"><div className="panel p-5"><p className="text-xs text-muted">Punch in</p><p className="mt-2 text-lg font-semibold">{today?.punchInAt ? new Date(today.punchInAt).toLocaleTimeString() : 'Not punched in'}</p><button className="primary-button mt-4" disabled={Boolean(today?.punchInAt)} onClick={() => punch('in')}><LogIn size={15} /> Punch in</button></div><div className="panel p-5"><p className="text-xs text-muted">Punch out</p><p className="mt-2 text-lg font-semibold">{today?.punchOutAt ? new Date(today.punchOutAt).toLocaleTimeString() : 'Not punched out'}</p><button className="secondary-button mt-4" disabled={!today?.punchInAt || Boolean(today?.punchOutAt)} onClick={() => punch('out')}><LogOut size={15} /> Punch out</button></div><div className="panel p-5"><p className="text-xs text-muted">Working time</p><p className="mt-2 text-lg font-semibold">{today ? `${Math.floor(today.workingMinutes / 60)}h ${today.workingMinutes % 60}m` : '0h 0m'}</p><Clock3 className="mt-4 text-muted" size={18} /></div></section>
    <form onSubmit={leaveForm.handleSubmit(apply)} className="panel p-5"><h2 className="section-title">Apply for leave</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><label className="field-label">Leave type<select className="field-input mt-2" {...leaveForm.register('leaveType')}><option>Casual Leave</option><option>Sick Leave</option><option>Earned Leave</option><option>Loss of Pay</option><option>Emergency Leave</option></select></label><label className="field-label">From date<input className="field-input mt-2" type="date" {...leaveForm.register('fromDate', { required: true })} /></label><label className="field-label">To date<input className="field-input mt-2" type="date" {...leaveForm.register('toDate', { required: true })} /></label><label className="field-label">Duration<select className="field-input mt-2" {...leaveForm.register('duration')}><option>Full Day</option><option>Half Day</option></select></label><label className="field-label sm:col-span-2 xl:col-span-4">Reason<textarea className="field-input mt-2" rows="3" {...leaveForm.register('reason', { required: true })} /></label></div><button className="primary-button mt-4"><CalendarDays size={15} /> Submit leave request</button></form>
    <div className="panel p-5"><h2 className="section-title">Leave requests</h2><div className="mt-4 space-y-2">{leaves.map((leave) => <div key={leave.id} className="flex justify-between rounded-lg border border-line p-3 text-xs"><span>{leave.leaveType} · {leave.fromDate} to {leave.toDate}</span><strong>{leave.status}</strong></div>)}</div></div>
  </div>
}
