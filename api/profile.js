import { ApiError } from './request.js'
import { getUser, setSession, getToken } from '../utils/token.js'
function ensureLogin() {
  if (!getToken()) throw new ApiError(401, '请先登录')
}

export async function getProfile() {
  ensureLogin()
  const user = getUser() || {}
  return {
    user: {
      name: user.name || '用户3002',
      avatar: user.avatar || '/static/images/gold/avatar.png',
      phone: user.phone || '180****3002',
      gender: user.gender || '保密',
      email: user.email || '',
      memberNo: user.memberNo || 'M2611073017816310',
      registerAt: user.registerAt || '2026-11-07 13:01:46',
      realname: !!user.realname,
      realnameType: user.realnameType || '',
      company: user.company || ''
    }
  }
}

export async function updateProfile(patch) {
  ensureLogin()
  const user = getUser() || {}
  const next = { ...user, ...patch }
  setSession(next)
  return { user: next, updatedAt: Date.now() }
}
