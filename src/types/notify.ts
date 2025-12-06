export interface PageParams {
  page: number
  page_size: number
  task_name?: string
  task_id?: string
  probe_type?: number
  target?: string
  alert_type?: number
  send_status?: number
  is_read?: boolean
}

// 定义通知数据类型
export interface NotifyItem {
  id: string
  task_id: string
  task_name: string
  probe_type: number
  target: string
  alert_type: number
  send_status: number
  recipients: string[]
  message: string
  created_at: string
  updated_at: string
  is_read: boolean // 添加已读状态字段
}
