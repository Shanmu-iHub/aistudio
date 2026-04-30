import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { MdQuiz, MdStyle, MdAccountTree, MdSlideshow, MdMic, MdAssignment, MdAutoAwesome, MdTableChart, MdMovieEdit } from 'react-icons/md'
import { 
  ReactFlow, 
  Background, 
  Controls, 
  Panel,
  useNodesState, 
  useEdgesState,
  Handle,
  Position,
  ConnectionLineType
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

// ── Quiz ─────────────────────────────────────────────────────────────────────
const QuizViewer = ({ data }) => {
  const [answers, setAnswers] = useState({})
  const questions = data?.questions || []
  const score = Object.entries(answers).filter(([i, a]) => a === questions[i]?.answer).length

  return (
    <div className="space-y-5">
      {Object.keys(answers).length === questions.length && questions.length > 0 && (
        <div className="bg-blue-50 rounded-xl p-4 text-center border border-blue-200">
          <div className="text-3xl mb-1">{score === questions.length ? '🎉' : score >= questions.length / 2 ? '👍' : '📚'}</div>
          <div className="text-2xl font-bold text-blue-900">{score}/{questions.length}</div>
          <div className="text-xs text-blue-600 mt-1">Questions Correct</div>
        </div>
      )}
      {questions.map((q, qi) => {
        const selected = answers[qi]
        const correct = q.answer
        return (
          <div key={qi} className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
            <div className="flex gap-3 mb-4">
              <span className="tag bg-blue-100 text-blue-700 font-bold px-2 py-0.5 rounded flex-shrink-0">Q{qi + 1}</span>
              <p className="text-sm font-medium text-slate-900 leading-relaxed">{q.question}</p>
            </div>
            <div className="grid gap-2">
              {(q.options || []).map((opt, oi) => {
                let cls = 'w-full text-left px-4 py-2.5 rounded-lg text-sm transition-all border '
                if (!selected) cls += 'border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50 text-slate-700 cursor-pointer'
                else if (opt === correct) cls += 'border-green-400 bg-green-50 text-green-800'
                else if (opt === selected) cls += 'border-red-400 bg-red-50 text-red-800'
                else cls += 'border-slate-100 text-slate-400 cursor-default'
                return (
                  <button key={oi} className={cls} onClick={() => !selected && setAnswers(p => ({ ...p, [qi]: opt }))}>
                    <span className="font-semibold mr-2 text-blue-600">{String.fromCharCode(65 + oi)}.</span>{opt}
                  </button>
                )
              })}
            </div>
            {selected && q.explanation && (
              <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-800">
                <span className="font-semibold">💡 </span>{q.explanation}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── Flashcards ────────────────────────────────────────────────────────────────
const FlashcardViewer = ({ data }) => {
  const cards = Array.isArray(data) ? data : (data?.flashcards || [])
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  if (!cards.length) return <div className="text-center py-10 text-gray-500">No flashcards found</div>
  const card = cards[idx]
  const go = (d) => { setFlipped(false); setTimeout(() => setIdx(i => Math.max(0, Math.min(cards.length - 1, i + d))), 150) }

  return (
    <div className="flex flex-col items-center gap-6 py-2">
      <div className="flex gap-1.5 flex-wrap justify-center">
        {cards.map((_, i) => <div key={i} className={`w-2 h-2 rounded-full transition-all ${i === idx ? 'bg-blue-500 w-5' : 'bg-slate-200'}`} />)}
      </div>
      <div className="w-full max-w-lg" style={{ perspective: '1000px' }}>
        <div onClick={() => setFlipped(f => !f)} className="relative cursor-pointer select-none transition-transform duration-500"
          style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'none', minHeight: '220px' }}>
          <div className="absolute inset-0 bg-white border border-slate-200 shadow-md rounded-2xl p-8 flex flex-col items-center justify-center text-center" style={{ backfaceVisibility: 'hidden' }}>
            <p className="text-xs text-blue-500 font-semibold uppercase tracking-widest mb-4">Question</p>
            <p className="text-lg font-medium text-slate-800 leading-relaxed">{card.front}</p>
            <p className="text-xs text-slate-400 mt-6 animate-pulse">Click to reveal →</p>
          </div>
          <div className="absolute inset-0 rounded-2xl p-8 flex flex-col items-center justify-center text-center bg-blue-50 border border-blue-200 shadow-md" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            <p className="text-xs text-green-600 font-semibold uppercase tracking-widest mb-4">Answer</p>
            <p className="text-lg font-medium text-slate-900 leading-relaxed">{card.back}</p>
          </div>
        </div>
      </div>
      <div className="flex gap-3 items-center">
        <button className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 transition-colors text-sm font-medium" onClick={() => go(-1)} disabled={idx === 0}>← Prev</button>
        <span className="text-sm text-slate-500">{idx + 1} / {cards.length}</span>
        <button className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 transition-colors text-sm font-medium" onClick={() => go(1)} disabled={idx === cards.length - 1}>Next →</button>
      </div>
    </div>
  )
}

// ── Custom Node for React Flow ────────────────────────────────────────────────
const MindMapNode = ({ data }) => {
  const isRoot = data.isRoot
  const isBranch = data.isBranch
  
  return (
    <div className={`group relative transition-all duration-300 ${
      isRoot
        ? 'scale-110 px-6 py-3 bg-blue-600 border-2 border-blue-500 rounded-full shadow-lg shadow-blue-200'
        : isBranch
        ? 'px-5 py-2.5 bg-white rounded-2xl border border-blue-200 shadow-md shadow-blue-100'
        : 'px-4 py-2 bg-blue-50 rounded-xl border border-blue-100 shadow-sm'
    }`}>
      {!isRoot && <Handle type="target" position={Position.Left} className="!w-1.5 !h-1.5 !bg-blue-300 !border-0" />}
      
      <div className="flex items-center gap-3">
        {isBranch && data.hasChildren && (
          <button 
            onClick={(e) => { e.stopPropagation(); data.onToggle(); }}
            className={`w-5 h-5 rounded-md flex items-center justify-center transition-all ${
              data.isExpanded ? 'bg-blue-100 text-blue-600 rotate-90' : 'bg-blue-50 text-blue-400 hover:bg-blue-100'
            }`}
          >
            {data.isExpanded ? '▾' : '▸'}
          </button>
        )}
        <span className={`whitespace-nowrap font-bold tracking-tight ${
          isRoot ? 'text-white text-base uppercase' : isBranch ? 'text-black text-sm' : 'text-slate-900 text-xs'
        }`}>
          {data.label}
        </span>
      </div>

      {(isRoot || isBranch) && <Handle type="source" position={Position.Right} className="!w-1.5 !h-1.5 !bg-blue-300 !border-0" />}
      
      {/* Hover glow */}
      <div className={`absolute -inset-0.5 rounded-[inherit] opacity-0 group-hover:opacity-100 transition-opacity blur-sm -z-10 ${
        isRoot ? 'bg-blue-400/30' : 'bg-blue-200/40'
      }`} />
    </div>
  )
}

const nodeTypes = { mindmap: MindMapNode }

// ── Mindmap (React Flow Explorer) ──────────────────────────────────────────────
const MindmapViewer = ({ data }) => {
  const [expanded, setExpanded] = useState(new Set([0, 1, 2, 3])) // Default first few expanded
  
  const raw = useMemo(() => data?.branches || data?.nodes || data?.subtopics || [], [data])
  const topic = data?.topic || data?.title || data?.main_topic || 'Main Topic'

  const transformData = useCallback(() => {
    const nodes = []
    const edges = []
    
    // Root Node
    nodes.push({
      id: 'root',
      type: 'mindmap',
      data: { label: topic, isRoot: true },
      position: { x: 0, y: 300 },
      draggable: true
    })

    const branchNodes = Array.isArray(raw) ? raw : []
    
    branchNodes.forEach((branch, bi) => {
      const branchId = `b-${bi}`
      const isExp = expanded.has(bi)
      const bLabel = typeof branch === 'string' ? branch : (branch.label || branch.name || branch.topic || `Branch ${bi}`)
      const kids = (branch.children || branch.subtopics || branch.sub_topics || [])
      
      nodes.push({
        id: branchId,
        type: 'mindmap',
        data: { 
          label: bLabel, 
          isBranch: true, 
          isExpanded: isExp,
          hasChildren: kids.length > 0,
          onToggle: () => setExpanded(prev => {
            const next = new Set(prev)
            if (next.has(bi)) next.delete(bi)
            else next.add(bi)
            return next
          })
        },
        position: { x: 300, y: 300 + (bi - (branchNodes.length - 1) / 2) * 150 },
        draggable: true
      })

      edges.push({
        id: `e-root-${branchId}`,
        source: 'root',
        target: branchId,
        animated: true,
        style: { stroke: '#bfdbfe', strokeWidth: 2 },
      })

      if (isExp && Array.isArray(kids)) {
        kids.forEach((child, ci) => {
          const childId = `c-${bi}-${ci}`
          const cLabel = typeof child === 'string' ? child : (child.label || child.name || child.text || `Detail ${ci}`)
          
          nodes.push({
            id: childId,
            type: 'mindmap',
            data: { label: cLabel },
            position: { x: 600, y: 300 + (bi - (branchNodes.length - 1) / 2) * 150 + (ci - (kids.length - 1) / 2) * 60 },
            draggable: true
          })

          edges.push({
            id: `e-${branchId}-${childId}`,
            source: branchId,
            target: childId,
            style: { stroke: '#dbeafe', strokeWidth: 1 },
          })
        })
      }
    })

    return { nodes, edges }
  }, [raw, topic, expanded])

  const { nodes: initialNodes, edges: initialEdges } = transformData()
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  useEffect(() => {
    const { nodes: n, edges: e } = transformData()
    setNodes(n)
    setEdges(e)
  }, [expanded, transformData, setNodes, setEdges])

  return (
    <div className="w-full aspect-[16/10] bg-slate-50 rounded-3xl overflow-hidden border border-blue-100 shadow-lg relative group/flow">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        connectionLineType={ConnectionLineType.SmoothStep}
        fitView
        colorMode="light"
        proOptions={{ hideAttribution: true }}
        minZoom={0.2}
        maxZoom={2}
      >
        <Background color="#bfdbfe" variant="dots" gap={20} size={1} />
        <Controls 
          className="!bg-white !border-blue-200 !shadow-md !rounded-xl !p-1" 
          showInteractive={false}
        />
        <Panel position="top-right" className="p-3">
          <div className="bg-white px-4 py-2 rounded-full border border-blue-200 shadow-sm flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <span className="text-[10px] font-black text-blue-800 uppercase tracking-widest leading-none">Interactive Explorer</span>
          </div>
        </Panel>
      </ReactFlow>
      
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-none opacity-0 group-hover/flow:opacity-100 transition-opacity duration-700">
        <p className="text-[9px] font-bold text-slate-900 uppercase tracking-widest bg-white/80 backdrop-blur-md px-3 py-1 rounded-full border border-blue-100 shadow-sm">
          Drag nodes to arrange • Scroll to zoom • Click buttons to expand
        </p>
      </div>
    </div>
  )
}

// ── Slides ────────────────────────────────────────────────────────────────────
const SlidesViewer = ({ data }) => {
  const [cur, setCur] = useState(0)
  const slides = data?.slides || []
  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-blue-50 to-white rounded-2xl p-8 text-center border border-blue-200 shadow-sm">
        <p className="text-xs text-blue-600 uppercase tracking-widest mb-2 font-black">Presentation Deck</p>
        <h2 className="text-3xl font-black text-slate-900 tracking-tighter">{data?.title}</h2>
      </div>
      <div className="flex gap-2 flex-wrap justify-center">
        {slides.map((_, i) => (
          <button key={i} onClick={() => setCur(i)} className={`text-xs px-4 py-2 rounded-xl transition-all font-bold ${i === cur ? 'bg-blue-600 text-white shadow-md' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{i + 1}</button>
        ))}
      </div>
      {slides[cur] && (
        <motion.div key={cur} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl p-8 border border-slate-200 shadow-md">
          <h3 className="text-xl font-black text-slate-900 mb-6 pb-4 border-b border-slate-100 flex items-center gap-3"><span className="text-blue-500">#0{cur+1}</span> {slides[cur].title}</h3>
          <ul className="space-y-4">
            {(slides[cur].bullets || []).map((b, bi) => (
              <li key={bi} className="flex gap-4 text-base text-slate-700 leading-relaxed group">
                <span className="text-blue-500 font-black group-hover:scale-125 transition-transform">▸</span>
                <span className="prose prose-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{b}</ReactMarkdown></span>
              </li>
            ))}
          </ul>
        </motion.div>
      )}
    </div>
  )
}

// ── Audio ─────────────────────────────────────────────────────────────────────
const AudioViewer = ({ data, fileUrl }) => (
  <div className="space-y-5">
    {fileUrl && (
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center text-3xl shadow-inner ring-4 ring-blue-50 animate-pulse">🎙️</div>
          <div><p className="text-base font-black text-slate-900 tracking-tight">Audio Presentation</p><p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{data?.duration_hint || '~2 minutes'}</p></div>
        </div>
        <audio controls className="w-full h-10"><source src={fileUrl} type="audio/mpeg" /></audio>
      </div>
    )}
    {data?.summary && (
      <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 shadow-sm">
        <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-4 border-b border-slate-200 pb-2">📝 Brief Transcript Summary</p>
        <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed"><ReactMarkdown remarkPlugins={[remarkGfm]}>{data.summary}</ReactMarkdown></div>
      </div>
    )}
  </div>
)

// ── Report ────────────────────────────────────────────────────────────────────
const ReportViewer = ({ data }) => (
  <div className="space-y-6">
    {data?.title && <h2 className="text-3xl font-black text-slate-900 tracking-tighter">{data.title}</h2>}
    {data?.executive_summary && (
      <div className="bg-white rounded-2xl p-6 border-l-4 border-blue-500 shadow-sm border-y border-r border-slate-200">
        <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3">Executive Summary</p>
        <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed"><ReactMarkdown remarkPlugins={[remarkGfm]}>{data.executive_summary}</ReactMarkdown></div>
      </div>
    )}
    {data?.key_findings?.length > 0 && (
      <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 shadow-sm">
        <p className="text-[10px] font-black text-green-600 uppercase tracking-widest mb-4">Core Findings</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.key_findings.map((f, i) => (
            <div key={i} className="flex gap-3 bg-white p-4 rounded-xl border border-slate-200 hover:border-green-300 transition-all shadow-sm"><span className="text-green-600 font-black select-none text-sm">#0{i+1}</span><div className="prose prose-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{f}</ReactMarkdown></div></div>
          ))}
        </div>
      </div>
    )}
    {data?.detailed_analysis && (
      <div className="bg-white rounded-2xl p-8 relative overflow-hidden border border-slate-200 shadow-sm">
        <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-5">In-Depth Analysis</p>
        <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed"><ReactMarkdown remarkPlugins={[remarkGfm]}>{data.detailed_analysis}</ReactMarkdown></div>
      </div>
    )}
  </div>
)

// ── Infographic ───────────────────────────────────────────────────────────────
const InfographicViewer = ({ data }) => (
  <div className="space-y-5">
    <div className="text-center py-2">
      <h2 className="text-2xl font-bold text-slate-900">{data?.title}</h2>
      {data?.subtitle && <p className="text-sm text-slate-500 mt-1">{data.subtitle}</p>}
    </div>
    {data?.key_stats?.length > 0 && (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {data.key_stats.map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 text-center border border-slate-200 shadow-sm hover:border-blue-400 transition-all">
            <div className="text-2xl mb-2">{s.icon || '📊'}</div>
            <div className="text-lg font-bold text-slate-900">{s.value}</div>
            <div className="text-xs text-slate-500 mt-1">{s.label}</div>
          </div>
        ))}
      </div>
    )}
    {(data?.sections || []).map((sec, si) => (
      <div key={si} className="bg-slate-50 rounded-xl p-4 border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-xs text-blue-700 font-bold">{si + 1}</span>
          <p className="text-sm font-semibold text-slate-900">{sec.heading}</p>
        </div>
        <ul className="space-y-1.5">{(sec.points || []).map((p, pi) => (
          <li key={pi} className="flex gap-2 text-sm text-slate-700"><span className="text-blue-500">•</span>{p}</li>
        ))}</ul>
      </div>
    ))}
    {data?.footer && <p className="text-xs text-slate-500 text-center">{data.footer}</p>}
  </div>
)

// ── Table ─────────────────────────────────────────────────────────────────────
const TableViewer = ({ data }) => (
  <div className="space-y-3">
    {data?.title && <h2 className="text-lg font-bold text-slate-900">{data.title}</h2>}
    <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            {(data?.headers || []).map((h, i) => (
              <th key={i} className="px-4 py-3 text-left text-xs font-semibold text-blue-700 uppercase tracking-wider whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(data?.rows || []).map((row, ri) => (
            <tr key={ri} className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${ri % 2 ? 'bg-slate-50/50' : 'bg-white'}`}>
              {(Array.isArray(row) ? row : [row]).map((cell, ci) => (
                <td key={ci} className="px-4 py-3 text-slate-700">{String(cell ?? '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {data?.notes && <p className="text-xs text-slate-500">* {data.notes}</p>}
  </div>
)


// ── Video ─────────────────────────────────────────────────────────────────────
const VideoViewer = ({ data }) => {
  const slides = data?.slides || []
  const slideDuration = 7.5 // 7.5s per slide
  const totalTime = slides.length * slideDuration
  
  const [time, setTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true)
  const [isNarrating, setIsNarrating] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const containerRef = useRef(null)
  const lastSlideRef = useRef(-1)

  // Synced Slide Index
  const cur = Math.min(Math.floor(time / (slideDuration + 0.01)), slides.length - 1)

  const formatTime = (s) => {
    const min = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return `${min}:${String(sec).padStart(2, '0')}`
  }

  const speak = (text) => {
    if (!isNarrating) return
    window.speechSynthesis.cancel()
    const msg = new SpeechSynthesisUtterance(text)
    msg.rate = 1.0; msg.pitch = 1
    window.speechSynthesis.speak(msg)
  }

  // Use a ref to always have latest time inside the interval (avoids stale closure)
  const timeRef = useRef(0)
  timeRef.current = time

  // Playback Loop — stable interval, only depends on isPlaying
  useEffect(() => {
    if (!isPlaying) return
    const interval = setInterval(() => {
      setTime(prev => {
        if (prev + 0.1 >= totalTime) {
          // Auto-rewind to beginning
          lastSlideRef.current = -1
          return 0
        }
        return prev + 0.1
      })
    }, 100)
    return () => clearInterval(interval)
  }, [isPlaying, totalTime])

  // Trigger Narration on Slide Change
  useEffect(() => {
    if (cur !== lastSlideRef.current) {
      lastSlideRef.current = cur
      if (isPlaying) speak(slides[cur]?.text)
    }
  }, [cur])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  if (!slides.length) return null

  // Background Styles Mapping
  const BG_STYLES = {
    notebook: { 
      bg: "url('/src/assets/video_bg.png')", 
      overlay: "bg-white/10",
      text: "text-gray-900",
      sub: "text-gray-700"
    },
    grid: { 
      bg: "radial-gradient(circle, #ddd 1px, transparent 1px)", 
      size: "30px 30px",
      overlay: "bg-blue-50/90",
      text: "text-blue-900",
      sub: "text-blue-700"
    },
    blueprint: { 
      bg: "linear-gradient(#2563eb 1px, transparent 1px), linear-gradient(90deg, #2563eb 1px, transparent 1px)",
      size: "40px 40px",
      overlay: "bg-blue-700/95",
      text: "text-white",
      sub: "text-blue-100"
    },
    math: { 
      bg: "url('https://www.transparenttextures.com/patterns/graphy.png')",
      overlay: "bg-amber-50/95",
      text: "text-amber-900",
      sub: "text-amber-800"
    },
    clean: { 
      bg: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
      overlay: "bg-transparent",
      text: "text-slate-900",
      sub: "text-slate-600"
    }
  }

  const s = slides[cur]
  const style = BG_STYLES[s.bg_style] || BG_STYLES.notebook

  return (
    <div ref={containerRef} 
      onMouseMove={() => { setShowControls(true); clearTimeout(window.ctrlTimeout); window.ctrlTimeout = setTimeout(() => !isFullscreen && setShowControls(false), 3000) }}
      className={`relative w-full overflow-hidden transition-all duration-700 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.6)] ${isFullscreen ? 'h-screen' : 'aspect-video rounded-3xl'} bg-black group`}>
      
      {/* Background System */}
      <AnimatePresence mode="popLayout">
        <motion.div 
          key={s.bg_style}
          initial={{ opacity: 0, filter: 'blur(20px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, filter: 'blur(20px)' }}
          transition={{ duration: 1.2 }}
          className="absolute inset-0"
          style={{ 
            backgroundImage: style.bg, 
            backgroundSize: style.size || 'cover',
            backgroundColor: s.bg_style === 'blueprint' ? '#1e40af' : 'transparent'
          }}
        />
      </AnimatePresence>
      <div className={`absolute inset-0 transition-colors duration-1000 ${style.overlay}`} />

      {/* Cinematic Overlays */}
      <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_150px_rgba(0,0,0,0.4)]" />
      {/* Film Grain */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/stardust.png")' }}></div>

      {/* Main Content Stage */}
      <div className="absolute inset-0 flex flex-col items-center justify-center p-20 text-center z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={cur}
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 1.1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-4xl flex flex-col items-center justify-center space-y-8"
          >
            {/* Visual Anchor (Icon) */}
            <motion.div 
              animate={{ y: [0, -15, 0], scale: [1, 1.05, 1] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="text-[10rem] leading-none select-none drop-shadow-2xl"
              style={{ filter: `drop-shadow(0 20px 40px ${s.accent_color}66)` }}
            >
              {s.icon}
            </motion.div>
            
            <div className="space-y-6">
              <motion.h2 
                className={`text-6xl font-black leading-tight tracking-tighter ${style.text}`}
                style={{ letterSpacing: '-0.04em' }}
              >
                {s.title.includes(': ') ? s.title.split(': ')[1] : s.title}
              </motion.h2>
              
              <motion.p 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
                className={`text-2xl font-bold leading-relaxed max-w-3xl mx-auto ${style.sub}`}
              >
                {s.text}
              </motion.p>
            </div>

            {/* Dynamic Accent Line */}
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: '120px' }}
              className="h-2 rounded-full"
              style={{ backgroundColor: s.accent_color }}
              transition={{ delay: 0.6, duration: 1 }}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* NETFLIX STYLE CONTROLS */}
      <div className={`absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/30 z-30 transition-opacity duration-500 ${showControls || !isPlaying ? 'opacity-100' : 'opacity-0'}`}>
        
        {/* Top Header */}
        <div className="absolute top-10 left-12 flex items-center gap-6">
          <button className="text-white/60 hover:text-white transition-colors" onClick={() => window.history.back()}>
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M10 19l-7-7m0 0l7-7m-7 7h18"/></svg>
          </button>
          <span className="text-xl font-bold text-white tracking-wide">{data.title || "AI Summary Video"}</span>
        </div>

        {/* Bottom Core Controls */}
        <div className="absolute bottom-0 left-0 w-full p-12 space-y-6">
          
          {/* Timeline Scrubber */}
          <div className="flex flex-col gap-2 group/scrub">
            <div className="relative h-1.5 w-full bg-white/20 rounded-full cursor-pointer overflow-hidden">
               <input 
                type="range" min="0" max={totalTime} step="0.1" value={time} 
                onChange={(e) => { const nt = parseFloat(e.target.value); setTime(nt); lastSlideRef.current = -1; }}
                className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
              />
              <div className="absolute top-0 left-0 h-full bg-brand-500 rounded-full" style={{ width: `${(time/totalTime)*100}%` }} />
              <div className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full transition-transform group-hover/scrub:scale-125" style={{ left: `calc(${(time/totalTime)*100}% - 8px)` }} shadow-xl />
            </div>
            
            <div className="flex justify-between items-center text-sm font-bold text-white/80">
              <span>{formatTime(time)}</span>
              <span>{formatTime(totalTime)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-8">
              <button onClick={() => setTime(Math.max(0, time - 10))} className="text-white hover:scale-110 transition-all">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M12.5 12.5c-.3 0-.6-.1-.8-.3l-3.3-3.3c-.4-.4-.4-1.1 0-1.5s1.1-.4 1.5 0l2.6 2.6 2.6-2.6c.4-.4 1.1-.4 1.5 0s.4 1.1 0 1.5l-3.3 3.3c-.2.2-.5.3-.8.3z"/></svg> 
                <span className="absolute -mt-8 -ml-2 text-[10px] font-black">10</span>
              </button>

              <button onClick={() => setIsPlaying(!isPlaying)} className="text-white hover:scale-110 transition-all">
                {isPlaying ? (
                  <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"/></svg>
                ) : (
                  <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd"/></svg>
                )}
              </button>

              <button onClick={() => setTime(Math.min(totalTime, time + 10))} className="text-white hover:scale-110 transition-all">
                <svg className="w-8 h-8 rotate-180" fill="currentColor" viewBox="0 0 24 24"><path d="M12.5 12.5c-.3 0-.6-.1-.8-.3l-3.3-3.3c-.4-.4-.4-1.1 0-1.5s1.1-.4 1.5 0l2.6 2.6 2.6-2.6c.4-.4 1.1-.4 1.5 0s.4 1.1 0 1.5l-3.3 3.3c-.2.2-.5.3-.8.3z"/></svg>
                <span className="absolute -mt-8 -ml-2 text-[10px] font-black">10</span>
              </button>

              <div className="flex items-center gap-4 group/vol">
                <button onClick={() => setIsNarrating(!isNarrating)} className="text-white">
                  {isNarrating ? '🔊' : '🔇'}
                </button>
                <div className="w-0 overflow-hidden group-hover/vol:w-24 transition-all duration-300 h-1 bg-white/20 rounded-full relative">
                  <div className="absolute inset-0 bg-white" style={{ width: isNarrating ? '100%' : '0%' }} />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6">
               <button onClick={() => setTime(0)} className="text-white hover:text-brand-400 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
              </button>
              <button onClick={toggleFullscreen} className="text-white hover:scale-125 transition-all outline-none">
                {isFullscreen ? '↙️' : '⛶'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Next Slide Preview Hint (Bottom Right) */}
      {cur < slides.length - 1 && isPlaying && time % slideDuration > slideDuration - 1.5 && (
        <motion.div 
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
          className="absolute bottom-32 right-12 z-40 bg-black/60 backdrop-blur-md border border-white/10 p-3 rounded-lg flex items-center gap-3"
        >
          <div className="text-2xl">{slides[cur+1].icon}</div>
          <div className="text-left">
            <div className="text-[10px] font-bold text-white/50 uppercase tracking-widest">NEXT UP</div>
            <div className="text-xs font-bold text-white">{slides[cur+1].title}</div>
          </div>
        </motion.div>
      )}

      {/* Center Playback Indicator (On Pause) */}
      {!isPlaying && showControls && (
        <motion.div 
          initial={{ scale: 1.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
        >
          <div className="w-24 h-24 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center border border-white/20">
             <svg className="w-10 h-10 text-white ml-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd"/></svg>
          </div>
        </motion.div>
      )}
    </div>
  )
}

// ── Main Modal ────────────────────────────────────────────────────────────────
const ICONS = { 
  quiz: <MdQuiz />, 
  flashcards: <MdStyle />, 
  mindmap: <MdAccountTree />, 
  ppt: <MdSlideshow />, 
  audio: <MdMic />, 
  report: <MdAssignment />, 
  infographic: <MdAutoAwesome />, 
  table: <MdTableChart />, 
  video: <MdMovieEdit /> 
}
const LABELS = { quiz: 'Quiz', flashcards: 'Flashcards', mindmap: 'Mind Map', ppt: 'Slides', audio: 'Audio Summary', report: 'Report', infographic: 'Infographic', table: 'Data Table', video: 'AI Video' }

export default function ArtifactViewer({ artifact, onClose }) {
  if (!artifact) return null
  const data = artifact.content_json
  const getDownloadUrl = (id) => `${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/download/${id}`
  const getStorageUrl = (url) => url ? `${import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace('/api', '') : 'http://localhost:3001'}${url}` : null

  const renderContent = () => {
    if (!data) return (
      <div className="text-center py-12 text-gray-500">
        <div className="text-4xl mb-3">📎</div>
        <p>No preview available. Please download the file to view.</p>
      </div>
    )
    switch (artifact.type) {
      case 'quiz':        return <QuizViewer data={data} />
      case 'flashcards':  return <FlashcardViewer data={data} />
      case 'mindmap':     return <MindmapViewer data={data} />
      case 'ppt':         return <SlidesViewer data={data} />
      case 'audio':       return <AudioViewer data={data} fileUrl={getStorageUrl(artifact.file_url)} />
      case 'report':      return <ReportViewer data={data} />
      case 'infographic': return <InfographicViewer data={data} />
      case 'table':       return <TableViewer data={data} />
      case 'video':       return <VideoViewer data={data} />
      default:            return <pre className="text-xs text-gray-400 bg-black/30 rounded-xl p-4 overflow-auto">{JSON.stringify(data, null, 2)}</pre>
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl w-full max-w-3xl flex flex-col max-h-[90vh] animate-slide-up shadow-2xl shadow-slate-200/50">
        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50 rounded-t-2xl z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-xl text-blue-600">
              {ICONS[artifact.type] || '📎'}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">{LABELS[artifact.type] || artifact.type}</h2>
              <p className="text-xs text-slate-500">Generated {new Date(artifact.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a href={`/api/download/${artifact._id}`} download className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors">⬇️ Download</a>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-700">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        {/* Body */}
        <div className="p-5 overflow-y-auto min-h-0">{renderContent()}</div>
      </div>
    </div>
  )
}
