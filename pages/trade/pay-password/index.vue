<template>
	<view class="page">
		<view class="pp__head">
			<view class="pp__close" @click="close">×</view>
			<text class="pp__title">请输入支付密码</text>
		</view>

		<text class="pp__label">{{ label }}</text>
		<view class="pp__amount"><text class="pp__sign">¥</text>{{ amountText }}</view>

		<view class="pp__pay">
			<text class="pp__pay-text">余额支付（可用余额 ¥{{ balanceText }}）</text>
			<view class="pp__check">
				<view class="pp__tick" />
			</view>
		</view>

		<view class="pp__boxes">
			<view v-for="n in boxes" :key="n" class="pp__box">
				<view v-if="pwd.length >= n" class="pp__dot" />
			</view>
		</view>

		<view class="pp__forgot" @click="goForgot">忘记密码？</view>

		<view class="keypad">
			<view v-for="(k, i) in keys" :key="i" class="keypad__key" :class="{ 'is-blank': !k }" @click="pressKey(i)">
				<text v-if="i === 11" class="keypad__del">×</text>
				<text v-else>{{ k }}</text>
			</view>
		</view>
		<app-toast />
	</view>
</template>

<script>
import { payRecycleOrder } from '@/api/recycle.js'
import { payGoldOrder, payGoldBalance } from '@/api/gold-order.js'
import { fetchBalance } from '@/utils/balance.js'

import AppToast from '@/components/app-toast/index.vue'
import { showSuccess } from '@/utils/success-toast.js'

export default {
	components: { AppToast },
	data() {
		return {
			orderId: '',
			scene: 'recycle-deposit',
			from: '',
			amount: 0,
			balance: 0,
			pwd: '',
			boxes: [1, 2, 3, 4, 5, 6],
			keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''],
			paying: false
		}
	},
	computed: {
		label() {
			if (this.scene === 'gold-deposit') return '支付订购定金'
			if (this.scene === 'gold-balance') return '支付尾款'
			return '支付回收定金'
		},
		isGoldScene() {
			return this.scene === 'gold-deposit' || this.scene === 'gold-balance'
		},
		amountText() {
			return Number(this.amount || 0).toFixed(2)
		},
		balanceText() {
			return Number(this.balance || 0).toFixed(2)
		}
	},
	onBackPress() {
		// 金币订单：返回手势/返回键也统一进「我的订购」列表（H5/App 生效）
		if (this.isGoldScene) {
			if (this.from === 'detail') this.backToDetail()
			else this.backToOrders()
			return true
		}
		return false
	},
	onLoad(options) {
		this.orderId = options.orderId || options.order_id || ''
		this.scene = options.scene || 'recycle-deposit'
		this.from = options.from || ''
		this.amount = Number(options.amount || 0)
		this.balance = Number(options.balance || 0)
		if (!this.balance) this.loadBalance()
	},
	methods: {
		async loadBalance() {
			this.balance = await fetchBalance()
		},
		close() {
			// 金币订单：取消支付直接回「我的订购」列表（需求：任何出口都进列表）
			if (this.isGoldScene) {
				if (this.from === 'detail') {
					this.backToDetail()
					return
				}
				this.backToOrders()
				return
			}
			if (!this.orderId) {
				uni.navigateBack()
				return
			}
			if (this.scene === 'recycle-deposit') {
				uni.redirectTo({ url: '/pages/recycle/detail/index?orderNo=' + encodeURIComponent(this.orderId) })
				return
			}
			this.backToDetail()
		},
		backToOrders(paid) {
			// 只保留一份列表：直接以列表为根页，列表的返回固定回「我的」
			const listUrl = '/pages/trade/orders/index?tab=all' + (paid ? '&paid=1' : '')
			uni.reLaunch({ url: listUrl })
		},
		backToDetail() {
			// 从详情页进来：返回原详情（onShow 会重新拉数据）；从列表进来：跳到新详情
			if (this.from === 'detail' && getCurrentPages().length > 1) {
				uni.navigateBack()
				return
			}
			const url = '/pages/trade/order_detail/index?orderNo=' + encodeURIComponent(this.orderId)
			uni.redirectTo({ url, fail: () => uni.navigateTo({ url }) })
		},
		goForgot() {
			uni.navigateTo({ url: '/pages/recycle/security/pay/index' })
		},
		pressKey(index) {
			if (this.paying) return
			if (index === 11) {
				this.pwd = this.pwd.slice(0, -1)
				return
			}
			const key = this.keys[index]
			if (!key || this.pwd.length >= 6) return
			this.pwd += key
			if (this.pwd.length === 6) this.submit()
		},
		async submit() {
			this.paying = true
			try {
				if (this.scene === 'gold-deposit') {
					const res = await payGoldOrder({ order_id: this.orderId, password: this.pwd })
					if (this.from === 'detail') {
						showSuccess('支付成功')
						this.backToDetail()
						return
					}
					if (this.from === 'orders') {
						this.backToOrders(true)
						return
					}
					const orderNo = (res && (res.order_id || res.orderNo)) || this.orderId
					uni.reLaunch({
						url: '/pages/trade/order-success/index?orderNo=' + encodeURIComponent(orderNo)
					})
					return
				}
				if (this.scene === 'gold-balance') {
					await payGoldBalance(this.orderId, this.pwd)
					if (this.from === 'detail') {
						showSuccess('支付成功')
						this.backToDetail()
						return
					}
					this.backToOrders(true)
					return
				}
				await payRecycleOrder({ orderId: this.orderId, password: this.pwd })
				// 成功提示交给回收列表页展示（跳转不再打断提示）
				uni.reLaunch({ url: '/pages/recycle/list/index?from=pay' })
			} catch (error) {
				this.pwd = ''
				this.paying = false
				uni.showToast({ title: (error && error.message) || '支付失败，请重试', icon: 'none' })
			}
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	background: #FFFFFF;
	display: flex;
	flex-direction: column;
	padding-top: var(--status-bar-height, 0);
	box-sizing: border-box;
}

.pp__head {
	position: relative;
	height: 96rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	margin-top: 16rpx;
}

.pp__close {
	position: absolute;
	left: 34rpx;
	top: 50%;
	transform: translateY(-50%);
	z-index: 9;
	width: 56rpx;
	height: 56rpx;
	line-height: 52rpx;
	text-align: center;
	font-size: 44rpx;
	color: #9A958B;
	font-weight: 300;
}

.pp__close--fixed {
	position: fixed;
	left: 34rpx;
	top: 50%;
	transform: none;
	z-index: 999;
}

.pp__title {
	font-size: 36rpx;
	font-weight: 700;
	color: #2B2723;
}

.pp__label {
	display: block;
	margin-top: 26rpx;
	text-align: center;
	font-size: 28rpx;
	color: #A6A199;
}

.pp__amount {
	margin-top: 10rpx;
	text-align: center;
	font-size: 68rpx;
	font-weight: 700;
	color: #2B2723;
	line-height: 1.2;
}

.pp__sign {
	font-size: 40rpx;
	margin-right: 4rpx;
}

.pp__pay {
	margin: 30rpx 34rpx 0;
	height: 104rpx;
	padding: 0 26rpx;
	background: #F7F3E8;
	border-radius: 10rpx;
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.pp__pay-text {
	font-size: 28rpx;
	color: #6E6A61;
}

.pp__check {
	width: 40rpx;
	height: 40rpx;
	border: 2rpx solid #D9B979;
	border-radius: 8rpx;
	background: #FFFFFF;
	display: flex;
	align-items: center;
	justify-content: center;
}

.pp__tick {
	width: 22rpx;
	height: 12rpx;
	border-left: 4rpx solid #C99A3D;
	border-bottom: 4rpx solid #C99A3D;
	transform: rotate(-45deg) translate(1rpx, -2rpx);
}

.pp__boxes {
	margin: 34rpx 34rpx 0;
	display: flex;
	justify-content: space-between;
}

.pp__box {
	width: 100rpx;
	height: 100rpx;
	border: 2rpx solid #E5E1D8;
	border-radius: 8rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	box-sizing: border-box;
}

.pp__dot {
	width: 18rpx;
	height: 18rpx;
	border-radius: 50%;
	background: #2B2723;
}

.pp__forgot {
	margin: 26rpx 34rpx 0;
	text-align: right;
	font-size: 26rpx;
	color: #C99A3D;
}

.keypad {
	margin-top: auto;
	display: flex;
	flex-wrap: wrap;
	border-top: 1rpx solid #EEEAE2;
	padding-bottom: env(safe-area-inset-bottom);
	background: #FFFFFF;
}

.keypad__key {
	width: 33.3333%;
	height: 118rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 44rpx;
	color: #2B2723;
	box-sizing: border-box;
	border-right: 1rpx solid #F0EDE6;
	border-bottom: 1rpx solid #F0EDE6;
}

.keypad__key:nth-child(3n) {
	border-right: none;
}

.keypad__key.is-blank {
	background: #F5F4F0;
}

.keypad__del {
	font-size: 40rpx;
	color: #2B2723;
}
</style>
