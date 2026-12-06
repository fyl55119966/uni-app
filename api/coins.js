import { withMock } from './request.js'
import { USE_MOCK } from './config.js'

// 金币商品在后台的固定 id（storeInfo.is_gold = 1）
const GOLD_PRODUCT_ID = 6

// mock 演示开关：改成 true 可预览「休市」态（休市标签、按钮置灰、点击提示、走势不刷新）
const MOCK_MARKET_CLOSED = false

const MOCK_GOLD_PRICE = {
	price: 782.53,
	open: 781.1,
	pre_close: 781.1,
	change: 1.43,
	change_str: '1.43',
	change_rate: 0.18,
	change_rate_str: '0.18%',
	high: 783.2,
	low: 780.1,
	updated_at: '',
	is_trading: !MOCK_MARKET_CLOSED,
	stale: false
}

const MOCK_PRODUCT = {
	storeName: '金币',
	name: '金币',
	unit: '克',
	depositRatio: 10,
	laborFee: 15,
	specs: [
		{ gram: 1, fee: 15, ratio: 10, image: '/static/images/gold/coin-market.png', stock: 10000, unique: 'mock-1' },
		{ gram: 5, fee: 15, ratio: 10, image: '/static/images/gold/coin-market.png', stock: 10000, unique: 'mock-5' },
		{ gram: 15, fee: 15, ratio: 10, image: '/static/images/gold/coin-market.png', stock: 10000, unique: 'mock-15' },
		{ gram: 30, fee: 15, ratio: 10, image: '/static/images/gold/coin-market.png', stock: 10000, unique: 'mock-30' },
		{ gram: 100, fee: 15, ratio: 10, image: '/static/images/gold/coin-market.png', stock: 10000, unique: 'mock-100' }
	],
	images: ['/static/images/gold/coin-market.png'],
	detailImages: [
		'/static/images/gold/coin-mall-1.png',
		'/static/images/gold/coin-mall-2.png'
	]
}

// 金额统一两位小数
export function round2(value) {
	return Math.round((Number(value) + Number.EPSILON) * 100) / 100
}

function stripTags(html) {
	return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function pickImages(html) {
	const list = []
	const re = /<img[^>]+src=["']([^"']+)["']/g
	let hit = re.exec(String(html || ''))
	while (hit) {
		if (hit[1]) list.push(hit[1])
		hit = re.exec(String(html || ''))
	}
	return list
}

function adaptGoldPrice(raw) {
	return {
		price: Number(raw.price || 0),
		priceStr: raw.price_str || '',
		open: Number(raw.open || 0),
		preClose: Number(raw.pre_close || 0),
		change: Number(raw.change || 0),
		changeStr: raw.change_str || '',
		changeRate: Number(raw.change_rate || 0),
		changeRateStr: raw.change_rate_str || '',
		high: Number(raw.high || 0),
		low: Number(raw.low || 0),
		updatedAt: raw.updated_at || '',
		isTrading: raw.is_trading === undefined ? true : !!Number(raw.is_trading),
		stale: !!Number(raw.stale),
		serverTime: Number(raw.server_time || 0)
	}
}

// 实时金价：GET /api/gold/price（2 秒轮询，见 gold-price-api.md）
export async function getGoldPrice() {
	const raw = await withMock(() => ({ ...MOCK_GOLD_PRICE }), { url: '/gold/price', timeout: 1500 })
	return adaptGoldPrice(raw)
}

// 商品详情：GET /api/product/detail/6
function adaptProduct(raw) {
	const info = (raw && raw.storeInfo) || {}
	const values = (raw && raw.productValue) || {}
	const baseFee = Number(info.gold_fee || 0)
	const baseRatio = Number(info.gold_deposit_ratio || 0)

	const specs = Object.keys(values)
		.map((key) => values[key])
		.filter(Boolean)
		.map((sku) => {
			const gram = Number(sku.weight != null ? sku.weight : String(sku.suk || '').replace(/[^\d.]/g, ''))
			const fee = Number(sku.gold_fee) > 0 ? Number(sku.gold_fee) : baseFee
			const ratio = Number(sku.deposit_ratio) > 0 ? Number(sku.deposit_ratio) : baseRatio
			return {
				id: Number(sku.id || 0),
				gram,
				fee,
				ratio,
				image: sku.image || '',
				stock: Number(sku.stock || 0),
				unique: sku.unique || ''
			}
		})
		.filter((item) => item.gram > 0)
		.sort((a, b) => a.gram - b.gram)

	if (!specs.length && Number(info.is_gold) === 1 && Number(info.weight) > 0) {
		specs.push({
			gram: Number(info.weight),
			fee: baseFee,
			ratio: baseRatio,
			image: '',
			stock: Number(info.stock || 0),
			unique: 'single'
		})
	}

	const sliders = String(info.slider_image || '')
		.split(',')
		.map((item) => item.trim())
		.filter(Boolean)
	const descImages = pickImages(info.description)

	return {
		id: GOLD_PRODUCT_ID,
		storeName: info.store_name || '金币',
		name: info.store_name || '金币',
		unit: info.unit_name || '克',
		depositRatio: baseRatio,
		laborFee: baseFee,
		isGold: Number(info.is_gold) === 1,
		specs: specs.map((item) => ({ ...item, image: item.image || sliders[0] || '' })),
		images: sliders,
		detailImages: descImages.length ? descImages : sliders,
		description: stripTags(info.description)
	}
}

const PRODUCT_CACHE_KEY = 'gold_coin_product_cache'
const PRODUCT_CACHE_TTL = 60 * 1000

function readProductCache() {
	try {
		const cache = uni.getStorageSync(PRODUCT_CACHE_KEY)
		if (cache && cache.ts && Date.now() - cache.ts < PRODUCT_CACHE_TTL && cache.data) return cache.data
	} catch (e) {
		// 忽略缓存异常
	}
	return null
}

function writeProductCache(data) {
	try {
		uni.setStorageSync(PRODUCT_CACHE_KEY, { ts: Date.now(), data })
	} catch (e) {
		// 存储超限时忽略
	}
}

export async function getGoldProduct() {
	if (USE_MOCK) return withMock(() => ({ ...MOCK_PRODUCT }))
	const cached = readProductCache()
	if (cached) return cached
	// description 内联了 base64 图片，响应约 3.3MB，默认 15s 会超时
	const raw = await withMock(() => null, { url: `/product/detail/${GOLD_PRODUCT_ID}`, timeout: 40000 })
	const product = adaptProduct(raw)
	writeProductCache(product)
	return product
}

// 金币页所需的全部真实数据：商品详情 + 首屏金价（gold_info 快照）
export async function getCoin() {
	const product = await getGoldProduct()
	let gold = null
	if (USE_MOCK) {
		gold = adaptGoldPrice(MOCK_GOLD_PRICE)
	} else {
		try {
			const raw = await withMock(() => null, { url: `/gold/price` })
			if (raw && raw.price) gold = adaptGoldPrice(raw)
		} catch (e) {
			console.warn('[coins] 金价快照读取失败', e && (e.message || e.errMsg || e))
		}
	}
	return {
		...product,
		specs: product.specs.map((item) => item.gram),
		specMap: product.specs.reduce((dict, item) => {
			dict[item.gram] = item
			return dict
		}, {}),
		price: gold && gold.price ? gold.price : 0,
		gold
	}
}

// 金价走势：GET /api/gold/trend?range=today|5d|7d|30d（见 gold-price-api.md 第八节）
function mockTrend(range) {
	const now = new Date()
	const base = MOCK_GOLD_PRICE.price
	const points = []
	const push = (ts, price) => {
		const d = new Date(ts * 1000)
		const pad = (n) => (n < 10 ? '0' + n : '' + n)
		const time = range === 'today'
			? pad(d.getHours()) + ':' + pad(d.getMinutes())
			: pad(d.getMonth() + 1) + '-' + pad(d.getDate())
		points.push({ timestamp: ts, time, price: Math.round(price * 100) / 100 })
	}
	let step = 300
	let start = new Date(now.getTime())
	if (range === 'today') {
		start.setHours(9, 0, 0, 0)
		step = 300
	} else if (range === '30d') {
		start = new Date(now.getTime() - 29 * 86400000)
		start.setHours(0, 0, 0, 0)
		step = 86400
	} else {
		// 与后端一致：5/7 日按「每天一个点」返回（granularity 86400）
		const days = range === '5d' ? 4 : 6
		start = new Date(now.getTime() - days * 86400000)
		start.setHours(0, 0, 0, 0)
		step = 86400
	}
	let price = base - 1.2
	const end = now.getTime() / 1000
	for (let ts = Math.floor(start.getTime() / 1000); ts <= end; ts += step) {
		price += (Math.random() - 0.48) * 0.9
		price = Math.max(base - 6, Math.min(base + 6, price))
		push(ts, price)
	}
	return { range, granularity: step, start_time: Math.floor(start.getTime() / 1000), points }
}

function adaptTrend(raw) {
	const list = (raw && raw.points) || []
	return {
		range: (raw && raw.range) || '',
		granularity: Number((raw && raw.granularity) || 0),
		startTime: Number((raw && raw.start_time) || 0),
		isFallback: !!(raw && raw.is_fallback),
		sourceDate: (raw && raw.source_date) || '',
		points: list
			.map((item) => ({
				timestamp: Number(item.timestamp || 0),
				time: item.time || '',
				price: Number(item.price || 0)
			}))
			.filter((item) => item.price > 0)
	}
}

export async function getGoldTrend(range = 'today') {
	const raw = await withMock(() => mockTrend(range), { url: `/gold/trend?range=${range}`, timeout: 8000 })
	return adaptTrend(raw)
}

export function coinQuote(gram, coin) {
	const spec = (coin && coin.specMap && coin.specMap[gram]) || null
	const fee = spec ? spec.fee : Number((coin && coin.laborFee) || 0)
	const ratio = spec ? spec.ratio : Number((coin && coin.depositRatio) || 0)
	const price = Number((coin && coin.price) || 0)
	const total = round2((price + fee) * Number(gram || 0))
	return {
		fee,
		ratio,
		total,
		deposit: round2((total * ratio) / 100)
	}
}

export function getBar(gram) {
	return withMock(() => ({
		id: `bar-${gram}`,
		type: 'bar',
		title: `${gram}g 标准金条`,
		subtitle: '足金9999 · 投资金条',
		images: [`/static/images/gold/coin-${gram}.png`],
		gram: Number(gram),
		specs: MOCK_PRODUCT.specs.map((item) => item.gram),
		price: MOCK_GOLD_PRICE.price,
		labor: MOCK_PRODUCT.laborFee,
		stock: 99,
		limit: 5,
		delivery: ['快递配送', '到店自提']
	}), { url: `/goods/bar/${gram}` })
}
