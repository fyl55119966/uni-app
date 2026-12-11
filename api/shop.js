import { withMock, joinUrl } from './request.js'

// 后端商品图目前返回 http，小程序 image 不再支持，统一升级 https
function httpsUrl(url) {
	const value = String(url || '')
	return value.indexOf('http://') === 0 ? 'https://' + value.slice(7) : value
}

// 小店分类/商品是公开接口：H5 下浏览器对「带自定义头 + 带查询串」的跨域 GET 会直接拦截
// （preflight 之后仍 request:fail），所以这里用不带 Authori-zation/Content-Type 的裸请求。
function shopGet(path) {
	return new Promise((resolve, reject) => {
		uni.request({
			url: joinUrl(path),
			method: 'GET',
			timeout: 15000,
			success(res) {
				const body = res.data
				if (body && typeof body === 'object' && Number(body.status) === 200) resolve(body.data)
				else reject(new Error((body && body.msg) || `请求失败（${res.statusCode}）`))
			},
			fail(err) {
				reject(new Error((err && err.errMsg) || '网络异常'))
			}
		})
	})
}

// 小店分类：GET /api/category
export async function getShopCategories() {
	const list = await shopGet('/category')
	return (Array.isArray(list) ? list : []).map((item) => ({
		id: Number(item.id),
		name: item.cate_name || ''
	}))
}

// 小店商品：GET /api/products，sid 为分类 id
export async function getShopProducts(sid) {
	const list = await shopGet(sid ? '/products?sid=' + encodeURIComponent(sid) : '/products')
	return (Array.isArray(list) ? list : []).map((item) => ({
		id: item.id,
		title: item.store_name || '',
		image: httpsUrl(item.image || item.recommend_image || ''),
		price: Number(item.price) || 0,
		sold: Number(item.sales) || 0,
		labor: Number(item.gold_fee) || 0,
		category: String(item.cate_id || ''),
		stock: Number(item.stock) || 0
	}))
}

const CATEGORIES = ['全部', '黄金饰品', '白银饰品', '翡翠饰品']

export const PRODUCTS = [
	{ id: 1, skuId: 101, category: '黄金饰品', image: '/static/images/gold/products/shop1.jpg', title: '福禄足金套链吊坠', subtitle: '足金套链吊坠，福禄双全。', sold: 12, fav: 0, gram: '16g', unit: 764.98, price: 15518.88, labor: 100 },
	{ id: 2, skuId: 102, category: '黄金饰品', image: '/static/images/gold/products/shop2.jpg', title: '古法平安扣吊坠', sold: 12, fav: 0, gram: '18g', price: 17458.74, labor: 100 },
	{ id: 3, skuId: 103, category: '黄金饰品', image: '/static/images/gold/products/shop3.jpg', title: '吉祥如意金锁吊坠', sold: 7, fav: 0, gram: '20g', price: 19398.4, labor: 100 },
	{ id: 4, skuId: 104, category: '黄金饰品', image: '/static/images/gold/products/shop4.jpg', title: '福禄葫芦金饰', sold: 6, fav: 0, gram: '30g', price: 29097.6, labor: 100 },
	{ id: 5, skuId: 105, category: '白银饰品', image: '/static/images/gold/products/shop5.jpg', title: 'Love手镯10g', sold: 0, fav: 0, gram: '0g', price: 888, labor: 0 },
	{ id: 6, skuId: 106, category: '白银饰品', image: '/static/images/gold/products/shop6.jpg', title: 'Love手镯10g', sold: 0, fav: 0, gram: '0g', price: 668, labor: 0 },
	{ id: 7, skuId: 107, category: '白银饰品', image: '/static/images/gold/products/shop7.jpg', title: '传统古法银镯', sold: 0, fav: 0, gram: '0g', price: 699, labor: 0 },
	{ id: 8, skuId: 108, category: '白银饰品', image: '/static/images/gold/products/shop8.jpg', title: '传统古法银镯', sold: 0, fav: 0, gram: '0g', price: 599, labor: 0 },
	{ id: 9, skuId: 109, category: '白银饰品', image: '/static/images/gold/products/shop9.jpg', title: '恋心四叶草', sold: 0, fav: 0, gram: '0g', price: 599, labor: 0 },
	{ id: 10, skuId: 110, category: '白银饰品', image: '/static/images/gold/products/shop10.jpg', title: '恋心四叶草', sold: 0, fav: 0, gram: '0g', price: 399, labor: 0 },
	{ id: 11, skuId: 111, category: '黄金饰品', image: '/static/images/gold/products/shop11.jpg', title: '四叶草手镯20g', sold: 0, fav: 0, gram: '20g', price: 19399.2, labor: 100 },
	{ id: 12, skuId: 112, category: '黄金饰品', image: '/static/images/gold/products/shop12.jpg', title: '花纹手镯10g', sold: 0, fav: 0, gram: '10g', price: 9699.6, labor: 100 },
	{ id: 13, skuId: 113, category: '黄金饰品', image: '/static/images/gold/products/shop13.jpg', title: '福禄金条30g', sold: 0, fav: 0, gram: '30g', price: 29098.8, labor: 100 },
	{ id: 14, skuId: 114, category: '黄金饰品', image: '/static/images/gold/products/shop14.jpg', title: '鸳鸯心型金章20g', sold: 0, fav: 0, gram: '20g', price: 19399.2, labor: 100 }
]

const BANNERS = PRODUCTS.map((item) => ({
	id: item.id,
	category: item.category,
	image: item.image,
	title: item.title,
	price: item.price,
	labor: item.labor,
	gold: 869.93,
	tag: '马上换'
}))

// 小店本地 mock 数据：/shop 接口尚未就绪时兜底，保证页面有内容可看
export function getShopMock() {
	return {
		categories: CATEGORIES,
		banners: BANNERS,
		products: PRODUCTS.map((item) => ({ ...item, type: 'jewelry' }))
	}
}

export function getShop() {
	return withMock(getShopMock, { url: '/shop' })
}

// 饰品详情本地 mock（/goods/:id 未就绪时兜底）
export function getProductMock(id) {
	const item = PRODUCTS.find((p) => String(p.id) === String(id))
	if (!item) return null
	return {
		...item,
		type: 'jewelry',
		images: [item.image, '/static/images/gold/promo-jewelry.jpg'],
		stock: 9,
		limit: 1,
		delivery: ['快递配送', '到店自提']
	}
}

export function getProduct(id) {
	return withMock(() => getProductMock(id), { url: '/goods/' + id })
}

// 商品详情：GET /api/product/detail/{id}（CRMEB 标准结构：storeInfo + productAttr + productValue）
function httpsList(list) {
	const out = []
	;(list || []).forEach((url) => {
		const value = httpsUrl(url)
		if (value && out.indexOf(value) === -1) out.push(value)
	})
	return out
}

export async function getProductDetail(id) {
	const data = await shopGet('/product/detail/' + encodeURIComponent(id))
	const info = (data && data.storeInfo) || null
	if (!info || !info.id) throw new Error('商品不存在')
	const price = Number(info.price) || 0
	return {
		id: info.id,
		productId: info.id,
		skuId: 0,
		type: 'jewelry',
		title: info.store_name || '',
		subtitle: info.keyword || '',
		images: httpsList([info.image].concat(info.slider_image || [])),
		image: httpsUrl(info.image),
		gram: 0,
		specs: [],
		unit: price,
		price,
		unitName: info.unit_name || '件',
		labor: Number(info.gold_fee) || 0,
		depositRatio: Number(info.gold_deposit_ratio) || 0,
		isGold: Number(info.is_gold) === 1,
		stock: Number(info.stock) || 0,
		sold: Number(info.sales) || 0,
		description: info.store_info || '',
		skus: data.productValue || [],
		limit: 1,
		delivery: ['快递配送', '到店自提']
	}
}

