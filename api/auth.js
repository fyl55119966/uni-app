import { BASE_URL, USE_MOCK } from './config.js'
import { withMock, joinUrl, ApiError, request } from './request.js'
import { clearSession } from '../utils/token.js'

const wait = (ms = 320) => new Promise((resolve) => setTimeout(resolve, ms))

function makeUser(phone, extra = {}) {
	return {
		token: 'mock-' + Date.now(),
		phone,
		nickname: '用户3002',
		memberNo: 'M2611073017816310',
		avatar: '/static/images/gold/avatar.png',
		...extra
	}
}

// ① 获取图形验证码 key：GET /api/verify_code
export function verifyCode() {
	return withMock(
		async () => {
			await wait(80)
			return { key: 'mock-key-' + Date.now(), expire_time: 5 }
		},
		{ url: '/api/verify_code', method: 'GET' }
	)
}

// ② 图片地址：GET /api/sms_captcha?key=xxx&t=时间戳（key 不变，只靠 t 破缓存）
export function captchaImageUrl(key) {
	if (USE_MOCK || !key) return ''
	return joinUrl('/api/sms_captcha?key=' + encodeURIComponent(key) + '&t=' + Date.now())
}

// ③ 账号密码登录：POST /api/login（form-urlencoded）
export function login(payload) {
	const data = {
		account: payload.account || payload.phone || '',
		password: payload.password || '',
		captcha: payload.captcha || '',
		key: payload.key || '',
		spread: payload.spread === undefined ? 0 : payload.spread,
		agent_id: payload.agent_id === undefined ? 0 : payload.agent_id
	}
	return withMock(
		async () => {
			await wait()
			if (data.password === 'wrong123') throw new ApiError('手机号或密码错误', 10001)
			if (data.captcha && String(data.captcha).toUpperCase() === '0000') {
				throw new ApiError('图形验证码错误', 10002)
			}
			return makeUser(data.account)
		},
		{
			url: '/api/login',
			method: 'POST',
			header: { 'Content-Type': 'application/x-www-form-urlencoded' },
			data
		}
	)
}

// ④ 手机号验证码登录（未注册自动注册）：POST /api/login/mobile
export function mobileLogin(payload = {}) {
	const data = {
		phone: payload.phone || payload.account || '',
		captcha: payload.captcha || payload.smsCode || ''
	}
	const inviteCode = String(payload.invite_code || payload.inviteCode || '').trim().toUpperCase()
	if (inviteCode) data.invite_code = inviteCode
	return withMock(
		async () => {
			await wait()
			if (!/^1\d{10}$/.test(data.phone)) throw new ApiError('请输入正确的手机号', 410018)
			if (String(data.captcha) !== '123456') throw new ApiError('验证码错误（测试环境 123456）', 410010)
			return makeUser(data.phone, { inviteCode: data.invite_code || '' })
		},
		{
			url: '/api/login/mobile',
			method: 'POST',
			header: { 'Content-Type': 'application/x-www-form-urlencoded' },
			data
		}
	)
}

export function register(payload = {}) {
	const data = {
		account: payload.account || payload.phone || '',
		password: payload.password || '',
		// 新接口把短信验证码放在 captcha 字段
		captcha: payload.captcha || payload.smsCode || '',
		invite_code: String(payload.invite_code || payload.inviteCode || '').trim().toUpperCase()
	}
	if (!data.invite_code) delete data.invite_code
	return withMock(
		async () => {
			await wait()
			if (String(data.captcha) !== '123456') throw new ApiError('短信验证码错误（测试环境 123456）', 10003)
			return makeUser(data.account, { inviteCode: data.invite_code || '', inviteBound: Boolean(data.invite_code) })
		},
		{
			url: '/api/register',
			method: 'POST',
			header: { 'Content-Type': 'application/x-www-form-urlencoded' },
			data
		}
	)
}

// 发送注册短信验证码：POST /api/register/verify
// 需要图形验证码（captcha + key）或滑块（captchaType + captchaVerification）
// 后端短信服务开通后可直接启用
export function sendRegisterSms({ phone, type = 'register', key, captcha }) {
	const data = { phone, type, key, captcha }
	return withMock(
		async () => {
			await wait(120)
			return { status: 200 }
		},
		{
			url: '/api/register/verify',
			method: 'POST',
			header: { 'Content-Type': 'application/x-www-form-urlencoded' },
			data
		}
	)
}

export function wechatLogin(payload = {}) {
	return withMock(async () => {
		await wait()
		if (!payload.code) throw new ApiError('微信授权失败', 10004)
		return makeUser('13800000000', { wechat: true, needBindPhone: false })
	}, { url: '/auth/wechat', method: 'POST', data: payload })
}

export function logout() {
	clearSession()
}

// 真实模式下登录只返回 token / expires_time，用户资料需要再拉一次
export function loginResultToUser(result, account) {
	if (!result) return null
	if (result.token && (result.nickname || result.memberNo)) return result
	return {
		token: result.token || '',
		// 后端给的是秒级时间戳，统一存毫秒，过期判断见 utils/token.js
		expiresTime: result.expires_time ? Number(result.expires_time) * 1000 : 0,
		phone: account,
		account,
		nickname: account,
		profileIncomplete: true
	}
}

