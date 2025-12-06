// 探测任务类型定义

// 任务类型枚举
export enum TaskType {
  IMMEDIATE = 0, // 立即执行
  CRON = 1, // 定时任务（cron表达式）
  RECURRING = 2, // 循环任务（固定间隔）
  PERIODIC = 3, // 周期定时循环（cron+起止时间）
}

// 任务状态枚举
export enum TaskStatus {
  SCHEDULED = 0, // 已调度
  STOPPED = 1, // 已停止
}

// 探测类型枚举
export enum ProbeType {
  HTTP = 0,
  TCP = 1,
  DNS = 2,
  PING = 3,
}

// 探测配置
export interface ProbeConfig {
  type: ProbeType // 探测类型
  target: string // 探测目标（IP/域名）
  tls: boolean // 是否启用TLS
  port: number // 探测端口
  timeout: number // 超时时间（毫秒）
  failure_window_duration: number // 失败窗口时长（分钟）
  success_window_duration: number // 成功窗口时长（分钟）
  failure_threshold: number // 失败阈值（连续失败次数）
  alert_email_recipients: string[] // 告警邮件接收人列表
}

// 探测任务
export interface ProbeTask {
  id: string // 任务ID
  name: string // 任务名称
  type: TaskType // 任务类型
  probe_config: ProbeConfig // 探测配置
  cron_expression: string // Cron表达式（仅Cron/PERIODIC/RECURRING类型用）
  start_time: number // 开始时间戳（仅PERIODIC类型用）
  end_time: number // 结束时间戳（仅PERIODIC类型用）
  status: TaskStatus // 任务状态
  description: string // 任务描述
  created_at: string // 创建时间
  updated_at: string // 更新时间
}

// 分页查询参数
export interface TaskPageParams {
  ids?: string
  page?: number
  page_size?: number
  name?: string
  type?: TaskType
  status?: TaskStatus
  probe_type?: ProbeType
}

// 探测任务表单数据
export interface TaskForm {
  id?: string
  name: string
  type: TaskType
  probe_config: ProbeConfig
  cron_expression?: string
  start_time?: number
  end_time?: number
  status?: TaskStatus
  description?: string
}

export interface Tasks {
  items: TaskForm[]
}

export interface QueryTaskListParams {
  ids: string
  name?: string
  status?: TaskStatus
  probe_type?: ProbeType
  target?: string
  page: number
  page_size: number
  sort_field: string
  sort_order: string
}

export interface UpdateTaskParams {
  name: string
  type: TaskType
  probe_config: ProbeConfig
  cron_expression?: string
}
