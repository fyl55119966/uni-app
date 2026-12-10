import { BASE_URL, USE_MOCK } from './config.js'
import { clearSession, getToken, isSessionExpired } from '../utils/token.js'

const AUTH_CODES = [110002, 110003, 110004]
let redirecting = false

export class ApiError extends Error {
	// 兼容两种调用：new ApiError('提示', 10001) 与 new ApiError(20001, '提示')
	constructor(message, code) {
		if (typeof message === 'number') {
			super(typeof code === 'string' && code ? code : '请求失败')
			this.code = message
		} else {
			super(message)
			this.code = code
		}
		this.name = 'ApiError'
	}
}

function toLogin() {
	if (redirecting) return
	redirecting = true
	clearSession()
	const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
	const current = pages[pages.length - 1]
	const route = current ? current.route : ''
	if (route !== 'pages/user/login/index') {
		uni.reLaunch({ url: '/pages/user/login/index' })
	}
	setTimeout(() => {
		redirecting = false
	}, 800)
}

// 统一拼地址：
// - 绝对地址原样用；
// - BASE_URL 已带 /api 时，路径再以 /api 开头就去掉重复的一段，避免 /api/api/xxx
export function joinUrl(path) {
	if (/^https?:\/\//.test(path)) return path
	const base = BASE_URL.replace(/\/$/, '')
	if (base === '') return path
	if (/\/api$/i.test(base) && path.indexOf('/api/') === 0) return base + path.slice(4)
	return base + path
}

// 后端 uploads 里的图片地址还是 http，小程序真机（尤其 iOS）不允许加载 http 图片，
// 开发者工具却放行，会出现「工具里正常、真机全是空白图」。这里按 BASE_URL 的域名
// 把响应里的 http:// 统一升级成 https://（字符串、数组、嵌套对象、富文本 HTML 都覆盖）。
const API_HOST = BASE_URL.replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
const INSECURE = `http://${API_HOST}`
const SECURE = `https://${API_HOST}`

export function upgradeMediaUrl(value) {
	if (typeof value === 'string') {
		return API_HOST && value.indexOf(INSECURE) > -1 ? value.split(INSECURE).join(SECURE) : value
	}
	if (Array.isArray(value)) return value.map(upgradeMediaUrl)
	if (value && typeof value === 'object') {
		Object.keys(value).forEach((key) => {
			value[key] = upgradeMediaUrl(value[key])
		})
		return value
	}
	return value
}

// 把对象序列化成 application/x-www-form-urlencoded，CRMEB 的 POST 接口不接受 JSON
export function toFormBody(data) {
	if (typeof data === 'string') return data
	const parts = []
	Object.keys(data || {}).forEach((key) => {
		const value = data[key]
		if (value === undefined || value === null) return
		parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(value))
	})
	return parts.join('&')
}

export function request(options) {
	const { url, method = 'GET', data = {}, header = {}, timeout = 15000 } = options
	return new Promise((resolve, reject) => {
		if (!BASE_URL) {
			reject(new ApiError('BASE_URL 未配置，联调前请先设置 api/config.js'))
			return
		}
		const token = getToken()
		// 本地已判定过期就直接送回登录页，避免每个请求都拿到 110002
		if (token && isSessionExpired()) {
			uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
			toLogin()
			reject(new ApiError('登录已过期，请重新登录', 110003))
			return
		}
		const contentType = header['Content-Type'] || 'application/json'
		const body = contentType.indexOf('x-www-form-urlencoded') > -1 ? toFormBody(data) : data
		const fullUrl = joinUrl(url)
		uni.request({
			url: fullUrl,
			method,
			data: body,
			timeout,
			header: {
				'Content-Type': 'application/json',
				...(token ? { 'Authori-zation': `Bearer ${token}` } : {}),
				...header
			},
			success(res) {
				const body = res.data
				// 后端没这个路由时通常返回 404 的 HTML 页面，这里给出可读提示
				if (!body || typeof body !== 'object') {
					reject(new ApiError(`接口不存在或返回非 JSON（${res.statusCode}）：${fullUrl}`, res.statusCode))
					return
				}
				const code = body.status
				// CRMEB 业务码在顶层 code（如 410010 验证码错误），与 HTTP 风格 status 分开
				const bizCode = body.code === undefined || body.code === null ? NaN : Number(body.code)
				if (res.statusCode === 401 || AUTH_CODES.includes(Number(code)) || AUTH_CODES.includes(bizCode)) {
					toLogin()
					reject(new ApiError(body.msg || '登录已失效，请重新登录', code))
					return
				}
				if (res.statusCode >= 200 && res.statusCode < 300 && (Number(code) === 200 || code === undefined)) {
					resolve(upgradeMediaUrl(body.data !== undefined ? body.data : body))
					return
				}
				const err = new ApiError(body.msg || `请求失败（${res.statusCode}）`, Number.isNaN(bizCode) ? code : bizCode)
				err.bizCode = bizCode
				err.httpCode = res.statusCode
				reject(err)
			},
			fail(err) {
				reject(new ApiError(err.errMsg || '网络异常', -1))
			}
		})
	})
}

// 唯一的 mock/真实切换点：USE_MOCK=true 只执行 mock 工厂，不发请求。
// node 单测环境没有 uni，也直接走 mock，避免测试依赖网络。
export async function withMock(mockFactory, options) {
	if (USE_MOCK || typeof uni === 'undefined' || !options || !options.url) return mockFactory()
	return request(options)
}

// CRMEB 遗留模块用 request.get / request.post 形式，这里补最小兼容层
request.get = (url, data = {}, options = {}) => request({ url, method: 'GET', data, ...options })
request.post = (url, data = {}, options = {}) => request({ url, method: 'POST', data, ...options })
