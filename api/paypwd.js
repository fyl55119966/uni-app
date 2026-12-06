import { withMock, ApiError } from './request.js'

const FORM = { 'Content-Type': 'application/x-www-form-urlencoded' }
const wait = (ms = 260) => new Promise((resolve) => setTimeout(resolve, ms))

// ① 支付密码状态：GET /api/user/pay_pwd
export function getPayPwdStatus() {
	return withMock(
		async () => {
			await wait(80)
			return { is_set: 0, phone: '180****3002', sms_verify: 0 }
		},
		{ url: '/api/user/pay_pwd', method: 'GET' }
	)
}

// ② 设置 / 修改支付密码：POST /api/user/pay_pwd
export function setPayPwd({ password, confirm_password, code }) {
	if (!/^\d{6}$/.test(String(password || ''))) {
		return Promise.reject(new ApiError('支付密码必须为6位数字'))
	}
	if (password !== confirm_password) {
		return Promise.reject(new ApiError('两次输入的支付密码不一致'))
	}
	const data = { password, confirm_password }
	if (code) data.code = code
	return withMock(
		async () => {
			await wait()
			return { is_set: 1 }
		},
		{ url: '/api/user/pay_pwd', method: 'POST', header: FORM, data }
	)
}

// ③ 校验支付密码：POST /api/user/pay_pwd/check
export function checkPayPwd(password) {
	if (!/^\d{6}$/.test(String(password || ''))) {
		return Promise.reject(new ApiError('支付密码必须为6位数字'))
	}
	return withMock(
		async () => {
			await wait()
			return { ok: true }
		},
		{ url: '/api/user/pay_pwd/check', method: 'POST', header: FORM, data: { password } }
	)
}
