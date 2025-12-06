import { type UserInfo } from '@/types/user'
// 本地存储工具类

const TOKEN_KEY = 'health_platform_token'
const USER_INFO_KEY = 'health_platform_user_info'

// 存储token
export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

// 获取token
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

// 清除token
export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

// 存储用户信息

export function setUserInfo(userInfo: UserInfo): void {
  localStorage.setItem(USER_INFO_KEY, JSON.stringify(userInfo))
}

// 获取用户信息
export function getUserInfo(): UserInfo | null {
  const userInfo = localStorage.getItem(USER_INFO_KEY)
  return userInfo ? JSON.parse(userInfo) : null
}

// 清除用户信息
export function removeUserInfo(): void {
  localStorage.removeItem(USER_INFO_KEY)
}

// 清除所有认证相关数据
export function clearAuthData(): void {
  removeToken()
  removeUserInfo()
}
