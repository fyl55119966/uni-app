import { request } from '@/api/request.js'
import { GOLD_PRODUCT_ID } from '@/api/coins.js'

// 金额字段统一转 number，避免后端返回字符串导致计算出现 NaN
function toNum(value) {
	return Number(value || 0)
}

export function normalizeQuote(raw) {
	// 后端返回 null（如该商品不支持金币下单）时保持 null，避免被归一化成 0 元报价
	if (!raw) return null
	const data = raw || {}
	return {
		productId: toNum(data.product_id),
		skuId: toNum(data.sku_id),
		productName: data.product_name || '',
		productImage: data.product_image || '',
		goldPrice: toNum(data.gold_price),
		goldFee: toNum(data.gold_fee),
		weight: toNum(data.weight),
		unitWeight: toNum(data.unit_weight),
		num: toNum(data.num) || 1,
		depositRatio: toNum(data.deposit_ratio),
		goodsAmount: toNum(data.goods_amount),
		laborFee: toNum(data.labor_fee),
		orderTotal: toNum(data.order_total),
		depositAmount: toNum(data.deposit_amount),
		laborDepositAmount: toNum(data.labor_deposit_amount),
		tailAmount: toNum(data.tail_amount),
		estimatedTailAmount: toNum(data.estimated_tail_amount)
	}
}

// 3.1 确认订单（计价试算，不落库）
export function confirmGoldOrder({ product_id = GOLD_PRODUCT_ID, sku_id, num = 1 }) {
	// CRMEB 后端按 form 解析，这里显式指定，避免 JSON 体导致取不到参数
	return request
		.post('/gold/order/confirm', { product_id, sku_id, num }, {
			header: { 'Content-Type': 'application/x-www-form-urlencoded' }
		})
		.then(normalizeQuote)
}

// 订单详情 / 创建订单返回结构（3.8）→ 前端统一结构
export function normalizeOrder(raw) {
	const data = raw || {}
	return {
		id: toNum(data.id),
		orderNo: data.order_id || '',
		orderType: toNum(data.order_type),
		status: toNum(data.gold_status),
		statusText: data.gold_status_text || '',
		productId: toNum(data.product_id),
		skuId: toNum(data.sku_id),
		title: data.product_name || '',
		image: data.product_image || '',
		num: toNum(data.num) || 1,
		price: toNum(data.gold_price),
		labor: toNum(data.gold_fee),
		gram: toNum(data.gold_weight) || toNum(data.weight) || toNum(data.unit_weight) * (toNum(data.num) || 1),
		goods: toNum(data.goods_amount),
		laborFee: toNum(data.labor_fee),
		total: toNum(data.order_total),
		deposit: toNum(data.deposit_amount),
		laborDeposit: toNum(data.labor_deposit_amount),
		tail: toNum(data.tail_amount),
		estimatedTail: toNum(data.estimated_tail_amount),
		estimatedGoldPrice: toNum(data.estimated_gold_price),
		depositPaid: toNum(data.deposit_paid) === 1,
		balancePaid: toNum(data.balance_paid) === 1,
		paid: toNum(data.paid) === 1,
		payPrice: toNum(data.pay_price),
		payTime: toNum(data.pay_time),
		coolingUntil: toNum(data.cooling_until),
		tailDeadline: toNum(data.tail_deadline),
		cancelTime: toNum(data.cancel_time),
		cancelPrice: toNum(data.cancel_price),
		priceDiff: toNum(data.price_diff_amount),
		refundAmount: toNum(data.refund_amount),
		cancelType: data.cancel_type || '',
		canCancel: toNum(data.can_cancel) === 1,
		canceling: toNum(data.canceling) === 1,
		// 3.7 提交收货地址后，后端订单详情若返回收件信息则透传（兼容不同字段命名）
		receiverName: data.real_name || data.receiver_name || '',
		receiverPhone: data.user_phone || data.receiver_phone || '',
		receiverAddress: data.user_address || data.receiver_address || '',
		addressSelected: toNum(data.address_selected) === 1,
		addTime: toNum(data.add_time),
		addTimeText: data.add_time_text || ''
	}
}

// 3.2 创建金币订单（参数同 3.1，返回订单详情）
export function createGoldOrder({ product_id = GOLD_PRODUCT_ID, sku_id, num = 1 }) {
	return request
		.post('/gold/order/create', { product_id, sku_id, num }, {
			header: { 'Content-Type': 'application/x-www-form-urlencoded' }
		})
		.then(normalizeOrder)
}

// 3.3 支付定金（仅余额支付，6 位支付密码）
export function payGoldOrder({ order_id, password }) {
	return request
		.post('/gold/order/pay', { order_id, password }, {
			header: { 'Content-Type': 'application/x-www-form-urlencoded' }
		})
		.then(normalizeOrder)
}

// 3.4 退订试算
export function previewGoldCancel(orderId) {
	const fetchPreview = (url) => request.get(url, { order_id: orderId })
	return fetchPreview('/gold/order/cancel_preview')
		.catch((err) => {
			// 新接口未部署时兼容旧路径，避免退订试算直接打不开
			if (err && /接口不存在|返回非 JSON|404/.test(err.message || '')) {
				return fetchPreview('/gold/order/cancel/preview')
			}
			throw err
		})
		.then((data) => {
			const d = data || {}
			return {
				currentPrice: toNum(d.current_price),
				orderPrice: toNum(d.order_price),
				weight: toNum(d.weight),
				priceDiff: toNum(d.price_diff_amount),
				deposit: toNum(d.deposit_amount),
				laborDeposit: toNum(d.labor_deposit_amount),
				refundAmount: toNum(d.refund_amount),
				coolingUntil: toNum(d.cooling_until),
				isCooling: toNum(d.is_cooling) === 1,
				riskLocked: toNum(d.risk_locked) === 1,
				unpaid: toNum(d.unpaid) === 1,
				canCancel: d.can_cancel === undefined || d.can_cancel === null ? true : toNum(d.can_cancel) === 1
			}
		})
}

// 3.5 提交退订（agreed 必须是 1）
export function cancelGoldOrder(orderId) {
	return request
		.post('/gold/order/cancel', { order_id: orderId, agreed: 1 }, {
			header: { 'Content-Type': 'application/x-www-form-urlencoded' }
		})
		.then(normalizeOrder)
}

// 3.6 支付尾款（按支付时后台实时金价结算，最低 0；成功后状态 30 全款待发货）
export function payGoldBalance(orderId, password) {
	return request
		.post('/gold/order/balance/pay', { order_id: orderId, password }, {
			header: { 'Content-Type': 'application/x-www-form-urlencoded' }
		})
		.then(normalizeOrder)
}

// 3.7 支付尾款后选择收货地址（仅 gold_status=30 时可调用）
export function submitGoldAddress({ orderId, realName, phone, address }) {
	return request
		.post('/gold/order/address', {
			order_id: orderId,
			real_name: realName,
			user_phone: phone,
			user_address: address
		}, {
			header: { 'Content-Type': 'application/x-www-form-urlencoded' }
		})
		.then(normalizeOrder)
}

// 3.8 订单详情
export function getGoldOrderDetail(orderId) {
	return request
		.get('/gold/order/detail', { order_id: orderId })
		.then(normalizeOrder)
}

// 2.10 确认收货（仅 gold_status=40 时可用）
export function receiveGoldOrder(orderId) {
	return request
		.post('/gold/order/receive', { order_id: orderId }, {
			header: { 'Content-Type': 'application/x-www-form-urlencoded' }
		})
		.then(normalizeOrder)
}

// 3.9 订单列表（列表项没有 estimated_tail_amount / can_cancel / canceling）
export function listGoldOrders({ tab = 'all', page = 1, limit = 20 } = {}) {
	return request
		.get('/gold/order/list', { tab, page, limit })
		.then((data) => {
			const rows = (data && data.list) || []
			return {
				list: rows.map(adaptListItem),
				count: Number((data && data.count) || 0),
				page: Number((data && data.page) || page),
				limit: Number((data && data.limit) || limit)
			}
		})
}

// 把后端 3.9 的列表项映射成页面用的本地结构
function adaptListItem(raw) {
	const o = normalizeOrder(raw)
	const code = Number(o.status)
	let status = 'closed'
	let statusText = o.statusText
	if (code === 10) {
		status = 'pending_deposit'
		if (!statusText) statusText = '待付定金'
	} else if (code === 20 || code === 21) {
		status = 'pending_balance'
		if (!statusText) statusText = '待付尾款'
	} else if (code === 30 || code === 60) {
		status = 'performing'
		if (!statusText) statusText = '履约中'
	} else if (code === 40) {
		status = 'receiving'
		if (!statusText) statusText = '待收货'
	} else if (code === 50) {
		status = 'paid'
		if (!statusText) statusText = '已完成'
	} else if (code === 85) {
		status = 'breach'
		if (!statusText) statusText = '已违约'
	} else if (!statusText) {
		statusText = '已关闭'
	}
	return Object.assign({}, o, {
		status: status,
		statusCode: code,
		statusText: statusText,
		balance: o.tail,
		createdAt: o.addTime ? o.addTime * 1000 : Date.now()
	})
}
