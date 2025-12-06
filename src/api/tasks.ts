import request from './request'
import { type Tasks, type QueryTaskListParams, type UpdateTaskParams } from '@/types/tasks'

// 获取探测任务列表
export function getProbeTaskList(params: QueryTaskListParams) {
  return request({
    url: '/api/v1/tasks',
    method: 'get',
    params: params,
  })
}

// 获取探测任务详情
export function getProbeTaskDetail(id: string) {
  return request({
    url: `/api/v1/tasks/${id}`,
    method: 'get',
  })
}

// 创建探测任务
export function createProbeTask(data: Tasks) {
  console.log('createProbeTask', data)
  return request({
    url: '/api/v1/tasks',
    method: 'post',
    data: data,
  })
}

// 更新探测任务
export function updateProbeTask(id: string, data: UpdateTaskParams) {
  return request({
    url: `/api/v1/tasks/${id}`,
    method: 'patch',
    data: data,
  })
}

// 删除探测任务通过id
export function deleteProbeTask(id: string) {
  return request({
    url: `/api/v1/tasks/${id}`,
    method: 'delete',
  })
}

// 批量删除探测任务
export function deleteTaskList(ids: string[]) {
  return request({
    url: '/api/v1/tasks',
    method: 'delete',
    data: {
      ids: ids,
    },
  })
}

// 状态控制
export function controlTask(ids: string, status: string) {
  return request({
    url: `/api/v1/tasks/control`,
    method: 'post',
    params: {
      ids: ids,
      status: status,
    },
  })
}
