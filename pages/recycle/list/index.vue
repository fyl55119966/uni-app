<template>
	
	<view class="page-root">
		<nav-bar title="我的订单" bg="#FFFAF0" back-icon="/static/icons/ic-back-dark.png" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		
		<view class="sticky" :style="{ top: stickyTop + 'px' }">
			<view class="head">
				<text class="head__title">我的回收</text>
			<view class="head__price">
				<view class="head__caret" :style="{ borderTopColor: liveColor, borderLeftColor: liveColor }" />
				<text class="head__num" :style="{ color: liveColor }">¥{{ price }}</text>
				<text class="head__unit" :style="{ color: liveColor }">/g</text>
			</view>
			</view>

			<view class="tabs">
				<view v-for="tab in tabs" :key="tab.key" class="tabs__item" :class="{ 'is-active': active === tab.key }"
					@click="switchTab(tab.key)">{{ tab.label }}</view>
			</view>
		</view>

		<view class="list">
			<view v-for="item in list" :key="item.orderId" class="card">
				<view class="card__head">
					<text class="card__no">{{ item.orderId }}</text>
					<text class="card__status" :class="{ 'is-muted': item.status === 70 || item.status === 80, 'is-danger': item.status === 85 || item.status === 99 }">{{ item.statusText || statusText(item.status) }}</text>
				</view>

				<view class="card__main">
					<image class="card__img" :src="item.productImage" mode="aspectFill" />
					<view class="card__body">
						<text class="card__title">商品回收</text>
						<text class="card__spec">{{ weightText(item.declareWeight) }}g × {{ item.num }}</text>
						<view class="card__row">
							<text class="card__label">回收金价</text>
							<text class="card__value">¥{{ money(item.recyclePrice) }}/g</text>
						</view>
						<view v-if="showSecond(item)" class="card__row">
							<text class="card__label">{{ secondLabel(item) }}</text>
							<text class="card__value">¥{{ money(secondValue(item)) }}</text>
						</view>
					</view>
				</view>

				<view v-if="showStrip(item)" class="strip">
					<template v-if="item.status === 10 && item.payTime">
						<view class="strip__row">
							<image class="strip__icon" src="/static/icons/ic-clock.png" />
							<text class="strip__text">剩余时间：{{ remainText(item) }}</text>
						</view>
						<view class="strip__row">
							<image class="strip__icon" src="/static/icons/ic-clock.png" />
							<text class="strip__text">退订时间：{{ coolingText(item) }}</text>
						</view>
					</template>
					<template v-else>
						<view class="strip__row">
							<image class="strip__icon" src="/static/icons/ic-clock.png" />
							<text class="strip__text">剩余缴费时间：{{ unpaidText(item) }}</text>
						</view>
					</template>
				</view>

				<view class="card__actions">
					<template v-if="item.status === 10">
						<view v-if="!item.payTime" class="card__btn card__btn--primary" @click.stop="payDeposit(item)">缴纳保证金</view>
						<template v-else>
							<view v-if="item.canCancel === 1" class="card__btn card__btn--refund" @click.stop="refund(item)">退订</view>
							<view v-else class="card__btn card__btn--refund is-disabled">{{ refundHint(item) }}</view>
							<view class="card__btn card__btn--primary" @click.stop="openDeliver(item)">交货</view>
						</template>
					</template>
					<view class="card__btn" @click.stop="detail(item)">详情</view>
				</view>

				<text v-if="item.status === 85" class="card__error">{{ item.finalAmountText || '违约扣款：按实测差额扣除保证金' }}</text>
			</view>
		</view>

		<view v-if="loading" class="empty">
			<text class="empty__text">加载中…</text>
		</view>

		<view v-else-if="!list.length" class="empty">
			<text class="empty__text">暂无回收订单</text>
		</view>

		
		
	</view>
		</scroll-view>
		<recycle-refund-sheet :show="refundShow" :order-no="refundNo" :image="refundItem ? refundItem.productImage : ''" :num="refundItem ? refundItem.num : 1" :price="price" @close="refundShow = false" @success="onRefunded" />
		<app-toast />
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import recycleRefundSheet from '@/components/recycle-refund-sheet/index.vue'
import { listRecycles, RECYCLE_TABS } from '@/api/recycle.js'
import { getCoin } from '@/api/coins.js'
import { getMine } from '@/api/mine.js'
import { createGoldPriceState, createGoldPriceController } from '@/utils/gold-price.js'

import AppToast from '@/components/app-toast/index.vue'
import { showSuccess } from '@/utils/success-toast.js'

export default {
	components: {
		AppToast, navBar, recycleRefundSheet },
	data() {
		return {
			active: 'all',
			list: [],
			refundShow: false,
			refundNo: '',
			refundItem: null,
			goldState: createGoldPriceState(),
			tickTimer: null,
			nowTick: Date.now(),
			tabs: RECYCLE_TABS,
			page: 1,
			limit: 10,
			count: 0,
			loading: false,
			hasMore: true,
			stickyTop: 44
		}
	},
	computed: {
		price() {
			return this.goldState.priceText
		},
		liveColor() {
			return this.goldState.priceColor || '#34342A'
		}
	},
	onLoad(options = {}) {
		if (options.from === 'pay') showSuccess('保证金缴纳成功')
		// 导航栏已移出 scroll-view，吸顶标题相对滚动区顶部贴 0
		this.stickyTop = 0
	},
	onShow() {
		this.initGoldPrice().start()
		this.load(true)
		this.startTick()
	},
	onHide() {
		if (this._goldPrice) this._goldPrice.stop()
		this.stopTick()
	},
	onUnload() {
		if (this._goldPrice) this._goldPrice.destroy()
		this.stopTick()
	},
	onReachBottom() {
		this.load(false)
	},
	methods: {
		initGoldPrice() {
			if (this._goldPrice) return this._goldPrice
			this._goldPrice = createGoldPriceController(this, { state: this.goldState })
			return this._goldPrice
		},
		startTick() {
			this.stopTick()
			this.nowTick = Date.now()
			this.tickTimer = setInterval(() => {
				this.nowTick = Date.now()
			}, 1000)
		},
		stopTick() {
			if (this.tickTimer) {
				clearInterval(this.tickTimer)
				this.tickTimer = null
			}
		},
		async load(reset = true) {
			if (this.loading) return
			if (!reset && !this.hasMore) return
			if (reset) {
				this.page = 1
				this.list = []
			}
			this.loading = true
			try {
				const coin = await getCoin().catch(() => null)
				if (coin && coin.price) this.initGoldPrice().setFallbackPrice(coin.price)
				const res = await listRecycles({ tab: this.active, page: this.page, limit: this.limit })
				const rows = res.list || []
				this.list = reset ? rows : this.list.concat(rows)
				this.count = res.count || this.list.length
				this.hasMore = rows.length >= this.limit
			} catch (error) {
				uni.showToast({ title: (error && error.message) || '回收单加载失败', icon: 'none' })
			} finally {
				this.loading = false
			}
		},
		switchTab(key) {
			if (this.active === key) return
			this.active = key
			this.load(true)
		},
		statusText(status) {
			return {
				10: '待交货',
				20: '待验收',
				30: '交货完成',
				70: '已退订',
				80: '已关闭',
				85: '已违约',
				99: '异常'
			}[status] || '处理中'
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		weightText(value) {
			return Number(value || 0).toFixed(4)
		},
		showSecond(item) {
			// 已关闭且未缴过保证金：不显示“原付定金”，避免误解为已扣款
			if (item.status === 80 && !item.payTime) return false
			return true
		},
		secondLabel(item) {
			return {
				10: item.payTime ? '已交定金' : '待缴保证金',
				20: '已交定金',
				30: '实收金额',
				70: '原付定金',
				80: '原付定金',
				85: '已扣保证金',
				99: '退款金额'
			}[item.status] || '已交定金'
		},
		secondValue(item) {
			if (item.status === 30) return item.settleAmount || item.settleTotal
			if (item.status === 99) return item.refundAmount
			return item.depositAmount
		},
		showStrip(item) {
			return item.status === 10
		},
		secondsLeft(ts) {
			if (!ts) return 0
			return Math.max(0, ts - Math.floor(this.nowTick / 1000))
		},
		durationText(sec) {
			if (sec <= 0) return '00分00秒'
			const days = Math.floor(sec / 86400)
			const hours = Math.floor((sec % 86400) / 3600)
			const mins = Math.floor((sec % 3600) / 60)
			const secs = sec % 60
			if (days > 0) return `${days}天${this.pad(hours)}时${this.pad(mins)}分${this.pad(secs)}秒`
			if (hours > 0) return `${hours}时${this.pad(mins)}分${this.pad(secs)}秒`
			return `${mins}分${this.pad(secs)}秒`
		},
		pad(n) {
			return n < 10 ? '0' + n : '' + n
		},
		remainText(item) {
			const sec = this.secondsLeft(item.deliverDeadline)
			if (!item.deliverDeadline) return '--'
			return sec > 0 ? this.durationText(sec) : '已到期'
		},
		coolingText(item) {
			const ts = item.coolingUntil
			if (!ts) return '已可退订'
			const d = new Date(ts * 1000)
			const stamp = `${this.pad(d.getMonth() + 1)}/${this.pad(d.getDate())} ${this.pad(d.getHours())}:${this.pad(d.getMinutes())}:${this.pad(d.getSeconds())}`
			const sec = this.secondsLeft(ts)
			return sec > 0 ? `${stamp}（${this.durationText(sec)}后可退订）` : stamp
		},
		unpaidText(item) {
			const deadline = (item.addTime || 0) + 30 * 60
			const sec = this.secondsLeft(deadline)
			return sec > 0 ? this.durationText(sec) : '已超时'
		},
		refundHint(item) {
			const sec = this.secondsLeft(item.coolingUntil)
			if (sec > 0) return `${this.durationText(sec)}后可退订`
			return '暂不可退订'
		},
		payDeposit(item) {
			const url = `/pages/trade/pay-password/index?orderId=${encodeURIComponent(item.orderId)}&amount=${this.money(item.depositAmount)}`
			getMine()
				.then((mine) => {
					const balance = mine && mine.nowMoney ? Number(mine.nowMoney).toFixed(2) : ''
					uni.navigateTo({ url: url + (balance ? `&balance=${balance}` : '') })
				})
				.catch(() => {
					uni.navigateTo({ url })
				})
		},
		openDeliver(item) {
			if (item.status !== 10) {
				uni.showToast({ title: '该订单已寄出，无需再填写物流', icon: 'none' })
				return
			}
			if (!item.payTime) {
				uni.showToast({ title: '请先缴纳保证金', icon: 'none' })
				return
			}
			uni.navigateTo({ url: '/pages/recycle/logistics/index?orderNo=' + item.orderId })
		},
		refund(item) {
			if (!item || !item.orderId) return
			this.refundNo = item.orderId
			this.refundItem = item
			this.refundShow = true
		},
		onRefunded() {
			this.refundShow = false
			showSuccess('订单已退订')
			this.load(true)
		},
		detail(item) {
			// from=list：详情页返回时走 navigateBack，保留当前 tab 与滚动位置
			uni.navigateTo({ url: '/pages/recycle/detail/index?orderNo=' + item.orderId + '&from=list' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.sticky {
	position: sticky;
	z-index: 20;
}

.head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 92rpx;
	padding: 0 30rpx;
	background: #FFF8DF;

	&__title {
		font-size: 32rpx;
		font-weight: 700;
		color: #9C782C;
	}

	&__price {
		display: flex;
		align-items: center;
	}

	&__caret {
		width: 9rpx;
		height: 9rpx;
		margin-right: 8rpx;
		margin-top: 4rpx;
		border-top: 3rpx solid #CF1645;
		border-left: 3rpx solid #CF1645;
		transform: rotate(45deg);
	}

	&__num {
		font-size: 28rpx;
		font-weight: 700;
		color: #CF1645;
	}

	&__unit {
		font-size: 24rpx;
		font-weight: 700;
		color: #CF1645;
	}
}

.tabs {
	display: flex;
	background: #fff;

	&__item {
		position: relative;
		flex: 1;
		height: 78rpx;
		line-height: 78rpx;
		text-align: center;
		font-size: 26rpx;
		color: #666666;

		&.is-active {
			color: #B8862B;
			font-weight: 600;

			&::after {
				content: '';
				position: absolute;
				left: 50%;
				bottom: 0;
				width: 50rpx;
				height: 6rpx;
				margin-left: -25rpx;
				border-radius: 2rpx;
				background: #B8862B;
			}
		}
	}
}

.list {
	padding: 20rpx 24rpx 0;
}

.card {
	margin-bottom: 20rpx;
	padding: 28rpx 28rpx 24rpx;
	background: #fff;
	border-radius: 24rpx;

	&__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	&__no {
		font-size: 26rpx;
		color: #9A9384;
	}

	&__status {
		padding: 4rpx 16rpx;
		border-radius: 8rpx;
		font-size: 24rpx;
		color: #C08A3E;
		background: #FBF4E6;

		&.is-muted {
			color: #9A9A9A;
			background: #F5F4F1;
		}

		&.is-danger {
			color: #C0392B;
			background: #FBEDE9;
		}
	}

	&__main {
		display: flex;
		margin-top: 20rpx;
	}

	&__img {
		width: 128rpx;
		height: 128rpx;
		border-radius: 12rpx;
		background: $gold-cream-200;
	}

	&__body {
		flex: 1;
		display: flex;
		flex-direction: column;
		margin-left: 20rpx;
	}

	&__title {
		font-size: 30rpx;
		font-weight: 600;
		color: #2B2723;
	}

	&__spec {
		margin-top: 6rpx;
		font-size: 26rpx;
		color: #8A8578;
	}

	&__row {
		display: flex;
		align-items: center;
		margin-top: 8rpx;
		font-size: 26rpx;
	}

	&__label {
		color: #8A8578;
	}

	&__value {
		margin-left: 12rpx;
		font-weight: 600;
		color: #B8862B;
	}

	&__actions {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		margin-top: 24rpx;
	}

	&__error {
		margin-top: 14rpx;
		font-size: 22rpx;
		color: $gold-danger;
	}
}

.strip {
	margin-top: 20rpx;
	padding: 16rpx 20rpx;
	border-radius: 12rpx;
	background: #FDF6E5;

	&__row {
		display: flex;
		align-items: center;

		& + & {
			margin-top: 8rpx;
		}
	}

	&__icon {
		width: 24rpx;
		height: 24rpx;
		margin-right: 8rpx;
	}

	&__text {
		font-size: 24rpx;
		color: #8A6A2A;
	}
}

.card__btn {
	flex: 0 0 auto;
	display: flex;
	align-items: center;
	justify-content: center;
	height: 72rpx;
	margin-left: 12rpx;
	padding: 0 26rpx;
	font-size: 26rpx;
	font-weight: 600;
	white-space: nowrap;
	color: #A58C49;
	background: #FFFDF6;
	border: 1rpx solid #EFE9D2;
	border-radius: 10rpx;

	&:first-child {
		margin-left: 0;
	}
}

.card__btn--primary {
	color: #FFFFFF;
	background: linear-gradient(135deg, #E8C06A, #D8A840);
	border-color: transparent;
}

.card__btn--refund {
	color: #A47722;
	background: #FFFFFF;
	border: 1rpx solid #EFE8D7;

	&.is-disabled {
		flex: 1;
		margin-left: 0;
		margin-right: 12rpx;
		color: #B9B3A6;
		background: #F3F0EA;
		border-color: transparent;
	}
}

.empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding-top: 30rpx;

	&__text {
		font-size: 26rpx;
		color: $gold-ink-300;
	}
}


.page-root {
	display: flex;
	flex-direction: column;
	height: 100vh;
	overflow: hidden;
}

.page-scroll {
	flex: 1;
	width: 100%;
	height: 0;
}
</style>
