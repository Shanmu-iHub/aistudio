import { useState, useEffect, useRef } from 'react'
import { RiRobot2Line } from 'react-icons/ri'
import {
  MdSearch, MdPsychology, MdVideoLibrary, MdMenuBook,
  MdQuiz, MdStyle, MdAccountTree, MdSlideshow, MdMic,
  MdAssignment, MdAutoAwesome, MdTableChart, MdMovieEdit,
  MdVisibility, MdDownload, MdPerson, MdChat
} from 'react-icons/md'
import { BsLightbulb } from 'react-icons/bs'
import { useParams, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  getNotebook, getNotebookSummary, addSource, uploadPDF, deleteSource,
  chatQuery, generateArtifact, getTaskStatus, getArtifacts, getDownloadUrl,
  webSearch, recommendVids, recommendSrcs, deepThink
} from '../api'
import ArtifactViewer from '../components/ArtifactViewer'

// ─── SVG Icon Components ──────────────────────────────────────────────────────
const IconDoc = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M6.75 3A2.75 2.75 0 004 5.75v12.5A2.75 2.75 0 006.75 21H19a1 1 0 001-1V4a1 1 0 00-1-1H6.75zm.75 3a1 1 0 011-1h6a1 1 0 010 2h-6a1 1 0 01-1-1zm0 4a1 1 0 011-1h6a1 1 0 010 2h-6a1 1 0 01-1-1zm0 4a1 1 0 011-1h3a1 1 0 010 2h-3a1 1 0 01-1-1z" />
  </svg>
)
const IconSpark = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M13.38 2.62a1 1 0 00-1.88 0l-1.58 4.47-4.48 1.58a1 1 0 000 1.88l4.48 1.58 1.58 4.47a1 1 0 001.88 0l1.58-4.47 4.47-1.58a1 1 0 000-1.88l-4.47-1.58-1.58-4.47zM5 16a1 1 0 01.95.68l.45 1.32 1.31.45a1 1 0 010 1.9l-1.31.45-.45 1.31a1 1 0 01-1.9 0l-.45-1.31-1.31-.45a1 1 0 010-1.9l1.31-.45.45-1.32A1 1 0 015 16z" />
  </svg>
)
const IconRefresh = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
)
const IconPlus = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
  </svg>
)
const IconWeb = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path fillRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm-1 17.93A8.01 8.01 0 014.07 13H7a14.02 14.02 0 001.5 5.5c-.84-.3-1.63-.7-2.5-1.07zM11 20V13H8.07A12.02 12.02 0 0011 20zm2 0a12.02 12.02 0 002.93-7H13v7zm3.5-1.57c-.87.37-1.66.77-2.5 1.07A14.02 14.02 0 0015.5 14h2.43c-.38 1.5-1.03 2.93-1.93 4.43zM19.93 13H17a14.02 14.02 0 00-1.5-5.5c.84.3 1.63.7 2.5 1.07A8.01 8.01 0 0119.93 13zM13 4v7h2.93A12.02 12.02 0 0013 4zm-2 0a12.02 12.02 0 00-2.93 7H11V4zm-3.5 1.57c.87-.37 1.66-.77 2.5-1.07A14.02 14.02 0 006.5 10H4.07c.38-1.5 1.03-2.93 1.93-4.43z" clipRule="evenodd" />
  </svg>
)
const IconYT = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
)
const IconText = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z" />
  </svg>
)
const IconBook = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M4 5.5A2.5 2.5 0 016.5 3H20a1 1 0 011 1v13.5a1 1 0 01-1 1H7a2 2 0 100 4H6.5A2.5 2.5 0 014 20V5.5zM7 6a1 1 0 000 2h10a1 1 0 100-2H7zm0 4a1 1 0 000 2h10a1 1 0 100-2H7z" />
  </svg>
)
const IconZap = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path fillRule="evenodd" d="M11.484 2.17a.75.75 0 01.832.032l7.25 5.5a.75.75 0 01-.327 1.328l-4.686.544 4.21 6.315a.75.75 0 01-.706 1.161l-7.25-1.25a.75.75 0 01-.581-.559L9.2 11H5.75a.75.75 0 01-.75-.75V5.5a.75.75 0 01.407-.664l6.077-2.666z" clipRule="evenodd" />
  </svg>
)
const IconGrid = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M3 3h7v7H3zm0 11h7v7H3zm11-11h7v7h-7zm0 11h7v7h-7z" />
  </svg>
)

// ─── Source Upload Panel ──────────────────────────────────────────────────────
const SourceUpload = ({ notebookId, onSourceAdded }) => {
  const [tab, setTab] = useState('pdf')
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const fileRef = useRef()

  const handleUploadPDF = async (file) => {
    if (!file) return
    setLoading(true)
    try {
      const src = await uploadPDF(notebookId, file)
      toast.success(`PDF "${file.name}" added!`)
      onSourceAdded(src)
    } catch (e) { toast.error(typeof e === 'string' ? e : 'Failed to upload PDF') }
    setLoading(false)
  }

  const handleAddURL = async () => {
    if (!url.trim()) return toast.error('URL is required')
    setLoading(true)
    try {
      const src = await addSource({ notebook_id: notebookId, type: tab, url: url.trim() })
      if (tab === 'youtube' && src.metadata?.has_transcript === false) {
        toast('YouTube added (no transcript — using description)', { icon: '⚠️', style: { background: 'rgba(20,20,35,.95)', color: '#fbbf24', border: '1px solid rgba(251,191,36,.3)' } })
      } else {
        toast.success(tab === 'youtube' ? 'YouTube transcript extracted!' : 'Source added!')
      }
      onSourceAdded(src); setUrl('')
    } catch (e) { toast.error(typeof e === 'string' ? e : 'Failed to add source') }
    setLoading(false)
  }

  const handleAddText = async () => {
    if (!text.trim()) return toast.error('Text content is required')
    setLoading(true)
    try {
      const src = await addSource({ notebook_id: notebookId, type: 'text', content: text.trim(), title: title.trim() || 'Text Note' })
      toast.success('Text source added!'); onSourceAdded(src); setText(''); setTitle('')
    } catch (e) { toast.error(typeof e === 'string' ? e : 'Failed to add text') }
    setLoading(false)
  }

  const tabs = [{ key: 'pdf', label: 'PDF' }, { key: 'url', label: 'Web' }, { key: 'youtube', label: 'YouTube' }, { key: 'text', label: 'Text' }]

  return (
    <div className="glass rounded-xl p-4">
      <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><span className="w-6 h-6 rounded-md bg-brand-600 flex items-center justify-center text-white"><IconPlus className="w-3.5 h-3.5" /></span> Add Source</h3>
      <div className="grid grid-cols-4 gap-1 mb-4">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`h-10 w-full inline-flex items-center justify-center text-[11px] rounded-lg transition-all font-semibold px-1 ${tab === t.key
                ? 'bg-brand-600 text-white'
                : 'text-slate-900 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <span className="leading-none">{t.label}</span>
          </button>
        ))}
      </div>
      {tab === 'pdf' && (
        <div className="border-2 border-dashed border-white/10 rounded-xl p-6 text-center cursor-pointer hover:border-brand-500/50 hover:bg-brand-600/5 transition-all"
          onClick={() => fileRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleUploadPDF(e.dataTransfer.files[0]) }}>
          <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={e => handleUploadPDF(e.target.files[0])} />
          {loading ? <><div className="w-8 h-8 border-2 border-brand-600/30 border-t-brand-600 rounded-full animate-spin mx-auto mb-2" /><p className="text-xs text-gray-400">Extracting text...</p></>
            : <><div className="flex justify-center mb-2 text-brand-500"><IconDoc className="w-9 h-9" /></div><p className="text-sm text-gray-400">Drop PDF or <span className="text-brand-400">click to browse</span></p><p className="text-xs text-gray-600 mt-1">Max 50MB</p></>}
        </div>
      )}
      {(tab === 'url' || tab === 'youtube') && (
        <div className="space-y-2">
          <input className="input-field" placeholder={tab === 'youtube' ? 'https://youtube.com/watch?v=...' : 'https://example.com'} value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddURL()} />
          <button className="btn-primary w-full justify-center" onClick={handleAddURL} disabled={loading}>
            {loading ? <><span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />Processing...</> : <>➕ Add {tab === 'youtube' ? 'YouTube' : 'URL'}</>}
          </button>
        </div>
      )}
      {tab === 'text' && (
        <div className="space-y-2">
          <input className="input-field" placeholder="Source title (optional)" value={title} onChange={e => setTitle(e.target.value)} />
          <textarea className="input-field resize-none" rows={4} placeholder="Paste your text here..." value={text} onChange={e => setText(e.target.value)} />
          <button className="btn-primary w-full justify-center" onClick={handleAddText} disabled={loading}>
            {loading ? <><span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />Adding...</> : <>➕ Add Text</>}
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Source List ──────────────────────────────────────────────────────────────
const SourceList = ({ sources, onDelete, onChatWithSource }) => {
  const iconComponents = { pdf: <IconDoc className="w-4 h-4" />, url: <IconWeb className="w-4 h-4" />, youtube: <IconYT className="w-4 h-4" />, text: <IconText className="w-4 h-4" /> }
  const colors = { pdf: 'bg-red-500/15 text-red-400', url: 'bg-blue-500/15 text-blue-400', youtube: 'bg-pink-500/15 text-pink-400', text: 'bg-green-500/15 text-green-400' }
  if (!sources.length) return <div className="text-center py-6 text-gray-600 text-sm">No sources yet</div>
  return (
    <div className="space-y-2 mt-3">
      {sources.map(s => {
        const hasTranscript = s.type === 'youtube' && s.metadata?.has_transcript !== false;
        return (
          <div key={s._id} className="flex items-center gap-2 glass rounded-lg px-3 py-2 group">
            <span className={`${colors[s.type] || 'text-gray-400'} flex items-center justify-center w-7 h-7 rounded-lg bg-opacity-20`}>{iconComponents[s.type] || <IconDoc className="w-4 h-4" />}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-300 truncate" title={s.title}>{s.title || 'Untitled'}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`tag ${colors[s.type]}`}>{s.type}</span>
                {s.type === 'youtube' && (
                  <span className={`text-[10px] ${hasTranscript ? 'text-green-500' : 'text-yellow-500'}`}>
                    {hasTranscript ? '• Transcript' : '• Description only'}
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => onChatWithSource(s)} className="p-1 hover:bg-brand-500/20 rounded text-gray-500 hover:text-brand-400" title="Chat with this source">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
              </button>
              <button onClick={() => onDelete(s._id)} className="p-1 hover:bg-red-500/20 rounded text-gray-500 hover:text-red-400" title="Remove">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  )
}

// ─── Plus Menu ────────────────────────────────────────────────────────────────
const PLUS_OPTIONS = [
  { id: 'web-search', icon: '🔍', label: 'Web Search', desc: 'Search the web in context', color: 'from-blue-600 to-cyan-600', needsInput: true },
  { id: 'deep-think', icon: '🧠', label: 'Deep Think', desc: 'Chain-of-thought reasoning', color: 'from-violet-600 to-purple-700', needsInput: true },
  { id: 'rec-videos', icon: '🎬', label: 'Recommend Videos', desc: 'Find YouTube videos on this topic', color: 'from-red-600 to-pink-600', needsInput: false },
  { id: 'rec-sources', icon: '📚', label: 'Free Resources', desc: 'Find free articles & courses', color: 'from-emerald-600 to-teal-600', needsInput: false },
]

// ─── Chat Message renderer ────────────────────────────────────────────────────
const WebSearchResult = ({ data }) => (
  <div className="space-y-3 mt-2">
    <p className="text-sm text-gray-200 leading-relaxed">{data.summary}</p>
    {data.results?.length > 0 && (
      <div className="space-y-2">
        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Sources</p>
        {data.results.map((r, i) => (
          <a key={i} href={r.url} target="_blank" rel="noopener noreferrer"
            className="flex gap-2 glass rounded-lg p-2.5 hover:border-blue-500/30 transition-all group block">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-blue-400 group-hover:text-blue-300 truncate">{r.title}</p>
              <p className="text-xs text-gray-500 truncate">{r.source || r.url}</p>
              {r.snippet && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{r.snippet}</p>}
            </div>
            <span className="text-gray-600 text-xs flex-shrink-0">↗</span>
          </a>
        ))}
      </div>
    )}
    {data.note && <p className="text-xs text-yellow-500/70 italic">{data.note}</p>}
  </div>
)

const VideoResult = ({ data }) => (
  <div className="space-y-3 mt-2">
    <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Based on: {data.topics}</p>
    <div className="grid grid-cols-1 gap-2">
      {(data.videos || []).map((v, i) => (
        <a key={i} href={v.url} target="_blank" rel="noopener noreferrer"
          className="flex gap-3 glass rounded-xl p-3 hover:border-red-500/30 transition-all group">
          {v.thumbnail && <img src={v.thumbnail} alt={v.title} className="w-20 h-14 object-cover rounded-lg flex-shrink-0" />}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-white group-hover:text-red-300 line-clamp-2">{v.title}</p>
            <p className="text-xs text-gray-500 mt-0.5">{v.channel}</p>
            {v.description && <p className="text-xs text-gray-600 mt-1 line-clamp-1">{v.description}</p>}
          </div>
          <span className="text-red-500 text-lg flex-shrink-0">▶</span>
        </a>
      ))}
    </div>
    {data.source === 'ai_suggestions' && <p className="text-xs text-yellow-500/70 italic">* Add YouTube API key for real results</p>}
  </div>
)

const SourceResult = ({ data }) => (
  <div className="space-y-3 mt-2">
    <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Based on: {data.topics}</p>
    {(data.sources || []).map((s, i) => (
      <a key={i} href={s.url} target="_blank" rel="noopener noreferrer"
        className="flex gap-3 glass rounded-xl p-3 hover:border-emerald-500/30 transition-all group block">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-emerald-400 group-hover:text-emerald-300 line-clamp-2">{s.title}</p>
          <p className="text-xs text-gray-500">{s.source}</p>
          {s.snippet && <p className="text-xs text-gray-600 mt-1 line-clamp-2">{s.snippet}</p>}
        </div>
        <span className="text-gray-500 text-xs">↗</span>
      </a>
    ))}
    {data.source === 'ai_suggestions' && <p className="text-xs text-yellow-500/70 italic">* Add Serper API key for live web results</p>}
  </div>
)

const DeepThinkResult = ({ data }) => (
  <div className="space-y-3 mt-2">
    <div className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">{data.analysis}</div>
    {data.follow_up_questions?.length > 0 && (
      <div className="glass rounded-xl p-3">
        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2">💡 Follow-up Questions</p>
        <ul className="space-y-1.5">
          {data.follow_up_questions.map((q, i) => <li key={i} className="text-xs text-brand-400">→ {q}</li>)}
        </ul>
      </div>
    )}
  </div>
)

const MessageBubble = ({ msg }) => {
  const isUser = msg.role === 'user'
  const isSystem = msg.role === 'system'

  if (isSystem) {
    const iconMap = { 'web-search': '🔍', 'deep-think': '🧠', 'rec-videos': '🎬', 'rec-sources': '📚' }
    const labelMap = { 'web-search': 'Web Search', 'deep-think': 'Deep Think', 'rec-videos': 'Recommended Videos', 'rec-sources': 'Free Resources' }
    return (
      <div className="glass rounded-2xl p-4 border border-brand-500/20 animate-slide-up">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-base">{iconMap[msg.action] || '✨'}</span>
          <span className="text-xs font-semibold text-brand-400 uppercase tracking-wider">{labelMap[msg.action] || 'AI'}</span>
        </div>
        {msg.action === 'web-search' && <WebSearchResult data={msg.data} />}
        {msg.action === 'deep-think' && <DeepThinkResult data={msg.data} />}
        {msg.action === 'rec-videos' && <VideoResult data={msg.data} />}
        {msg.action === 'rec-sources' && <SourceResult data={msg.data} />}
      </div>
    )
  }

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''} animate-slide-up group`}>
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm border border-slate-200 ${isUser ? 'bg-brand-600 text-white' : 'bg-white text-brand-600'}`}>
        {isUser ? '👤' : <RiRobot2Line className="w-5 h-5" />}
      </div>
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${isUser ? 'bg-brand-600 text-white rounded-tr-none' : 'bg-white text-slate-700 rounded-tl-none border border-slate-200'}`}>
        <div className="prose prose-sm max-w-none break-words">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
        </div>
      </div>
    </div>
  )
}

// ─── Chat Panel ───────────────────────────────────────────────────────────────
const ChatPanel = ({ notebookId, notebook, sources }) => {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hello! Ask me anything about your notebook sources. Use the ✚ button for web search, video recommendations, free resources, and deep thinking." }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPlus, setShowPlus] = useState(false)
  const [plusInputFor, setPlusInputFor] = useState(null) // { id, label, icon }
  const [plusInput, setPlusInput] = useState('')
  const bottomRef = useRef()
  const plusRef = useRef()

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  // Close plus menu on outside click
  useEffect(() => {
    const handler = (e) => { if (plusRef.current && !plusRef.current.contains(e.target)) setShowPlus(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const addMessage = (msg) => setMessages(prev => [...prev, msg])

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const question = input.trim(); setInput('')
    addMessage({ role: 'user', content: question })
    setLoading(true)
    try {
      const res = await chatQuery(notebookId, question)
      addMessage({ role: 'assistant', content: res.answer })
    } catch (e) {
      addMessage({ role: 'assistant', content: `Error: ${typeof e === 'string' ? e : 'Failed to get answer'}` })
    }
    setLoading(false)
  }

  const handlePlusOption = async (option) => {
    setShowPlus(false)
    if (option.needsInput) {
      setPlusInputFor(option)
      return
    }
    await runPlusAction(option.id, '')
  }

  const runPlusAction = async (actionId, query) => {
    setPlusInputFor(null); setPlusInput('')
    setLoading(true)
    const label = PLUS_OPTIONS.find(o => o.id === actionId)?.label || actionId
    addMessage({ role: 'user', content: `[${label}]${query ? `: ${query}` : ''}` })
    try {
      let data
      if (actionId === 'web-search') data = await webSearch(notebookId, query)
      else if (actionId === 'deep-think') data = await deepThink(notebookId, query)
      else if (actionId === 'rec-videos') data = await recommendVids(notebookId)
      else if (actionId === 'rec-sources') data = await recommendSrcs(notebookId)
      addMessage({ role: 'system', action: actionId, data })
    } catch (e) {
      addMessage({ role: 'assistant', content: `Error: ${typeof e === 'string' ? e : `Failed to run ${label}`}` })
    }
    setLoading(false)
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 p-4 pb-2 scroll-smooth custom-scrollbar flex flex-col">
        {messages.length <= 1 && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-fade-in mt-auto mb-auto">
            <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center text-4xl mb-6 shadow-md border border-slate-200">
              🏫
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-2">{notebook?.name || 'NotebookLM'}</h2>
            <p className="text-sm text-slate-500 mb-6">{sources?.length || 0} source{(sources?.length || 0) !== 1 ? 's' : ''} • {new Date().toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'})}</p>
            <p className="max-w-2xl text-sm text-slate-600 leading-relaxed bg-white p-6 rounded-2xl border border-slate-200 text-left mx-auto shadow-sm">
              {notebook?.summary || "Add sources on the left, then ask me to summarize, answer questions, or generate study guides based on your content."}
            </p>
            <div className="flex gap-4 mt-6 justify-center">
              <button className="btn-secondary py-1.5 px-3 text-xs bg-white text-slate-600 hover:text-slate-900 border border-slate-200 shadow-sm" onClick={() => toast.success('Saved to notes')}><svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg> Save to note</button>
              <button className="text-slate-400 hover:text-slate-700 p-1.5" onClick={() => toast.success('Customized')}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg></button>
            </div>
          </div>
        )}
        {messages.length > 1 && messages.map((m, i) => <MessageBubble key={i} msg={m} />)}
        {loading && (
          <div className="flex gap-2">
            <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center text-white"><RiRobot2Line className="w-4 h-4" /></div>
            <div className="glass rounded-xl rounded-tl-none px-4 py-3 flex items-center gap-1">
              {[1, 2, 3].map(n => <div key={n} className="w-1.5 h-1.5 bg-brand-400 rounded-full typing-dot" />)}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Plus Input box (when an option that needs text is selected) */}
      {plusInputFor && (
        <div className="mx-4 mb-2 glass rounded-xl p-3 border border-brand-500/30 animate-slide-up">
          <div className="flex items-center gap-2 mb-2">
            <span>{plusInputFor.icon}</span>
            <span className="text-xs font-semibold text-brand-400">{plusInputFor.label}</span>
            <button onClick={() => setPlusInputFor(null)} className="ml-auto text-gray-500 hover:text-white text-xs">✕</button>
          </div>
          <div className="flex gap-2">
            <input className="input-field flex-1 text-xs" placeholder={plusInputFor.id === 'web-search' ? 'Search query...' : 'Your question...'} value={plusInput} onChange={e => setPlusInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && plusInput.trim() && runPlusAction(plusInputFor.id, plusInput.trim())} autoFocus />
            <button className="btn-primary text-xs px-3" onClick={() => plusInput.trim() && runPlusAction(plusInputFor.id, plusInput.trim())} disabled={!plusInput.trim()}>Go ↵</button>
          </div>
        </div>
      )}

      {/* Input bar */}
      <div className="p-4 pt-0">
        <div className="flex gap-2 items-end">
          {/* Plus button with menu */}
          <div className="relative flex-shrink-0" ref={plusRef}>
            <button onClick={() => setShowPlus(v => !v)}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${showPlus ? 'bg-brand-600 text-white' : 'glass text-gray-400 hover:text-white hover:bg-brand-600/30'}`}
              title="AI Tools">
              <svg className={`w-4 h-4 transition-transform ${showPlus ? 'rotate-45' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
            </button>

            {/* Dropdown menu */}
            {showPlus && (
              <div className="absolute bottom-12 left-0 w-64 bg-white rounded-2xl p-2 border border-slate-200 shadow-xl animate-slide-up z-50">
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider px-2 py-1.5">AI Tools</p>
                {PLUS_OPTIONS.map(opt => (
                  <button key={opt.id} onClick={() => handlePlusOption(opt)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-all text-left group">
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${opt.color} flex items-center justify-center text-base flex-shrink-0 group-hover:scale-110 transition-transform`}>
                      {opt.icon}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{opt.label}</p>
                      <p className="text-xs text-slate-500">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <input id="chat-input" className="input-field flex-1" placeholder="Ask a question about your sources..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()} />
          <button id="chat-send-btn" className="btn-primary w-9 h-9 p-0 justify-center flex-shrink-0" onClick={handleSend} disabled={loading || !input.trim()}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Artifact Panel ───────────────────────────────────────────────────────────
const ArtifactPanel = ({ notebookId }) => {
  const [artifacts, setArtifacts] = useState([])
  const [tasks, setTasks] = useState({})
  const [loading, setLoading] = useState(false)
  const [viewArtifact, setViewArtifact] = useState(null)
  const pollsRef = useRef({})

  useEffect(() => { loadArtifacts(); return () => Object.values(pollsRef.current).forEach(clearInterval) }, [notebookId])

  const loadArtifacts = async () => {
    try { const data = await getArtifacts(notebookId); setArtifacts(data) } catch (e) { }
  }

  const startPolling = (taskId, type) => {
    pollsRef.current[taskId] = setInterval(async () => {
      try {
        const status = await getTaskStatus(taskId)
        setTasks(prev => ({ ...prev, [taskId]: status }))
        if (status.status === 'completed' || status.status === 'failed') {
          clearInterval(pollsRef.current[taskId])
          if (status.status === 'completed') { toast.success(`${type} generated!`); loadArtifacts() }
          else toast.error(`${type} failed: ${status.error}`)
          setTasks(prev => { const n = { ...prev }; delete n[taskId]; return n })
        }
      } catch (e) { clearInterval(pollsRef.current[taskId]) }
    }, 3000)
  }

  const generate = async (type) => {
    setLoading(true)
    try {
      const res = await generateArtifact(type, notebookId)
      setTasks(prev => ({ ...prev, [res.task_id]: { type, status: 'pending' } }))
      startPolling(res.task_id, type)
      toast(`Generating ${type}...`, { icon: '⚡' })
    } catch (e) { toast.error(typeof e === 'string' ? e : `Failed to start ${type}`) }
    setLoading(false)
  }

  const GENERATORS = [
    { type: 'quiz', label: 'Quiz', icon: <MdQuiz /> },
    { type: 'flashcards', label: 'Flashcards', icon: <MdStyle /> },
    { type: 'mindmap', label: 'Mind Map', icon: <MdAccountTree /> },
    { type: 'ppt', label: 'Slides', icon: <MdSlideshow /> },
    { type: 'audio', label: 'Audio Overview', icon: <MdMic /> },
    { type: 'report', label: 'Briefing Doc', icon: <MdAssignment /> },
    { type: 'infographic', label: 'Infographic', icon: <MdAutoAwesome /> },
    { type: 'table', label: 'Data Table', icon: <MdTableChart /> },
    { type: 'video', label: 'AI Video', icon: <MdMovieEdit /> },
  ]
  const typeIcons = Object.fromEntries(GENERATORS.map(g => [g.type, g.icon]))
  const activeTasks = Object.entries(tasks)

  return (
    <div className="space-y-5 p-4 overflow-y-auto h-full custom-scrollbar">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5"><span className="w-6 h-6 rounded-md bg-brand-600 flex items-center justify-center text-white"><IconZap className="w-3.5 h-3.5" /></span> Notebook Guide</h3>
        <div className="grid grid-cols-2 gap-2">
          {GENERATORS.map(g => {
            const isRunning = activeTasks.some(([, t]) => t.type === g.type && ['pending', 'running'].includes(t.status))
            return (
              <button key={g.type} id={`generate-${g.type}-btn`}
                className={`glass rounded-xl p-3 text-left hover:border-brand-500/30 transition-all shadow-sm ${isRunning ? 'opacity-70' : ''}`}
                onClick={() => !isRunning && generate(g.type)} disabled={loading || isRunning}>
                <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center text-xl mb-2 text-brand-600">{g.icon}</div>
                <div className="text-xs font-semibold text-slate-700">{g.label}</div>
                {isRunning && <div className="mt-1.5 h-1 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-brand-600 to-blue-600 rounded-full animate-pulse w-3/4" /></div>}
              </button>
            )
          })}
        </div>
      </div>

      {activeTasks.length > 0 && (
        <div className="glass rounded-xl p-4 shadow-sm">
          <h4 className="text-xs font-semibold text-slate-500 mb-3 flex items-center gap-2"><div className="w-2 h-2 bg-brand-500 rounded-full animate-pulse" /> Active Tasks</h4>
          <div className="space-y-2">
            {activeTasks.map(([id, task]) => (
              <div key={id} className="flex items-center gap-3">
                <span className="text-xl text-brand-600">{typeIcons[task.type] || '⚡'}</span>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-semibold text-slate-700">{task.type}</span>
                    <span className={`tag text-xs ${task.status === 'running' ? 'bg-blue-50 text-blue-600' : 'bg-yellow-50 text-yellow-600'}`}>{task.status}</span>
                  </div>
                  <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-brand-600 to-blue-600 rounded-full animate-pulse" style={{ width: task.status === 'running' ? '70%' : '30%' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {artifacts.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5"><span className="w-6 h-6 rounded-md bg-brand-600 flex items-center justify-center text-white"><IconGrid className="w-3.5 h-3.5" /></span> Saved Notes ({artifacts.length})</h3>
          <div className="space-y-2">
            {artifacts.map(a => (
              <div key={a._id} className="glass rounded-xl p-3 flex items-center gap-3 hover:border-brand-500/30 transition-all shadow-sm">
                <span className="text-xl text-brand-600">{typeIcons[a.type] || '📎'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 capitalize">{a.type}</p>
                  <p className="text-xs text-slate-500">{new Date(a.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button onClick={() => setViewArtifact(a)} className="btn-secondary text-xs px-2.5 py-1.5">👁️ View</button>
                  <a href={getDownloadUrl(a._id)} download className="btn-secondary text-xs px-2.5 py-1.5" title="Download">⬇️</a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewArtifact && <ArtifactViewer artifact={viewArtifact} onClose={() => setViewArtifact(null)} />}
    </div>
  )
}

// ─── Summary Panel ────────────────────────────────────────────────────────────
const SummaryPanel = ({ notebookId, summary: initialSummary }) => {
  const [summary, setSummary] = useState(initialSummary || '')
  const [loading, setLoading] = useState(false)
  const generate = async () => {
    setLoading(true)
    try { const res = await getNotebookSummary(notebookId); setSummary(res.summary); toast.success('Summary generated!') }
    catch (e) { toast.error(typeof e === 'string' ? e : 'Failed to generate summary') }
    setLoading(false)
  }
  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-white flex items-center gap-1.5"><span className="w-6 h-6 rounded-md bg-brand-600 flex items-center justify-center text-white"><IconSpark className="w-3.5 h-3.5" /></span> Summary</h3>
        <button className="btn-secondary text-xs py-1 px-2 flex items-center gap-1" onClick={generate} disabled={loading}>
          {loading ? <span className="w-3 h-3 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : <IconRefresh className="w-3 h-3" />} {loading ? 'Generating...' : 'Refresh'}
        </button>
      </div>
      {summary ? (
        <div className="prose prose-sm prose-slate max-w-none text-sm text-slate-600 leading-relaxed max-h-64 overflow-y-auto custom-scrollbar pr-1">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-sm text-gray-600 mb-2">No summary yet</p>
          <button className="btn-primary text-xs py-1.5 mx-auto flex items-center gap-1" onClick={generate} disabled={loading}>{loading ? 'Generating...' : <><IconSpark className="w-3.5 h-3.5" /> Generate Summary</>}</button>
        </div>
      )}
    </div>
  )
}

// ─── NotebookView ─────────────────────────────────────────────────────────────
export default function NotebookView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [notebook, setNotebook] = useState(null)
  const [sources, setSources] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('chat')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => { loadNotebook() }, [id])

  const loadNotebook = async () => {
    try {
      const data = await getNotebook(id)
      setNotebook(data); setSources(data.sources || [])
    } catch (e) { toast.error('Failed to load notebook'); navigate('/') }
    setLoading(false)
  }

  const handleSourceAdded = (src) => setSources(prev => [src, ...prev])
  const handleDeleteSource = async (srcId) => {
    try { await deleteSource(srcId); setSources(prev => prev.filter(s => s._id !== srcId)); toast.success('Source removed') }
    catch (e) { toast.error(typeof e === 'string' ? e : 'Failed to delete source') }
  }

  const handleChatWithSource = (src) => {
    setActiveTab('chat');
    const input = document.getElementById('chat-input');
    if (input) {
      input.value = `Regarding "${src.title}", `;
      input.focus();
      // Trigger change event for React
      const event = new Event('input', { bubbles: true });
      input.dispatchEvent(event);
    }
  }

  if (loading) return (
    <div className="gradient-bg min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-brand-600/30 border-t-brand-600 rounded-full animate-spin" />
        <span className="text-gray-500 text-sm">Loading notebook...</span>
      </div>
    </div>
  )

  return (
    <div className="gradient-bg learning-shell h-[100dvh] flex flex-col">
      {/* Header */}
      <header className="glass sticky top-0 z-40 border-b border-slate-200">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Title / Back */}
            <div className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => navigate('/')}>
              <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-white font-bold shadow-sm"><IconDoc className="w-4 h-4" /></div>
              <h1 className="text-sm font-semibold text-slate-900 leading-tight">{notebook?.name || 'NotebookLM'}</h1>
            </div>
          </div>
          {/* Header Right Actions */}
          <div className="flex items-center gap-2">
            <button className="btn-secondary text-xs py-1.5 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-full flex items-center gap-1.5 shadow-sm" onClick={() => navigate('/')}>
              <IconPlus className="w-3.5 h-3.5" /> Create notebook
            </button>
          </div>
        </div>
      </header>

      {/* Body - 3 Column Layout */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* Left Column: Sources */}
        <aside className="w-[320px] flex-shrink-0 flex flex-col border-r border-slate-200 bg-slate-50">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900">Sources</span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-4 custom-scrollbar">
            <SourceUpload notebookId={id} onSourceAdded={handleSourceAdded} />
            <div className="glass rounded-xl p-3 shadow-sm border border-slate-200">
              <div className="flex justify-between items-center mb-1 px-1">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Search the web for new sources</span>
              </div>
              <SourceList sources={sources} onDelete={handleDeleteSource} onChatWithSource={handleChatWithSource} />
            </div>
            {/* Optional Summary down below if needed */}
            <div className="mt-4">
              <SummaryPanel notebookId={id} summary={notebook?.summary} />
            </div>
          </div>
        </aside>

        {/* Middle Column: Chat */}
        <main className="flex-1 flex flex-col min-w-0 bg-white">
          <div className="px-4 py-3 border-b border-slate-200 bg-white shadow-sm z-10 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900">Chat</span>
            <button className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1" onClick={() => toast('Customize view clicked', {icon: '👁️'})}><MdVisibility /> Customize</button>
          </div>
          <ChatPanel notebookId={id} notebook={notebook} sources={sources} />
        </main>

        {/* Right Column: Studio / Notebook Guide */}
        <aside className="w-[360px] flex-shrink-0 flex flex-col border-l border-slate-200 bg-slate-50">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900">Studio</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            <ArtifactPanel notebookId={id} />
          </div>
        </aside>

      </div>
    </div>
  )
}

