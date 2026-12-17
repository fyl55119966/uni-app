import { request } from './request.js'
import { getUser } from '../utils/token.js'
import { getWallet } from './wallet.js'

const USER = {
	name: '',
	member: '',
	avatar: '/static/images/gold/avatar.png',
	// 展示用余额实际取 api/wallet.js 的流水合计，这里只是兜底常量
	balance: 0,
	fans: 0,
	// eb_user 没有补贴字段：沿用本地值，避免「补贴额度」整块变成 0/消失
	subsidy: 1000,
	subsidyStatus: '待领取'
}

const ORDERS = [
	{ key: 'pay', label: '待付款', icon: '/static/icons/ord-pay.png' },
	{ key: 'pickup', label: '待提货', icon: '/static/icons/ord-pickup.png' },
	{ key: 'ship', label: '待发货', icon: '/static/icons/ord-ship.png' },
	{ key: 'receive', label: '待收货', icon: '/static/icons/ord-receive.png' }
]

const RECYCLES = [
	{ key: 'deliver', label: '待交货', icon: '/static/icons/rec-deliver.png' },
	{ key: 'accept', label: '待验收', icon: '/static/icons/rec-accept.png' },
	{ key: 'done', label: '交货完成', icon: '/static/icons/rec-done.png' },
	{ key: 'breach', label: '已违约', icon: '/static/icons/rec-breach.png' }
]

const MENUS = [
	{ key: 'sell', label: '立即出售', icon: '/static/icons/menu-sell-v2.png' },
	{ key: 'bank', label: '银行卡', icon: '/static/icons/menu-bank-v2.png' },
	{ key: 'invoice', label: '发票管理', icon: '/static/icons/menu-invoice-v2.png' },
	{ key: 'guide', label: '新手教程', icon: '/static/icons/menu-guide-v2.png' }
]

// 后端头像/图片仍是 http，小程序 image 不再支持
function httpsUrl(url) {
	const value = String(url || '')
	return value.indexOf('http://') === 0 ? 'https://' + value.slice(7) : value
}

// 会员号：eb_user 没有「会员号」字段，优先用唯一标识兜底
function memberText(u) {
	return String(u.uniqid || u.invite_code || u.uid || '')
}

/**
 * 「我的」页用户信息：GET /api/user（CRMEB eb_user 结构）
 * 后端无对应字段的先沿用本地值，避免页面内容凭空消失：
 * - subsidy / subsidyStatus：eb_user 无补贴字段
 * - member：eb_user 无会员号字段，暂用 uniqid/invite_code/uid
 * - fans：eb_user 无粉丝数，暂用 spread_count（推广下级人数）
 */
export async function getMine() {
	const stored = getUser() || {}
	// 余额统一以钱包流水为准，避免「我的」与「余额」两页口径不一致
	const wallet = getWallet()
	const local = () => ({
		user: { ...USER, ...stored, balance: wallet.balance },
		orders: ORDERS,
		recycles: RECYCLES,
		menus: MENUS
	})
	try {
		const u = (await request({ url: '/user' })) || {}
		return {
			user: {
				uid: u.uid,
				name: u.nickname || u.real_name || stored.name || '',
				member: memberText(u) || stored.member || '',
				avatar: httpsUrl(u.avatar) || stored.avatar || USER.avatar,
				balance: Number(u.now_money || 0),
				fans: Number(u.spread_count || 0),
				// 后端暂无补贴字段，保留本地占位
				subsidy: Number(stored.subsidy || USER.subsidy),
				subsidyStatus: stored.subsidyStatus || USER.subsidyStatus,
				phone: u.phone || '',
				integral: Number(u.integral || 0),
				couponCount: Number(u.couponCount || 0),
				isPromoter: Number(u.is_promoter) === 1,
				orderStatusNum: u.orderStatusNum || {}
			},
			orders: ORDERS,
			recycles: RECYCLES,
			menus: MENUS
		}
	} catch (e) {
		// 未登录/接口异常时回退本地聚合，保证「我的」页不空白
		return local()
	}
}


// 我的订购：4 个状态数量角标（GET /api/gold/order/status/count）
export async function getOrderStatusCount() {
	const data = await request({ url: '/gold/order/status/count' })
	return data || {}
}

// 我的回收：4 个状态数量角标（GET /api/gold/recycle/status/count）
export async function getRecycleStatusCount() {
	const data = await request({ url: '/gold/recycle/status/count' })
	return data || {}
}
