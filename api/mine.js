import { withMock } from './request.js'
import { getUser } from '../utils/token.js'
import { getWallet } from './wallet.js'

const USER = {
	name: '用户3002',
	member: 'M2611073017816310',
	avatar: '/static/images/gold/avatar.png',
	// 展示用余额实际取 api/wallet.js 的流水合计，这里只是兜底常量
	balance: 1000000,
	fans: 0,
	subsidy: 1000.0,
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
	{ key: 'sell', label: '立即出售', icon: '/static/icons/menu-sell.png' },
	{ key: 'subsidy', label: '平台补贴', icon: '/static/icons/menu-subsidy.png' },
	{ key: 'coupon', label: '优惠券', icon: '/static/icons/menu-coupon.png' },
	{ key: 'bank', label: '银行卡', icon: '/static/icons/menu-bank.png' },
	{ key: 'invoice', label: '发票管理', icon: '/static/icons/menu-invoice.png' },
	{ key: 'guide', label: '新手教程', icon: '/static/icons/menu-guide.png' }
]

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
		return await withMock(local, { url: '/mine' })
	} catch (e) {
		// 后端暂无 /mine 接口：回退本地聚合，保证余额/粉丝等仍能展示
		return local()
	}
}
