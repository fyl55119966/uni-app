<template>
	<view>
		<view v-if="show" class="rmask" @click="close" @touchmove.stop.prevent />
		<view v-if="show" class="rsheet" @touchmove.stop.prevent>
			<view class="rprice" :style="{ color: livePriceColor }">
				<view v-if="liveArrow" class="rprice__arrow" :class="liveArrow > 0 ? 'is-up' : 'is-down'" />
				<text class="rprice__num">¥{{ livePriceText }}</text>
				<text class="rprice__unit">/g</text>
			</view>

			<text class="rsheet__title">{{ preview && preview.unpaid ? '取消订单' : '确认退订信息' }}</text>

			<view v-if="preview" class="rsheet__body">
				<view v-if="preview.unpaid" class="rnote">未付定金，可直接取消订单</view>
				<view v-else class="rnote">
					<image class="rnote__icon" src="/static/icons/ic-clock.png" mode="aspectFit" />
					<text class="rnote__text">退订金额由后端按当前锁价和订单状态计算。</text>
				</view>

				<view class="rprod">
					<image class="rprod__img" :src="image || '/static/images/gold/coin-1g.png'" mode="aspectFill" />
					<view class="rprod__main">
						<view class="rprod__head">
							<text class="rprod__tag">订购</text>
							<text class="rprod__name">{{ title || '投资金条' }}</text>
						</view>
						<text class="rprod__weight">克重: {{ weightText }}g</text>
					</view>
					<text class="rprod__num">×{{ num || 1 }}</text>
				</view>

				<view class="rdivider" />

				<view class="rrow rrow--account">
					<text class="rrow__label">退回账户：</text>
					<text class="rrow__value">账户余额</text>
				</view>

				<view class="rdivider" />

				<view class="rrefund">
					<text class="rrefund__label">退款金额：</text>
					<text class="rrefund__value">¥{{ money(preview.refundAmount) }}</text>
				</view>
				<text v-if="!preview.unpaid" class="rformula">(¥{{ money(preview.currentPrice) }} - ¥{{ money(preview.orderPrice) }}) × {{ weightText }}g</text>

				<view class="rrows">
					<view v-if="preview.deposit > 0" class="rrow">
						<text class="rrow__label">已付定金</text>
						<text class="rrow__value">¥{{ money(preview.deposit) }}</text>
					</view>
					<view class="rrow">
						<text class="rrow__label">整单克重</text>
						<text class="rrow__value">{{ weightText }}g</text>
					</view>
					<view class="rrow">
						<text class="rrow__label">整单盈亏</text>
						<text class="rrow__value" :class="preview.priceDiff >= 0 ? 'is-profit' : 'is-loss'">
							{{ preview.priceDiff >= 0 ? '+' : '-' }}¥{{ money(Math.abs(preview.priceDiff)) }}
						</text>
					</view>
					<view v-if="preview.laborDeposit > 0" class="rrow">
						<text class="rrow__label">不退工费定金</text>
						<text class="rrow__value is-red">-¥{{ money(preview.laborDeposit) }}</text>
					</view>
					<view class="rrow">
						<text class="rrow__label">实际退款</text>
						<text class="rrow__value is-green">¥{{ money(preview.refundAmount) }}</text>
					</view>
				</view>

				<view v-if="!preview.unpaid" class="rrule" @click="agree = !agree">
					<view class="rrule__box" :class="agree ? 'is-on' : ''">
						<text v-if="agree" class="rrule__tick">✓</text>
					</view>
					<text class="rrule__text">我已知晓并同意</text>
					<text class="rrule__link" @click.stop="openRules">《退订规则》</text>
				</view>
			</view>

			<view class="rsheet__foot">
				<view class="rbtn rbtn--primary" :class="submitDisabled ? 'is-disabled' : ''" @click="submit">
					{{ submitting ? '提交中…' : preview && preview.unpaid ? '确认取消' : '提交申请' }}
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import { previewGoldCancel, cancelGoldOrder } from '@/api/gold-order.js'
import { isMarketAllowed } from '@/utils/market.js'

export default {
	name: 'refund-sheet',
	props: {
		show: { type: Boolean, default: false },
		orderNo: { type: String, default: '' },
		image: { type: String, default: '' },
		title: { type: String, default: '' },
		num: { type: [Number, String], default: 1 },
		gram: { type: [Number, String], default: 0 },
		goldState: { type: Object, default: null }
	},
	data() {
		return {
			preview: null,
			agree: false,
			submitting: false,
			coolingLeft: 0,
			marketClosed: false,
			coolingTimer: null,
			refreshTimer: null,
			previewReqId: 0,
			loadingMask: false
		}
	},
	computed: {
		livePrice() {
			return Number((this.goldState && this.goldState.displayPrice) || 0)
		},
		livePriceText() {
			const s = this.goldState || {}
			if (s.priceText && s.priceText !== '0.00') return s.priceText
			if (this.livePrice > 0) return this.livePrice.toFixed(2)
			if (this.preview && Number(this.preview.currentPrice) > 0) return Number(this.preview.currentPrice).toFixed(2)
			return '0.00'
		},
		livePriceColor() {
			const s = this.goldState || {}
			const color = s.priceColor || ''
			if (color === '#D74842' || color === '#00A870') return color
			const change = Number((s.gold && s.gold.change) || 0)
			if (change > 0) return '#D74842'
			if (change < 0) return '#00A870'
			return color || '#34342A'
		},
		liveArrow() {
			const s = this.goldState || {}
			const dir = Number(s.priceDir || 0)
			if (dir === 1 || dir === -1) return dir
			const change = Number((s.gold && s.gold.change) || 0)
			if (change > 0) return 1
			if (change < 0) return -1
			return dir === 1 || dir === -1 ? dir : 0
		},
		weightText() {
			const weight = Number((this.preview && this.preview.weight) || this.gram || 0)
			return weight.toFixed(4)
		},
		coolingActive() {
			const p = this.preview
			if (!p) return false
			return !!p.isCooling || this.coolingLeft > 0
		},
		submitDisabled() {
			if (this.submitting) return true
			const p = this.preview
			if (!p) return true
			if (!p.unpaid && (this.marketClosed || this.coolingActive || !p.canCancel)) return true
			return !this.agree
		}
	},
	watch: {
		show(val) {
			if (val) {
				this.open()
			} else {
				this.clearRefresh()
				this.previewReqId += 1
				this.hideLoading()
				this.stopCooling()
			}
		},
		livePrice() {
			if (!this.show || !this.livePrice) return
			this.schedulePreview()
		}
	},
	beforeDestroy() {
		this.clearRefresh()
		this.previewReqId += 1
		this.hideLoading()
		this.stopCooling()
	},
	methods: {
		open() {
			this.clearRefresh()
			this.stopCooling()
			this.preview = null
			this.agree = false
			this.submitting = false
			this.coolingLeft = 0
			this.marketClosed = !isMarketAllowed()
			if (!this.orderNo) {
				this.close()
				return
			}
			this.loadPreview(true)
		},
		loadPreview(initial) {
			const reqId = ++this.previewReqId
			if (initial) {
				this.loadingMask = true
				uni.showLoading({ title: '试算中…', mask: true })
			}
			previewGoldCancel(this.orderNo)
				.then((data) => {
					if (initial) this.hideLoading()
					if (reqId !== this.previewReqId || !this.show) return
					this.preview = data
					if (initial) this.agree = !!data.unpaid
					else if (data.unpaid) this.agree = true
					this.startCooling()
				})
				.catch((e) => {
					if (initial) this.hideLoading()
					if (reqId !== this.previewReqId || !this.show) return
					if (initial) {
						uni.showToast({ title: (e && e.message) || '退订试算失败', icon: 'none' })
						this.close()
					}
				})
		},
		schedulePreview() {
			this.clearRefresh()
			this.refreshTimer = setTimeout(() => {
				this.refreshTimer = null
				if (!this.show || !this.orderNo) return
				this.loadPreview(false)
			}, 300)
		},
		clearRefresh() {
			if (this.refreshTimer) {
				clearTimeout(this.refreshTimer)
				this.refreshTimer = null
			}
		},
		hideLoading() {
			if (!this.loadingMask) return
			this.loadingMask = false
			uni.hideLoading()
		},
		close() {
			this.clearRefresh()
			this.previewReqId += 1
			this.hideLoading()
			this.stopCooling()
			this.$emit('close')
		},
		startCooling() {
			this.stopCooling()
			const until = Number((this.preview && this.preview.coolingUntil) || 0)
			const tick = () => {
				const left = until * 1000 - Date.now()
				this.coolingLeft = Math.max(0, Math.ceil(left / 1000))
				if (left <= 0) {
					if (this.preview) this.preview.isCooling = false
					this.stopCooling()
				}
			}
			tick()
			if (this.coolingLeft > 0) this.coolingTimer = setInterval(tick, 1000)
		},
		stopCooling() {
			if (this.coolingTimer) {
				clearInterval(this.coolingTimer)
				this.coolingTimer = null
			}
		},
		openRules() {
			uni.navigateTo({ url: '/pages/trade/refund-rules/index' })
		},
		submit() {
			const p = this.preview
			if (this.marketClosed && !(p && p.unpaid)) {
				uni.showToast({ title: '休市期间暂停受理退订', icon: 'none' })
				return
			}
			if (this.submitDisabled) {
				if (!this.agree && p && !p.unpaid) {
					uni.showToast({ title: '请先阅读并同意退订规则', icon: 'none' })
				}
				return
			}
			this.submitting = true
			cancelGoldOrder(this.orderNo)
				.then(() => {
					this.submitting = false
					this.stopCooling()
					this.$emit('success')
				})
				.catch((e) => {
					this.submitting = false
					uni.showToast({ title: (e && e.message) || '退订失败', icon: 'none' })
				})
		},
		money(v) {
			return Number(v || 0).toFixed(2)
		}
	}
}
</script>

<style lang="scss" scoped>
.rmask {
	position: fixed;
	top: 0;
	right: 0;
	bottom: 0;
	left: 0;
	z-index: 100;
	background: rgba(24, 20, 14, 0.45);
}

.rsheet {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 101;
	padding: 24rpx 32rpx calc(24rpx + env(safe-area-inset-bottom));
	background: #ffffff;
	border-radius: 28rpx 28rpx 0 0;
	box-shadow: 0 -10rpx 40rpx rgba(60, 48, 30, 0.12);
	animation: sheet-in 0.22s ease-out;

	&__title {
		display: block;
		margin-top: 64rpx;
		text-align: center;
		font-size: 38rpx;
		font-weight: 700;
		line-height: 1.2;
		color: #1a1a1a;
	}

	&__body {
		max-height: 72vh;
		margin-top: 26rpx;
		overflow-y: auto;

		&::-webkit-scrollbar {
			display: none;
			width: 0;
			height: 0;
		}
	}

	&__foot {
		padding-top: 22rpx;
	}
}

.rprice {
	position: absolute;
	top: 30rpx;
	right: 36rpx;
	display: flex;
	align-items: center;
	height: 42rpx;
	font-variant-numeric: tabular-nums;

	&__arrow {
		position: relative;
		flex-shrink: 0;
		width: 16rpx;
		height: 10rpx;
		margin-right: 8rpx;

		&::after {
			content: '';
			position: absolute;
			left: 2rpx;
			top: -3rpx;
			width: 13rpx;
			height: 13rpx;
			border-left: 3rpx solid currentColor;
			border-bottom: 3rpx solid currentColor;
			border-radius: 2rpx;
			transform: rotate(-45deg);
		}

		&.is-up {
			&::after {
				top: -1rpx;
				transform: rotate(135deg);
			}
		}

		&.is-down {
		}
	}

	&__num {
		font-size: 30rpx;
		font-weight: 600;
		line-height: 1;
	}

	&__unit {
		margin-left: 4rpx;
		font-size: 24rpx;
		font-weight: 400;
		line-height: 1;
	}
}

.rnote {
	display: flex;
	align-items: flex-start;
	padding: 16rpx 20rpx;
	font-size: 24rpx;
	line-height: 36rpx;
	color: #9a8a45;
	background: #fbf7dc;
	border-radius: 10rpx;

	&__icon {
		flex-shrink: 0;
		width: 28rpx;
		height: 28rpx;
		margin: 4rpx 10rpx 0 0;
	}

	&__text {
		flex: 1;
	}
}

.rprod {
	display: flex;
	align-items: center;
	margin-top: 28rpx;
	padding-bottom: 28rpx;

	&__img {
		width: 112rpx;
		height: 112rpx;
		margin-right: 20rpx;
		border-radius: 12rpx;
		background: #f5f2ec;
	}

	&__main {
		flex: 1;
		min-width: 0;
	}

	&__head {
		display: flex;
		align-items: center;
	}

	&__tag {
		margin-right: 12rpx;
		font-size: 26rpx;
		color: #c4454d;
	}

	&__name {
		font-size: 30rpx;
		font-weight: 600;
		color: #222222;
	}

	&__weight {
		display: block;
		margin-top: 10rpx;
		font-size: 24rpx;
		color: #8f8a82;
	}

	&__num {
		flex-shrink: 0;
		margin-left: 16rpx;
		font-size: 24rpx;
		color: #9b958c;
	}
}

.rdivider {
	height: 1rpx;
	background: #f2eee8;
}

.rrow {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 0;

	&--account {
		padding: 24rpx 0;
	}

	&__label {
		font-size: 28rpx;
		color: #333333;
	}

	&__value {
		font-size: 28rpx;
		color: #1a1a1a;

		&.is-profit,
		&.is-green {
			color: #1fa37a;
		}

		&.is-loss,
		&.is-red {
			color: #c83e46;
		}
	}
}

.rrows {
	margin-top: 8rpx;

	.rrow {
		border-top: 1rpx solid #f5f1e9;
	}
}

.rrefund {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	padding: 26rpx 0 8rpx;

	&__label {
		font-size: 28rpx;
		color: #333333;
	}

	&__value {
		font-size: 46rpx;
		font-weight: 700;
		color: #c83e46;
		letter-spacing: 0;
	}
}

.rformula {
	display: block;
	padding-bottom: 12rpx;
	font-size: 24rpx;
	line-height: 1.4;
	color: #c83e46;
}

.rrule {
	display: flex;
	align-items: center;
	margin-top: 20rpx;

	&__box {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32rpx;
		height: 32rpx;
		margin-right: 12rpx;
		border: 1rpx solid #d8cfbc;
		border-radius: 6rpx;

		&.is-on {
			background: #d8a840;
			border-color: #d8a840;
		}
	}

	&__tick {
		font-size: 22rpx;
		color: #ffffff;
	}

	&__text {
		font-size: 26rpx;
		color: #4a443b;
	}

	&__link {
		margin-left: 6rpx;
		font-size: 26rpx;
		color: #c83e46;
	}
}

.rbtn {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 88rpx;
	font-size: 30rpx;
	border-radius: 16rpx;

	&--primary {
		width: 100%;
		font-weight: 700;
		color: #ffffff;
		background: linear-gradient(135deg, #e8b94f 0%, #d8a840 100%);

		&.is-disabled {
			color: #ffffff;
			background: #d9d9d9;
		}
	}
}

@keyframes sheet-in {
	from {
		transform: translateY(100%);
	}
	to {
		transform: translateY(0);
	}
}
</style>
