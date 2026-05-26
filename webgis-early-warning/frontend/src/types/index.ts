// Định nghĩa kiểu dữ liệu TypeScript cho toàn bộ dự án

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical'
export type HazardType = 'landslide' | 'wildfire'
export type UserRole = 'admin' | 'analyst' | 'viewer'
export type TaskStatus = 'queued' | 'PROGRESS' | 'SUCCESS' | 'FAILURE'

// ---- Auth ----
export interface AuthUser {
  sub: string
  username: string
  role: UserRole
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

// ---- Hazard ----
export interface Hazard {
  id: number
  hazard_type: HazardType
  severity_level: RiskLevel
  risk_score: number
  region_code: string
  recorded_at?: string
}

export interface Landslide {
  id: number
  risk_score: number
  severity_level: RiskLevel
  region_code: string
  recorded_at?: string
}

export interface Wildfire {
  id: number
  severity_level: RiskLevel
  risk_score: number
  region_code: string
  detected_at?: string
}

// ---- Celery Task ----
export interface CeleryTask {
  task_id: string
  status: TaskStatus
  message?: string
  info?: { step: string; progress: number }
  result?: Record<string, any>
}

// ---- User Management ----
export interface UserOut {
  id: string
  username: string
  role_id: number | null
}

export interface Role {
  id: number
  name: UserRole
}

// ---- Map ----
export interface MapLayer {
  id: string
  label: string
  type: HazardType
  visible: boolean
  color: string
}
