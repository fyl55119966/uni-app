import { getGoldPrice, getGoldTrend } from '@/api/coins.js'

const COLORS = {
	up: '#D74842',
	down: '#00A870',
	flat: '#34342A'
}

const GOLD_FIELDS = [
	'price', 'priceStr', 'change', 'changeStr', 'changeRate', 'changeRateStr',
	'open', 'preClose', 'high', 'low', 'updatedAt', 'isTrading', 'stale', 'serverTime'
]

export function createGoldPriceState(options = {}) {
	const initial = Number(options.initialPrice) || 0
	return {
		gold: null,
		displayPrice: 0,
		priceDir: 0,
		pricePulse: false,
		flashing: false,
		priceText: initial > 0 ? initial.toFixed(2) : '0.00',
		priceColor: COLORS.flat,
		isTrading: true,
		stale: false,
		ready: false,
		failCount: 0,
		fallbackPrice: initial,
		skipMarket: !!options.skipMarket
	}
}

/**
 * 共享实时金价控制器：每个页面创建一个实例，避免页面栈中的实例互相覆盖。
 * 轮询 2 秒、连续失败 3 次降到 10 秒、成功恢复 2 秒；休市停止且不自动探测恢复。
 */
export function createGoldPriceController(vm, options = {}) {
	const state = options.state || (vm && vm.goldState) || createGoldPriceState(options)
	const cfg = {
		interval: 2000,
		slowInterval: 10000,
		failThreshold: 3,
		skipMarket: !!options.skipMarket,
		...options
	}
	let timer = null
	let active = false
	let polling = false
	let destroyed = false
	let closedLoading = false
	let pulseTimer = null
	let flashTimer = null
	let heartbeatTimer = null
	let heartbeatDir = 0
	let displayTimer = null
	let pendingDisplayPrice = 0
	let lastDisplayAt = 0
	let currentInterval = cfg.interval

	const set = (key, value) => {
		if (state[key] !== value) state[key] = value
	}
	const nextTick = (fn) => {
		if (vm && typeof vm.$nextTick === 'function') vm.$nextTick(fn)
		else setTimeout(fn, 0)
	}
	const isClosed = (gold) => !cfg.skipMarket && !!gold && gold.isTrading === false
	const validGold = (gold) => {
		if (!gold || typeof gold !== 'object') return false
		if (cfg.skipMarket) return Number(gold.price) > 0
		if (typeof gold.isTrading !== 'boolean') return false
		if (!gold.isTrading) return true
		return Number(gold.price) > 0
	}
	const priceText = () => {
		if (Number(state.displayPrice) > 0) return Number(state.displayPrice).toFixed(2)
		if (state.gold && state.gold.priceStr) return state.gold.priceStr
		return Number(state.fallbackPrice) > 0 ? Number(state.fallbackPrice).toFixed(2) : '0.00'
	}
	const syncDerived = () => {
		set('priceText', priceText())
		let color = COLORS.flat
		if (state.priceDir === 1) color = COLORS.up
		else if (state.priceDir === -1) color = COLORS.down
		else {
			const change = state.gold ? Number(state.gold.change) || 0 : 0
			if (change > 0) color = COLORS.up
			else if (change < 0) color = COLORS.down
		}
		set('priceColor', color)
		set('isTrading', cfg.skipMarket ? true : (state.gold && typeof state.gold.isTrading === 'boolean' ? state.gold.isTrading : true))
		set('stale', !!(state.gold && state.gold.stale))
	}
	const clearTimer = () => {
		if (timer) {
			clearTimeout(timer)
			timer = null
		}
	}
	const stopPriceRoll = () => {
		clearTimeout(heartbeatTimer)
		heartbeatTimer = null
		heartbeatDir = 0
		clearTimeout(displayTimer)
		displayTimer = null
		pendingDisplayPrice = 0
		clearTimeout(pulseTimer)
		pulseTimer = null
		set('pricePulse', false)
	}
	const pulsePrice = () => {
		clearTimeout(pulseTimer)
		set('pricePulse', false)
		nextTick(() => {
			set('pricePulse', true)
			pulseTimer = setTimeout(() => set('pricePulse', false), 280)
		})
	}
	const flashPrice = () => {
		clearTimeout(flashTimer)
		set('flashing', false)
		nextTick(() => {
			set('flashing', true)
			flashTimer = setTimeout(() => set('flashing', false), 700)
		})
	}
	const setPriceInstant = (value) => {
		stopPriceRoll()
		const v = Number(value) || 0
		set('displayPrice', Number(v.toFixed(2)))
		set('priceDir', 0)
		lastDisplayAt = Date.now()
		syncDerived()
	}
	const commitDisplayPrice = (target) => {
		const to = Number(target) || 0
		if (!to) return false
		const from = Number(state.displayPrice) || 0
		const roundedTo = Number(to.toFixed(2))
		const roundedFrom = Number(from.toFixed(2))
		if (roundedTo === roundedFrom) {
			set('displayPrice', roundedTo)
			syncDerived()
			return false
		}
		lastDisplayAt = Date.now()
		set('displayPrice', roundedTo)
		set('priceDir', roundedTo > roundedFrom ? 1 : -1)
		syncDerived()
		return true
	}
	const applyDisplayPrice = (target) => {
		const to = Number(target) || 0
		if (!to) return false
		const from = Number(state.displayPrice) || 0
		if (!from) return commitDisplayPrice(to)
		const roundedTo = Number(to.toFixed(2))
		const roundedFrom = Number(from.toFixed(2))
		if (roundedTo === roundedFrom) {
			set('displayPrice', roundedTo)
			syncDerived()
			return false
		}
		const now = Date.now()
		const wait = Math.max(0, Number(cfg.interval) - (now - lastDisplayAt))
		if (wait <= 0) {
			clearTimeout(displayTimer)
			displayTimer = null
			pendingDisplayPrice = 0
			return commitDisplayPrice(to)
		}
		pendingDisplayPrice = to
		if (!displayTimer) {
			displayTimer = setTimeout(() => {
				displayTimer = null
				const next = pendingDisplayPrice
				pendingDisplayPrice = 0
				if (next > 0 && active && !destroyed) commitDisplayPrice(next)
			}, wait)
		}
		return false
	}
	const rollPrice = (target) => {
		clearTimeout(heartbeatTimer)
		heartbeatTimer = null
		heartbeatDir = 0
		const to = Number(target) || 0
		if (!to) return false
		if (!state.displayPrice) {
			set('displayPrice', Number(to.toFixed(2)))
			set('priceDir', 0)
			lastDisplayAt = Date.now()
			syncDerived()
			return false
		}
		return applyDisplayPrice(to)
	}
	const heartbeatPrice = () => {
		const base = Number(state.gold && state.gold.price) || Number(state.displayPrice) || 0
		if (!base || displayTimer) return
		heartbeatDir = -(heartbeatDir || 1)
		const dir = heartbeatDir
		const seq = [
			Number((base + dir * 0.01).toFixed(2)),
			Number(base.toFixed(2)),
			Number((base - dir * 0.01).toFixed(2)),
			Number(base.toFixed(2))
		]
		clearTimeout(heartbeatTimer)
		pulsePrice()
		let i = 0
		const step = () => {
			if (destroyed || !active) {
				heartbeatTimer = null
				return
			}
			set('displayPrice', seq[i])
			syncDerived()
			i += 1
			if (i < seq.length) heartbeatTimer = setTimeout(step, 160)
			else heartbeatTimer = null
		}
		step()
	}
	const loadClosedPrice = async () => {
		if (closedLoading) return
		closedLoading = true
		try {
			const raw = await getGoldTrend('today')
			const points = (raw && raw.points) || []
			const last = points.length ? Number(points[points.length - 1].price) || 0 : 0
			set('gold', Object.assign({}, state.gold || {}, { price: last, change: 0, isTrading: false }))
			setPriceInstant(last)
			set('ready', true)
		} catch (e) {
			console.warn('[gold-price] 休市金价读取失败', e && (e.message || e.errMsg || e))
			set('ready', true)
			syncDerived()
		} finally {
			closedLoading = false
		}
	}
	const applyGold = (gold, opts = {}) => {
		if (!gold) return false
		if (opts.strict && !validGold(gold)) return false
		const prev = state.gold || {}
		const next = Object.assign({}, prev)
		let changed = false
		GOLD_FIELDS.forEach((key) => {
			if (gold[key] !== prev[key]) {
				next[key] = gold[key]
				changed = true
			}
		})
		const closed = isClosed(gold)
		const prevPrice = Number(prev.price) || 0
		const nextPrice = Number(gold.price) || 0
		const priceChanged = nextPrice > 0 && nextPrice !== prevPrice
		if (changed) set('gold', next)
		if (closed) {
			syncDerived()
			stopPriceRoll()
			if (typeof opts.onClosed === 'function') opts.onClosed()
			loadClosedPrice()
			return true
		}
		set('isTrading', true)
		set('stale', !!next.stale)
		if (!state.displayPrice && nextPrice > 0) setPriceInstant(nextPrice)
		if (priceChanged) {
			set('ready', true)
			if (rollPrice(nextPrice)) flashPrice()
		} else if (nextPrice > 0) {
			set('ready', true)
		}
		syncDerived()
		return true
	}
	const scheduleNext = (delay) => {
		clearTimer()
		if (!active || destroyed) return
		timer = setTimeout(() => {
			timer = null
			poll()
		}, delay)
	}
	const poll = async () => {
		if (destroyed || !active || polling) return
		polling = true
		let stoppedByMarket = false
		try {
			const gold = await getGoldPrice()
			if (!validGold(gold)) throw new Error('invalid gold')
			const prevPrice = Number(state.gold && state.gold.price) || 0
			const nextPrice = Number(gold.price) || 0
			const same = nextPrice > 0 && nextPrice === prevPrice
			const wasClosed = !cfg.skipMarket && !!state.gold && state.gold.isTrading === false
			applyGold(gold, {
				strict: true,
				onClosed: () => {
					stoppedByMarket = true
					if (typeof cfg.onClosed === 'function') cfg.onClosed()
				}
			})
			if (isClosed(gold)) {
				stoppedByMarket = true
				clearTimer()
				return
			}
			state.failCount = 0
			if (currentInterval !== cfg.interval) currentInterval = cfg.interval
			if (same) heartbeatPrice()
			else pulsePrice()
			if (wasClosed && typeof cfg.onTrading === 'function') cfg.onTrading(gold)
		} catch (e) {
			state.failCount = (state.failCount || 0) + 1
			console.warn('[gold-price] 行情轮询失败', state.failCount, e && (e.message || e.errMsg || e))
			if (state.failCount >= cfg.failThreshold) currentInterval = cfg.slowInterval
		} finally {
			polling = false
			if (active && !destroyed && !stoppedByMarket) scheduleNext(currentInterval)
		}
	}
	const start = () => {
		if (destroyed) return
		active = true
		state.failCount = 0
		currentInterval = cfg.interval
		syncDerived()
		poll()
	}
	const stop = () => {
		active = false
		clearTimer()
		stopPriceRoll()
		clearTimeout(flashTimer)
		flashTimer = null
		set('flashing', false)
	}
	const destroy = () => {
		stop()
		destroyed = true
	}
	const applySnapshot = (gold, fallbackPrice) => {
		if (Number(fallbackPrice) > 0) {
			set('fallbackPrice', Number(fallbackPrice))
			if (!state.gold && !state.displayPrice) set('priceText', Number(fallbackPrice).toFixed(2))
		}
		if (!state.gold && !state.displayPrice && gold) applyGold(gold, { strict: false })
		syncDerived()
	}
	const setFallbackPrice = (price) => {
		if (Number(price) <= 0 || state.gold || state.displayPrice) return
		set('fallbackPrice', Number(price))
		syncDerived()
	}

	return {
		state,
		start,
		stop,
		destroy,
		applyGold,
		applySnapshot,
		setFallbackPrice,
		loadClosedPrice,
		heartbeatPrice,
		rollPrice,
		setPriceInstant,
		pulsePrice,
		flashPrice,
		stopPriceRoll
	}
}
