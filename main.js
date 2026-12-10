import Vue from 'vue'
import App from './App'
import './static/iconfont/iconfont.css'
import Cache from './utils/cache'
import configs from './config/app.js'

Vue.prototype.$config = configs
Vue.prototype.$Cache = Cache
Vue.config.productionTip = false

// ---- CRMEB 遗留页面预览兼容层（临时） ----
Vue.prototype.$t = (v) => v
import store from './store/index.js'

Vue.prototype.$store = store

Vue.prototype.$util = {
	Tips: (opt, back) => {
		uni.showToast({ title: (opt && opt.title) || '', icon: 'none' })
		if (back && back.url) {
			// CRMEB 的支付结果页 / 订单详情页在本项目未注册，统一落到订单列表
			const legacy = /pages\/goods\/(order_pay_status|order_details)/.test(back.url)
			const url = legacy ? '/pages/trade/orders/index' : back.url
			setTimeout(() => uni.redirectTo({ url }), 900)
		}
		return Promise.resolve()
	}
}
if (typeof wx === 'undefined') {
	// H5 没有 wx 全局，补最小桩，避免 CRMEB 页面 onShow 直接抛错
	globalThis.wx = { getEnterOptionsSync: () => ({}) }
}

App.mpType = 'app'

const app = new Vue({
	...App,
	Cache
})
app.$mount()
