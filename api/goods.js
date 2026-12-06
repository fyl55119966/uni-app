import { PRODUCTS } from './shop.js'
import { getBar } from './coins.js'

export const BAR_GRAMS = [1, 5, 15, 30, 100]

export const CATEGORIES = ['投资金条', '黄金饰品', '白银饰品', '翡翠饰品']

export async function allGoods() {
	// /goods/bar/* 尚未就绪时不要让整页数据一起失败：金条取不到就只返回饰品
	let bars = []
	try {
		const list = await Promise.all(BAR_GRAMS.map((gram) => getBar(gram)))
		bars = list.filter(Boolean)
	} catch (error) {
		console.warn('[goods] 金条数据获取失败，仅返回饰品：', error && error.message)
	}
	const jewelry = PRODUCTS.map((item) => ({
		...item,
		type: 'jewelry'
	}))
	return [
		...bars.map((bar) => ({ ...bar, category: '投资金条' })),
		...jewelry
	]
}

export async function searchGoods(keyword) {
	const text = String(keyword || '').trim()
	if (!text) return []
	const list = await allGoods()
	return list.filter((item) => item.title.includes(text) || item.category.includes(text))
}

export async function goodsByCategory(category) {
	const list = await allGoods()
	if (category === '全部') return list
	return list.filter((item) => item.category === category)
}

export async function getGoodsById(id) {
	if (String(id).startsWith('bar-')) {
		return getBar(Number(String(id).split('-')[1]))
	}
	const { getProduct } = await import('./shop.js')
	const item = await getProduct(id)
	return item
}
