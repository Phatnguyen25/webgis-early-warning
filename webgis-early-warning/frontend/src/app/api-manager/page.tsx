'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Play, Copy, CheckCheck, ChevronDown, ChevronRight,
  Lock, Unlock, Zap, Database, Map, Activity, User, Key,
} from 'lucide-react'
import api from '@/services/api'

// ---- TypeScript interfaces ----
interface Endpoint {
  id: string
  method: string
  path: string
  summary: string
  auth: boolean
  roles?: string[]
  body?: Record<string, unknown> | null
  params?: Record<string, unknown> | null
  response: null
  fullPath?: boolean
}

interface ApiGroup {
  id: string
  label: string
  icon: React.ElementType
  color: string
  endpoints: Endpoint[]
}

// ---- Định nghĩa tất cả API endpoints ----
const API_GROUPS: ApiGroup[] = [
  {
    id: 'auth',
    label: 'Authentication',
    icon: Key,
    color: '#00d4ff',
    endpoints: [
      {
        id: 'login',
        method: 'POST',
        path: '/auth/login',
        summary: 'Đăng nhập và lấy JWT token',
        auth: false,
        body: { username: 'admin', password: 'password123' },
        response: null,
      },
      {
        id: 'register',
        method: 'POST',
        path: '/auth/register',
        summary: 'Đăng ký tài khoản mới (role: viewer)',
        auth: false,
        body: { username: 'newuser', password: 'pass123', role_id: null },
        response: null,
      },
    ],
  },
  {
    id: 'tiles',
    label: 'Vector Tiles',
    icon: Map,
    color: '#00ff88',
    endpoints: [
      {
        id: 'tiles-landslides',
        method: 'GET',
        path: '/tiles/landslides/{z}/{x}/{y}',
        summary: 'Lấy Vector Tile lớp Sạt lở đất (MVT)',
        auth: true,
        params: { z: 7, x: 104, y: 58 },
        response: null,
      },
      {
        id: 'tiles-wildfires',
        method: 'GET',
        path: '/tiles/wildfires/{z}/{x}/{y}',
        summary: 'Lấy Vector Tile lớp Cháy rừng (MVT)',
        auth: true,
        params: { z: 7, x: 104, y: 58 },
        response: null,
      },
      {
        id: 'tiles-hazards',
        method: 'GET',
        path: '/tiles/hazards/{z}/{x}/{y}',
        summary: 'Lấy Vector Tile tổng hợp thiên tai (RBAC filtered)',
        auth: true,
        params: { z: 7, x: 104, y: 58, hazard_type: 'wildfire' },
        response: null,
      },
    ],
  },
  {
    id: 'analysis',
    label: 'Analysis (Celery Tasks)',
    icon: Zap,
    color: '#ff6b35',
    endpoints: [
      {
        id: 'analysis-wildfire',
        method: 'POST',
        path: '/analysis/wildfire',
        summary: 'Kích hoạt phân tích cháy rừng (dNBR) — chạy nền',
        auth: true,
        roles: ['admin', 'analyst'],
        body: {
          aoi_coords: [[108.0, 15.0], [109.0, 15.0], [109.0, 16.0], [108.0, 16.0], [108.0, 15.0]],
          pre_start: '2024-01-01', pre_end: '2024-03-01',
          post_start: '2024-03-01', post_end: '2024-06-01',
        },
        response: null,
      },
      {
        id: 'analysis-landslide',
        method: 'POST',
        path: '/analysis/landslide',
        summary: 'Kích hoạt dự báo sạt lở đất (Random Forest) — chạy nền',
        auth: true,
        roles: ['admin', 'analyst'],
        body: {
          roi_coords: [[107.5, 15.5], [108.5, 15.5], [108.5, 16.5], [107.5, 16.5], [107.5, 15.5]],
        },
        response: null,
      },
      {
        id: 'analysis-task',
        method: 'GET',
        path: '/analysis/task/{task_id}',
        summary: 'Kiểm tra tiến trình tác vụ Celery',
        auth: true,
        roles: ['admin', 'analyst'],
        params: { task_id: 'abc-123-def-456' },
        response: null,
      },
    ],
  },
  {
    id: 'system',
    label: 'System',
    icon: Activity,
    color: '#a78bfa',
    endpoints: [
      {
        id: 'health',
        method: 'GET',
        path: '/health',
        summary: 'Kiểm tra trạng thái hệ thống',
        auth: false,
        response: null,
        fullPath: true, // không có /api/v1 prefix
      },
    ],
  },
]

const METHOD_COLORS: Record<string, string> = {
  GET:    { bg: 'rgba(0,212,255,0.1)',   text: '#00d4ff',  border: 'rgba(0,212,255,0.3)' } as any,
  POST:   { bg: 'rgba(0,255,136,0.1)',   text: '#00ff88',  border: 'rgba(0,255,136,0.3)' } as any,
  PUT:    { bg: 'rgba(255,200,0,0.1)',    text: '#ffc800',  border: 'rgba(255,200,0,0.3)' } as any,
  DELETE: { bg: 'rgba(255,59,59,0.1)',   text: '#ff3b3b',  border: 'rgba(255,59,59,0.3)' } as any,
}

function MethodBadge({ method }: { method: string }) {
  const c = (METHOD_COLORS[method] as any) || METHOD_COLORS.GET
  return (
    <span className="text-xs font-bold px-2 py-0.5 rounded-md font-mono"
          style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}` }}>
      {method}
    </span>
  )
}

export default function ApiManagerPage() {
  const router = useRouter()
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ auth: true })
  const [openEndpoints, setOpenEndpoints] = useState<Record<string, boolean>>({})
  const [responses, setResponses] = useState<Record<string, { data: any; status: number; time: number }>>({})
  const [loading, setLoading] = useState<Record<string, boolean>>({})
  const [copied, setCopied] = useState('')
  const [globalToken, setGlobalToken] = useState(
    typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''
  )

  const toggleGroup = (id: string) =>
    setOpenGroups(g => ({ ...g, [id]: !g[id] }))

  const toggleEndpoint = (id: string) =>
    setOpenEndpoints(e => ({ ...e, [id]: !e[id] }))

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(''), 2000)
  }

  const runEndpoint = async (ep: any) => {
    setLoading(l => ({ ...l, [ep.id]: true }))
    const start = Date.now()
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'
      let url = ep.fullPath
        ? `http://localhost:8000${ep.path}`
        : `${baseUrl}${ep.path}`

      // Thay path params
      if (ep.params) {
        Object.entries(ep.params).forEach(([k, v]) => {
          url = url.replace(`{${k}}`, String(v))
        })
      }

      const config: any = {
        method: ep.method,
        url,
        headers: ep.auth && globalToken ? { Authorization: `Bearer ${globalToken}` } : {},
      }
      if (ep.body && ep.method !== 'GET') config.data = ep.body

      // Append query params for GET
      if (ep.params && ep.method === 'GET') {
        const qp = Object.entries(ep.params)
          .filter(([k]) => !ep.path.includes(`{${k}}`))
        if (qp.length) {
          const q = new URLSearchParams(Object.fromEntries(qp.map(([k, v]) => [k, String(v)])))
          url += `?${q}`
          config.url = url
        }
      }

      const res = await api.request(config)
      setResponses(r => ({
        ...r,
        [ep.id]: { data: res.data, status: res.status, time: Date.now() - start }
      }))
    } catch (err: any) {
      setResponses(r => ({
        ...r,
        [ep.id]: {
          data: err.response?.data || { error: err.message },
          status: err.response?.status || 0,
          time: Date.now() - start,
        }
      }))
    } finally {
      setLoading(l => ({ ...l, [ep.id]: false }))
    }
  }

  return (
    <div className="min-h-screen" style={{ background: '#0a0f1e' }}>
      {/* Header */}
      <div className="sticky top-0 z-20 px-6 py-4 flex items-center gap-4"
           style={{ background: 'rgba(10,15,30,0.95)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <button id="back-btn" onClick={() => router.push('/dashboard')}
                className="p-2 rounded-xl hover:bg-white/5 transition-colors"
                style={{ color: '#64748b', border: '1px solid rgba(255,255,255,0.08)' }}>
          <ArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center glow-cyan"
               style={{ background: 'linear-gradient(135deg, rgba(0,212,255,0.2), rgba(0,212,255,0.05))', border: '1px solid rgba(0,212,255,0.3)' }}>
            <Database size={18} style={{ color: '#00d4ff' }} />
          </div>
          <div>
            <h1 className="text-base font-bold text-white leading-tight">API Manager</h1>
            <p className="text-xs" style={{ color: '#64748b' }}>WebGIS Early Warning — REST API</p>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <a href="http://localhost:8000/docs" target="_blank" rel="noopener noreferrer"
             className="text-xs px-3 py-1.5 rounded-lg transition-colors hover:bg-white/5"
             style={{ color: '#00d4ff', border: '1px solid rgba(0,212,255,0.3)' }}>
            Swagger UI ↗
          </a>
          <a href="http://localhost:8000/redoc" target="_blank" rel="noopener noreferrer"
             className="text-xs px-3 py-1.5 rounded-lg transition-colors hover:bg-white/5"
             style={{ color: '#a78bfa', border: '1px solid rgba(167,139,250,0.3)' }}>
            ReDoc ↗
          </a>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-6 space-y-4">
        {/* Base URL + Token */}
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-xs font-semibold mb-1" style={{ color: '#64748b' }}>BASE URL</p>
              <code className="text-sm font-mono" style={{ color: '#00d4ff' }}>
                http://localhost:8000/api/v1
              </code>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1.5" style={{ color: '#64748b' }}>
              🔑 JWT Token (dùng cho tất cả các request yêu cầu xác thực)
            </label>
            <div className="flex gap-2">
              <input
                id="global-token"
                type="text"
                value={globalToken}
                onChange={e => setGlobalToken(e.target.value)}
                placeholder="Paste token từ /auth/login vào đây..."
                className="flex-1 px-3 py-2 rounded-xl text-xs font-mono outline-none"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#e2e8f0',
                }}
              />
              <button
                onClick={() => {
                  const t = localStorage.getItem('token') || ''
                  setGlobalToken(t)
                }}
                className="px-3 py-2 rounded-xl text-xs transition-colors hover:bg-white/5"
                style={{ color: '#00d4ff', border: '1px solid rgba(0,212,255,0.3)' }}>
                Từ localStorage
              </button>
            </div>
          </div>
        </div>

        {/* API Groups */}
        {API_GROUPS.map(group => (
          <div key={group.id} className="glass-card overflow-hidden">
            {/* Group header */}
            <button
              id={`group-${group.id}`}
              onClick={() => toggleGroup(group.id)}
              className="w-full flex items-center gap-3 px-5 py-4 hover:bg-white/3 transition-colors"
              style={{ borderBottom: openGroups[group.id] ? '1px solid rgba(255,255,255,0.06)' : 'none' }}>
              <group.icon size={18} style={{ color: group.color, flexShrink: 0 }} />
              <span className="font-semibold text-sm text-white">{group.label}</span>
              <span className="text-xs px-2 py-0.5 rounded-full ml-1"
                    style={{ background: 'rgba(255,255,255,0.08)', color: '#64748b' }}>
                {group.endpoints.length}
              </span>
              <div className="ml-auto" style={{ color: '#475569' }}>
                {openGroups[group.id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </div>
            </button>

            {/* Endpoints list */}
            {openGroups[group.id] && (
              <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                {group.endpoints.map(ep => {
                  const resp = responses[ep.id]
                  const isOpen = openEndpoints[ep.id]
                  const isLoading = loading[ep.id]
                  const statusOk = resp && resp.status >= 200 && resp.status < 300

                  return (
                    <div key={ep.id}>
                      {/* Endpoint row */}
                      <div
                        className="px-5 py-3 flex items-center gap-3 hover:bg-white/3 transition-colors cursor-pointer"
                        onClick={() => toggleEndpoint(ep.id)}>
                        <MethodBadge method={ep.method} />
                        <code className="text-sm font-mono flex-1 text-left" style={{ color: '#e2e8f0' }}>
                          {ep.path}
                        </code>
                        <span className="text-xs hidden sm:block" style={{ color: '#475569' }}>
                          {ep.summary}
                        </span>
                        {ep.auth
                          ? <Lock size={14} style={{ color: '#ffc800', flexShrink: 0 }} />
                          : <Unlock size={14} style={{ color: '#00ff88', flexShrink: 0 }} />
                        }
                        {ep.roles && (
                          <div className="hidden sm:flex gap-1">
                            {ep.roles.map(r => (
                              <span key={r} className="text-xs px-1.5 py-0.5 rounded"
                                    style={{ background: 'rgba(167,139,250,0.15)', color: '#a78bfa', border: '1px solid rgba(167,139,250,0.2)' }}>
                                {r}
                              </span>
                            ))}
                          </div>
                        )}
                        {resp && (
                          <span className="text-xs font-mono px-2 py-0.5 rounded"
                                style={{
                                  background: statusOk ? 'rgba(0,255,136,0.1)' : 'rgba(255,59,59,0.1)',
                                  color: statusOk ? '#00ff88' : '#ff3b3b',
                                  border: `1px solid ${statusOk ? 'rgba(0,255,136,0.3)' : 'rgba(255,59,59,0.3)'}`,
                                }}>
                            {resp.status} · {resp.time}ms
                          </span>
                        )}
                        <div style={{ color: '#475569', flexShrink: 0 }}>
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </div>
                      </div>

                      {/* Expanded detail */}
                      {isOpen && (
                        <div className="px-5 pb-4 space-y-3"
                             style={{ background: 'rgba(0,0,0,0.2)' }}>
                          <p className="text-sm pt-3" style={{ color: '#94a3b8' }}>{ep.summary}</p>

                          {/* Request body / params */}
                          {(ep.body || ep.params) && (
                            <div>
                              <p className="text-xs font-semibold mb-1.5" style={{ color: '#64748b' }}>
                                {ep.body ? 'Request Body' : 'Parameters'}
                              </p>
                              <div className="relative">
                                <pre className="text-xs p-3 rounded-xl overflow-auto font-mono"
                                     style={{ background: 'rgba(255,255,255,0.04)', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.06)', maxHeight: 160 }}>
                                  {JSON.stringify(ep.body || ep.params, null, 2)}
                                </pre>
                                <button
                                  onClick={() => copyToClipboard(JSON.stringify(ep.body || ep.params, null, 2), ep.id + '-req')}
                                  className="absolute top-2 right-2 p-1 rounded transition-colors hover:bg-white/10"
                                  style={{ color: '#475569' }}>
                                  {copied === ep.id + '-req' ? <CheckCheck size={14} style={{ color: '#00ff88' }} /> : <Copy size={14} />}
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Run button */}
                          <div className="flex items-center gap-2">
                            <button
                              id={`run-${ep.id}`}
                              onClick={() => runEndpoint(ep)}
                              disabled={isLoading}
                              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all"
                              style={{
                                background: isLoading ? 'rgba(0,212,255,0.1)' : 'linear-gradient(135deg, #00d4ff, #0099cc)',
                                color: isLoading ? '#64748b' : '#0a0f1e',
                                cursor: isLoading ? 'not-allowed' : 'pointer',
                              }}>
                              <Play size={12} />
                              {isLoading ? 'Đang gọi...' : 'Gửi Request'}
                            </button>
                            {ep.auth && !globalToken && (
                              <span className="text-xs" style={{ color: '#ffc800' }}>
                                ⚠️ Cần nhập JWT Token ở trên
                              </span>
                            )}
                          </div>

                          {/* Response */}
                          {resp && (
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <p className="text-xs font-semibold" style={{ color: '#64748b' }}>Response</p>
                                <button
                                  onClick={() => copyToClipboard(JSON.stringify(resp.data, null, 2), ep.id + '-res')}
                                  className="flex items-center gap-1 text-xs hover:bg-white/5 px-2 py-1 rounded transition-colors"
                                  style={{ color: '#475569' }}>
                                  {copied === ep.id + '-res' ? <CheckCheck size={12} style={{ color: '#00ff88' }} /> : <Copy size={12} />}
                                  Copy
                                </button>
                              </div>
                              <pre
                                className="text-xs p-3 rounded-xl overflow-auto font-mono"
                                style={{
                                  background: statusOk ? 'rgba(0,255,136,0.04)' : 'rgba(255,59,59,0.04)',
                                  color: '#94a3b8',
                                  border: `1px solid ${statusOk ? 'rgba(0,255,136,0.15)' : 'rgba(255,59,59,0.15)'}`,
                                  maxHeight: 220,
                                }}>
                                {typeof resp.data === 'string'
                                  ? resp.data
                                  : JSON.stringify(resp.data, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
