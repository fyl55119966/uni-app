// +----------------------------------------------------------------------
// | 轻量 store（本项目未启用 Vuex）
// +----------------------------------------------------------------------
// | CRMEB 遗留页面/工具会读 store.state.app.token 之类，这里给一个
// | 无依赖的只读替身，保持同样的 state / getters / commit / dispatch 形态。
// +----------------------------------------------------------------------

import { getToken, getUser } from '@/utils/token.js'

const state = {
	app: {
		get token() {
			return getToken() || ''
		},
		get user() {
			return getUser() || null
		}
	}
}

const getters = {}

export default {
	state,
	getters,
	commit() {},
	dispatch() {
		return Promise.resolve()
	},
	watch() {},
	subscribe() {}
}
