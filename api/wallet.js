import { getUser, setSession } from '../utils/token.js'
import { MOCK_RECHARGE } from './config.js'
import { request } from './request.js'

const TX_KEY = 'gold_transactions'
// 种子数据改过就要换 key，否则老浏览器里已种下的旧流水不会更新
const SEEDED = 'gold_transactions_seeded_v2'

const SEED = [
	{
		id: 'tx-seed-1',
		type: 'reward',
		title: '填写邀请码注册绑定奖励',
		amount: 5,
		direction: 'in',
		status: 'success',
		method: '奖励',
		createdAt: '2026-11-07T13:01:46+08:00'
	},
	{
		id: 'tx-seed-2',
		type: 'recharge',
		title: '测试充值（mock 初始余额）',
		amount: 1000000,
		direction: 'in',
		status: 'success',
		method: '转账',
		createdAt: '2026-11-07T13:02:46+08:00'
	}
]

export function getTransactions() {
	if (!uni.getStorageSync(SEEDED)) {
		uni.setStorageSync(TX_KEY, SEED)
		uni.setStorageSync(SEEDED, 1)
		return SEED
	}
	return uni.getStorageSync(TX_KEY) || []
}

function save(list) {
	uni.setStorageSync(TX_KEY, list)
	return list
}


function pickMoney(src, keys) {
	for (const key of keys) {
		const value = src && src[key]
		if (value !== undefined && value !== null && value !== '') {
			const num = Number(value)
			if (!Number.isNaN(num)) return num
		}
	}
	return null
}

// 真实余额：优先 /user（now_money），再退 /user/balance、/extract/bank；都失败返回 null
export async function getRemoteWallet() {
	const tries = ['/user', '/user/balance', '/extract/bank']
	for (const url of tries) {
		try {
			const res = await request({ url })
			const src = (res && (res.user || res.info)) || res || {}
			const balance = pickMoney(src, ['now_money', 'balance', 'money', 'nowMoney'])
			if (balance === null) continue
			return {
				balance,
				total: pickMoney(src, ['total_income', 'total_money', 'total_recharge', 'recharge_total']),
				withdrawn: pickMoney(src, ['total_extract', 'extract_total', 'withdrawal_total', 'total_withdraw']),
				transactions: Array.isArray(src.bill) ? src.bill : (Array.isArray(src.list) ? src.list : null)
			}
		} catch (e) {
			// 换下一个接口继续尝试
		}
	}
	return null
}

export function getWallet() {
	const list = getTransactions()
	const income = list.filter((t) => t.direction === 'in' && t.status === 'success').reduce((s, t) => s + Number(t.amount), 0)
	const outcome = list.filter((t) => t.direction === 'out' && t.status === 'success').reduce((s, t) => s + Number(t.amount), 0)
	const user = getUser() || {}
	const rawBalance = user.balance
	return {
		balance: rawBalance === undefined || rawBalance === null ? income - outcome : Number(rawBalance),
		total: income,
		withdrawn: outcome,
		transactions: list
	}
}

export function recharge(amount, method = 'alipay') {
	const value = Number(amount)
	if (!(value > 0)) throw new Error('请输入充值金额')
	const list = getTransactions()
	const tx = {
		id: 'tx-' + Date.now(),
		type: 'recharge',
		title: method === 'transfer' ? '大额转账充值' : '支付宝充值',
		amount: value,
		direction: 'in',
		status: method === 'transfer' && !MOCK_RECHARGE ? 'pending' : 'success',
		method,
		createdAt: new Date().toISOString()
	}
	save([tx, ...list])
	if (tx.status === 'success') {
		const user = getUser() || {}
		// 走 setSession 保持 token/过期时间等字段不被覆盖丢失
		setSession({ ...user, balance: Number(user.balance || 0) + value })
	}
	return tx
}

export function syncRechargeStatus(id) {
	let gained = 0
	const list = getTransactions().map((t) => {
		if (t.id !== id || t.status !== 'pending') return t
		gained += Number(t.amount)
		return { ...t, status: 'success' }
	})
	save(list)
	if (gained) {
		const user = getUser() || {}
		setSession({ ...user, balance: Number(user.balance || 0) + gained })
	}
	return list
}


export function appendTransaction(tx) {
	save([tx, ...getTransactions()])
	return tx
}

export function setTransactionStatus(id, status) {
	return save(getTransactions().map((t) => (t.id === id ? { ...t, status } : t)))
}
