// Hook để fetch và quản lý dữ liệu bản đồ
import { useState, useCallback } from 'react'
import api from '@/services/api'

export interface AnalysisTask {
  task_id: string
  status: 'queued' | 'PROGRESS' | 'SUCCESS' | 'FAILURE'
  info?: { step: string; progress: number }
  result?: any
}

export function useMapData() {
  const [activeTasks, setActiveTasks] = useState<AnalysisTask[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const triggerWildfireAnalysis = useCallback(async (params: {
    aoi_coords: number[][]
    pre_start: string
    pre_end: string
    post_start: string
    post_end: string
  }) => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.post('/analysis/wildfire', null, { params })
      const task: AnalysisTask = { task_id: res.data.task_id, status: 'queued' }
      setActiveTasks(t => [...t, task])
      pollTaskStatus(res.data.task_id)
      return res.data
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Lỗi kích hoạt phân tích cháy rừng')
    } finally {
      setLoading(false)
    }
  }, [])

  const triggerLandslideAnalysis = useCallback(async (roi_coords: number[][]) => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.post('/analysis/landslide', null, {
        params: { roi_coords: JSON.stringify(roi_coords) }
      })
      const task: AnalysisTask = { task_id: res.data.task_id, status: 'queued' }
      setActiveTasks(t => [...t, task])
      pollTaskStatus(res.data.task_id)
      return res.data
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Lỗi kích hoạt phân tích sạt lở')
    } finally {
      setLoading(false)
    }
  }, [])

  const pollTaskStatus = useCallback((task_id: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/analysis/task/${task_id}`)
        setActiveTasks(tasks =>
          tasks.map(t =>
            t.task_id === task_id
              ? { ...t, status: res.data.status, info: res.data.info, result: res.data.result }
              : t
          )
        )
        if (['SUCCESS', 'FAILURE'].includes(res.data.status)) {
          clearInterval(interval)
        }
      } catch {
        clearInterval(interval)
      }
    }, 3000)
  }, [])

  return {
    activeTasks,
    loading,
    error,
    triggerWildfireAnalysis,
    triggerLandslideAnalysis,
  }
}
