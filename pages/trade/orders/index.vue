<template>
	<view class="page">
		<view class="head" :style="headStyle">
			<image class="head__back" src="/static/icons/ic-back-dark.png" mode="aspectFit" @click="back" />
			<text class="head__title">我的订购</text>
		</view>

		<view class="head-holder" :style="headHolderStyle" />

		<view class="subhead">
			<text class="subhead__title">我的订购</text>
			<view class="subhead__price">
				<text class="subhead__num" :style="{ color: priceColor }">¥{{ price }}</text>
				<text class="subhead__unit" :style="{ color: priceColor }">/g</text>
			</view>
		</view>

		<view class="tabs-wrap">
			<view class="tabs">
					<view v-for="tab in tabs" :key="tab.key" class="tabs__item" :class="{ 'is-active': active === tab.key }"
						@click="switchTab(tab.key)">
						{{ tab.label }}
					</view>
				
			</view>
		</view>

		<view class="summary">
			<text class="summary__count">共 {{ orderCount }} 条订单</text>
			<view class="summary__tools">
				<view class="summary__sort" @click="toggleSort">
					<text>{{ sortDesc ? '最新下单在前' : '最早下单在前' }}</text>
					<view class="summary__caret" />
				</view>
				<image class="summary__filter" src="/static/icons/order-filter.png" mode="aspectFit" @click="showFilter = true" />
			</view>
		</view>

		<view v-if="!loading && !orderCount" class="empty">
			<text class="empty__text">暂无订购订单</text>
		</view>

		<view v-if="copySheet" class="fmodal" @click="copySheet = ''">
			<view class="fmodal__box" @click.stop>
				<text class="fmodal__title">复制订单号</text>
				<text class="fmodal__desc">小程序未开通剪贴板权限，长按下面的订单号选中后再复制即可。</text>
				<text class="fmodal__code" selectable>{{ copySheet }}</text>
				<view class="fmodal__btn" @click="copySheet = ''">我知道了</view>
			</view>
		</view>

		<view v-if="showFilter" class="fmodal" @click="showFilter = false">
			<view class="fmodal__box" @click.stop>
				<text class="fmodal__title">筛选订单</text>
				<text class="fmodal__desc">订单列表同时展示黄金订购和首饰商品订单，状态均以后端返回为准。</text>
				<view class="fmodal__btn" @click="showFilter = false">确定</view>
			</view>
		</view>

		<view v-for="order in visible" :key="order.orderNo" class="ocard" @click="openDetail(order)">
			<view class="ocard__top">
				<text class="ocard__status">{{ statusTitle(order) }}</text>
				<text v-if="isRefunded(order)" class="ocard__created">下单时间 {{ createdText(order) }}</text>
				<text v-if="remainText(order)" class="ocard__remain">剩余时间 {{ remainText(order) }}</text>
			</view>
			<view class="ocard__no-row" hover-class="ocard__no-row--tap" hover-stay-time="120" @click.stop="copyNo(order.orderNo)">
				<text class="ocard__no">订单号 {{ order.orderNo }}</text>
				<view class="ocard__copy-hit">
					<image class="ocard__copy" src="/static/icons/order-copy.png" mode="aspectFit" />
				</view>
			</view>

			<view class="ocard__goods">
				<image class="ocard__img" :src="order.image" mode="aspectFill" />
				<view class="ocard__goods-info">
					<text class="ocard__title">{{ order.title }}</text>
					<text class="ocard__gram">{{ weightText(order) }}</text>
				</view>
			</view>

			<view class="ocard__rows">
				<view class="ocard__row">
					<text class="ocard__label">订单总额</text>
					<text class="ocard__value">¥{{ money(order.total) }}</text>
				</view>
				<view class="ocard__row">
					<text class="ocard__label">订购金价</text>
					<text class="ocard__value">¥{{ money(order.price) }}/g</text>
				</view>
				<view v-if="order.depositPaid && !isClosed(order)" class="ocard__row">
					<text class="ocard__label">已付定金</text>
					<text class="ocard__value">¥{{ money(order.deposit) }}</text>
				</view>
				<view v-if="isPendingDeposit(order)" class="ocard__row ocard__row--strong">
					<text class="ocard__labelStrong">待付定金</text>
					<text class="ocard__valueStrong">¥{{ money(order.deposit) }}</text>
				</view>
				<view v-if="isRefunded(order) && order.depositPaid" class="ocard__row">
					<text class="ocard__label">原付定金</text>
					<text class="ocard__value">¥{{ money(order.deposit) }}</text>
				</view>
				<view v-if="isRefunded(order)" class="ocard__row">
					<text class="ocard__label ocard__label--closed">订单已关闭</text>
					<text class="ocard__value ocard__value--closed">¥0.00</text>
				</view>
				<view v-if="order.depositPaid && !order.balancePaid && !isClosed(order)" class="ocard__row ocard__row--strong">
					<text class="ocard__labelStrong">待付尾款</text>
					<text class="ocard__valueStrong">¥{{ money(order.balance || order.tail) }}</text>
				</view>
			</view>

			<view v-if="refundText(order) && !isClosed(order)" class="ocard__refund">
				<image class="ocard__refund-icon" src="/static/icons/ic-clock.png" mode="aspectFit" />
				<text class="ocard__refund-text">{{ refundText(order) }}</text>
			</view>

			<view class="ocard__actions" :class="{ 'ocard__actions--single': actionCount(order) === 1 }">
				<view v-if="canRefund(order)" class="ocard__btn ocard__btn--refund" @click.stop="refund(order)">
					<text class="ocard__btn-label">退订</text>
					<!-- 盈亏统一绿色，括号与「退订」同色 -->
					<text v-if="profitText(order)" class="ocard__btn-paren">（<text class="ocard__btn-amount">{{ profitText(order) }}</text>）</text>
				</view>
				<view class="ocard__btn ocard__btn--detail" :class="{ 'ocard__btn--block': isRefunded(order) }" @click.stop="openDetail(order)">查看详情</view>
				<view v-if="needAddress(order)" class="ocard__btn ocard__btn--primary" @click.stop="pickAddress(order)">选择收货地址</view>
				<view v-if="payable(order)" class="ocard__btn ocard__btn--primary" @click.stop="pay(order)">
					{{ order.depositPaid ? '支付尾款' : '支付定金' }}
				</view>
			</view>
		</view>

		<refund-sheet :show="refundShow" :order-no="refundNo" @close="refundShow = false" @success="onRefunded" />

		<view v-if="loading" class="loading">加载中…</view>
		<view v-else-if="orderCount > pageSize && !hasMore" class="end">没有更多了</view>
		<app-toast />
	</view>
</template>

<script>
import gEmpty from '@/components/g-empty/index.vue'
import { getOrders } from '@/api/order.js'
import refundSheet from '@/components/refund-sheet/index.vue'
import { listGoldOrders } from '@/api/gold-order.js'
import { getCoin, getGoldPrice, getGoldTrend } from '@/api/coins.js'
import { ensurePayPwdSet } from '@/utils/pay-guard.js'
import { getStatusBarHeight } from '@/utils/nav-metrics.js'

// tab 直接对应后端 3.9 的取值
const TABS = [
	{ key: 'all', label: '全部' },
	{ key: 'unpaid', label: '待支付' },
	{ key: 'fulfilling', label: '履约中' },
	{ key: 'receiving', label: '待收货' },
	{ key: 'completed', label: '已完成' },
	{ key: 'closed', label: '已关闭' },
	{ key: 'default', label: '已违约' }
]

import AppToast from '@/components/app-toast/index.vue'
import { showSuccess } from '@/utils/success-toast.js'

export default {
	components: {
		AppToast, refundSheet,  gEmpty },
	data() {
		return {
			price: '861.42',
			change: 0,
			goldReady: false,
			active: 'all',
			orders: [],
			loading: false,
			refundShow: false,
			refundNo: '',
			page: 1,
			pageSize: 5,
			remote: false,
			total: 0,
			sortDesc: true,
			showFilter: false,
			copySheet: '',
			clock: Date.now(),
			// 与 components/nav-bar 一致：状态栏高度取真机像素，小程序里 --status-bar-height 不可用
			statusBarHeight: 0
		}
	},
	created() {
		this.statusBarHeight = getStatusBarHeight()
	},
	computed: {
		headStyle() {
			const status = this.statusBarHeight
			return `height:calc(88rpx + ${status}px);padding-top:${status}px;`
		},
		headHolderStyle() {
			return `height:calc(88rpx + ${this.statusBarHeight}px);`
		},
		// 颜色与金币页一致：涨红 #D74842、跌绿 #00A870、平盘深色 #34342A
		priceColor() {
			const change = this.goldReady ? Number(this.change) || 0 : 0
			if (change === 0) return '#34342A'
			return change < 0 ? '#00A870' : '#D74842'
		},
		// tab 只负责把 key 传给后端；每个 tab 展示哪些状态完全以后端返回为准
		tabs() {
			return TABS
		},
		orderCount() {
			return this.remote ? this.total : this.orders.length
		},
		filtered() {
			return this.orders
		},
		visible() {
			if (this.remote) {
				const list = this.orders.slice()
				list.sort((a, b) => {
					const av = Number(a.createdAt || 0)
					const bv = Number(b.createdAt || 0)
					return this.sortDesc ? bv - av : av - bv
				})
				return list
			}
			return this.orders.slice(0, this.page * this.pageSize)
		},
		hasMore() {
			if (this.remote) return this.orders.length < this.total
			return this.visible.length < this.orders.length
		}
	},
	onLoad(query) {
		// 从收银台「暂不支付」回来时带 tab=unpaid，直接落在待支付
		if (query && query.tab && TABS.some((t) => t.key === query.tab)) {
			this.active = query.tab
		}
		// 金币订单支付成功跳回列表时带 paid=1：在列表页提示「支付成功」
		if (query && query.paid === '1') {
			showSuccess('支付成功')
		}
		this.load()
	},
	onShow() {
		this.load()
		this.startClock()
		// 与金币页一致：2 秒轮询实时金价，退订盈亏跟着变
		this.startGoldPolling()
	},
	onHide() {
		this.stopClock()
		this.stopGoldPolling()
	},
	onUnload() {
		this.stopClock()
		this.stopGoldPolling()
	},
	onReachBottom() {
		if (!this.hasMore) return
		this.page += 1
		this.load(false)
	},
	methods: {
		// 倒计时用统一的 clock 驱动，避免「重新渲染就跳一下」
		startClock() {
			this.stopClock()
			this.clock = Date.now()
			this.clockTimer = setInterval(() => {
				this.clock = Date.now()
			}, 1000)
		},
		stopClock() {
			if (this.clockTimer) {
				clearInterval(this.clockTimer)
				this.clockTimer = null
			}
		},
		// 实时金价：2 秒轮询（与金币页一致），休市取「今日」走势最后一个点
		async pollGold() {
			if (this._goldPolling) return
			this._goldPolling = true
			try {
				const gold = await getGoldPrice()
				this._goldFail = 0
				this.applyGold(gold)
			} catch (e) {
				this._goldFail = (this._goldFail || 0) + 1
				console.warn('[orders] 金价轮询失败', this._goldFail, e && (e.message || e.errMsg || e))
				if (this._goldFail === 3) this.startGoldPolling(10000)
			} finally {
				this._goldPolling = false
			}
		},
		applyGold(gold) {
			if (!gold) return
			if (gold.isTrading === false) {
				// 休市：停轮询，金价取「今日」走势最后一个点；今日没有点则 0
				this.stopGoldPolling()
				this.loadClosedPrice()
				return
			}
			const price = Number(gold.price) || 0
			if (!this.goldReady || price !== Number(this.price)) this.price = price.toFixed(2)
			this.change = Number(gold.change) || 0
			this.goldReady = true
		},
		async loadClosedPrice() {
			if (this._closedLoading) return
			this._closedLoading = true
			try {
				const trend = await getGoldTrend('today')
				const points = (trend && trend.points) || []
				const last = points.length ? Number(points[points.length - 1].price) || 0 : 0
				this.price = last.toFixed(2)
				this.change = 0
				this.goldReady = true
			} catch (e) {
				console.warn('[orders] 休市金价读取失败', e && (e.message || e.errMsg || e))
				this.price = '0.00'
				this.change = 0
				this.goldReady = true
			} finally {
				this._closedLoading = false
			}
		},
		startGoldPolling(interval = 2000) {
			this.stopGoldPolling()
			this.pollGold()
			this._goldTimer = setInterval(() => this.pollGold(), interval)
		},
		stopGoldPolling() {
			if (this._goldTimer) {
				clearInterval(this._goldTimer)
				this._goldTimer = null
			}
		},
		async load(reset = true) {
			if (this.loading) return
			if (reset) {
				this.page = 1
				this.orders = []
			}
			this.loading = true
			try {
				const coin = await getCoin().catch(() => null)
				// 2 秒轮询启动后以轮询价为准，避免每次 onShow 被快照覆盖
				if (coin && coin.price && !this.goldReady) this.price = Number(coin.price).toFixed(2)
				const res = await listGoldOrders({ tab: this.active, page: this.page, limit: this.pageSize })
				this.remote = true
				this.total = res.count
				this.orders = reset ? res.list : this.orders.concat(res.list)
			} catch (e) {
				if (this.remote) {
					uni.showToast({ title: '订单加载失败，请稍后重试', icon: 'none' })
				} else {
					// 远端不可用时回落本地 mock
					const [orders, coin] = await Promise.all([getOrders(), getCoin()])
					this.orders = orders
					if (!this.goldReady) this.price = Number(coin.price).toFixed(2)
				}
			}
			this.loading = false
		},
		statusText(order) {
			if (order.status === 'pending_deposit') return '待支付定金'
			if (order.status === 'pending_pickup') return order.balancePaid ? '待收货' : '履约中'
			if (order.status === 'paid') return '已完成'
			if (order.status === 'breach') return '已违约'
			if (order.status === 'refunded') return '已退订'
			return '已关闭'
		},
		actionText(order) {
			if (order.status === 'pending_deposit') return '去支付'
			if (order.status === 'pending_pickup' && !order.balancePaid) return '补尾款'
			return ''
		},
		action(order) {
			const stage = order.status === 'pending_deposit' ? 'deposit' : 'balance'
			uni.navigateTo({ url: `/pages/trade/cashier/index?orderNo=${order.orderNo}&stage=${stage}` })
		},

		copyNo(no) {
			const code = String(no || '')
			if (!code) {
				uni.showToast({ title: '订单号为空', icon: 'none' })
				return
			}
			// 先给反馈：小程序端 setClipboardData 自身也会弹系统提示，避免用户以为没反应
			uni.showToast({ title: '内容已复制', icon: 'none' })
			uni.setClipboardData({
				data: code,
				fail: (err) => {
					// 常见原因：小程序未在「用户隐私保护指引」声明剪贴板，API 直接拒绝
					console.warn('[copyNo] setClipboardData fail:', err && err.errMsg)
					uni.hideToast()
					this.copySheet = code
				}
			})
		},
		statusTitle(order) {
			return (order && order.statusText) || this.statusText(order)
		},
		weightText(order) {
			const gram = Number((order && order.gram) || 0)
			return gram ? gram.toFixed(4) + 'g' : ''
		},
		remainText(order) {
			if (!order) return ''
			// 已退订/已取消/已完成/已违约 不再倒计时
			if (this.isRefunded(order)) return ''
			const atDeposit = order.status === 'pending_deposit' && !order.depositPaid
			if (!atDeposit && (!order.depositPaid || order.balancePaid)) return ''
			if (order.status === 'closed' || order.status === 'paid' || order.status === 'breach') return ''
			// 待付定金：创建后 30 分钟内需支付，否则自动取消（后端 crontab）
			// 待付尾款：用 tail_deadline
			const dl = atDeposit
				? Number(order.addTime || 0) + 30 * 60
				: Number((order.tailDeadline || order.tail_deadline) || 0)
			if (!dl) return ''
			const left = dl * 1000 - (this.clock || Date.now())
			if (left <= 0) return ''
			const d = Math.floor(left / 86400000)
			const h = Math.floor((left % 86400000) / 3600000)
			const m = Math.floor((left % 3600000) / 60000)
			const sec = Math.floor((left % 60000) / 1000)
			return (d ? d + '天' : '') + h + '时' + m + '分' + sec + '秒'
		},
		refundText(order) {
			if (!order || order.balancePaid || order.paid) return ''
			const until = Number((order && order.coolingUntil) || 0)
			if (!until) return ''
			const d = new Date(until * 1000)
			const p = (n) => String(n).padStart(2, '0')
			const t = p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())
			return '退订时间：' + t + '（' + ((this.clock || Date.now()) >= until * 1000 ? '已可退订' : '退订冷却中') + '）'
		},
		isPendingDeposit(order) {
			return !!order && order.status === 'pending_deposit' && !order.depositPaid && !this.isClosed(order)
		},
		isClosed(order) {
			const st = order && order.status
			return st === 'closed' || st === 'paid' || st === 'breach' || st === 'refunded'
		},
		isRefunded(order) {
			if (!order) return false
			return order.status === 'refunded' || order.statusText === '已退订'
		},
		createdText(order) {
			if (!order) return ''
			if (order.addTimeText) return order.addTimeText
			const raw = Number(order.createdAt || order.addTime || 0)
			if (!raw) return ''
			const d = new Date(raw < 1e12 ? raw * 1000 : raw)
			const p = (n) => String(n).padStart(2, '0')
			return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
		},

		canRefund(order) {
			if (!order || this.isClosed(order)) return false
			// 已付全款（30/40/50）不再显示退订；列表没有 can_cancel，用支付状态兜底
			if (order.balancePaid || order.paid) return false
			if (order.canceling) return false
			return !!order.coolingUntil && (order.status === 'pending_balance' || order.depositPaid)
		},
		// 当前 item 实际显示的按钮数量（退订 + 查看详情 + 选择收货地址 + 支付）
		actionCount(order) {
			return 1 + (this.canRefund(order) ? 1 : 0) + (this.needAddress(order) ? 1 : 0) + (this.payable(order) ? 1 : 0)
		},
		// 3.7：全款待发货（30）且还没有收件信息时需要补充收货地址
		needAddress(order) {
			return !!(order && order.statusCode === 30 && !(order.receiverName || order.receiverAddress))
		},
		// 退订盈亏 =（实时金价 − 订购金价）× 克重（接口文档 3.4：price_diff_amount）
		profitValue(order) {
			if (!order || !order.depositPaid) return null
			const p0 = Number(order.price) || 0
			const gram = Number(order.gram) || 0
			if (!p0 || !gram) return null
			const live = Number(this.price) || 0
			// 没有实时金价（接口未返回/失败）时退回后端的盈亏快照
			if (!this.goldReady || !live) return Number(order.priceDiff) || null
			return Number(((live - p0) * gram).toFixed(2))
		},
		profitText(order) {
			const v = this.profitValue(order)
			if (v === null || v === undefined || !v) return ''
			return (v > 0 ? '+' : '-') + '¥' + Math.abs(v).toFixed(2)
		},
		payable(order) {
			if (!order || this.isClosed(order)) return false
			return order.status === 'pending_deposit' || (order.depositPaid && !order.balancePaid)
		},
		async pay(order) {
			if (!order) return
			// 真实金币订单统一进支付密码页；本地 mock 订单仍走收银台的本地支付
			if (order.statusCode) {
				const ready = await ensurePayPwdSet()
				if (!ready) return
				const isTail = order.depositPaid && !order.balancePaid
				const scene = isTail ? 'gold-balance' : 'gold-deposit'
				const amount = isTail ? (order.balance || order.tail) : order.deposit
				return uni.navigateTo({
					url: `/pages/trade/pay-password/index?scene=${scene}&orderId=${encodeURIComponent(order.orderNo)}&amount=${Number(amount || 0).toFixed(2)}`
				})
			}
			const stage = order.balancePaid || order.depositPaid ? 'balance' : 'deposit'
			uni.navigateTo({ url: '/pages/trade/cashier/index?orderNo=' + order.orderNo + '&stage=' + stage })
		},
		refund(order) {
			this.refundNo = order.orderNo
			this.refundShow = true
		},
		onRefunded() {
			this.refundShow = false
			showSuccess('退订成功')
			this.load()
		},
		openDetail(order) {
			uni.navigateTo({ url: `/pages/trade/order_detail/index?orderNo=${order.orderNo}&from=orders` })
		},
		pickAddress(order) {
			uni.navigateTo({
				url: `/pages/trade/address/list/index?select=1&pick=gold&orderNo=${order.orderNo}`
			})
		},
		toggleSort() {
			this.sortDesc = !this.sortDesc
		},

		switchTab(key) {
			if (this.active === key) return
			this.active = key
			this.page = 1
			if (this.remote) this.load()
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		back() {
			// 需求：订购列表返回固定回「我的」
			uni.reLaunch({ url: '/pages/mine/index' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
	background: $gold-cream-50;
}

.head-holder {
	// 高度由 headHolderStyle 按真机状态栏像素注入，小程序里 --status-bar-height 不可用
}

.head {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	z-index: 30;
	display: flex;
	align-items: center;
	// 高度与顶部内边距由 headStyle 按真机状态栏像素注入
	padding-left: 24rpx;
	padding-right: 24rpx;
	background: #FFFBF2;
	border-bottom: 1rpx solid #F3ECDD;

	&__back {
		width: 44rpx;
		height: 44rpx;
	}

	&__title {
		flex: 1;
		font-size: 34rpx;
		font-weight: 700;
		color: #17130E;
		text-align: center;
	}

}

.subhead {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 92rpx;
	padding: 0 30rpx;
	background: #FFFAEE;

	&__title {
		font-size: 32rpx;
		font-weight: 700;
		color: #7A5913;
	}

	&__price {
		display: flex;
		align-items: baseline;
	}

	&__num {
		font-size: 32rpx;
		font-weight: 700;
		color: #0FA758;
	}

	&__unit {
		font-size: 24rpx;
		color: #0FA758;
	}
}

.tabs-wrap {
	position: relative;
	height: 130rpx;
	margin: 20rpx 26rpx 0;
	background: #FFFFFF;
	border-radius: 65rpx;
}

.tabs {
	display: flex;
	align-items: flex-start;
	height: 60rpx;
	padding-top: 12rpx;

	&__item {
		position: relative;
		z-index: 0;
		flex: 1 1 0;
		min-width: 0;
		height: 60rpx;
		line-height: 60rpx;
		font-size: 24rpx;
		color: #6B6357;
		text-align: center;

		&.is-active {
			font-weight: 700;
			color: #7A5913;

			&::before {
				content: '';
				position: absolute;
				left: 50%;
				top: 50%;
				width: 104rpx;
				height: 74rpx;
				margin-left: -52rpx;
				margin-top: -37rpx;
				border-radius: 50%;
				background: radial-gradient(closest-side, #FFF3D9 0%, #FFF3D9 62%, rgba(255, 243, 217, 0) 100%);
				z-index: -1;
			}

			&::after {
				content: '';
				position: absolute;
				left: 50%;
				bottom: -6rpx;
				width: 52rpx;
				height: 4rpx;
				margin-left: -26rpx;
				background: #E0A845;
				border-radius: 2rpx;
				z-index: 1;
			}
		}
	}
}

.summary__caret {
	width: 10rpx;
	height: 10rpx;
	margin-left: 8rpx;
	margin-top: -6rpx;
	border-right: 2rpx solid #C9B48C;
	border-bottom: 2rpx solid #C9B48C;
	transform: rotate(45deg);
	transform-origin: center;
}

.summary {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 24rpx 30rpx 12rpx;

	&__count {
		font-size: 26rpx;
		color: #8B8378;
	}

	&__tools {
		display: flex;
		align-items: center;
	}

	&__sort {
		display: flex;
		align-items: center;
		font-size: 26rpx;
		color: #8B8378;
	}

	&__caret {
		margin-left: 8rpx;
		font-size: 22rpx;
		color: #A9A29A;
	}

	&__filter {
		width: 34rpx;
		height: 34rpx;
		margin-left: 22rpx;
	}
}

.empty {
	padding: 180rpx 0;
	text-align: center;

	&__text {
		font-size: 28rpx;
		color: #8B8378;
	}
}

.fmodal {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 60;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(0, 0, 0, 0.45);

	&__box {
		width: 600rpx;
		padding: 44rpx 40rpx 0;
		background: #FFFFFF;
		border-radius: 20rpx;
		text-align: center;
	}

	&__title {
		display: block;
		font-size: 34rpx;
		font-weight: 700;
		color: #17130E;
	}

	&__desc {
		display: block;
		margin-top: 24rpx;
		font-size: 27rpx;
		line-height: 1.6;
		color: #6B6357;
	}

	&__code {
		display: block;
		margin: 20rpx 0 8rpx;
		padding: 20rpx 16rpx;
		background: $gold-cream-50;
		border-radius: 12rpx;
		font-size: 26rpx;
		color: #352E24;
		word-break: break-all;
		text-align: left;
	}

	&__btn {
		margin: 36rpx -40rpx 0;
		height: 96rpx;
		line-height: 96rpx;
		font-size: 32rpx;
		font-weight: 600;
		color: #A47722;
		border-top: 1rpx solid #F0EBE1;
	}
}

.card {
	margin: 16rpx 24rpx 0;
	padding: 24rpx 28rpx;
	background: #fff;
	border-radius: $gold-radius-lg;

	&__head {
		display: flex;
		justify-content: space-between;
		font-size: 22rpx;
		color: $gold-ink-300;
	}

	&__status {
		color: $gold-600;
	}

	&__body {
		display: flex;
		margin-top: 18rpx;
	}

	&__img {
		width: 140rpx;
		height: 140rpx;
		border-radius: $gold-radius;
		background: $gold-cream-200;
	}

	&__info {
		flex: 1;
		display: flex;
		flex-direction: column;
		margin-left: 20rpx;
	}

	&__title {
		font-size: 28rpx;
		font-weight: 600;
		color: $gold-ink-900;
	}

	&__spec {
		margin-top: 8rpx;
		font-size: 22rpx;
		color: $gold-ink-400;
	}

	&__amount {
		margin-top: auto;
		font-size: 30rpx;
		font-weight: 700;
		color: $gold-600;
	}

	&__foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 20rpx;
	}

	&__deposit {
		font-size: 22rpx;
		color: $gold-ink-400;
	}

	&__btn {
		padding: 12rpx 32rpx;
		background: $gold-gradient;
		border-radius: $gold-radius-pill;
		font-size: 24rpx;
		color: #fff;
	}
}

.loading,
.end {
	padding: 32rpx;
	font-size: 22rpx;
	color: $gold-ink-300;
	text-align: center;
}

.ocard {
	margin: 0 24rpx 24rpx;
	padding: 28rpx 28rpx 24rpx;
	background: #FFFFFF;
	border: 1rpx solid #F0ECE1;
	border-radius: 16rpx;
	box-shadow: 0 10rpx 26rpx rgba(150, 128, 88, 0.07);
}

.ocard__top {
	display: flex;
	align-items: center;
}

.ocard__status {
	font-size: 34rpx;
	font-weight: 700;
	color: #7A5913;
}

.ocard__remain {
	margin-left: 12rpx;
	font-size: 24rpx;
	color: #D9695E;
}

.ocard__created {
	margin-left: 12rpx;
	font-size: 24rpx;
	color: #D9695E;
}

.ocard__no-row {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	margin-top: 6rpx;
	padding: 6rpx 0;
	border-radius: 8rpx;

	&--tap {
		background: $gold-cream-50;
	}
}

.ocard__no {
	font-size: 24rpx;
	color: $gold-ink-300;
}

.ocard__copy-hit {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 48rpx;
	height: 48rpx;
	margin-left: 0;
	margin-right: -6rpx;
}

.ocard__copy {
	width: 32rpx;
	height: 32rpx;
	flex-shrink: 0;
}

.ocard__goods {
	display: flex;
	margin-top: 22rpx;
}

.ocard__img {
	width: 160rpx;
	height: 160rpx;
	flex-shrink: 0;
	border-radius: 12rpx;
	background: $gold-cream-50;
}

.ocard__goods-info {
	display: flex;
	flex-direction: column;
	justify-content: center;
	margin-left: 20rpx;
}

.ocard__title {
	font-size: 32rpx;
	font-weight: 700;
	color: $gold-ink-800;
}

.ocard__gram {
	margin-top: 12rpx;
	font-size: 28rpx;
	color: #B0A99C;
}

.ocard__rows {
	margin-top: 20rpx;
	padding-top: 20rpx;
	border-top: 1rpx solid $gold-line;
}

.ocard__row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 10rpx 0;
}

.ocard__label {
	font-size: 26rpx;
	color: $gold-ink-400;
}

.ocard__value {
	font-size: 28rpx;
	color: $gold-ink-800;
}

.ocard__row--strong {
	padding-top: 6rpx;
}

.ocard__labelStrong {
	font-size: 28rpx;
	font-weight: 700;
	color: $gold-500;
}

.ocard__valueStrong {
	font-size: 36rpx;
	font-weight: 700;
	color: $gold-500;
}

.ocard__label--closed {
	color: #C0852A;
	font-weight: 600;
}

.ocard__value--closed {
	color: #C0852A;
	font-weight: 700;
}

.ocard__refund {
	display: flex;
	align-items: center;
	margin-top: 16rpx;
	padding: 16rpx 20rpx 18rpx;
	border-radius: 10rpx 10rpx 0 0;
	background: #FFF7EC;
	border-bottom: 1rpx solid #F1E7D2;
}

.ocard__refund-icon {
	width: 26rpx;
	height: 26rpx;
	margin-right: 10rpx;
	opacity: 0.85;
}

.ocard__refund-text {
	font-size: 24rpx;
	color: #907124;
}

.ocard__actions {
	display: flex;
	justify-content: flex-end;
	margin-top: 28rpx;
	padding-top: 24rpx;
	border-top: 1rpx solid $gold-line;
}

/* 只有一个按钮时拉长到整行，与已退订 item 的查看详情等长 */
.ocard__actions--single .ocard__btn {
	flex: 1;
	justify-content: center;
	height: 88rpx;
	margin-left: 0;
	font-size: 30rpx;
	border-radius: 12rpx;
}

.ocard__btn.ocard__btn--block {
	flex: 1;
	justify-content: center;
	height: 88rpx;
	margin-left: 0;
	font-size: 30rpx;
	border-radius: 12rpx;
	background: #FFFDF6;
	border-color: #E9D9B2;
}

.ocard__btn {
	display: flex;
	align-items: center;
	height: 70rpx;
	margin-left: 16rpx;
	padding: 0 24rpx;
	font-size: 27rpx;
	font-weight: 600;
	color: #352E24;
	background: #FFF9EF;
	border: 1rpx solid #EFE9D2;
	border-radius: 14rpx;
}

/* 查看详情：配色与已退订 item 的整宽按钮一致 */
.ocard__btn.ocard__btn--detail {
	background: #FFFDF6;
	border-color: #E9D9B2;
}

.ocard__btn--refund {
	color: #A47722;
	background: #FFFFFF;
	border: 1rpx solid #EFE8D7;
}

.ocard__btn-label {
	font-weight: 600;
}

// 括号跟随「退订」文字颜色，括号里的盈亏统一绿色
.ocard__btn-paren {
	color: inherit;
}

.ocard__btn-amount {
	color: #00A870;
}

.ocard__btn--primary {
	color: #2A1A08;
	font-weight: 700;
	border: 1rpx solid #D9A23F;
	background: #DFAB46;
}
</style>
