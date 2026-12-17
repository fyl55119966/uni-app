import { withMock, request } from './request.js'
import { getToken } from '../utils/token.js'
import { STORES, ADDRESSES } from './order.js'

const RECYCLES_KEY = 'gold_recycles'
export const GRADES = ['99.9%', '99.99%']

// 5.x 回收单状态（1.4）：10 待交货 / 20 待验收 / 30 交货完成 / 70 已退订 / 80 已关闭 / 85 已违约 / 99 异常
const STATUS_TEXT = {
	10: '待交货',
	20: '待验收',
	30: '交货完成',
	70: '已退订',
	80: '已关闭',
	85: '已违约',
	99: '异常'
}
const STATUS_CODE_BY_KEY = { pending_ship: 10, inspecting: 20, done: 30, closed: 80, breach: 85 }

function read() {
	const list = uni.getStorageSync(RECYCLES_KEY)
	return Array.isArray(list) ? list : []
}

export function getRecycleForm() {
	return withMock(() => ({ stores: STORES, addresses: ADDRESSES, grades: GRADES }), {
		url: '/recycle/form',
		method: 'GET'
	})
}

export async function createRecycle(payload) {
	const recycle = {
		recycleNo: 'R' + Date.now(),
		createdAt: Date.now(),
		status: 'pending_ship',
		title: `${payload.gram}g 投资金条`,
		image: `/static/images/gold/coin-${payload.gram}.png`,
		...payload
	}
	const list = read()
	list.unshift(recycle)
	uni.setStorageSync(RECYCLES_KEY, list)
	return recycle
}

export async function getRecycles() {
	return read()
}

// 可选回收商品（复用金币商品 SKU）：GET /gold/recycle/product/list
const RECYCLE_SKU_FALLBACK = [
	{ weight: 1, image: '/pages/recycle/static/recycle-1g.png' },
	{ weight: 5, image: '/pages/recycle/static/recycle-5g.png' },
	{ weight: 15, image: '/pages/recycle/static/recycle-15g.png' },
	{ weight: 30, image: '/pages/recycle/static/recycle-30g.png' },
	{ weight: 100, image: '/pages/recycle/static/recycle-100g.png' }
]

function toNum(v) {
	const n = Number(v)
	return Number.isFinite(n) ? n : 0
}

function normalizeRecycleProduct(raw) {
	const p = raw || {}
	const weight = toNum(p.weight)
	return {
		productId: toNum(p.product_id),
		skuId: toNum(p.sku_id),
		name: p.product_name || '实物黄金',
		image: p.product_image || '/pages/recycle/static/recycle-30g.png',
		skuName: p.sku_name || `${weight}g`,
		weight,
		stock: toNum(p.stock),
		recyclePrice: toNum(p.recycle_price),
		settleTotal: toNum(p.settle_total),
		depositAmount: toNum(p.deposit_amount),
		isFallback: false
	}
}

function fallbackRecycleProducts() {
	return RECYCLE_SKU_FALLBACK.map((item, index) =>
		normalizeRecycleProduct({
			product_id: 0,
			sku_id: index,
			product_name: '实物黄金',
			product_image: item.image,
			sku_name: `${item.weight}g`,
			weight: item.weight,
			stock: 0,
			recycle_price: 0,
			settle_total: 0,
			deposit_amount: 0
		})
	).map((item) => ({ ...item, isFallback: true }))
}

// 选择回收商品按克重升序：1g、2g、5g…；同克重再按 sku_id 稳定排序
function sortByWeight(list) {
	return list
		.slice()
		.sort((a, b) => a.weight - b.weight || a.skuId - b.skuId)
}

// 4.1 回收试算返回：有值时页面金额以接口为准
function normalizeRecycleTrial(raw) {
	if (!raw) return null
	const r = raw || {}
	return {
		productId: toNum(r.product_id),
		skuId: toNum(r.sku_id),
		productName: r.product_name || '',
		productImage: r.product_image || '',
		skuName: r.sku_name || '',
		num: toNum(r.num) || 1,
		weight: toNum(r.weight),
		recyclePrice: toNum(r.recycle_price),
		settleTotal: toNum(r.settle_total),
		depositRatio: toNum(r.deposit_ratio),
		depositAmount: toNum(r.deposit_amount),
		serviceFeeRate: toNum(r.service_fee_rate),
		serviceFeeEstimate: toNum(r.service_fee_estimate),
		balance: toNum(r.balance),
		needRecharge: toNum(r.need_recharge),
		receiverName: r.receiver_name || '',
		receiverPhone: r.receiver_phone || '',
		receiverAddress: r.receiver_address || '',
		contractTitle: r.contract_title || ''
	}
}

// 4.1 回收试算（不落库）：POST /gold/recycle/confirm
export async function confirmRecycle({ productId, skuId, num = 1 }) {
	if (!productId) throw new Error('缺少 product_id，暂不可试算')
	if (skuId === null || skuId === undefined || skuId === '') throw new Error('缺少 sku_id，暂不可试算')
	const res = await request({
		url: '/gold/recycle/confirm',
		method: 'POST',
		data: { product_id: Number(productId), sku_id: Number(skuId), num: Number(num) || 1 }
	})
	return normalizeRecycleTrial(res)
}

// 4.2 / 4.3 返回的是回收单详情（4.6），这里只取页面要用的字段
function normalizeRecycleOrder(raw) {
	if (!raw) return null
	const r = raw || {}
	const trial = normalizeRecycleTrial(r) || {}
	const num = toNum(r.num) || 1
	return {
		...trial,
		id: toNum(r.id),
		orderId: r.order_id || r.orderId || '',
		status: toNum(r.status),
		statusText: r.status_text || STATUS_TEXT[toNum(r.status)] || '',
		productId: toNum(r.product_id),
		skuId: toNum(r.sku_id),
		productName: r.product_name || trial.productName || '',
		productImage: r.product_image || trial.productImage || '',
		declareWeight: toNum(r.declare_weight),
		num,
		recyclePrice: toNum(r.recycle_price),
		currentPrice: toNum(r.current_price),
		settleTotal: toNum(r.settle_total),
		depositRatio: toNum(r.deposit_ratio),
		depositAmount: toNum(r.deposit_amount),
		serviceFeeRate: toNum(r.service_fee_rate),
		serviceFee: toNum(r.service_fee),
		inspectWeight: toNum(r.inspect_weight),
		actualTotal: toNum(r.actual_total),
		settleAmount: toNum(r.settle_amount),
		depositReturn: toNum(r.deposit_return),
		pnlAmount: toNum(r.pnl_amount),
		finalAmount: r.final_amount === null || r.final_amount === undefined ? null : toNum(r.final_amount),
		finalAmountText: r.final_amount_text || '',
		coolingUntil: toNum(r.cooling_until),
		deliverDeadline: toNum(r.deliver_deadline),
		payTime: toNum(r.pay_time),
		deliverTime: toNum(r.deliver_time),
		inspectTime: toNum(r.inspect_time),
		finishTime: toNum(r.finish_time),
		cancelTime: toNum(r.cancel_time),
		cancelPrice: toNum(r.cancel_price),
		refundAmount: toNum(r.refund_amount),
		cancelType: r.cancel_type || '',
		logisticsCompany: r.logistics_company || '',
		logisticsNo: r.logistics_no || '',
		receiverName: r.receiver_name || '',
		receiverPhone: r.receiver_phone || '',
		receiverAddress: r.receiver_address || '',
		addTime: toNum(r.add_time),
		addTimeText: r.add_time_text || '',
		canCancel: toNum(r.can_cancel),
		isCooling: toNum(r.is_cooling),
		createdAt: toNum(r.add_time) * 1000 || Date.now()
	}
}

export const RECYCLE_TABS = [
	{ key: 'all', label: '全部' },
	{ key: 'pending_deliver', label: '待交货' },
	{ key: 'pending_inspect', label: '待验收' },
	{ key: 'completed', label: '交货完成' },
	{ key: 'closed', label: '已关闭' },
	{ key: 'default', label: '已违约' }
]

// 5.1 回收列表：GET /gold/recycle/list
export async function listRecycles({ tab = 'all', page = 1, limit = 20 } = {}) {
	if (!getToken()) return { list: localRecycleOrders(), count: 0, page: 1, limit }
	try {
		const res = await request({ url: '/gold/recycle/list', method: 'GET', data: { tab, page, limit } })
		const raw = res || {}
		const list = (Array.isArray(raw) ? raw : raw.list || []).map(normalizeRecycleOrder).filter(Boolean)
		return { list, count: toNum(raw.count) || list.length, page: toNum(raw.page) || page, limit: toNum(raw.limit) || limit }
	} catch (error) {
		console.warn('[recycle] /gold/recycle/list 失败：', error && error.message)
		return { list: [], count: 0, page, limit }
	}
}

// 5.2 回收详情：GET /gold/recycle/detail?order_id=
export async function getRecycleDetail(orderId) {
	if (!orderId) throw new Error('缺少回收订单号')
	if (!getToken()) {
		const local = localRecycleOrders().find((item) => String(item.orderId) === String(orderId))
		if (!local) throw new Error('请先登录后查看回收单详情')
		return local
	}
	const res = await request({ url: '/gold/recycle/detail', method: 'GET', data: { order_id: String(orderId) } })
	return normalizeRecycleOrder(res)
}

// 本地 mock 回收单（未登录预览用）：把老的 gold_recycles 结构映射成 5.2 字段
function localRecycleOrders() {
	return read().map((item) => {
		const weight = toNum(item.gram) || 0
		const num = toNum(item.quantity) || 1
		const price = toNum(item.price) || 0
		const total = toNum(item.total) || price * weight * num
		const status = toNum(item.statusCode) || STATUS_CODE_BY_KEY[item.status] || 10
		return normalizeRecycleOrder({
			order_id: item.recycleNo,
			status,
			product_name: `${weight}g 投资金条`,
			product_image: item.image,
			declare_weight: weight,
			num,
			recycle_price: price,
			settle_total: total,
			deposit_ratio: 10,
			deposit_amount: toNum(item.deposit) || (total * 10) / 100,
			service_fee_rate: 0.1,
			service_fee: (total * 0.1) / 100,
			add_time: Math.floor((toNum(item.createdAt) || Date.now()) / 1000)
		})
	})
}


// 4.2 创建回收订单：POST /gold/recycle/create（创建后 30 分钟内缴保证金，否则自动关闭）
export async function createRecycleOrder({ productId, skuId, num = 1 }) {
	if (!productId) throw new Error('缺少 product_id，暂不可创建回收单')
	if (skuId === null || skuId === undefined || skuId === '') throw new Error('缺少 sku_id，暂不可创建回收单')
	const res = await request({
		url: '/gold/recycle/create',
		method: 'POST',
		data: { product_id: Number(productId), sku_id: Number(skuId), num: Number(num) || 1 }
	})
	return normalizeRecycleOrder(res)
}

// 4.3 缴纳保证金：POST /gold/recycle/pay（仅余额支付）
export async function payRecycleOrder({ orderId, password }) {
	if (!orderId) throw new Error('缺少回收订单号，暂不可支付')
	const res = await request({
		url: '/gold/recycle/pay',
		method: 'POST',
		data: { order_id: String(orderId), password: String(password || '') }
	})
	return normalizeRecycleOrder(res)
}

// 4.4 退订试算：GET /gold/recycle/cancel/preview
export async function previewRecycleCancel(orderId) {
	if (!orderId) throw new Error('缺少回收订单号，暂不可退订')
	const res = await request({
		url: '/gold/recycle/cancel/preview',
		method: 'GET',
		data: { order_id: String(orderId) }
	})
	const d = res || {}
	return {
		recyclePrice: toNum(d.recycle_price),
		currentPrice: toNum(d.current_price),
		weight: toNum(d.weight),
		pnlAmount: toNum(d.pnl_amount),
		depositAmount: toNum(d.deposit_amount),
		serviceFeeRefund: toNum(d.service_fee_refund),
		refundAmount: toNum(d.refund_amount),
		coolingUntil: toNum(d.cooling_until),
		isCooling: toNum(d.is_cooling) === 1
	}
}

// 4.5 提交退订：POST /gold/recycle/cancel（agreed=1 表示已勾选退订规则）
export async function cancelRecycleOrder(orderId) {
	if (!orderId) throw new Error('缺少回收订单号，暂不可退订')
	const res = await request({
		url: '/gold/recycle/cancel',
		method: 'POST',
		data: { order_id: String(orderId), agreed: 1 }
	})
	return normalizeRecycleOrder(res)
}


// 3.1 回收配置：GET /gold/recycle/config
export async function getRecycleConfig() {
	try {
		const res = await request({ url: '/gold/recycle/config', method: 'GET' })
		const d = res || {}
		return {
			depositRatio: toNum(d.deposit_ratio) || 10,
			serviceFeeRate: toNum(d.service_fee_rate) === 0 ? 0 : toNum(d.service_fee_rate) || 0.1,
			deliverDays: toNum(d.deliver_days) || 7,
			coolingMinutes: toNum(d.cooling_minutes) || 10080,
			orderMaxWeight: toNum(d.order_max_weight),
			dailyLimitWeight: toNum(d.daily_limit_weight),
			receiverName: d.receiver_name || '',
			receiverPhone: d.receiver_phone || '',
			receiverAddress: d.receiver_address || '',
			contractTitle: d.contract_title || '投资金条回收电子合同'
		}
	} catch (error) {
		console.warn('[recycle] /gold/recycle/config 失败，用默认配置：', error && error.message)
		return {
			depositRatio: 10,
			serviceFeeRate: 0.1,
			deliverDays: 7,
			coolingMinutes: 10,
			orderMaxWeight: 0,
			dailyLimitWeight: 0,
			receiverName: '',
			receiverPhone: '',
			receiverAddress: '',
			contractTitle: '投资金条回收电子合同'
		}
	}
}

// 3.2 当前回收价：GET /gold/recycle/price
export async function getRecyclePrice() {
	try {
		const res = await request({ url: '/gold/recycle/price', method: 'GET' })
		const d = res || {}
		return toNum(d.price != null ? d.price : d.recycle_price)
	} catch (error) {
		console.warn('[recycle] /gold/recycle/price 失败：', error && error.message)
		return 0
	}
}

// 4.6 填写物流：POST /gold/recycle/deliver
export async function deliverRecycleOrder({ orderId, company, no }) {
	if (!orderId) throw new Error('缺少回收订单号')
	if (!company) throw new Error('请填写物流公司')
	if (!no) throw new Error('请填写物流单号')
	const res = await request({
		url: '/gold/recycle/deliver',
		method: 'POST',
		data: {
			order_id: String(orderId),
			logistics_company: String(company),
			logistics_no: String(no)
		}
	})
	return normalizeRecycleOrder(res || {})
}

// 3.3 可选回收商品（复用金币商品）
export async function getRecycleProducts() {
	// 未登录不打接口：避免 110002 触发全局跳登录，同时让页面仍可预览
	if (!getToken()) return sortByWeight(fallbackRecycleProducts())
	try {
		const res = await request({ url: '/gold/recycle/product/list', method: 'GET' })
		const list = Array.isArray(res) ? res : (res && res.list) || []
		const mapped = list.map(normalizeRecycleProduct).filter((item) => item.weight > 0)
		if (mapped.length) return sortByWeight(mapped)
	} catch (error) {
		console.warn('[recycle] /gold/recycle/product/list 失败，回退本地套餐：', error && error.message)
	}
	return sortByWeight(fallbackRecycleProducts())
}
