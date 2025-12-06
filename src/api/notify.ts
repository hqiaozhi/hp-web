import request from './request'
import { type PageParams } from '@/types/notify'

// 通知分页查询
export function getNotifyList(params: PageParams) {
  return request({
    url: '/api/v1/notify',
    method: 'get',
    params: params,
  })
}

export function deleteNotifyList(ids: string[]) {
  return request({
    url: '/api/v1/notify',
    method: 'delete',
    data: {
      ids: ids,
    },
  })
}

// 删除通知
export function deleteNotify(id: string) {
  return request({
    url: `/api/v1/notify/${id}`,
    method: 'delete',
  })
}

// 更新消息已读状态
export function updateReadStatus(id: string) {
  return request({
    url: `/api/v1/notify/${id}`,
    method: 'put',
  })
}
