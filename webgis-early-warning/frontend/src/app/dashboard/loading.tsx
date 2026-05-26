// Loading state cho Dashboard page
export default function DashboardLoading() {
  return (
    <div className="flex h-screen items-center justify-center" style={{ background: '#0a0f1e' }}>
      <div className="text-center space-y-4">
        <div className="w-12 h-12 rounded-full border-2 border-t-transparent animate-spin mx-auto"
             style={{ borderColor: 'rgba(0,212,255,0.3)', borderTopColor: '#00d4ff' }} />
        <p className="text-sm" style={{ color: '#64748b' }}>Đang tải bản đồ...</p>
      </div>
    </div>
  )
}
