import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getNotebooks, createNotebook, deleteNotebook } from '../api'
import snsCoursewareLogo from '../../images/SNSCOURSEWARE-1.png'

const IconNotebook = ({ className = 'w-6 h-6' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M6.75 3A2.75 2.75 0 004 5.75v12.5A2.75 2.75 0 006.75 21H19a1 1 0 001-1V4a1 1 0 00-1-1H6.75zm.75 3a1 1 0 011-1h6a1 1 0 010 2h-6a1 1 0 01-1-1zm0 4a1 1 0 011-1h6a1 1 0 010 2h-6a1 1 0 01-1-1zm0 4a1 1 0 011-1h3a1 1 0 010 2h-3a1 1 0 01-1-1z" />
  </svg>
)

const IconLibrary = ({ className = 'w-6 h-6' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M4 5.5A2.5 2.5 0 016.5 3H20a1 1 0 011 1v13.5a1 1 0 01-1 1H7a2 2 0 100 4H6.5A2.5 2.5 0 014 20V5.5zM7 6a1 1 0 000 2h10a1 1 0 100-2H7zm0 4a1 1 0 000 2h10a1 1 0 100-2H7z" />
  </svg>
)

const IconSpark = ({ className = 'w-6 h-6' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M13.38 2.62a1 1 0 00-1.88 0l-1.58 4.47-4.48 1.58a1 1 0 000 1.88l4.48 1.58 1.58 4.47a1 1 0 001.88 0l1.58-4.47 4.47-1.58a1 1 0 000-1.88l-4.47-1.58-1.58-4.47zM5 16a1 1 0 01.95.68l.45 1.32 1.31.45a1 1 0 010 1.9l-1.31.45-.45 1.31a1 1 0 01-1.9 0l-.45-1.31-1.31-.45a1 1 0 010-1.9l1.31-.45.45-1.32A1 1 0 015 16z" />
  </svg>
)

const NotebookCard = ({ notebook, onClick, onDelete }) => {
  const typeColors = { pdf: 'bg-red-500/20 text-red-400', url: 'bg-blue-500/20 text-blue-400', youtube: 'bg-pink-500/20 text-pink-400', text: 'bg-green-500/20 text-green-400' }
  const date = new Date(notebook.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return (
    <div className="card group cursor-pointer hover:shadow-lg hover:shadow-brand-600/10 animate-slide-up" onClick={() => onClick(notebook._id)}>
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-lg bg-brand-100 text-brand-600 flex items-center justify-center">
          <IconNotebook className="w-6 h-6" />
        </div>
        <button onClick={e => { e.stopPropagation(); onDelete(notebook._id) }}
          className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 hover:bg-red-500/20 rounded-lg text-gray-500 hover:text-red-400">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>
      <h3 className="font-semibold text-white mb-1 truncate">{notebook.name}</h3>
      {notebook.description && <p className="text-sm text-gray-500 mb-3 line-clamp-2">{notebook.description}</p>}
      <div className="flex items-center justify-between mt-auto pt-3 border-t border-white/5">
        <span className="text-xs text-gray-600">{date}</span>
        <span className="tag bg-brand-600/20 text-brand-400">{notebook.source_count || 0} source{notebook.source_count !== 1 ? 's' : ''}</span>
      </div>
    </div>
  )
}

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass rounded-2xl p-6 w-full max-w-md animate-slide-up">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
            <IconNotebook className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Create Notebook</h2>
            <p className="text-xs text-gray-500">Organize your research in one place</p>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Notebook Name *</label>
            <input id="notebook-name-input" className="input-field" placeholder="e.g. AI Research 2025" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleCreate()} autoFocus />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Description</label>
            <textarea className="input-field resize-none" rows={3} placeholder="What is this notebook about?" value={description} onChange={e => setDescription(e.target.value)} />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          <button id="create-notebook-btn" className="btn-primary flex-1 justify-center" onClick={handleCreate} disabled={loading}>
            {loading ? <><span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />Creating...</> : <>✨ Create</>}
          </button>
        </div>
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
    try {
      const data = await getNotebooks()
      setNotebooks(data)
    } catch (e) { toast.error('Failed to load notebooks') }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Delete this notebook? This cannot be undone.')) return
    try {
      await deleteNotebook(id)
      setNotebooks(prev => prev.filter(n => n._id !== id))
      toast.success('Notebook deleted')
    } catch (e) { toast.error(e) }
  }

  const filtered = notebooks.filter(n => n.name.toLowerCase().includes(search.toLowerCase()) || n.description?.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="gradient-bg min-h-screen">
      {/* Header */}
      <header className="glass sticky top-0 z-40 border-b border-slate-200/80">
        <div className="w-full px-4 md:px-6 lg:px-10 py-3 md:py-4 flex items-center justify-between">
          <div className="flex items-center">
            <img src={snsCoursewareLogo} alt="SNS Courseware" className="h-10 md:h-14 w-auto object-contain" />
          </div>
          <button id="new-notebook-btn" className="btn-primary text-xs md:text-sm" onClick={() => setShowCreate(true)}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            <span className="hidden sm:inline">New Notebook</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>
      </header>

      <main className="w-full px-4 md:px-6 lg:px-10 py-6 md:py-10">
        {/* Hero */}
        <div className="text-center mb-8 md:mb-12">
          <h1 className="mb-3 leading-tight">
            <span className="gradient-text block text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-wide">
              AI-POWERED LEARNING
            </span>
            <br />
            <span className="text-white block text-2xl md:text-4xl lg:text-5xl font-semibold tracking-normal">
              Workspace
            </span>
          </h1>
          <p className="text-gray-500 max-w-2xl mx-auto text-sm md:text-lg leading-relaxed font-medium px-2">
            Build subject notebooks, add sources from PDFs, links, YouTube and notes, then generate study-ready quizzes, flashcards, mind maps and more.
          </p>
        </div>

        {/* Stats */}
        <div className="w-full max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8 md:mb-10">
          {[
            { icon: <IconNotebook className="w-6 h-6 md:w-7 md:h-7" />, label: 'Notebooks', value: notebooks.length },
            { icon: <IconLibrary className="w-6 h-6 md:w-7 md:h-7" />, label: 'Total Sources', value: notebooks.reduce((a, n) => a + (n.source_count || 0), 0) },
            { icon: <IconSpark className="w-6 h-6 md:w-7 md:h-7" />, label: 'AI-Powered', value: '8 types' }
          ].map(s => (
            <div key={s.label} className="glass rounded-xl p-4 text-center min-h-[110px] md:min-h-[140px] flex flex-col items-center justify-center">
              <div className="text-brand-600 flex items-center justify-center mb-2">{s.icon}</div>
              <div className="text-xl font-bold text-white">{s.value}</div>
              <div className="text-xs text-gray-500">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Search */}
        {notebooks.length > 0 && (
          <div className="mb-6 w-full max-w-5xl mx-auto">
            <div className="w-full flex items-center gap-3">
              <div className="relative flex-1">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                <input className="input-field pl-10" placeholder="Search notebooks..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <span className="text-sm text-gray-500 whitespace-nowrap">{filtered.length} notebook{filtered.length !== 1 ? 's' : ''}</span>
            </div>
          </div>
        )}

        {/* Notebooks Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-4">
              <div className="w-10 h-10 border-2 border-brand-600/30 border-t-brand-600 rounded-full animate-spin" />
              <span className="text-gray-500 text-sm">Loading notebooks...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-brand-100 text-brand-600 mx-auto mb-4 flex items-center justify-center">
              <IconNotebook className="w-9 h-9" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">{search ? 'No notebooks found' : 'No notebooks yet'}</h3>
            <p className="text-gray-500 mb-6">{search ? 'Try a different search term' : 'Create your first notebook to get started'}</p>
            {!search && <button className="btn-primary mx-auto" onClick={() => setShowCreate(true)}>✨ Create First Notebook</button>}
          </div>
        ) : (
          <div className="w-full max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map(nb => (
              <NotebookCard key={nb._id} notebook={nb} onClick={(id) => navigate(`/notebook/${id}`)} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </main>

      {showCreate && <CreateModal onClose={() => setShowCreate(false)} onCreate={(nb) => { setNotebooks(prev => [nb, ...prev]); setShowCreate(false); navigate(`/notebook/${nb._id}`) }} />}
    </div>
  )
}
