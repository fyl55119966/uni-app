import { TOKEN_KEY, USER_KEY } from '../api/config.js'

export function getToken() {
	return uni.getStorageSync(TOKEN_KEY) || ''
}

export function getUser() {
	let user = uni.getStorageSync(USER_KEY)
	if (typeof user === 'string') {
		try {
			user = JSON.parse(user)
		} catch (e) {
			user = null
		}
	}
	return user || null
}

export function setSession(user) {
	if (user && user.token) uni.setStorageSync(TOKEN_KEY, user.token)
	if (user) uni.setStorageSync(USER_KEY, user)
}

export function clearSession() {
	uni.removeStorageSync(TOKEN_KEY)
	uni.removeStorageSync(USER_KEY)
}

// 后端 expires_time 可能是秒级时间戳（10 位）也可能是毫秒（13 位），统一成毫秒
export function getExpiresTime() {
	const user = getUser() || {}
	const raw = Number(user.expiresTime || 0)
	if (!raw) return 0
	return raw > 1e12 ? raw : raw * 1000
}

// 提前 bufferMs 判定过期，便于在真正失效前把用户送回登录页
export function isSessionExpired(bufferMs = 60000) {
	const expires = getExpiresTime()
	if (!expires) return false
	return Date.now() >= expires - bufferMs
}
