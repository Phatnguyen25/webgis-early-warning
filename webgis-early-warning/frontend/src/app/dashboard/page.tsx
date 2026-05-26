'use client'
import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import {
  Layers, Mountain, Flame, LogOut, BarChart2,
  AlertTriangle, CheckCircle, Clock, Menu, X, Database,
  RefreshCw,
} from 'lucide-react'
import RiskChart from '@/components/RiskChart'
import api from '@/services/api'

const MapViewer = dynamic(() => import('@/components/MapViewer'), { ssr: false })

// ---- Types ----
interface Stats {
  high_risk_zones: number
  today_alerts: number
  total_monitored: number
  active_regions: number
}

interface Alert {
  hazard_type: 'wildfire' | 'landslide'
  severity_level: string
  region_code: string
  risk_score: number
  event_time: string | null
}

const LEVEL_LABELS: Record<string, string> = {
  critical: 'Nguy hiểm',
  high:     'Cao',
  medium:   'Trung bình',
  low:      'Thấp',
}

function timeAgo(isoStr: string | null): string {
  if (!isoStr) return 'N/A'
  const diff = (Date.now() - new Date(isoStr).getTime()) / 1000
  if (diff < 60)       return `${Math.floor(diff)} giây trước`
  if (diff < 3600)     return `${Math.floor(diff / 60)} phút trước`
  if (diff < 86400)    return `${Math.floor(diff / 3600)} giờ trước`
  return `${Math.floor(diff / 86400)} ngày trước`
}

export default function DashboardPage() {
  const router = useRouter()
  const [showLandslides, setShowLandslides] = useState(true)
  const [showWildfires, setShowWildfires]   = useState(true)
  const [sidebarOpen, setSidebarOpen]       = useState(true)

  // Real data state
  const [stats,   setStats]   = useState<Stats | null>(null)
  const [alerts,  setAlerts]  = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) router.push('/')
  }, [router])

  const fetchRealData = useCallback(async () => {
    setLoading(true)
    try {
      const [statsRes, alertsRes] = await Promise.all([
        api.get('/data/stats'),
        api.get('/data/alerts/recent?limit=8'),
      ])
      setStats(statsRes.data)
      setAlerts(alertsRes.data)
      setLastUpdate(new Date())
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRealData()
    // Tự động refresh mỗi 5 phút
    const interval = setInterval(fetchRealData, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchRealData])

  const handleLogout = () => {
    localStorage.removeItem('token')
    router.push('/')
  }

  const statCards = [
    {
      label: 'Vùng Rủi ro Cao',
      value: loading ? '...' : String(stats?.high_risk_zones ?? 0),
      unit: 'khu vực',
      icon: AlertTriangle,
      color: '#ff3b3b',
      glow: 'glow-red',
    },
    {
      label: 'Cảnh báo Hôm nay',
      value: loading ? '...' : String(stats?.today_alerts ?? 0),
      unit: 'sự kiện',
      icon: Flame,
      color: '#ff6b35',
      glow: 'glow-orange',
    },
    {
      label: 'Đang Giám sát',
      value: loading ? '...' : String(stats?.total_monitored ?? 0),
      unit: 'địa điểm',
      icon: BarChart2,
      color: '#00d4ff',
      glow: 'glow-cyan',
    },
    {
      label: 'Vùng Hoạt động',
      value: loading ? '...' : String(stats?.active_regions ?? 0),
      unit: 'khu vực',
      icon: CheckCircle,
      color: '#00ff88',
      glow: '',
    },
  ]

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#0a0f1e' }}>

      {/* ===== SIDEBAR ===== */}
      <aside
        className="sidebar flex flex-col h-full z-20 relative"
        style={{
          width: sidebarOpen ? 280 : 64,
          background: 'rgba(10, 15, 30, 0.95)',
          borderRight: '1px solid rgba(255,255,255,0.06)',
          backdropFilter: 'blur(20px)',
        }}>

        {/* Logo */}
        <div className="flex items-center gap-3 p-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 glow-cyan"
               style={{ background: 'linear-gradient(135deg, rgba(0,212,255,0.3), rgba(0,212,255,0.1))', border: '1px solid rgba(0,212,255,0.3)' }}>
            <span className="text-base">🌏</span>
          </div>
          {sidebarOpen && (
            <div>
              <p className="text-sm font-bold text-white leading-tight">WebGIS</p>
              <p className="text-xs" style={{ color: '#00d4ff' }}>Early Warning</p>
            </div>
          )}
          <button
            id="toggle-sidebar"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="ml-auto p-1 rounded-lg transition-colors hover:bg-white/5"
            style={{ color: '#64748b' }}>
            {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>

        {/* Layer Controls */}
        <div className="p-3 space-y-2 flex-1 overflow-y-auto">
          {sidebarOpen && (
            <p className="text-xs font-semibold uppercase tracking-wider px-2 mb-3" style={{ color: '#334155' }}>
              Lớp bản đồ
            </p>
          )}

          <button
            id="toggle-landslides"
            onClick={() => setShowLandslides(!showLandslides)}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl transition-all duration-200"
            style={{
              background: showLandslides ? 'rgba(255,107,53,0.15)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${showLandslides ? 'rgba(255,107,53,0.3)' : 'rgba(255,255,255,0.05)'}`,
            }}>
            <Mountain size={18} style={{ color: showLandslides ? '#ff6b35' : '#64748b', flexShrink: 0 }} />
            {sidebarOpen && (
              <div className="text-left flex-1">
                <p className="text-sm font-medium" style={{ color: showLandslides ? '#e2e8f0' : '#64748b' }}>Sạt lở đất</p>
                <p className="text-xs" style={{ color: '#475569' }}>Landslide Risk</p>
              </div>
            )}
            {sidebarOpen && (
              <div className="w-8 h-4 rounded-full transition-colors relative flex-shrink-0"
                   style={{ background: showLandslides ? '#ff6b35' : '#334155' }}>
                <div className="w-3 h-3 rounded-full bg-white absolute top-0.5 transition-all"
                     style={{ left: showLandslides ? '18px' : '2px' }} />
              </div>
            )}
          </button>

          <button
            id="toggle-wildfires"
            onClick={() => setShowWildfires(!showWildfires)}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl transition-all duration-200"
            style={{
              background: showWildfires ? 'rgba(255,59,59,0.15)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${showWildfires ? 'rgba(255,59,59,0.3)' : 'rgba(255,255,255,0.05)'}`,
            }}>
            <Flame size={18} style={{ color: showWildfires ? '#ff3b3b' : '#64748b', flexShrink: 0 }} />
            {sidebarOpen && (
              <div className="text-left flex-1">
                <p className="text-sm font-medium" style={{ color: showWildfires ? '#e2e8f0' : '#64748b' }}>Cháy rừng</p>
                <p className="text-xs" style={{ color: '#475569' }}>Wildfire Detection</p>
              </div>
            )}
            {sidebarOpen && (
              <div className="w-8 h-4 rounded-full transition-colors relative flex-shrink-0"
                   style={{ background: showWildfires ? '#ff3b3b' : '#334155' }}>
                <div className="w-3 h-3 rounded-full bg-white absolute top-0.5 transition-all"
                     style={{ left: showWildfires ? '18px' : '2px' }} />
              </div>
            )}
          </button>

          {/* Risk Legend */}
          {sidebarOpen && (
            <div className="mt-4 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
              <p className="text-xs font-semibold mb-2" style={{ color: '#64748b' }}>Thang rủi ro</p>
              {[
                { label: 'Thấp',       color: '#00ff88' },
                { label: 'Trung bình', color: '#ffc800' },
                { label: 'Cao',        color: '#ff6b35' },
                { label: 'Nguy hiểm', color: '#ff3b3b' },
              ].map(r => (
                <div key={r.label} className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: r.color, opacity: 0.8 }} />
                  <span className="text-xs" style={{ color: '#94a3b8' }}>{r.label}</span>
                </div>
              ))}
            </div>
          )}

          {/* API Manager Link */}
          <button
            id="api-manager-btn"
            onClick={() => router.push('/api-manager')}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl transition-all duration-200 mt-2"
            style={{ background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.2)' }}>
            <Database size={18} style={{ color: '#a78bfa', flexShrink: 0 }} />
            {sidebarOpen && (
              <div className="text-left">
                <p className="text-sm font-medium" style={{ color: '#a78bfa' }}>API Manager</p>
                <p className="text-xs" style={{ color: '#475569' }}>Quản lý & kiểm tra API</p>
              </div>
            )}
          </button>
        </div>

        {/* Logout */}
        <div className="p-3 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <button
            id="logout-btn"
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl transition-colors hover:bg-white/5"
            style={{ color: '#64748b' }}>
            <LogOut size={18} style={{ flexShrink: 0 }} />
            {sidebarOpen && <span className="text-sm">Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Top Stats Bar — Real Data */}
        <div className="flex gap-3 p-3" style={{ background: 'rgba(10,15,30,0.8)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {statCards.map((card) => (
            <div key={card.label} className={`glass-card flex items-center gap-3 px-4 py-2.5 flex-1 ${card.glow}`}>
              <card.icon size={20} style={{ color: card.color, flexShrink: 0 }} />
              <div>
                <p className="text-lg font-bold leading-tight" style={{ color: card.color }}>
                  {card.value}<span className="text-xs font-normal ml-1" style={{ color: '#64748b' }}>{card.unit}</span>
                </p>
                <p className="text-xs" style={{ color: '#475569' }}>{card.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Map + Panels */}
        <div className="flex flex-1 overflow-hidden">

          {/* Map */}
          <div className="flex-1 relative">
            <MapViewer showLandslides={showLandslides} showWildfires={showWildfires} />

            {/* Overlay: Timestamp + Refresh */}
            <div className="absolute bottom-4 left-4 glass-card px-3 py-1.5 flex items-center gap-2 text-xs z-10"
                 style={{ color: '#64748b' }}>
              <Clock size={12} />
              <span>Cập nhật: {lastUpdate.toLocaleTimeString('vi-VN')}</span>
              <button
                onClick={fetchRealData}
                className="ml-1 p-1 rounded hover:bg-white/10 transition-colors"
                title="Tải lại dữ liệu">
                <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {/* Right Panel */}
          <div className="w-72 flex flex-col gap-3 p-3 overflow-y-auto flex-shrink-0"
               style={{ background: 'rgba(10,15,30,0.8)', borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
            <RiskChart />

            {/* Recent Alerts — Real Data */}
            <div className="glass-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold" style={{ color: '#94a3b8' }}>
                  🚨 Cảnh báo gần đây
                </h3>
                {loading && <div className="w-3 h-3 rounded-full border border-cyan-400 border-t-transparent animate-spin" />}
              </div>
              <div className="space-y-2">
                {alerts.length === 0 && !loading && (
                  <p className="text-xs text-center py-3" style={{ color: '#475569' }}>Không có cảnh báo</p>
                )}
                {alerts.map((alert, i) => (
                  <div key={i} className="flex items-start gap-3 p-2.5 rounded-xl"
                       style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <span className="text-base flex-shrink-0">
                      {alert.hazard_type === 'wildfire' ? '🔥' : '🏔'}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-medium text-white">{alert.region_code}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full risk-${alert.severity_level}`}>
                          {LEVEL_LABELS[alert.severity_level] || alert.severity_level}
                        </span>
                        <span className="text-xs font-mono" style={{ color: '#ff6b35' }}>
                          {alert.risk_score.toFixed(0)}%
                        </span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: '#475569' }}>
                        {timeAgo(alert.event_time)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
