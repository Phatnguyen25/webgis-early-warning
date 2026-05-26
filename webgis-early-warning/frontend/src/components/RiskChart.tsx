'use client'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const mockData = [
  { month: 'T1', landslide: 12, wildfire: 5 },
  { month: 'T2', landslide: 8,  wildfire: 3 },
  { month: 'T3', landslide: 15, wildfire: 8 },
  { month: 'T4', landslide: 22, wildfire: 14 },
  { month: 'T5', landslide: 18, wildfire: 20 },
  { month: 'T6', landslide: 30, wildfire: 28 },
]

export default function RiskChart() {
  return (
    <div className="glass-card p-4">
      <h3 className="text-sm font-semibold mb-3" style={{ color: '#94a3b8' }}>
        📈 Xu hướng thiên tai (2025)
      </h3>
      <ResponsiveContainer width="100%" height={140}>
        <AreaChart data={mockData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="landslideGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#ff6b35" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ff6b35" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="wildfireGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#ff3b3b" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ff3b3b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ background: '#0d1528', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#e2e8f0', fontSize: 12 }}
            cursor={{ stroke: 'rgba(255,255,255,0.1)' }}
          />
          <Area type="monotone" dataKey="landslide" name="Sạt lở" stroke="#ff6b35" fill="url(#landslideGrad)" strokeWidth={2} />
          <Area type="monotone" dataKey="wildfire"  name="Cháy rừng" stroke="#ff3b3b" fill="url(#wildfireGrad)"  strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
