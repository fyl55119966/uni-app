// +----------------------------------------------------------------------
// | CRMEB 兼容请求层（本项目改为 Mock 版）
// +----------------------------------------------------------------------
// | 原实现依赖 Vuex store（store.state.app.token）与 i18n（i18n.t），
// | 本项目没有启用 Vuex/i18n，直接照搬会在模块加载阶段抛错。
// | 这里保留 CRMEB 的 request.get / request.post 形态，数据统一走 mock，
// | 只服务于遗留页面（如 pages/goods/cashier）的预览。
// +----------------------------------------------------------------------

import { USE_MOCK, BASE_URL, TOKEN_KEY } from '@/api/config.js'

const MOCK_TABLE = {
	// 客服长连接地址：遗留页面加载时就会调，给个空地址即可
	get_workerman_url: { url: '', status: 200 },
	basic_config: {
		offline_pay_status: 1,
		friend_pay_status: 0,
		pay_price: '12468.48',
		now_money: '5.00'
	}
}

function mockBody(url) {
	const key = String(url || '').replace(/^\/+/, '').replace(/^api\//, '')
	if (MOCK_TABLE[key]) return { status: 200, data: MOCK_TABLE[key] }
	return { status: 200, data: {}, msg: 'mock' }
}

function baseRequest(url, method, data, opt) {
	if (USE_MOCK) {
		return Promise.resolve(mockBody(url))
	}
	const { TOKENNAME = 'Authori-zation' } = {}
	return new Promise((resolve, reject) => {
		const token = uni.getStorageSync(TOKEN_KEY)
		const header = { 'Content-Type': 'application/json' }
		if (token) header[TOKENNAME] = 'Bearer ' + token
		uni.request({
			url: BASE_URL + '/api/' + url,
			method: (method || 'GET').toUpperCase(),
			header,
			data: data || {},
			timeout: 15000,
			success: (res) => {
				if (res.data && res.data.status === 200) resolve(res.data)
				else reject((res.data && res.data.msg) || '系统错误')
			},
			fail: () => reject('请求失败')
		})
	})
}

const request = {}

;['options', 'get', 'post', 'put', 'head', 'delete', 'trace', 'connect'].forEach((method) => {
	request[method] = (api, data, opt) => baseRequest(api, method, data, opt || {})
})

export default request
