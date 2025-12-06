import request from './request'

// 用户登录
export const loginAPI = (data: { username: string; password: string }) => {
  return request({
    url: '/api/v1/users/login',
    method: 'post',
    data,
  })
}

// 获取用户信息
export const getUserInfo = () => {
  return request({
    url: '/api/v1/users/info',
    method: 'get',
  })
}

// 登出
export const logoutAPI = () => {
  return request({
    url: '/api/v1/users/logout',
    method: 'post',
  })
}
