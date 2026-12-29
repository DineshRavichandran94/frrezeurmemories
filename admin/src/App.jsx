import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  Activity, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bold, CalendarDays, Check, ChevronDown,
  ChevronLeft, ChevronRight, CircleHelp, Clock3, FileText, Filter, Image, Italic, LayoutDashboard,
  KeyRound, Link as LinkIcon, List, ListOrdered, LogOut, Menu, MoreHorizontal, Phone, Plus, Quote,
  Redo2, Search, Shield, Sparkles, Underline, Undo2, Upload, Users, X,
} from 'lucide-react'
import { flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { api, errorMessage, getPagination, getResourceRows, tokenStore, unwrap } from './api'
import {
  Followups, LeadDetail, LeadForm, LeadImport, LeadList, OrderDetail, OrderForm,
  OrderList, Reports
} from './LeadOrder'
import { AttendanceAndLeaves, EmployeeManagement } from './EMS'

const groups = [
  { title: 'Overview', items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  { title: 'Employee Management', items: [
    { id: 'attendance', label: 'Attendance & Leave', icon: Clock3 },
    { id: 'employees', label: 'Employees', icon: Users },
  ] },
  {
    title: 'Studio',
    items: [
      { id: 'enquiries', label: 'Enquiries', icon: CircleHelp },
      { id: 'bookings', label: 'Bookings', icon: CalendarDays },
    ],
  },
  {
    title: 'Lead Management',
    items: [
      { id: 'leads', label: 'All Leads', icon: Users },
      { id: 'leads-new', label: 'Add New Lead', icon: Plus, path: '/leads/new' },
      { id: 'leads-import', label: 'Bulk Lead Upload', icon: FileText, path: '/leads/import' },
      { id: 'telecalling', label: 'Telecalling', icon: Phone },
      { id: 'followups', label: 'Follow-up & Reminders', icon: Clock3 },
      { id: 'converted-leads', label: 'Converted Leads', icon: Check },
    ],
  },
  {
    title: 'Order Management',
    items: [
      { id: 'orders', label: 'All Orders', icon: FileText },
      { id: 'impression-appointments', label: 'Impression Appointments', icon: CalendarDays },
      { id: 'production-tracking', label: 'Production Tracking', icon: Sparkles },
      { id: 'upcoming-deliveries', label: 'Upcoming Deliveries', icon: Clock3 },
      { id: 'completed-orders', label: 'Completed Orders', icon: Check },
    ],
  },
  {
    title: 'Reports & Analytics',
    items: [{ id: 'reports', label: 'Reports & Analytics', icon: Activity }],
  },
  {
    title: 'Website content',
    items: [
      { id: 'banners', label: 'Homepage banners', icon: Image },
      { id: 'gallery', label: 'Gallery', icon: Image },
      { id: 'blogs', label: 'Blogs', icon: FileText },
      { id: 'testimonials', label: 'Testimonials', icon: Users },
    ],
  },
]

const customResourceIds = new Set([
  'attendance', 'employees', 'leads', 'leads-new', 'leads-import', 'telecalling', 'followups', 'converted-leads',
  'orders', 'impression-appointments', 'production-tracking', 'upcoming-deliveries',
  'completed-orders', 'reports'
])
const allResources = groups.flatMap((group) => group.items).filter((item) => item.id !== 'dashboard' && !customResourceIds.has(item.id))
const customHeadings = {
  leads: 'All Leads', 'leads-new': 'Add New Lead', 'leads-import': 'Bulk Lead Upload',
  attendance: 'Attendance & Leave', employees: 'Employees',
  telecalling: 'Telecalling', followups: 'Follow-up & Reminders', 'converted-leads': 'Converted Leads',
  orders: 'All Orders', 'orders-new': 'Add Order', 'impression-appointments': 'Impression Appointments',
  'production-tracking': 'Production Tracking', 'upcoming-deliveries': 'Upcoming Deliveries',
  'completed-orders': 'Completed Orders', reports: 'Reports & Analytics'
}
const titleCase = (value) => String(value || '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
const apiResource = (resource) => resource === 'settings' ? 'site-settings' : resource
const noDetailResources = new Set(['availability', 'media', 'notifications'])
const mediaHint = 'Paste an image URL or upload a file.'
const field = (name, label, options = {}) => ({ name, label, ...options })
const contentFields = {
  categories: [
    field('name', 'Category name', { required: true, placeholder: 'Baby & Kids' }),
    field('slug', 'URL name', { placeholder: 'Leave blank to create from the name' }),
    field('description', 'Description', { type: 'textarea' }),
  ],
  services: [
    field('name', 'Service name', { required: true, placeholder: 'Baby Hand & Feet Casting' }),
    field('slug', 'URL name', { placeholder: 'Leave blank to create from the name' }),
    field('group', 'Category', { type: 'select', options: ['Baby & Kids', 'Couple & Family', 'Pets'] }),
    field('short', 'Short description', { type: 'textarea' }),
    field('description', 'Service description', { type: 'textarea', required: true }),
    field('image', 'Main image', { type: 'image', help: mediaHint }),
    field('alt', 'Image description', { placeholder: 'Describe the image for accessibility' }),
    field('price', 'Price or price note', { placeholder: 'Contact studio' }),
    field('content', 'Service details and FAQs', { type: 'json', help: 'Optional detailed page content. Leave as {} if unused.' }),
    field('metaTitle', 'SEO title'),
    field('metaDescription', 'SEO description', { type: 'textarea' }),
  ],
  banners: [
    field('label', 'Banner title', { required: true, placeholder: '3D Casting for Babies' }),
    field('slug', 'URL name', { placeholder: 'Leave blank to create from the title' }),
    field('image', 'Desktop image', { type: 'image', help: mediaHint }),
    field('mobileImage', 'Mobile image', { type: 'image', help: mediaHint }),
    field('alt', 'Image description', { required: true }),
    field('link', 'Button link', { placeholder: '/services/baby-casting' }),
    field('cta', 'Button label', { placeholder: 'Explore baby casting' }),
  ],
  gallery: [
    field('title', 'Image title', { required: true }),
    field('slug', 'URL name', { placeholder: 'Leave blank to create from the title' }),
    field('category', 'Category', { placeholder: 'Baby, Family, Sibling…' }),
    field('image', 'Image', { type: 'image', help: mediaHint }),
    field('alt', 'Image description', { required: true }),
    field('caption', 'Caption'),
  ],
  blogs: [
    field('title', 'Article title', { required: true }),
    field('slug', 'URL name', { placeholder: 'Leave blank to create from the title' }),
    field('category', 'Category'),
    field('excerpt', 'Short summary', { type: 'textarea', required: true }),
    field('image', 'Featured image', { type: 'image', help: mediaHint }),
    field('alt', 'Image description'),
    field('date', 'Display date', { placeholder: '12 December 2026' }),
    field('publishedAt', 'Publish date', { type: 'date' }),
    field('readTime', 'Reading time', { placeholder: '5 min read' }),
    field('intro', 'Introduction', { type: 'textarea' }),
    field('body', 'Article text', { type: 'rich', help: 'Use the editor for a formatted article. Structured articles can be edited in Sections.' }),
    field('sections', 'Article sections', { type: 'json', help: 'Optional advanced format: an array of headings and paragraphs.' }),
    field('metaTitle', 'SEO title'),
    field('metaDescription', 'SEO description', { type: 'textarea' }),
    field('metaKeywords', 'SEO keywords'),
  ],
  testimonials: [
    field('name', 'Customer name', { required: true }),
    field('quote', 'Review', { type: 'textarea', required: true }),
    field('rating', 'Star rating', { type: 'number', min: 0, max: 5, step: 1 }),
    field('authorTitle', 'Customer detail'),
  ],
  faqs: [
    field('question', 'Question', { required: true }),
    field('answer', 'Answer', { type: 'textarea', required: true }),
  ],
  pages: [
    field('title', 'Page title', { required: true }),
    field('slug', 'URL name', { placeholder: 'Leave blank to create from the title' }),
    field('body', 'Page content', { type: 'textarea', required: true }),
    field('metaTitle', 'SEO title'),
    field('metaDescription', 'SEO description', { type: 'textarea' }),
    field('metaKeywords', 'SEO keywords'),
  ],
  settings: [
    field('key', 'Setting', {
      required: true,
      type: 'select',
      options: [
        'siteName', 'siteDescription', 'contactPhone', 'phoneLink', 'contactEmail', 'address', 'whatsapp',
        'socialLinks', 'seoTitle', 'seoDescription', 'googleReviewRating', 'googleReviewCount', 'googleReviewsUrl',
        'toplineMessage', 'headerCtaText', 'headerCtaUrl', 'footerDescription', 'footerExploreTitle',
        'footerServicesTitle', 'footerContactTitle',
      ],
    }),
    field('value', 'Value', { type: 'value', help: 'Use plain text for a single value. For lists or groups, enter valid JSON.' }),
  ],
  'process-steps': [
    field('number', 'Step number', { placeholder: '01' }),
    field('title', 'Step title', { required: true }),
    field('summary', 'Short description', { required: true, type: 'textarea' }),
    field('detail', 'More detail', { type: 'textarea' }),
  ],
  'frame-styles': [
    field('name', 'Frame name', { required: true }),
    field('eyebrow', 'Small label'),
    field('detail', 'Description', { required: true, type: 'textarea' }),
    field('image', 'Image', { type: 'image', help: mediaHint }),
    field('alt', 'Image description'),
  ],
  videos: [
    field('title', 'Video title', { required: true }),
    field('videoId', 'YouTube video ID', { required: true, placeholder: '11-character ID from the video URL' }),
  ],
  'home-videos': [
    field('title', 'Video title', { required: true }),
    field('videoId', 'YouTube video ID', { required: true, placeholder: '11-character ID from the video URL' }),
    field('isPortrait', 'Portrait video', { type: 'checkbox' }),
  ],
  'trust-items': [
    field('title', 'Highlight', { required: true }),
    field('detail', 'Short detail', { required: true }),
    field('icon', 'Icon', { type: 'select', required: true, options: ['certificate', 'sparkles', 'house', 'heart'] }),
  ],
  'baby-collections': [
    field('title', 'Collection name', { required: true }),
    field('folder', 'Image folder', { required: true }),
    field('images', 'Image file names', { type: 'lines', required: true, help: 'Enter one file name per line.' }),
  ],
  'service-gallery': [
    field('title', 'Image title', { required: true }),
    field('serviceSlug', 'Service', { type: 'select', required: true, options: ['family-casting', 'sibling-casting'] }),
    field('image', 'Image', { type: 'image', required: true, help: mediaHint }),
    field('alt', 'Image description'),
  ],
  'navigation-links': [
    field('title', 'Link label', { required: true }),
    field('url', 'Link URL', { required: true, placeholder: '/about' }),
    field('location', 'Show this link in', { required: true, type: 'select', options: ['header', 'footer-explore', 'footer-services'] }),
  ],
  'page-seo': [
    field('pagePath', 'Website page', { required: true, placeholder: '/about' }),
    field('title', 'Search title', { required: true }),
    field('description', 'Search description', { required: true, type: 'textarea' }),
    field('metaTitle', 'Custom browser title'),
    field('metaDescription', 'Custom search description', { type: 'textarea' }),
    field('metaKeywords', 'Search keywords'),
    field('image', 'Social sharing image', { type: 'image', help: mediaHint }),
  ],
  'page-sections': [
    field('title', 'Section name', { required: true }),
    field('slug', 'Section key', { required: true, placeholder: 'about-hero' }),
    field('page', 'Website page', { required: true, type: 'select', options: ['home', 'about', 'how-it-works', 'services', 'gallery', 'faqs', 'contact', 'booking', 'blog'] }),
    field('section', 'Section type', { required: true, type: 'select', options: ['hero', 'story', 'approach', 'values', 'value', 'cta', 'process'] }),
    field('eyebrow', 'Small label'),
    field('heading', 'Heading'),
    field('emphasis', 'Highlighted words'),
    field('description', 'Short description', { type: 'textarea' }),
    field('paragraphs', 'Paragraphs', { type: 'lines', help: 'Enter one paragraph per line.' }),
    field('image', 'Image', { type: 'image', help: mediaHint }),
    field('alt', 'Image description'),
    field('buttonText', 'Button label'),
    field('buttonUrl', 'Button link', { placeholder: '/booking' }),
  ],
  availability: [
    field('serviceId', 'Service', { required: true, type: 'select' }),
    field('date', 'Date', { required: true, type: 'date' }),
    field('startTime', 'Start time', { required: true, type: 'time' }),
    field('capacity', 'Available appointments', { required: true, type: 'number', min: 1, max: 1000, step: 1 }),
  ],
}

function AuthProvider({ children }) {
  const [token, setToken] = useState(tokenStore.get())
  const [user, setUser] = useState(tokenStore.user())
  const navigate = useNavigate()

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null)
      setUser(null)
      navigate('/login', { replace: true })
      toast.error('Your session has expired. Please sign in again.')
    }
    window.addEventListener('admin:unauthorized', onUnauthorized)
    return () => window.removeEventListener('admin:unauthorized', onUnauthorized)
  }, [navigate])

  const signIn = async (credentials) => {
    const response = await api.post('/auth/login', credentials)
    const data = unwrap(response)
    if (!data?.accessToken || !data?.refreshToken) throw new Error('The login response did not include both tokens.')
    tokenStore.set(data)
    setToken(data.accessToken)
    setUser(data.user || null)
  }

  const signOut = async () => {
    try {
      const refreshToken = tokenStore.refresh()
      if (refreshToken) await api.post('/auth/logout', { refreshToken })
    } catch (error) {
      if (error.response?.status !== 401) toast.error(`Signed out locally. ${errorMessage(error)}`)
    } finally {
      tokenStore.clear()
      setToken(null)
      setUser(null)
      navigate('/login', { replace: true })
    }
  }

  return children({ token, user, signIn, signOut })
}

function App() {
  return <AuthProvider>{({ token, user, signIn, signOut }) => (
    <Routes>
      <Route path="/login" element={token ? <Navigate to="/" replace /> : <Login onSignIn={signIn} />} />
      <Route element={token ? <Shell user={user} onSignOut={signOut} /> : <Navigate to="/login" replace />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/account/password" element={<PasswordChange onSignOut={signOut} />} />
        <Route path="/attendance" element={<AttendanceAndLeaves />} />
        <Route path="/employees" element={<EmployeeManagement />} />
        <Route path="/leads" element={<LeadList />} />
        <Route path="/leads/new" element={<LeadForm />} />
        <Route path="/leads/import" element={<LeadImport />} />
        <Route path="/leads/:recordId/edit" element={<LeadForm />} />
        <Route path="/leads/:recordId" element={<LeadDetail />} />
        <Route path="/telecalling" element={<LeadList telecalling />} />
        <Route path="/followups" element={<Followups />} />
        <Route path="/converted-leads" element={<LeadList converted />} />
        <Route path="/orders" element={<OrderList />} />
        <Route path="/orders/new" element={<OrderForm />} />
        <Route path="/orders/:recordId" element={<OrderDetail />} />
        <Route path="/impression-appointments" element={<OrderList view="impression" />} />
        <Route path="/production-tracking" element={<OrderList view="production" />} />
        <Route path="/upcoming-deliveries" element={<OrderList view="upcoming" />} />
        <Route path="/completed-orders" element={<OrderList view="completed" />} />
        <Route path="/reports" element={<Reports />} />
        {allResources.map(({ id, label }) => (
          <Route key={id} path={`/${id}`} element={<ResourcePage resource={id} label={label} />}>
            <Route path="new" element={id === 'users' ? <UserForm label={label} /> : id === 'media' ? <MediaUploadForm /> : ['bookings', 'notifications'].includes(id) ? <UnsupportedAction resource={label} /> : <RecordForm resource={id} label={label} />} />
            <Route path=":recordId" element={noDetailResources.has(id) ? <UnsupportedAction resource={`${label} details`} /> : <RecordDetail resource={id} label={label} />} />
            <Route path=":recordId/edit" element={id === 'users' ? <UserForm label={label} /> : noDetailResources.has(id) || ['bookings'].includes(id) ? <UnsupportedAction resource={`${label} editing`} /> : <RecordForm resource={id} label={label} />} />
          </Route>
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )}</AuthProvider>
}

function Brand({ small = false }) {
  return <div className="flex items-center gap-3">
    <img className="h-10 w-10 rounded-full object-cover" src="/images/images_logo.png" alt="" />
    {!small && <div><div className="text-[15px] font-semibold tracking-tight text-ink">Freeze Ur Memories</div><div className="text-[10px] font-medium tracking-[.18em] text-muted">ADMIN STUDIO</div></div>}
  </div>
}

function Shell({ user, onSignOut }) {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const visibleGroups = groups.map((group) => ({
    ...group,
    items: group.items.filter(({ id }) => canViewResource(id, user)),
  })).filter((group) => group.items.length > 0)
  const navLinks = <div className="flex h-full flex-col">
    <div className="mb-9 flex items-center justify-between px-5 pt-6"><Brand /><button className="icon-button lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={18} /></button></div>
    <nav className="flex-1 space-y-7 overflow-y-auto px-3 pb-5">
      {visibleGroups.map((group) => <div key={group.title}>
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.16em] text-[#a08b77]">{group.title}</p>
        <div className="space-y-1">{group.items.map(({ id, label, icon: Icon, path }) => {
          const to = path || (id === 'dashboard' ? '/' : `/${id}`)
          const active = id === 'dashboard' ? location.pathname === '/' : location.pathname.startsWith(to)
          return <Link key={id} onClick={() => setMobileOpen(false)} to={to} className={`nav-item ${active ? 'nav-item-active' : ''}`}>
            <Icon size={17} strokeWidth={active ? 2 : 1.8} /><span>{label}</span>
          </Link>
        })}</div>
      </div>)}
    </nav>
    <div className="border-t border-line px-3 py-4">
      <Link to="/account/password" onClick={() => setMobileOpen(false)} className="nav-item w-full"><KeyRound size={17} /><span>Change password</span></Link>
      <button onClick={onSignOut} className="nav-item w-full text-left"><LogOut size={17} /><span>Sign out</span></button>
      <div className="mt-3 flex items-center gap-3 rounded-xl bg-[#f6eee3] p-3">
        <Avatar name={user?.name || user?.email || 'Admin'} />
        <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-ink">{user?.name || 'Administrator'}</p><p className="truncate text-[10px] text-muted">{user?.email || 'Admin account'}</p></div>
        <MoreHorizontal size={17} className="text-muted" />
      </div>
    </div>
  </div>

  return <div className="min-h-screen bg-canvas text-ink">
    <aside className="admin-sidebar fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-line lg:block">{navLinks}</aside>
    {mobileOpen && <div className="fixed inset-0 z-40 lg:hidden"><button aria-label="Close navigation overlay" className="absolute inset-0 bg-ink/30" onClick={() => setMobileOpen(false)} /><aside className="admin-sidebar absolute inset-y-0 left-0 w-[280px] shadow-xl">{navLinks}</aside></div>}
    <div className="lg:pl-[248px]">
      <header className="admin-topbar sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-line px-4 backdrop-blur-md sm:px-7">
        <div className="flex items-center gap-3"><button onClick={() => setMobileOpen(true)} className="icon-button lg:hidden" aria-label="Open navigation"><Menu size={19} /></button>
          <div className="hidden items-center gap-2 text-xs text-muted sm:flex"><span>Workspace</span><ChevronRight size={13} /><span className="font-medium text-ink">{headingFromPath(location.pathname)}</span></div>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-2 text-[11px] text-muted md:flex"><Shield size={13} /> Admin workspace</div>
          <span className="hidden h-7 w-px bg-line sm:block" /><Avatar name={user?.name || user?.email || 'Admin'} size="small" />
        </div>
      </header>
      <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9 xl:px-10"><div className="admin-page-enter"><Outlet /></div></main>
      <footer className="mx-auto max-w-[1500px] px-4 pb-7 text-[10px] text-[#a08b77] sm:px-7 xl:px-10">Freeze Ur Memories admin</footer>
    </div>
  </div>
}

function canViewResource(resource, user) {
  if (user?.roles?.includes('Super Admin') || !Array.isArray(user?.permissions)) return true
  const requiredPermission = {
    dashboard: 'dashboard:read',
    attendance: 'dashboard:read',
    employees: 'employees:read',
    enquiries: 'enquiries:read',
    bookings: 'bookings:read',
    availability: 'bookings:read',
    users: 'users:manage',
    notifications: 'notifications:read',
    leads: 'leads:read',
    'leads-new': 'leads:manage',
    'leads-import': 'leads:manage',
    telecalling: 'leads:read',
    followups: 'followups:read',
    'converted-leads': 'leads:read',
    orders: 'orders:read',
    'impression-appointments': 'orders:read',
    'production-tracking': 'orders:read',
    'upcoming-deliveries': 'orders:read',
    'completed-orders': 'orders:read',
    reports: 'reports:read',
  }[resource] || 'content:read'
  return user.permissions.includes(requiredPermission)
}

function headingFromPath(path) {
  if (path === '/') return 'Dashboard'
  if (path.startsWith('/account/password')) return 'Change password'
  const customId = path.startsWith('/leads/new') ? 'leads-new'
    : path.startsWith('/leads/import') ? 'leads-import'
      : path.startsWith('/leads') ? 'leads'
        : path.startsWith('/orders/new') ? 'orders-new'
          : path.startsWith('/orders') ? 'orders'
            : Object.keys(customHeadings).find((id) => path.startsWith(`/${id}`))
  if (customId) return customHeadings[customId]
  const resource = allResources.find((item) => path.startsWith(`/${item.id}`))
  return resource?.label || 'Workspace'
}

function Avatar({ name, size = 'normal' }) {
  const initials = String(name || 'A').split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return <div className={`grid shrink-0 place-items-center rounded-full bg-[#e7ede5] font-semibold text-forest ${size === 'small' ? 'h-8 w-8 text-[10px]' : 'h-8 w-8 text-[11px]'}`}>{initials || 'A'}</div>
}

function Login({ onSignIn }) {
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm()
  const submit = async (values) => {
    setLoading(true)
    try {
      await onSignIn(values)
      toast.success('Welcome back.')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }
  return <div className="grid min-h-screen bg-[#faf7f2] lg:grid-cols-[1.05fr_.95fr]">
    <div className="admin-login-side relative hidden overflow-hidden px-14 py-12 text-white lg:flex lg:flex-col lg:justify-between">
      <img src="/images/fum/optimized/hero-tiny-hands.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-[30%_center] opacity-35" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#49372d]/95 via-[#49372d]/75 to-[#49372d]/45" />
      <div className="absolute -right-24 -top-28 h-[460px] w-[460px] rounded-full border border-white/10" /><div className="absolute -right-4 top-8 h-[300px] w-[300px] rounded-full border border-white/10" />
      <div className="relative z-10"><Brand /></div>
      <div className="relative z-10 max-w-[460px] pb-16"><div className="mb-5 h-1 w-10 rounded bg-[#d6bd8d]" /><p className="mb-4 text-xs font-medium uppercase tracking-[.2em] text-white/65">A calmer way to manage</p><h1 className="font-display text-[46px] font-medium leading-[1.03] tracking-[-.025em]">Your studio,<br />in good order.</h1><p className="mt-5 max-w-[350px] text-sm leading-6 text-white/75">A clear view of your appointments, enquiries and the details that keep the work moving.</p></div>
      <p className="relative z-10 text-[11px] text-white/60">Private workspace · Admin access only</p>
    </div>
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="admin-login-card w-full max-w-[430px]">
        <div className="mb-12 lg:hidden"><Brand /></div>
        <p className="mb-2 text-xs font-medium uppercase tracking-[.16em] text-[#947047]">Welcome back</p>
        <h2 className="font-display text-[36px] font-medium leading-tight tracking-[-.025em]">Sign in to your account</h2>
        <p className="mt-2 text-sm text-muted">Use your administrator credentials to continue.</p>
        <form onSubmit={handleSubmit(submit)} className="mt-9 space-y-5">
          <label className="field-label">Email address<input className="field-input mt-2" type="email" autoComplete="username" placeholder="you@studio.com" {...register('email', { required: 'Enter your email address.' })} />{errors.email && <span className="field-error">{errors.email.message}</span>}</label>
          <label className="field-label">Password<input className="field-input mt-2" type="password" autoComplete="current-password" placeholder="Enter your password" {...register('password', { required: 'Enter your password.' })} />{errors.password && <span className="field-error">{errors.password.message}</span>}</label>
          <button className="primary-button mt-2 w-full" disabled={loading}>{loading ? <><Spinner /> Signing in…</> : <>Continue <ArrowRight size={16} /></>}</button>
        </form>
        <div className="mt-8 flex items-center gap-2 text-xs text-muted"><Shield size={14} /> Secure administrator sign-in</div>
      </div>
    </div>
  </div>
}

function PasswordChange({ onSignOut }) {
  const [saving, setSaving] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm()
  const submit = async ({ currentPassword, newPassword }) => {
    setSaving(true)
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword })
      toast.success('Password updated. Sign in with your new password.')
      await onSignOut()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }
  return <div className="space-y-6">
    <PageHeading eyebrow="Account security" title="Change password" description="Use your current password to set a new password for this account." />
    <form onSubmit={handleSubmit(submit)} className="panel max-w-[560px] space-y-5 p-5 sm:p-7">
      <label className="field-label">Current password<input className="field-input mt-2" type="password" autoComplete="current-password" {...register('currentPassword', { required: 'Enter your current password.' })} />{errors.currentPassword && <span className="field-error">{errors.currentPassword.message}</span>}</label>
      <label className="field-label">New password<input className="field-input mt-2" type="password" autoComplete="new-password" {...register('newPassword', { required: 'Enter a new password.', minLength: { value: 12, message: 'Use at least 12 characters.' }, maxLength: { value: 128, message: 'Use no more than 128 characters.' } })} />{errors.newPassword && <span className="field-error">{errors.newPassword.message}</span>}</label>
      <label className="field-label">Confirm new password<input className="field-input mt-2" type="password" autoComplete="new-password" {...register('confirmPassword', { required: 'Confirm your new password.', validate: (value, values) => value === values.newPassword || 'Passwords do not match.' })} />{errors.confirmPassword && <span className="field-error">{errors.confirmPassword.message}</span>}</label>
      <div className="flex justify-end border-t border-line pt-5"><button className="primary-button" disabled={saving}>{saving ? <><Spinner /> Updating…</> : <><KeyRound size={15} /> Update password</>}</button></div>
    </form>
  </div>
}

function Dashboard() {
  const [state, setState] = useState({ loading: true, error: '', data: null, lists: {} })
  useEffect(() => {
    let alive = true
    setState({ loading: true, error: '', data: null, lists: {} })
    Promise.allSettled([
      api.get('/admin/dashboard'),
      api.get('/admin/dashboard-stats'),
      api.get('/admin/bookings', { params: { page: 1, limit: 5 } }),
      api.get('/admin/enquiries', { params: { page: 1, limit: 5 } }),
      api.get('/admin/leads', { params: { page: 1, limit: 5 } }),
      api.get('/admin/orders', { params: { page: 1, limit: 5 } }),
    ]).then(([dashboard, dashboardStats, bookings, enquiries, leads, orders]) => {
      if (!alive) return
      if (dashboard.status === 'rejected') {
        setState({ loading: false, error: errorMessage(dashboard.reason), data: null, lists: {} })
        return
      }
      const lists = Object.fromEntries([
        ['bookings', bookings], ['enquiries', enquiries], ['leads', leads], ['orders', orders],
      ].map(([key, result]) => [key, result.status === 'fulfilled'
        ? { rows: getResourceRows(unwrap(result.value)), error: '' }
        : { rows: [], error: errorMessage(result.reason) }]))
      const extraStats = dashboardStats.status === 'fulfilled' ? unwrap(dashboardStats.value) : {}
      setState({ loading: false, error: '', data: { ...unwrap(dashboard.value), ...extraStats }, lists })
    })
    return () => { alive = false }
  }, [])

  const data = state.data
  const statList = data && typeof data === 'object'
    ? Object.entries(data).map(([label, value]) => ({ label, value }))
    : []
  return <div className="space-y-7">
    <section className="dashboard-hero dashboard-enter">
      <div className="dashboard-hero-copy">
        <p className="dashboard-hero-kicker"><Sparkles size={14} /> Your studio, in good order</p>
        <h1>Welcome back<span>.</span></h1>
        <p>Keep appointments, enquiries and your keepsake stories moving in one calm place.</p>
        <div className="dashboard-hero-actions">
          <Link to="/bookings"><CalendarDays size={14} /> Review bookings</Link>
          <Link to="/leads"><Users size={14} /> Review leads</Link>
          <Link to="/orders"><FileText size={14} /> Review orders</Link>
        </div>
      </div>
      <div className="dashboard-hero-visual">
        <img src="/images/fum/optimized/family-casting.jpg" alt="A family keepsake featuring hand and foot castings in a display frame" />
        <span className="dashboard-photo-note">Made to keep, made with love</span>
      </div>
    </section>
    <div className="dashboard-date-row">
      <p>{dateGreeting()}</p>
      <span className="dashboard-total-note"><Clock3 size={13} /> Current totals</span>
    </div>
    {state.loading ? <DashboardSkeleton /> : state.error ? <ErrorPanel title="Dashboard data unavailable" message={state.error} onRetry={() => window.location.reload()} /> :
      <div className="space-y-6">
        {statList.length ? <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{statList.slice(0, 4).map((stat, index) => <StatCard key={stat.key || stat.label || index} item={stat} index={index} />)}</section> :
          <EmptyPanel title="No statistics returned" message="The dashboard endpoint did not include any totals." />}
        <section className="grid gap-4 xl:grid-cols-2">
          <DashboardPanel title="Recent bookings" description="Latest appointment requests" icon={CalendarDays} state={state.lists.bookings} empty="No bookings were returned." linked="bookings" />
          <DashboardPanel title="Recent enquiries" description="Latest client messages" icon={CircleHelp} state={state.lists.enquiries} empty="No enquiries were returned." linked="enquiries" />
          <DashboardPanel title="Recent leads" description="Latest customer leads" icon={Users} state={state.lists.leads} empty="No leads were returned." linked="leads" />
          <DashboardPanel title="Recent orders" description="Latest production orders" icon={FileText} state={state.lists.orders} empty="No orders were returned." linked="orders" />
        </section>
      </div>}
  </div>
}

function DashboardPanel({ title, description, icon: Icon, state, empty, linked }) {
  return <div className="panel min-w-0 p-5 sm:p-6"><div className="mb-4 flex items-start justify-between"><div><h2 className="section-title">{title}</h2><p className="mt-1 text-xs text-muted">{description}</p></div><span className="dashboard-panel-icon"><Icon size={16} /></span></div>
    {state?.error ? <ErrorPanel title={`${title} unavailable`} message={state.error} /> : <DashboardItems items={state?.rows} empty={empty} linked={linked} />}
  </div>
}

function dateGreeting() {
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
}

function StatCard({ item, index }) {
  const label = item.label || item.title || item.name || `Statistic ${index + 1}`
  const value = item.value ?? item.count ?? item.total ?? '—'
  const trend = Number(item.change ?? item.trend ?? item.percentage_change)
  const normalizedLabel = String(label).toLowerCase()
  const Icon = normalizedLabel.includes('booking') ? CalendarDays
    : normalizedLabel.includes('enquir') ? CircleHelp
      : normalizedLabel.includes('content') ? Image
        : [CalendarDays, CircleHelp, Image, FileText][index % 4]
  return <div className={`dashboard-stat dashboard-stat-${index % 4} dashboard-enter`} style={{ animationDelay: `${index * 75}ms` }}>
    <div className="flex items-start justify-between"><p className="dashboard-stat-label">{titleCase(label)}</p><span className="dashboard-stat-icon"><Icon size={16} /></span></div>
    <div className="mt-5 flex items-end justify-between"><p className="dashboard-stat-value">{formatValue(value)}</p>{Number.isFinite(trend) && <span className={`flex items-center gap-1 pb-1 text-[10px] font-semibold ${trend < 0 ? 'text-[#a85752]' : 'text-[#617158]'}`}>{trend < 0 ? <ArrowDown size={12} /> : <ArrowUp size={12} />}{Math.abs(trend)}%</span>}</div>
    {item.description && <p className="dashboard-stat-detail">{item.description}</p>}
  </div>
}

function formatValue(value) {
  if (value == null || typeof value === 'object') return '—'
  return typeof value === 'number' ? new Intl.NumberFormat().format(value) : value
}

function DashboardItems({ items, empty, linked }) {
  const list = Array.isArray(items) ? items : []
  if (!items || !list.length) return <EmptyInline message={empty} />
  return <div className="divide-y divide-line">{list.slice(0, 5).map((item, index) => {
    const id = item.id ?? item.uuid
    const name = item.customerName || item.name || item.title || item.subject || item.user?.name || [item.action, item.resource].filter(Boolean).join(' ') || `Item ${index + 1}`
    const secondary = item.customerEmail || item.email || item.service?.title || item.service?.name || item.description || item.message || item.status || ''
    const time = item.bookingDate || item.createdAt || item.created_at || item.date || item.appointment_at || item.scheduled_at
    const content = <div className={`dashboard-list-row flex min-w-0 items-center gap-3 py-3 ${linked && id ? 'cursor-pointer' : ''}`}><div className={`dashboard-avatar-${index % 4} grid h-9 w-9 shrink-0 place-items-center rounded-full text-[10px] font-semibold`}>{String(name).split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-ink">{name}</p><p className="truncate pt-1 text-[10px] text-muted">{secondary || '—'}</p></div><span className="shrink-0 text-[10px] text-muted">{formatDate(time)}</span></div>
    return linked && id ? <Link to={`/${linked}/${id}`} key={id} className="block">{content}</Link> : <div key={id || index}>{content}</div>
  })}</div>
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date)
}

function DashboardSkeleton() {
  return <div className="space-y-6" aria-label="Loading dashboard"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className="panel h-[123px] animate-pulse bg-white p-5"><div className="h-3 w-24 rounded bg-[#eef0ec]" /><div className="mt-7 h-7 w-16 rounded bg-[#eef0ec]" /></div>)}</div><div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]"><div className="panel h-[350px] animate-pulse bg-white" /><div className="panel h-[350px] animate-pulse bg-white" /></div></div>
}

function ResourcePage({ resource, label }) {
  const location = useLocation()
  const nested = location.pathname !== `/${resource}`
  return nested ? <Outlet /> : <ResourceList key={resource} resource={resource} label={label} />
}

function ResourceList({ resource, label }) {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [serviceId, setServiceId] = useState('')
  const [date, setDate] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState({ serviceId: '', date: '' })
  const [refresh, setRefresh] = useState(0)
  const [state, setState] = useState({ loading: true, error: '', rows: [], pagination: null })
  const supportsSearch = !['availability', 'notifications'].includes(resource)
  const supportsStatus = ['bookings', 'enquiries', 'users'].includes(resource) ||
    !['availability', 'notifications'].includes(resource)
  const unpaged = resource === 'availability'
  const options = statusOptions(resource)
  useEffect(() => {
    let alive = true
    setState((current) => ({ ...current, loading: true, error: '' }))
    const params = unpaged
      ? { ...(availabilityFilter.serviceId && { serviceId: availabilityFilter.serviceId }), ...(availabilityFilter.date && { date: availabilityFilter.date }) }
      : { page, limit: 10, ...(supportsSearch && query && { search: query }), ...(supportsStatus && status && { status }) }
    api.get(`/admin/${apiResource(resource)}`, { params })
      .then((response) => {
        const data = unwrap(response)
        if (!Array.isArray(data) && !['items', 'records', 'results'].some((key) => Array.isArray(data?.[key]))) {
          throw new Error('Unexpected response format. Expected a list in data.items, data.records, data.results, or data.')
        }
        const rows = getResourceRows(data)
        const pagination = unpaged
          ? { currentPage: 1, perPage: rows.length || 1, total: rows.length, lastPage: 1 }
          : getPagination(response, data, page, 10, rows.length)
        if (alive) setState({ loading: false, error: '', rows, pagination })
      }).catch((error) => {
        if (alive) setState({ loading: false, error: errorMessage(error), rows: [], pagination: null })
      })
    return () => { alive = false }
  }, [resource, page, query, status, refresh, supportsSearch, supportsStatus, unpaged, availabilityFilter])

  const handleRowAction = async (record) => {
    if (resource === 'notifications') {
      if (record.readAt) return
      try {
        await api.patch(`/admin/notifications/${encodeURIComponent(record.id)}/read`)
        toast.success('Notification marked as read.')
        setRefresh((value) => value + 1)
      } catch (error) { toast.error(errorMessage(error)) }
      return
    }
    const isMedia = resource === 'media'
    const type = isMedia ? 'media item' : 'availability slot'
    if (!window.confirm(`Delete this ${type}? This cannot be undone.`)) return
    try {
      await api.delete(`/admin/${resource === 'media' ? 'media' : 'availability'}/${encodeURIComponent(record.id)}`)
      toast.success(`${titleCase(type)} deleted.`)
      setRefresh((value) => value + 1)
    } catch (error) { toast.error(errorMessage(error)) }
  }
  const columns = useMemo(() => buildColumns(state.rows, resource, handleRowAction), [state.rows, resource])
  const table = useReactTable({ data: state.rows, columns, getCoreRowModel: getCoreRowModel() })
  const pagination = state.pagination
  const submitSearch = (event) => { event.preventDefault(); setPage(1); setQuery(search.trim()) }
  const submitAvailabilityFilter = (event) => {
    event.preventDefault()
    setAvailabilityFilter({ serviceId: serviceId.trim(), date })
  }
  const canCreate = !['bookings', 'notifications'].includes(resource)
  const createLabel = resource === 'media' ? 'Upload media' : resource === 'availability' ? 'Add availability' : `Add ${singular(label)}`
  return <div className="space-y-6">
    <PageHeading eyebrow="Workspace" title={label} description={`Manage ${label.toLowerCase()} with live data from your API.`} action={canCreate && <Link className="primary-button" to={`/${resource}/new`}><Plus size={16} /> {createLabel}</Link>} />
    <div className="panel overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        {supportsSearch && <form className="relative w-full sm:max-w-[340px]" onSubmit={submitSearch}><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="field-input !h-10 !pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${label.toLowerCase()}…`} aria-label={`Search ${label}`} /><button className="sr-only">Search</button></form>}
        {unpaged && <form className="flex flex-wrap items-center gap-2" onSubmit={submitAvailabilityFilter}>
          <input className="field-input !h-10 w-[130px]" type="number" min="1" value={serviceId} onChange={(event) => setServiceId(event.target.value)} placeholder="Service ID" aria-label="Filter by service ID" />
          <input className="field-input !h-10 w-[150px]" type="date" value={date} onChange={(event) => setDate(event.target.value)} aria-label="Filter by date" />
          <button className="secondary-button !h-10"><Filter size={14} /> Apply</button>
        </form>}
        <div className="flex items-center gap-2">
          {supportsStatus && <label className="relative flex h-10 items-center gap-2 rounded-lg border border-line px-3 text-xs text-muted"><Filter size={14} /><select aria-label="Filter by status" className="max-w-[140px] appearance-none bg-transparent pr-3 text-xs text-ink outline-none" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">All statuses</option>{options.map((option) => <option key={option} value={option}>{titleCase(option)}</option>)}</select><ChevronDown size={12} className="pointer-events-none absolute right-3" /></label>}
          <button onClick={() => setRefresh((v) => v + 1)} className="secondary-button !h-10">Refresh</button>
        </div>
      </div>
      {state.error ? <div className="p-5"><ErrorPanel title={`${label} could not be loaded`} message={state.error} onRetry={() => setRefresh((v) => v + 1)} /></div> :
        state.loading ? <TableSkeleton /> : state.rows.length ? <>
          <div className="overflow-x-auto"><table className="w-full min-w-[650px]"><thead><tr>{table.getHeaderGroups().map((group) => group.headers.map((header) => <th key={header.id} className="table-head">{flexRender(header.column.columnDef.header, header.getContext())}</th>))}</tr></thead>
            <tbody>{table.getRowModel().rows.map((row) => <tr key={row.id} className="table-row">{row.getVisibleCells().map((cell) => <td key={cell.id} className="table-cell">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody>
          </table></div>
          {!unpaged && <div className="flex flex-col gap-3 border-t border-line px-4 py-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-5"><span>Showing {(pagination.currentPage - 1) * pagination.perPage + 1}–{Math.min(pagination.currentPage * pagination.perPage, pagination.total || state.rows.length)} of {pagination.total || state.rows.length}</span><div className="flex items-center gap-2 self-end sm:self-auto"><button disabled={page <= 1} onClick={() => setPage((v) => v - 1)} className="icon-button !h-8 !w-8" aria-label="Previous page"><ChevronLeft size={16} /></button><span>Page {page} of {Math.max(1, pagination.lastPage)}</span><button disabled={page >= pagination.lastPage} onClick={() => setPage((v) => v + 1)} className="icon-button !h-8 !w-8" aria-label="Next page"><ChevronRight size={16} /></button></div></div>}
        </> : <EmptyState title={`No ${label.toLowerCase()} found`} message={query || status || availabilityFilter.serviceId || availabilityFilter.date ? 'Try changing your search or filters.' : `There are no ${label.toLowerCase()} to show from the API.`} action={canCreate && <Link to={`/${resource}/new`} className="secondary-button"><Plus size={15} /> {createLabel}</Link>} />}
    </div>
  </div>
}

function buildColumns(rows, resource, onAction) {
  if (!rows.length) return []
  const keys = Object.keys(rows[0]).filter((key) => !['password', 'remember_token', 'deleted_at'].includes(key)).slice(0, 5)
  const hasDetail = !noDetailResources.has(resource)
  const rowActionType = ['media', 'availability', 'notifications'].includes(resource) ? resource : null
  return [
    ...keys.map((key, index) => ({
      accessorKey: key,
      header: titleCase(key),
      cell: ({ getValue, row }) => {
        const value = getValue()
        if (index === 0 && hasDetail) return <Link to={`/${resource}/${row.original.id}`} onClick={(e) => e.stopPropagation()} className="font-medium text-ink hover:text-forest">{displayValue(value)}</Link>
        if (index === 0) return <span className="font-medium text-ink">{displayValue(value)}</span>
        return <span className="text-muted">{displayValue(value)}</span>
      },
    })),
    { id: 'actions', header: '', cell: ({ row }) => rowActionType
      ? <button type="button" disabled={resource === 'notifications' && Boolean(row.original.readAt)} onClick={() => onAction(row.original)} aria-label={resource === 'notifications' ? 'Mark notification as read' : `Delete ${resource === 'media' ? 'media' : 'availability'}`} className="secondary-button !h-8 !px-2">{resource === 'notifications' ? row.original.readAt ? 'Read' : <Check size={14} /> : <X size={14} />}</button>
      : hasDetail ? <Link to={`/${resource}/${row.original.id}`} aria-label="View record" onClick={(e) => e.stopPropagation()} className="icon-button !h-8 !w-8"><ArrowRight size={14} /></Link> : null },
  ]
}

function displayValue(value) {
  if (value == null || value === '') return '—'
  if (typeof value === 'object') return Array.isArray(value) ? `${value.length} items` : JSON.stringify(value)
  return String(value).length > 80 ? `${String(value).slice(0, 77)}…` : String(value)
}

function statusOptions(resource) {
  if (resource === 'bookings') return ['pending', 'confirmed', 'completed', 'cancelled', 'rejected']
  if (resource === 'enquiries') return ['new', 'in_progress', 'resolved', 'spam']
  if (resource === 'users') return ['active', 'inactive']
  return ['draft', 'published', 'archived', 'active', 'inactive']
}

function singular(label) {
  const map = { Categories: 'category', Gallery: 'image', FAQs: 'FAQ', Media: 'media', Availability: 'availability slot', Notifications: 'notification' }
  return map[label] || label.replace(/s$/, '').toLowerCase()
}

function RecordDetail({ resource, label }) {
  const { recordId } = useParams()
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true, error: '', record: null })
  const [deleting, setDeleting] = useState(false)
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    let alive = true
    setState({ loading: true, error: '', record: null })
    api.get(`/admin/${apiResource(resource)}/${encodeURIComponent(recordId)}`).then((response) => {
      const data = unwrap(response)
      const record = data?.item || data?.record || data
      if (alive) setState({ loading: false, error: '', record })
    }).catch((error) => { if (alive) setState({ loading: false, error: errorMessage(error), record: null }) })
    return () => { alive = false }
  }, [resource, recordId, refresh])
  const remove = async () => {
    if (!window.confirm(`Delete this ${singular(label)}? This cannot be undone.`)) return
    setDeleting(true)
    try {
      await api.delete(`/admin/${apiResource(resource)}/${encodeURIComponent(recordId)}`)
      toast.success(`${titleCase(singular(label))} deleted.`)
      navigate(`/${resource}`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally { setDeleting(false) }
  }
  return <div className="space-y-6">
    <PageHeading eyebrow={label} title={state.record ? displayValue(recordTitle(state.record)) : `${singular(label)} details`} description="Review the record returned by your API." action={!state.error && !state.loading && state.record && resource !== 'bookings' && <div className="flex gap-2"><button onClick={remove} disabled={deleting} className="danger-button">{deleting ? <Spinner /> : <X size={15} />} Delete</button><Link to={`/${resource}/${recordId}/edit`} className="primary-button">Edit record</Link></div>} />
    {state.loading ? <RecordSkeleton /> : state.error ? <ErrorPanel title="Record could not be loaded" message={state.error} onRetry={() => setRefresh((v) => v + 1)} /> : state.record && typeof state.record === 'object' ?
      <>
      {resource === 'bookings' && <BookingControls booking={state.record} onUpdated={() => setRefresh((v) => v + 1)} />}
      <div className="panel overflow-hidden"><div className="border-b border-line px-5 py-4"><Link to={`/${resource}`} className="inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-ink"><ArrowLeft size={14} /> All {label.toLowerCase()}</Link></div><dl className="divide-y divide-line px-5">{Object.entries(state.record).filter(([key]) => !['password', 'remember_token'].includes(key)).map(([key, value]) => <div key={key} className="grid gap-2 py-4 sm:grid-cols-[190px_1fr]"><dt className="text-xs font-medium text-muted">{titleCase(key)}</dt><dd className="break-words text-sm text-ink">{typeof value === 'object' && value !== null ? <pre className="whitespace-pre-wrap rounded-lg bg-[#f7f8f5] p-3 text-xs">{JSON.stringify(value, null, 2)}</pre> : String(value ?? '—')}</dd></div>)}</dl></div>
      </> :
      <EmptyState title="No record returned" message="The API response did not contain a record." />}
  </div>
}

function recordTitle(record) {
  return record.customerName || record.reference || record.name || record.title || record.subject || record.id || 'Record'
}

function editableRecord(resource, record) {
  if (!record || typeof record !== 'object') return record
  if (resource === 'users') {
    return {
      name: record.name,
      email: record.email,
      isActive: record.isActive,
      ...((record.roles || []).length ? { roleIds: record.roles.map((role) => Number(role.id)) } : {}),
    }
  }
  if (resource === 'enquiries') {
    return { status: record.status, assignedTo: record.assignedTo ?? null }
  }
  return Object.fromEntries(Object.entries(record).filter(([key]) =>
    !['id', 'resource', 'createdAt', 'updatedAt', 'created_at', 'updated_at'].includes(key),
  ))
}

function UserForm({ label }) {
  const { recordId } = useParams()
  const editing = Boolean(recordId)
  const navigate = useNavigate()
  const [refresh, setRefresh] = useState(0)
  const [state, setState] = useState({ loading: true, error: '', roles: [] })
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { name: '', email: '', password: '', isActive: true, roleIds: [] },
  })

  useEffect(() => {
    let alive = true
    setState({ loading: true, error: '', roles: [] })
    const requests = [api.get('/admin/roles')]
    if (editing) requests.push(api.get(`/admin/users/${encodeURIComponent(recordId)}`))
    Promise.all(requests).then(([rolesResponse, userResponse]) => {
      const roles = unwrap(rolesResponse)
      if (!Array.isArray(roles)) throw new Error('The API did not return the available roles.')
      if (editing) {
        const user = unwrap(userResponse)
        if (!user || typeof user !== 'object' || Array.isArray(user)) throw new Error('The API did not return this user.')
        reset({
          name: user.name || '',
          email: user.email || '',
          password: '',
          isActive: user.isActive ?? true,
          roleIds: (user.roles || []).map((role) => String(role.id)),
        })
      }
      if (alive) setState({ loading: false, error: '', roles })
    }).catch((error) => {
      if (alive) setState({ loading: false, error: errorMessage(error), roles: [] })
    })
    return () => { alive = false }
  }, [editing, recordId, refresh, reset])

  const submit = async (values) => {
    const payload = {
      name: values.name,
      email: values.email,
      isActive: values.isActive,
      roleIds: (values.roleIds || []).map(Number),
      ...(!editing || values.password ? { password: values.password } : {}),
    }
    try {
      const response = editing
        ? await api.patch(`/admin/users/${encodeURIComponent(recordId)}`, payload)
        : await api.post('/admin/users', payload)
      const data = unwrap(response)
      toast.success(`User ${editing ? 'updated' : 'created'}.`)
      navigate(data?.id ? `/users/${data.id}` : '/users')
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return <div className="space-y-6">
    <PageHeading eyebrow={label} title={`${editing ? 'Edit' : 'Add'} user`} description={editing ? 'Update account details and access.' : 'Create an account and assign its access role.'} />
    {state.loading ? <RecordSkeleton /> : state.error ? <ErrorPanel title="User form could not be loaded" message={state.error} onRetry={() => setRefresh((value) => value + 1)} /> :
      <form onSubmit={handleSubmit(submit)} className="panel max-w-[760px] space-y-5 p-5 sm:p-7">
        <label className="field-label">Name<input className="field-input mt-2" autoComplete="name" {...register('name', { required: 'Enter a name.', minLength: 2, maxLength: 120 })} />{errors.name && <span className="field-error">{errors.name.message || 'Name must be between 2 and 120 characters.'}</span>}</label>
        <label className="field-label">Email address<input className="field-input mt-2" type="email" autoComplete="email" {...register('email', { required: 'Enter an email address.', maxLength: 190 })} />{errors.email && <span className="field-error">{errors.email.message || 'Enter an email address under 190 characters.'}</span>}</label>
        <label className="field-label">Password<input className="field-input mt-2" type="password" autoComplete="new-password" {...register('password', { validate: (value) => (!editing && !value ? 'Set a password.' : !value || value.length >= 12 ? true : 'Use at least 12 characters.'), maxLength: { value: 128, message: 'Use no more than 128 characters.' } })} />{errors.password && <span className="field-error">{errors.password.message}</span>}<span className="mt-1 block text-[11px] text-muted">{editing ? 'Leave blank to keep the current password.' : 'Use at least 12 characters.'}</span></label>
        <fieldset>
          <legend className="field-label">Roles</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {state.roles.map((role) => <label key={role.id} className="flex items-start gap-2 rounded-lg border border-line p-3 text-xs">
              <input type="checkbox" value={String(role.id)} className="mt-0.5 accent-[#243c31]" {...register('roleIds', { validate: (values) => (Array.isArray(values) ? values.length > 0 : Boolean(values)) || 'Assign at least one role.' })} />
              <span><span className="font-semibold text-ink">{role.name}</span>{role.description && <span className="mt-1 block text-muted">{role.description}</span>}</span>
            </label>)}
          </div>
          {errors.roleIds && <span className="field-error">{errors.roleIds.message}</span>}
        </fieldset>
        <label className="flex items-center gap-2 text-xs font-medium text-ink"><input type="checkbox" className="accent-[#243c31]" {...register('isActive')} /> Account is active</label>
        <div className="flex justify-end gap-2 border-t border-line pt-5"><button type="button" onClick={() => navigate('/users')} className="secondary-button">Cancel</button><button className="primary-button" disabled={isSubmitting}>{isSubmitting ? <><Spinner /> Saving…</> : <><Check size={15} /> {editing ? 'Save user' : 'Create user'}</>}</button></div>
      </form>}
  </div>
}

const orderedContentResources = new Set([
  'banners', 'services', 'gallery', 'blogs', 'faqs', 'process-steps', 'frame-styles',
  'videos', 'home-videos', 'trust-items', 'baby-collections', 'service-gallery', 'navigation-links', 'page-seo', 'page-sections',
])

function formValue(value, type) {
  if (type === 'json' || type === 'value') {
    return value && typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value ?? (type === 'json' ? '{}' : ''))
  }
  if (type === 'lines') return Array.isArray(value) ? value.join('\n') : ''
  if (type === 'date' && value) return String(value).slice(0, 10)
  return value ?? ''
}

function ImageField({ item, register, setValue, watch, error }) {
  const fileInput = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const previewUrl = watch(item.name)
  const validation = item.required ? { required: `${item.label} is required.` } : {}

  const upload = async (event) => {
    const selected = event.target.files?.[0]
    if (!selected) return
    const payload = new FormData()
    payload.append('file', selected)
    setUploading(true)
    setUploadError('')
    try {
      const response = await api.post('/admin/media/upload', payload)
      const media = unwrap(response)
      if (!media?.url) throw new Error('The upload response did not include an image URL.')
      setValue(item.name, media.url, { shouldDirty: true, shouldValidate: true })
      toast.success('Image uploaded.')
    } catch (uploadFailure) {
      const message = errorMessage(uploadFailure)
      setUploadError(message)
      toast.error(message)
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  return <div className="field-label">
    {item.label}
    <div className="mt-2 flex gap-2">
      <input
        className="field-input !mt-0 min-w-0 flex-1"
        type="text"
        placeholder={item.placeholder || ''}
        {...register(item.name, validation)}
      />
      <button
        type="button"
        className="secondary-button !h-11 shrink-0"
        disabled={uploading}
        onClick={() => fileInput.current?.click()}
      >
        {uploading ? <><Spinner /> Uploading…</> : <><Upload size={15} /> Upload image</>}
      </button>
      <input
        ref={fileInput}
        type="file"
        className="hidden"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={upload}
      />
    </div>
    {item.help && <span className="mt-1 block text-[11px] font-normal leading-5 text-muted">{item.help}</span>}
    {(error || uploadError) && <span className="field-error">{error?.message || uploadError}</span>}
    {previewUrl && /^https?:\/\/|^\//i.test(previewUrl) && <img className="mt-3 max-h-40 rounded-lg border border-line object-contain" src={previewUrl} alt="Image preview" />}
  </div>
}

function RichTextEditor({ field, label }) {
  const editor = useRef(null)
  useEffect(() => {
    if (editor.current && document.activeElement !== editor.current && editor.current.innerHTML !== (field.value || '')) {
      editor.current.innerHTML = field.value || ''
    }
  }, [field.value])

  const format = (command, value = null) => {
    editor.current?.focus()
    document.execCommand(command, false, value)
    field.onChange(editor.current?.innerHTML || '')
  }

  const insertLink = () => {
    const url = window.prompt('Enter the link URL')
    if (url) format('createLink', url)
  }

  const pastePlainText = (event) => {
    event.preventDefault()
    const text = event.clipboardData?.getData('text/plain') || ''
    document.execCommand('insertText', false, text)
    field.onChange(editor.current?.innerHTML || '')
  }

  const toolbar = [
    { label: 'Bold', icon: Bold, command: 'bold' },
    { label: 'Italic', icon: Italic, command: 'italic' },
    { label: 'Underline', icon: Underline, command: 'underline' },
    { label: 'Bulleted list', icon: List, command: 'insertUnorderedList' },
    { label: 'Numbered list', icon: ListOrdered, command: 'insertOrderedList' },
    { label: 'Quote', icon: Quote, command: 'formatBlock', value: 'blockquote' },
    { label: 'Undo', icon: Undo2, command: 'undo' },
    { label: 'Redo', icon: Redo2, command: 'redo' },
  ]

  return <div className="rich-editor mt-2">
    <div className="rich-editor-toolbar" role="toolbar" aria-label="Article formatting">
      {toolbar.map(({ label, icon: Icon, command, value }) => <button
        key={label}
        type="button"
        aria-label={label}
        title={label}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => format(command, value)}
      ><Icon size={15} /></button>)}
      <button type="button" aria-label="Add link" title="Add link" onMouseDown={(event) => event.preventDefault()} onClick={insertLink}><LinkIcon size={15} /></button>
      <button type="button" aria-label="Heading 2" title="Heading 2" onMouseDown={(event) => event.preventDefault()} onClick={() => format('formatBlock', 'h2')}>H2</button>
      <button type="button" aria-label="Heading 3" title="Heading 3" onMouseDown={(event) => event.preventDefault()} onClick={() => format('formatBlock', 'h3')}>H3</button>
    </div>
    <div
      ref={editor}
      className="rich-editor-content"
      contentEditable
      role="textbox"
      aria-label={label}
      aria-multiline="true"
      suppressContentEditableWarning
      data-placeholder="Write the article content…"
      onInput={(event) => field.onChange(event.currentTarget.innerHTML)}
      onPaste={pastePlainText}
      onBlur={field.onBlur}
    />
  </div>
}

function RichTextField({ item, control, error }) {
  return <div className={`field-label ${item.type === 'rich' ? 'sm:col-span-2' : ''}`}>
    {item.label}
    <Controller
      name={item.name}
      control={control}
      rules={item.required ? { required: `${item.label} is required.` } : undefined}
      render={({ field }) => <RichTextEditor field={field} label={item.label} />}
    />
    {item.help && <span className="mt-1 block text-[11px] font-normal leading-5 text-muted">{item.help}</span>}
    {error && <span className="field-error">{error.message}</span>}
  </div>
}

function RecordForm({ resource, label }) {
  const { recordId } = useParams()
  const editing = Boolean(recordId)
  const navigate = useNavigate()
  const [loadingRecord, setLoadingRecord] = useState(editing)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [services, setServices] = useState([])
  const [serviceLoadError, setServiceLoadError] = useState('')
  const [savedSlug, setSavedSlug] = useState('')
  const fields = [
    ...(contentFields[resource] || []),
    ...(orderedContentResources.has(resource) ? [field('sortOrder', 'Display order', { type: 'number', min: 0, step: 1 })] : []),
  ]
  const initialValues = Object.fromEntries(fields.map((item) => [
    item.name,
    item.type === 'json' ? (item.name === 'sections' ? '[]' : '{}') : item.type === 'checkbox' ? false : '',
  ]))
  const { register, control, handleSubmit, reset, setError, setValue, watch, formState: { errors } } = useForm({
    defaultValues: { ...initialValues, status: 'draft' },
  })
  const pagePreviewSlug = resource === 'pages' && editing && watch('status') === 'published' ? savedSlug : ''

  useEffect(() => {
    if (resource !== 'availability') return undefined
    let alive = true
    api.get('/admin/services', { params: { page: 1, limit: 100, status: 'published' } })
      .then((response) => {
        const rows = getResourceRows(unwrap(response))
        if (!Array.isArray(rows)) throw new Error('The API did not return the published services.')
        if (alive) setServices(rows)
      })
      .catch((error) => { if (alive) setServiceLoadError(errorMessage(error)) })
    return () => { alive = false }
  }, [resource])

  useEffect(() => {
    if (!editing) return
    let alive = true
    api.get(`/admin/${apiResource(resource)}/${encodeURIComponent(recordId)}`).then((response) => {
      const data = unwrap(response)
      const record = editableRecord(resource, data?.item || data?.record || data)
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('The API did not return an editable object.')
      if (alive) {
        setSavedSlug(record.slug || '')
        reset({
          ...Object.fromEntries(fields.map((item) => [item.name, formValue(record[item.name], item.type)])),
          status: record.status || 'draft',
        })
        setLoadingRecord(false)
      }
    }).catch((error) => { if (alive) { setLoadError(errorMessage(error)); setLoadingRecord(false) } })
    return () => { alive = false }
  }, [editing, resource, recordId, reset])

  const submit = async (values) => {
    const payload = {}
    for (const item of fields) {
      const value = values[item.name]
      if (item.type === 'json' || item.type === 'value') {
        if (!String(value || '').trim()) {
          if (item.type === 'json') payload[item.name] = item.name === 'sections' ? [] : {}
          continue
        }
        try {
          payload[item.name] = JSON.parse(value)
        } catch (error) {
          if (item.type === 'value') payload[item.name] = value
          else {
            setError(item.name, { type: 'validate', message: error.message || 'Enter valid JSON.' })
            return
          }
        }
      } else if (item.type === 'lines') {
        payload[item.name] = String(value || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
      } else if (item.type === 'number') {
        if (value !== '' && value !== undefined) payload[item.name] = Number(value)
      } else if (item.type === 'checkbox') {
        payload[item.name] = Boolean(value)
      } else if (value !== '' && value !== undefined) {
        payload[item.name] = value
      }
    }
    if (resource !== 'availability') payload.status = values.status
    const recordTitle = payload.name || payload.title || payload.label || payload.question || payload.key
    if (!payload.slug && recordTitle && resource !== 'site-settings') {
      payload.slug = String(recordTitle).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    }
    setSaving(true)
    try {
      const response = editing
        ? await api.patch(`/admin/${apiResource(resource)}/${encodeURIComponent(recordId)}`, payload)
        : await api.post(`/admin/${apiResource(resource)}`, payload)
      const data = unwrap(response)
      toast.success(`${titleCase(singular(label))} ${editing ? 'updated' : 'created'}.`)
      const id = data?.id ?? data?.item?.id ?? data?.record?.id ?? recordId
      navigate(resource === 'availability' ? '/availability' : id ? `/${resource}/${id}` : `/${resource}`)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally { setSaving(false) }
  }

  return <div className="space-y-6">
    <PageHeading eyebrow={label} title={`${editing ? 'Edit' : 'Add'} ${singular(label)}`} description={editing ? 'Update the details below, then save or change the publishing status.' : 'Add the details below. Save as a draft or publish when it is ready.'} />
    {loadingRecord ? <RecordSkeleton /> : loadError ? <ErrorPanel title="Record could not be loaded" message={loadError} /> :
      <form onSubmit={handleSubmit(submit)} className="panel max-w-[900px] p-5 sm:p-7">
        <div className="grid gap-5 sm:grid-cols-2">
          {fields.map((item) => {
            const validation = item.required ? { required: `${item.label} is required.` } : {}
            if (item.type === 'number' && item.min !== undefined) validation.min = { value: item.min, message: `Enter a value of at least ${item.min}.` }
            if (item.type === 'number' && item.max !== undefined) validation.max = { value: item.max, message: `Enter a value no greater than ${item.max}.` }
            const common = {
              className: 'field-input mt-2',
              placeholder: item.placeholder || '',
              ...register(item.name, validation),
            }
            if (item.type === 'rich') {
              return <RichTextField key={item.name} item={item} control={control} error={errors[item.name]} />
            }
            if (item.type === 'image') {
              return <ImageField
                key={item.name}
                item={item}
                register={register}
                setValue={setValue}
                watch={watch}
                error={errors[item.name]}
              />
            }
            return <label key={item.name} className={`field-label ${['textarea', 'json', 'lines', 'value'].includes(item.type) ? 'sm:col-span-2' : ''}`}>
              {item.label}
              {['textarea', 'json', 'lines', 'value'].includes(item.type)
                ? <textarea {...common} rows={item.type === 'json' ? 6 : 3} spellCheck={item.type !== 'json'} />
                : item.type === 'select'
                  ? <select {...common}><option value="">Choose {item.label.toLowerCase()}</option>{item.name === 'serviceId'
                    ? services.map((service) => <option key={service.id} value={service.id}>{service.title || service.name}</option>)
                    : item.options.map((option) => <option key={option} value={option}>{titleCase(option)}</option>)}</select>
                  : item.type === 'checkbox'
                    ? <input type="checkbox" className="ml-2 accent-[#315d49]" {...register(item.name)} />
                    : <input {...common} type={item.type === 'image' ? 'text' : item.type || 'text'} min={item.min} max={item.max} step={item.step} />}
              {item.help && <span className="mt-1 block text-[11px] font-normal leading-5 text-muted">{item.help}</span>}
              {item.name === 'serviceId' && serviceLoadError && <span className="field-error">{serviceLoadError}</span>}
              {errors[item.name] && <span className="field-error">{errors[item.name].message}</span>}
            </label>
          })}
          {resource !== 'availability' && <label className="field-label">Publishing status
            <select className="field-input mt-2" {...register('status', { required: 'Choose a publishing status.' })}>
              {['draft', 'published', 'archived'].map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
            </select>
            {errors.status && <span className="field-error">{errors.status.message}</span>}
          </label>}
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-line pt-5">
          {pagePreviewSlug && <a className="secondary-button" href={`/pages/${encodeURIComponent(pagePreviewSlug)}`} target="_blank" rel="noreferrer">Preview page</a>}
          <button type="button" onClick={() => navigate(-1)} className="secondary-button">Cancel</button>
          <button disabled={saving} className="primary-button">{saving ? <><Spinner /> Saving…</> : <><Check size={15} /> {editing ? 'Save changes' : 'Create record'}</>}</button>
        </div>
      </form>}
  </div>
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-2 text-xs font-medium text-muted">{eyebrow}</p><h1 className="page-title">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p>}</div>{action && <div className="flex shrink-0">{action}</div>}</div>
}

function TableSkeleton() {
  return <div className="space-y-4 p-5" aria-label="Loading records">{[1, 2, 3, 4, 5].map((i) => <div key={i} className="flex animate-pulse gap-5"><div className="h-4 w-1/5 rounded bg-[#eef0ec]" /><div className="h-4 w-1/4 rounded bg-[#eef0ec]" /><div className="h-4 w-1/6 rounded bg-[#eef0ec]" /></div>)}</div>
}

function RecordSkeleton() {
  return <div className="panel animate-pulse space-y-5 p-6" aria-label="Loading record">{[1, 2, 3, 4].map((i) => <div className="grid gap-3 sm:grid-cols-[190px_1fr]" key={i}><div className="h-4 w-20 rounded bg-[#eef0ec]" /><div className="h-4 max-w-[300px] rounded bg-[#eef0ec]" /></div>)}</div>
}

function EmptyPanel({ title, message }) {
  return <div className="panel"><EmptyState title={title} message={message} /></div>
}

function EmptyState({ title, message, action }) {
  return <div className="flex min-h-[240px] flex-col items-center justify-center px-6 py-12 text-center"><div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-[#f0f3ef] text-forest"><FileText size={19} /></div><h3 className="text-sm font-semibold text-ink">{title}</h3><p className="mt-1 max-w-sm text-xs leading-5 text-muted">{message}</p>{action && <div className="mt-5">{action}</div>}</div>
}

function EmptyInline({ message }) {
  return <div className="grid min-h-[130px] place-items-center px-4 text-center text-xs leading-5 text-muted">{message}</div>
}

function ErrorPanel({ title, message, onRetry }) {
  return <div className="rounded-xl border border-[#efd8d0] bg-[#fffaf8] p-5"><div className="flex items-start gap-3"><div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#f9eae4] text-[#ad6049]"><CircleHelp size={16} /></div><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold text-ink">{title}</h3><p className="mt-1 break-words text-xs leading-5 text-muted">{message}</p>{onRetry && <button className="mt-3 text-xs font-semibold text-forest hover:underline" onClick={onRetry}>Try again</button>}</div></div></div>
}

function BookingControls({ booking, onUpdated }) {
  const { register: registerStatus, handleSubmit: submitStatusForm, formState: { isSubmitting: updatingStatus } } = useForm()
  const { register: registerPayment, handleSubmit: submitPaymentForm, formState: { isSubmitting: recordingPayment } } = useForm({ defaultValues: { method: 'cash', currency: 'INR' } })
  const transitions = {
    pending: ['confirmed', 'cancelled', 'rejected'],
    confirmed: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
    rejected: [],
  }
  const nextStatuses = transitions[booking.status] || []
  const updateStatus = async ({ status, note }) => {
    try {
      await api.patch(`/admin/bookings/${encodeURIComponent(booking.id)}/status`, { status, ...(note && { note }) })
      toast.success('Booking status updated.')
      onUpdated()
    } catch (error) { toast.error(errorMessage(error)) }
  }
  const addPayment = async (values) => {
    const payload = {
      amount: values.amount,
      method: values.method,
      ...(values.currency && { currency: values.currency.toUpperCase() }),
      ...(values.reference && { reference: values.reference }),
      ...(values.notes && { notes: values.notes }),
    }
    try {
      await api.post(`/admin/bookings/${encodeURIComponent(booking.id)}/payments`, payload)
      toast.success('Payment recorded.')
      onUpdated()
    } catch (error) { toast.error(errorMessage(error)) }
  }
  return <section className="grid gap-4 xl:grid-cols-2">
    <form onSubmit={submitStatusForm(updateStatus)} className="panel space-y-4 p-5">
      <div><h2 className="section-title">Update status</h2><p className="mt-1 text-xs text-muted">Current status: {titleCase(booking.status)}</p></div>
      {nextStatuses.length ? <>
        <label className="field-label">Move to<select className="field-input mt-2" {...registerStatus('status', { required: true })}>{nextStatuses.map((status) => <option value={status} key={status}>{titleCase(status)}</option>)}</select></label>
        <label className="field-label">Note <span className="font-normal text-muted">· optional</span><input className="field-input mt-2" maxLength={500} {...registerStatus('note')} /></label>
        <button className="primary-button" disabled={updatingStatus}>{updatingStatus ? <Spinner /> : <Check size={15} />} Update status</button>
      </> : <p className="text-xs text-muted">This booking has no further status transitions.</p>}
    </form>
    <form onSubmit={submitPaymentForm(addPayment)} className="panel space-y-4 p-5">
      <div><h2 className="section-title">Record payment</h2><p className="mt-1 text-xs text-muted">Add a payment against this booking.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="field-label">Amount<input className="field-input mt-2" type="number" min="0.01" max="100000000" step="0.01" {...registerPayment('amount', { required: true, valueAsNumber: true, min: 0.01, max: 100000000 })} /></label>
        <label className="field-label">Method<select className="field-input mt-2" {...registerPayment('method', { required: true })}>{['cash', 'bank_transfer', 'card', 'upi', 'other'].map((method) => <option value={method} key={method}>{titleCase(method)}</option>)}</select></label>
        <label className="field-label">Currency<input className="field-input mt-2" maxLength={3} {...registerPayment('currency')} /></label>
        <label className="field-label">Reference<input className="field-input mt-2" maxLength={120} {...registerPayment('reference')} /></label>
      </div>
      <label className="field-label">Notes<input className="field-input mt-2" maxLength={500} {...registerPayment('notes')} /></label>
      <button className="primary-button" disabled={recordingPayment}>{recordingPayment ? <Spinner /> : <Plus size={15} />} Record payment</button>
    </form>
  </section>
}

function MediaUploadForm() {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm()
  const submit = async ({ file, title, alt }) => {
    const selected = file?.[0]
    if (!selected) return
    const payload = new FormData()
    payload.append('file', selected)
    if (title) payload.append('title', title)
    if (alt) payload.append('alt', alt)
    setSaving(true)
    try {
      const response = await api.post('/admin/media/upload', payload)
      unwrap(response)
      toast.success('Media uploaded.')
      navigate('/media')
    } catch (error) { toast.error(errorMessage(error)) }
    finally { setSaving(false) }
  }
  return <div className="space-y-6">
    <PageHeading eyebrow="Media" title="Upload media" description="Upload an image, video, or PDF supported by your API." />
    <form onSubmit={handleSubmit(submit)} className="panel max-w-[760px] space-y-5 p-5 sm:p-7">
      <label className="field-label">File<input className="field-input mt-2 !h-auto py-3" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,application/pdf" {...register('file', { required: 'Choose a file to upload.' })} />{errors.file && <span className="field-error">{errors.file.message}</span>}</label>
      <p className="-mt-3 text-[11px] text-muted">Accepted types: JPEG, PNG, WebP, GIF, MP4, WebM, and PDF. Size limits are enforced by the API.</p>
      <label className="field-label">Title <span className="font-normal text-muted">· optional</span><input className="field-input mt-2" maxLength={250} {...register('title')} /></label>
      <label className="field-label">Alt text <span className="font-normal text-muted">· optional</span><input className="field-input mt-2" maxLength={250} {...register('alt')} /></label>
      <div className="flex justify-end gap-2 border-t border-line pt-5"><button type="button" onClick={() => navigate('/media')} className="secondary-button">Cancel</button><button className="primary-button" disabled={saving}>{saving ? <><Spinner /> Uploading…</> : <><Plus size={15} /> Upload file</>}</button></div>
    </form>
  </div>
}

function UnsupportedAction({ resource }) {
  return <EmptyPanel title={`${resource} is read-only here`} message="The API does not provide this operation for this resource." />
}

function NotFound() {
  return <EmptyPanel title="Page not found" message="This admin page does not exist." />
}

function Spinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
}

export default App
