import { withMock } from './request.js'
import { USE_MOCK } from './config.js'
import { getArticles } from './content.js'

const wait = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms))

const HOME = {
	brand: { name: '上金所有金店', en: 'Shangjin Gold Stores', logo: '/static/images/gold/logo.png' },
	banner: '/static/images/gold/home-hero.png',
	ticker: ['足金9999', '造币工艺', '实时金价', '溢价回购'],
	promos: [
		{
			key: 'goods',
			title: '实物黄金安心订购',
			subtitle: '实时金价 · 多规格可选',
			image: '/static/images/gold/promo-gold.jpg',
			overlay: true,
			target: 'coins'
		},
		{
			key: 'invite',
			title: '邀请好友共享好礼',
			subtitle: '好友完成注册，双方均享好礼',
			image: '/static/images/gold/promo-invite.png',
			overlay: false,
			target: 'invite'
		}
	],
	centers: [
		{ name: '上海总部', manager: '全国加盟热线 400-006-1661', address: '上海市黄浦区河南中路99号' },
		{ name: '西安运营中心', manager: '王经理 151 3839 5854', address: '西安市未央区昆明路45号沣东吾悦广场' },
		{ name: '郑州运营中心', manager: '李经理 138 0000 0000', address: '郑州市金水区花园路国贸中心' }
	],
	articles: [
		{
			id: 'a1',
			title: '老一辈攒金条，新中产囤熊猫币，熊猫金币值…',
			excerpt: '最近和几位朋友聊起家庭资产配置，发现一个有趣的现象：父母那辈人总爱把金条压在床底，逢年过节还要…',
			source: '财经晚8点',
			date: '2026-04-21',
			views: 424
		},
		{
			id: 'a2',
			title: '黄金投资热潮下的理性选择：熊猫金币的独特…',
			excerpt: '2025年9月中上旬，黄金价格再度高歌猛进，国际金价突破每盎司3700美元关口，再创历史新高。',
			source: '中国金币微信',
			date: '2026-04-21',
			views: 156
		},
		{
			id: 'a3',
			title: '“熊猫金币与货币文化成都首展”开展',
			excerpt: '11月21日，2025全球熊猫伙伴大会在成都开幕，作为大会系列配套活动之一，熊猫金币与货币文化成都首…',
			source: '新华网',
			date: '2026-04-21',
			views: 146
		}
	],
	subsidy: { amount: 1000, tip: '剩余可抵扣补贴 · 下单自动抵扣定金' }
}

// 首页三块（顶部大图 / 轮播 / 运营中心）走 GET /home/config
function adaptHomeConfig(raw) {
	const base = JSON.parse(JSON.stringify(HOME))
	const data = raw || {}
	if (data.top_image) {
		base.banner = data.top_image
		// 后台大图自带 logo 与店名，隐藏前端叠字避免重影
		base.brand = Object.assign({}, base.brand, { hidden: true })
	}

	const swiper = Array.isArray(data.swiper) ? data.swiper : []
	if (swiper.length) {
		// 后台只下发图片，前端按位置兜底：第 1 张=邀请有礼，第 2 张=金币；
		// 若后台填了 link，则优先按 link 关键字识别，避免调整顺序后跳错。
		// 生产后台顺序：第 1 张=实物黄金(金币)，第 2 张=邀请好友
		const fallbackTargets = ['coins', 'invite']
		base.promos = swiper.map((item, index) => {
			const link = item.link || ''
			let target = ''
			if (/invite/i.test(link)) target = 'invite'
			else if (/coins|gold/i.test(link)) target = 'coins'
			else target = fallbackTargets[index] || ''
			return {
				key: 'swiper-' + (item.id || index),
				image: item.image || '',
				link,
				target,
				overlay: false
			}
		})
	}

	const centers = Array.isArray(data.operation_center) ? data.operation_center : []
	if (centers.length) {
		base.centers = centers.map((item) => ({
			name: item.name || '',
			contact: item.contact || '',
			phone: item.phone || '',
			manager: [item.contact, item.phone].filter(Boolean).join(' '),
			address: item.address || '',
			image: item.image || ''
		}))
	}

	return base
}

// 首页数据本地缓存：先渲染上一次的内容，再静默刷新，避免每次进首页都空白等接口
const HOME_CACHE_KEY = 'gold_home_cache'
const HOME_CACHE_TTL = 10 * 60 * 1000

export function readHomeCache() {
	try {
		const cache = uni.getStorageSync(HOME_CACHE_KEY)
		if (cache && cache.ts && Date.now() - cache.ts < HOME_CACHE_TTL && cache.data) return cache.data
	} catch (e) {
		// 忽略缓存异常
	}
	return null
}

function writeHomeCache(data) {
	try {
		uni.setStorageSync(HOME_CACHE_KEY, { ts: Date.now(), data })
	} catch (e) {
		// 存储超限时忽略
	}
}

export async function getHome(options = {}) {
	// mock 模式下数据是本地常量，不需要也不该用真实接口的缓存
	if (!USE_MOCK && !options.force) {
		const cached = readHomeCache()
		if (cached) return cached
	}

	const raw = await withMock(async () => {
		await wait()
		return HOME
	}, { url: '/home/config' })
	if (USE_MOCK) return raw

	const home = adaptHomeConfig(raw)
	// 首页配置已回来，百科列表慢的话不再阻塞首屏渲染
	const articlesTask = getArticles().catch(() => [])
	const articles = await articlesTask
	if (articles.length) home.articles = articles.slice(0, 3)

	writeHomeCache(home)
	return home
}

// 运营中心列表：复用首页配置接口 GET /home/config 的 operation_center 字段
export async function getOperationCenters(options = {}) {
	const home = await getHome(options)
	return (home && home.centers) || []
}
