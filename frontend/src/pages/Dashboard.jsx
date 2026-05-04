import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getNotebooks, createNotebook, deleteNotebook } from '../api'
import snsCoursewareLogo from '../../images/SNSCOURSEWARE-1.png'
import uiIllustration from '../../images/Home UI image .png'

const IconNotebook = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M6.75 3A2.75 2.75 0 004 5.75v12.5A2.75 2.75 0 006.75 21H19a1 1 0 001-1V4a1 1 0 00-1-1H6.75zm.75 3a1 1 0 011-1h6a1 1 0 010 2h-6a1 1 0 01-1-1zm0 4a1 1 0 011-1h6a1 1 0 010 2h-6a1 1 0 01-1-1zm0 4a1 1 0 011-1h3a1 1 0 010 2h-3a1 1 0 01-1-1z" />
  </svg>
)

const IconSpark = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M13.38 2.62a1 1 0 00-1.88 0l-1.58 4.47-4.48 1.58a1 1 0 000 1.88l4.48 1.58 1.58 4.47a1 1 0 001.88 0l1.58-4.47 4.47-1.58a1 1 0 000-1.88l-4.47-1.58-1.58-4.47zM5 16a1 1 0 01.95.68l.45 1.32 1.31.45a1 1 0 010 1.9l-1.31.45-.45 1.31a1 1 0 01-1.9 0l-.45-1.31-1.31-.45a1 1 0 010-1.9l1.31-.45.45-1.32A1 1 0 015 16z" />
  </svg>
)

const IconDots = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 8a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm0 5.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM13.5 18a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
  </svg>
)

const CreateModal = ({ onClose, onCreate }) => {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCreate = async () => {
    if (!name.trim()) return toast.error('Notebook name is required')
    setLoading(true)
    try {
      const nb = await createNotebook({ name: name.trim(), description: description.trim() })
      toast.success('Notebook created!')
      onCreate(nb)
    } catch (e) { toast.error(e) }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
            <IconNotebook className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Create Notebook</h2>
            <p className="text-xs text-slate-500">Organize your research in one place</p>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Notebook Name *</label>
            <input id="notebook-name-input" className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" placeholder="e.g. AI Research 2025" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleCreate()} autoFocus />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Description</label>
            <textarea className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none" rows={3} placeholder="What is this notebook about?" value={description} onChange={e => setDescription(e.target.value)} />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors" onClick={onClose}>Cancel</button>
          <button id="create-notebook-btn" className="flex-1 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors flex items-center justify-center gap-2" onClick={handleCreate} disabled={loading}>
            {loading ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Creating...</> : <>+ Create</>}
          </button>
        </div>
      </div>
    </div>
  )
}

const NotebookCard = ({ notebook, onClick, onDelete }) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const date = new Date(notebook.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return (
    <div
      className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all duration-200 flex flex-col gap-3 cursor-pointer"
      onClick={() => onClick(notebook._id)}
    >
      <div className="flex items-start justify-between">
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
          <IconNotebook className="w-6 h-6" />
        </div>
        <div className="relative">
          <button onClick={e => { e.stopPropagation(); setMenuOpen(v => !v) }} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors">
            <IconDots />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-8 bg-white rounded-xl shadow-lg border border-slate-200 z-10 min-w-[130px] py-1">
              <button onClick={e => { e.stopPropagation(); setMenuOpen(false); onClick(notebook._id) }} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Open</button>
              <button onClick={e => { e.stopPropagation(); setMenuOpen(false); onDelete(notebook._id) }} className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50">Delete</button>
            </div>
          )}
        </div>
      </div>
      <div>
        <h3 className="font-bold text-slate-900 text-base">{notebook.name}</h3>
        {notebook.description && <p className="text-sm text-slate-500 mt-0.5 line-clamp-2">{notebook.description}</p>}
      </div>
      <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-100">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            {date}
          </span>
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>
            {notebook.source_count || 0} Source{notebook.source_count !== 1 ? 's' : ''}
          </span>
        </div>
        <button onClick={e => { e.stopPropagation(); onClick(notebook._id) }} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg border border-blue-200 text-blue-600 text-xs font-semibold hover:bg-blue-50 transition-colors">
          Open <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [notebooks, setNotebooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  const load = async () => {
    try { const data = await getNotebooks(); setNotebooks(data) }
    catch (e) { toast.error('Failed to load notebooks') }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Delete this notebook?')) return
    try { await deleteNotebook(id); setNotebooks(prev => prev.filter(n => n._id !== id)); toast.success('Deleted') }
    catch (e) { toast.error(e) }
  }

  const filtered = notebooks.filter(n =>
    n.name.toLowerCase().includes(search.toLowerCase()) ||
    n.description?.toLowerCase().includes(search.toLowerCase())
  )

  const totalSources = notebooks.reduce((a, n) => a + (n.source_count || 0), 0)

  return (
    <div style={{ background: '#f0f4fa', minHeight: '100vh' }}>

      {/* Header */}
      {/* <header style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 40 }}>
        <div className="w-full px-6 py-3 flex items-center justify-between max-w-5xl mx-auto">
          <div>
            <img src={snsCoursewareLogo} alt="SNS Courseware" className="h-10 w-auto object-contain" />
            <p className="text-xs text-slate-500 font-medium mt-0.5">Workspace</p>
          </div>
          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">S</div>
        </div>
      </header> */}

      <main className="w-full px-4 sm:px-8 md:px-16 py-6 md:py-8">

        {/* Hero Section */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 md:gap-20 mb-8">
          {/* Left */}
          <div className="flex-1 w-full">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-blue-200 bg-blue-50 text-blue-600 text-xs font-semibold mb-4">
              <IconSpark className="w-3.5 h-3.5" /> AI Research Assistant
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold text-slate-900 leading-[1.1] tracking-tight mb-4">
              Your AI Research<br />
              <span className="text-blue-600">Partner</span>
            </h1>
            <p className="text-slate-500 text-base sm:text-lg leading-relaxed mb-6 max-w-lg">
              Create subject notebooks, ground them in your own sources (PDFs, links, YouTube, text), and let NotebookLM generate study guides, briefing docs, audio overviews, and more.
            </p>
            <button id="new-notebook-btn" onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors shadow-md shadow-blue-200">
              + New Notebook
            </button>
          </div>

          {/* Right - UI illustration image — visible on all screens */}
          <div className="flex flex-1 items-center justify-center w-full md:w-auto">
            <img src={uiIllustration} alt="AI-Powered Workspace" className="w-full max-w-xs sm:max-w-sm object-contain" />
          </div>
        </div>

        {/* Stats Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm mb-6 px-2 py-2 flex flex-col sm:flex-row items-stretch sm:divide-x divide-y sm:divide-y-0 divide-slate-100">
          {[
            { icon: <IconNotebook className="w-6 h-6 text-blue-600" />, value: notebooks.length, label: 'Notebooks' },
            { icon: <IconNotebook className="w-6 h-6 text-blue-600" />, value: totalSources, label: 'Total Sources' },
            { icon: <IconSpark className="w-6 h-6 text-blue-600" />, value: 8, label: 'Notebook Guide Tools' },
          ].map(s => (
            <div key={s.label} className="flex-1 flex items-center gap-4 px-5 py-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">{s.icon}</div>
              <div>
                <div className="text-3xl font-bold text-slate-900">{s.value}</div>
                <div className="text-sm text-slate-500 mt-0.5">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all" placeholder="Search notebooks..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" /></svg>
              Filter
            </button>
            <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" /></svg>
              Sort
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
          </div>
        </div>

        {/* Notebooks Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {filtered.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                {filtered.map(nb => (
                  <NotebookCard key={nb._id} notebook={nb} onClick={id => navigate(`/notebook/${id}`)} onDelete={handleDelete} />
                ))}
              </div>
            )}
            {notebooks.length > 0 && filtered.length === 0 && (
              <div className="text-center py-8">
                <p className="text-slate-500 text-sm">No notebooks match your search.</p>
              </div>
            )}
            {/* Always-visible empty/create state at bottom */}
            <div className="border-2 border-dashed border-slate-300 rounded-2xl py-12 flex flex-col items-center gap-3" style={{ background: 'rgba(255,255,255,0.5)' }}>
              <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600">
                <IconNotebook className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">No notebooks yet</h3>
              <p className="text-sm text-slate-500">Start by creating your first notebook</p>
              <button onClick={() => setShowCreate(true)} className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors shadow-md shadow-blue-200">
                + New Notebook
              </button>
            </div>
          </>
        )}
      </main>

      {/* FAB */}
      <button onClick={() => setShowCreate(true)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl flex items-center justify-center text-2xl transition-colors z-30">
        +
      </button>

      {showCreate && (
        <CreateModal
          onClose={() => setShowCreate(false)}
          onCreate={nb => { setNotebooks(prev => [nb, ...prev]); setShowCreate(false); navigate(`/notebook/${nb._id}`) }}
        />
      )}
    </div>
  )
}
