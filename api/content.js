import { withMock } from './request.js'
import { USE_MOCK } from './config.js'

const CENTERS = [
	{ id: 'sh', name: '上海总部', manager: '全国加盟热线', phone: '400-006-1661', address: '上海市黄浦区河南中路99号' },
	{ id: 'zz', name: '郑州运营中心', manager: '李经理', phone: '132 5339 7311', address: '郑州高铁东站绿地之窗云峰座' },
	{ id: 'xa', name: '西安运营中心', manager: '王经理', phone: '151 3839 5854', address: '西安市未央区昆明路45号沣东吾悦广场' },
	{ id: 'cq', name: '重庆运营中心', manager: '杜经理', phone: '185 3716 6196', address: '重庆市万州区北滨大道998号万达广场' }
]

const ARTICLES = [
	{
		id: 'a1',
		title: '老一辈攒金条，新中产囤熊猫币，熊猫金币值得买吗？',
		excerpt: '最近和几位朋友聊起家庭资产配置，发现一个有趣的现象：父母那辈人总爱把金条压在床底，逢年过节还要拿出来看看。',
		source: '财经晚8点',
		date: '2026-04-21',
		views: 424,
		author: '财经晚8点',
		publishedAt: '2026-04-21 20:14',
		content: `<p>最近和几位朋友聊起家庭资产配置，发现一个有趣的现象：父母那辈人总爱把金条压在床底，逢年过节还要拿出来看看。</p>`
	},
	{
		id: 'a2',
		title: '黄金投资热潮下的理性选择：熊猫金币的独特价值',
		excerpt: '2025年9月中上旬，黄金价格再度高歌猛进，国际金价突破每盎司3700美元关口，再创历史新高。',
		source: '中国金币微信',
		date: '2026-04-21',
		views: 156,
		author: '中国金币微信',
		publishedAt: '2026-04-21 18:02',
		content: `<p>2025年9月中上旬，黄金价格再度高歌猛进，国际金价突破每盎司3700美元关口，再创历史新高。</p>`
	},
	{
		id: 'a3',
		title: '“熊猫金币与货币文化成都首展”开展',
		excerpt: '11月21日，2025全球熊猫伙伴大会在成都开幕，作为大会系列配套活动之一，熊猫金币与货币文化成都首展同步开展。',
		source: '新华网',
		date: '2026-04-21',
		views: 146,
		author: '新华网',
		publishedAt: '2026-04-21 16:40',
		content: `<p>11月21日，2025全球熊猫伙伴大会在成都开幕，作为大会系列配套活动之一，熊猫金币与货币文化成都首展同步开展。</p>`
	}
]

const GUIDES = [
	{
		id: 'g1',
		title: '回收流程',
		source: '官方',
		reads: 6,
		publishedAt: '2026-12-01 00:00:00',
		image: '/pages/content/static/guide-logo2.png',
		images: ['/pages/content/static/guide/recycle-flow.png'],
		content: ''
	},
	{
		id: 'g2',
		title: '订购流程',
		source: '官方',
		reads: 3,
		publishedAt: '2026-12-01 00:00:00',
		image: '/pages/content/static/guide-logo2.png',
		images: ['/pages/content/static/guide/order-flow.png'],
		content: ''
	},
	{
		id: 'g3',
		title: '联系客服',
		source: '官方',
		reads: 1010,
		publishedAt: '2026-12-01 00:00:00',
		image: '/static/images/gold/kf-qr.png',
		images: ['/pages/content/static/guide/kf-qr.png'],
		content: ''
	},
	{
		id: 'g4',
		title: '充值教程',
		source: '官方',
		reads: 1030,
		publishedAt: '2026-12-01 00:00:00',
		image: '/pages/content/static/guide-logo2.png',
		images: [
			'/pages/content/static/guide/recharge-1.png',
			'/pages/content/static/guide/recharge-2.png',
			'/pages/content/static/guide/recharge-3.png',
			'/pages/content/static/guide/recharge-4.png',
			'/pages/content/static/guide/recharge-5.png',
			'/pages/content/static/guide/recharge-6.png',
			'/pages/content/static/guide/recharge-7.png',
			'/pages/content/static/guide/recharge-8.png',
			'/pages/content/static/guide/recharge-9.png'
		],
		content: ''
	}
]

function plainText(html) {
	return String(html || '')
		.replace(/<[^>]+>/g, '')
		.replace(/&nbsp;/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
}

function adaptArticle(item) {
	const date = String(item.add_time || '').slice(0, 10)
	const content = item.content || ''
	return {
		id: item.id,
		title: item.title || '',
		excerpt: item.synopsis || plainText(content).slice(0, 80),
		source: item.author || '',
		author: item.author || '',
		date,
		publishedAt: item.add_time || '',
		views: Number(item.visit || 0),
		image: (item.image_input && item.image_input[0]) || '',
		images: Array.isArray(item.image_input) ? item.image_input.filter(Boolean) : [],
		content
	}
}

export const getCenters = () => withMock(async () => CENTERS)

// 列表接口没有正文/摘要，「答」的内容逐条取详情
export async function getArticles() {
	const raw = await withMock(async () => ARTICLES, { url: '/article/list/1' })
	if (USE_MOCK) return raw
	const list = (Array.isArray(raw) ? raw : [])
		.map(adaptArticle)
		.sort((a, b) => Number(a.id) - Number(b.id))
	// 逐条串行取详情（小程序端并发请求更稳妥），失败保留列表数据
	for (let i = 0; i < list.length; i++) {
		const item = list[i]
		try {
			const detail = await getArticle(item.id)
			if (!detail) {
				console.warn('[article] 详情为空', item.id)
				continue
			}
			item.excerpt = detail.excerpt
			item.content = detail.content
		} catch (e) {
			console.warn('[article] 详情请求失败', item.id, e && (e.message || e.errMsg || e))
		}
	}
	return list
}

export async function getArticle(id) {
	const raw = await withMock(async () => ARTICLES.find((item) => item.id === id) || null, {
		url: '/article/details/' + id
	})
	if (USE_MOCK) return raw
	if (!raw || typeof raw !== 'object') return null
	return adaptArticle(raw)
}
function adaptGuide(item) {
	const imgs = Array.isArray(item.image_input) ? item.image_input.filter(Boolean) : []
	return {
		id: item.id,
		title: item.title || '',
		source: item.catename || item.author || '官方',
		reads: Number(item.visit || 0),
		publishedAt: item.add_time || '',
		image: imgs[0] || '',
		images: imgs,
		content: item.synopsis || item.content || ''
	}
}

// 新手教程：真实接口 /article/list/2（cid=2）；失败回退本地常量
export async function getGuides() {
	const raw = await withMock(async () => GUIDES, { url: '/article/list/2' })
	if (USE_MOCK) return raw
	const list = Array.isArray(raw) ? raw : (raw && raw.list) || []
	return list.length ? list.map(adaptGuide) : GUIDES
}

export async function getGuide(id) {
	const raw = await withMock(
		async () => GUIDES.find((item) => String(item.id) === String(id)) || null,
		{ url: '/article/details/' + id }
	)
	if (USE_MOCK) return raw
	if (!raw || typeof raw !== 'object') return null
	return adaptGuide(raw)
}
