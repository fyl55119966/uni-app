import { ApiError, joinUrl, withMock } from './request.js'
import { USE_MOCK } from './config.js'
import { getToken } from '../utils/token.js'

// 实名认证状态（接口文档：-1 未提交 / 0 待审核 / 1 已通过 / 2 已驳回）
export const REALNAME_STATUS = {
	UNSUBMITTED: -1,
	REVIEWING: 0,
	APPROVED: 1,
	REJECTED: 2
}

const MOCK_STORE_KEY = 'gold_realname_mock'

function readMockStore() {
	if (typeof uni === 'undefined' || !uni.getStorageSync) return null
	try {
		return uni.getStorageSync(MOCK_STORE_KEY) || null
	} catch (e) {
		return null
	}
}

function writeMockStore(value) {
	if (typeof uni === 'undefined' || !uni.setStorageSync) return
	try {
		uni.setStorageSync(MOCK_STORE_KEY, value)
	} catch (e) {}
}

function normalize(raw) {
	const data = raw || {}
	const detail = data.detail || null
	const status = data.status === undefined || data.status === null ? REALNAME_STATUS.UNSUBMITTED : Number(data.status)
	return {
		status,
		statusText: data.status_text || '',
		detail: detail
			? {
					id: detail.id || 0,
					realName: detail.real_name || '',
					cardId: detail.card_id || '',
					frontImage: normalizeImageUrl(detail.front_image),
					backImage: normalizeImageUrl(detail.back_image),
					status: Number(detail.status === undefined ? status : detail.status),
					rejectReason: detail.reject_reason || '',
					addTime: Number(detail.add_time || 0),
					auditTime: Number(detail.audit_time || 0)
			  }
			: null
	}
}

// 上传接口实际字段名是 file（文档写的是 filename，后端只认 file）
function normalizeImageUrl(url) {
	const value = String(url || '')
	// 后端返回 http:// 地址，小程序/HTTPS 页面加载会失败，这里按同域升级为 https
	if (/^http:\/\//i.test(value) && /pai1\.zxyj18\.xyz/i.test(value)) return value.replace(/^http:/i, 'https:')
	return value
}

// 上传证件照片，返回可直接提交给后端的图片 URL
export function uploadImage(filePath) {
	if (!filePath) return Promise.reject(new ApiError(21001, '请选择图片'))
	if (USE_MOCK) return Promise.resolve({ url: filePath, name: '' })
	const token = getToken()
	if (!token) return Promise.reject(new ApiError(401, '请先登录'))
	return new Promise((resolve, reject) => {
		uni.uploadFile({
			url: joinUrl('/upload/image'),
			filePath,
			name: 'file',
			header: { 'Authori-zation': `Bearer ${token}` },
			success(res) {
				let body = res.data
				if (typeof body === 'string') {
					try {
						body = JSON.parse(body)
					} catch (e) {
						reject(new ApiError('上传失败：返回内容不是 JSON', res.statusCode))
						return
					}
				}
				if (!body || Number(body.status) !== 200) {
					reject(new ApiError((body && body.msg) || `上传失败（${res.statusCode}）`, body && body.status))
					return
				}
				const data = body.data || {}
				if (!data.url) {
					reject(new ApiError('上传失败：返回缺少图片地址'))
					return
				}
				resolve({ url: normalizeImageUrl(data.url), name: data.name || '' })
			},
			fail(err) {
				reject(new ApiError((err && err.errMsg) || '上传失败，请重试', -1))
			}
		})
	})
}

export async function getRealname() {
	const raw = await withMock(
		() => readMockStore() || { status: REALNAME_STATUS.UNSUBMITTED, status_text: '未提交', detail: null },
		{ url: '/user/real_name', method: 'GET' }
	)
	return normalize(raw)
}

export async function submitRealname(payload) {
	const body = {
		real_name: (payload && payload.realName) || '',
		card_id: (payload && payload.cardId) || '',
		front_image: (payload && payload.frontImage) || '',
		back_image: (payload && payload.backImage) || ''
	}
	if (body.real_name.length < 2 || body.real_name.length > 20) {
		throw new ApiError(21001, '请输入 2–20 个字的真实姓名')
	}
	if (!/^(\d{15}|\d{17}[\dXx])$/.test(body.card_id)) {
		throw new ApiError(21002, '请输入正确的身份证号（15 位或 18 位）')
	}
	if (!body.front_image || !body.back_image) {
		throw new ApiError(21003, '请上传身份证正反面')
	}
	const mock = () => {
		const detail = {
			id: 1,
			real_name: body.real_name,
			card_id: body.card_id,
			front_image: body.front_image,
			back_image: body.back_image,
			status: REALNAME_STATUS.REVIEWING,
			reject_reason: '',
			add_time: Math.floor(Date.now() / 1000),
			audit_time: 0
		}
		writeMockStore({ status: REALNAME_STATUS.REVIEWING, status_text: '待审核', detail })
		return { id: detail.id }
	}
	return withMock(mock, { url: '/user/real_name', method: 'POST', data: body })
}

// 本地缓存同步：只用于「我的」页等展示，不参与接口判断
export function formatCardId(cardId) {
	const value = String(cardId || '')
	if (value.length < 8) return value
	return value.slice(0, 4) + '**********' + value.slice(-4)
}
