<template>
	<view>
		<view v-if="show" class="rmask" @click="close" @touchmove.stop.prevent />
		<view v-if="show" class="rsheet" @touchmove.stop.prevent>
			<view v-if="shownPrice !== '0.00'" class="rprice">
				<view class="rprice__caret" />
				<text class="rprice__num">¥{{ shownPrice }}</text>
				<text class="rprice__unit">/g</text>
			</view>

			<text class="rsheet__title">确认退订信息</text>

			<scroll-view v-if="preview" scroll-y class="rsheet__body" :show-scrollbar="false" @touchmove.stop>
				<view class="rprod">
					<image class="rprod__img" :src="image || '/static/images/gold/coin-1g.png'" mode="aspectFill" />
					<view class="rprod__main">
						<view class="rprod__head">
							<text class="rprod__tag">回收</text>
							<text class="rprod__name">商品回收</text>
						</view>
						<text class="rprod__weight">克重: {{ weightText }}g</text>
					</view>
					<text class="rprod__num">×{{ num || 1 }}</text>
				</view>

				<view class="rdivider" />

				<view class="rrow">
					<text class="rrow__label">退回账户：</text>
					<text class="rrow__value">账户余额</text>
				</view>

				<view class="rrefund">
					<view class="rrefund__top">
						<text class="rrefund__label">退款金额：</text>
						<text class="rrefund__value">¥{{ money(preview.refundAmount) }}</text>
					</view>
					<text class="rrefund__formula">(¥{{ money(preview.recyclePrice) }} − ¥{{ money(preview.currentPrice) }}) × {{ weightText }}g</text>
				</view>

				<view class="rrow">
					<text class="rrow__label">整单克重</text>
					<text class="rrow__value">{{ weightText }}g</text>
				</view>
				<view class="rrow">
					<text class="rrow__label">整单盈亏</text>
					<text class="rrow__value" :style="{ color: pnlAmount >= 0 ? '#1FA37A' : '#E5484D' }">{{ pnlText }}</text>
				</view>
				<view class="rrow">
					<text class="rrow__label">服务费退款</text>
					<text class="rrow__value">¥{{ money(preview.serviceFeeRefund) }}</text>
				</view>
				<view class="rrow rrow--total">
					<text class="rrow__label">实际退款</text>
					<text class="rrow__value is-green">¥{{ money(preview.refundAmount) }}</text>
				</view>

				<view v-if="marketClosed" class="rnote rnote--warn">
					休市期间暂停受理退订（开市时间：周一至周五 09:30~23:30）
				</view>
				<view v-if="coolingActive" class="rnote rnote--warn">
					<text v-if="coolingLeft > 0">缴纳保证金后 10 分钟内不可退订，还需等待 {{ coolingLeftText }}</text>
					<text v-else>缴纳保证金后 10 分钟内不可退订</text>
				</view>

				<view class="rrule" @click="agree = !agree">
					<view class="rrule__box" :class="agree ? 'is-on' : ''">
						<text v-if="agree" class="rrule__tick">✓</text>
					</view>
					<text class="rrule__text">我已知晓并同意</text>
					<text class="rrule__link" @click.stop="openRules">《退订规则》</text>
				</view>
			</scroll-view>

			<view class="rsheet__foot">
				<view class="rbtn rbtn--primary" :class="submitDisabled ? 'is-disabled' : ''" @click="submit">
					{{ submitting ? '提交中…' : '提交申请' }}
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import { previewRecycleCancel, cancelRecycleOrder } from '@/api/recycle.js'
import { getGoldPrice } from '@/api/coins.js'
import { isMarketAllowed } from '@/utils/market.js'

export default {
	name: 'recycle-refund-sheet',
	props: {
		show: { type: Boolean, default: false },
		orderNo: { type: String, default: '' },
		image: { type: String, default: '' },
		num: { type: Number, default: 1 },
		price: { type: [String, Number], default: '' }
	},
	data() {
		return {
			preview: null,
			agree: false,
			submitting: false,
			coolingLeft: 0,
			marketClosed: false,
			coolingTimer: null,
			localPrice: '',
			priceTimer: null,
			priceLoading: false,
			refreshTimer: null,
			previewReqId: 0,
			loadingMask: false
		}
	},
	computed: {
		shownPrice() {
			const raw = this.price !== '' && this.price !== null && this.price !== undefined ? this.price : this.localPrice
			const v = Number(raw)
			return Number.isFinite(v) && v > 0 ? v.toFixed(2) : '0.00'
		},
		weightText() {
			return Number((this.preview && this.preview.weight) || 0).toFixed(4)
		},
		pnlAmount() {
			return Number((this.preview && this.preview.pnlAmount) || 0)
		},
		pnlText() {
			const v = Math.abs(this.pnlAmount)
			return (this.pnlAmount >= 0 ? '+' : '-') + '¥' + Number(v).toFixed(2)
		},
		coolingActive() {
			const p = this.preview
			if (!p) return false
			return !!p.isCooling || this.coolingLeft > 0
		},
		coolingLeftText() {
			const s = Math.max(0, this.coolingLeft)
			const p = (n) => String(n).padStart(2, '0')
			const d = Math.floor(s / 86400)
			const h = Math.floor((s % 86400) / 3600)
			const m = Math.floor((s % 3600) / 60)
			if (d > 0) return d + '天' + h + '小时' + m + '分'
			if (h > 0) return h + '小时' + m + '分' + p(s % 60) + '秒'
			return p(Math.floor(s / 60)) + ':' + p(s % 60)
		},
		submitDisabled() {
			if (this.submitting || !this.preview) return true
			if (this.marketClosed || this.coolingActive) return true
			return !this.agree
		}
	},
	watch: {
		show(val) {
			if (val) {
				this.open()
				this.startPricePolling()
			} else {
				this.clearRefresh()
				this.previewReqId += 1
				this.hideLoading()
				this.stopCooling()
				this.stopPricePolling()
			}
		},
		shownPrice(val) {
			if (!this.show || !val || val === '0.00') return
			this.schedulePreview()
		}
	},
	beforeDestroy() {
		this.clearRefresh()
		this.previewReqId += 1
		this.hideLoading()
		this.stopCooling()
		this.stopPricePolling()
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
			previewRecycleCancel(this.orderNo)
				.then((data) => {
					if (initial) this.hideLoading()
					if (reqId !== this.previewReqId || !this.show) return
					this.preview = data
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
		startPricePolling() {
			// 页面已传入实时金价时不重复请求；未传（如详情页）则按同为 2s 的频率自行拉取
			if (this.price !== '' && this.price !== null && this.price !== undefined) return
			this.pollPrice()
			this.stopPricePolling()
			this.priceTimer = setInterval(() => this.pollPrice(), 2000)
		},
		stopPricePolling() {
			if (this.priceTimer) {
				clearInterval(this.priceTimer)
				this.priceTimer = null
			}
		},
		pollPrice() {
			if (this.priceLoading) return
			this.priceLoading = true
			getGoldPrice()
				.then((res) => {
					const v = Number(res && res.price)
					if (Number.isFinite(v) && v > 0) this.localPrice = v
				})
				.catch(() => {})
				.finally(() => {
					this.priceLoading = false
				})
		},
		openRules() {
			uni.navigateTo({ url: '/pages/trade/refund-contract/index' })
		},
		submit() {
			if (this.submitting) return
			if (this.marketClosed) {
				uni.showToast({ title: '休市期间暂停受理退订', icon: 'none' })
				return
			}
			if (this.coolingActive) {
				const tip = this.coolingLeft > 0
					? `缴纳保证金后10分钟内不可退订，还需等待 ${this.coolingLeftText}`
					: '缴纳保证金后10分钟内不可退订'
				uni.showToast({ title: tip, icon: 'none', duration: 2400 })
				return
			}
			if (!this.preview) {
				uni.showToast({ title: '退订信息加载中，请稍候', icon: 'none' })
				return
			}
			if (!this.agree) {
				uni.showToast({ title: '请先阅读并同意退订规则', icon: 'none' })
				return
			}
			this.submitting = true
			cancelRecycleOrder(this.orderNo)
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
	max-height: 84vh;
	box-sizing: border-box;
	padding: 24rpx 32rpx calc(24rpx + env(safe-area-inset-bottom));
	background: #ffffff;
	border-radius: 32rpx 32rpx 0 0;
	box-shadow: 0 -10rpx 40rpx rgba(60, 48, 30, 0.12);
	animation: sheet-in 0.22s ease-out;

	&__title {
		display: block;
		margin: 6rpx 0 28rpx;
		font-size: 36rpx;
		font-weight: 700;
		text-align: center;
		color: #1f1b14;
	}

	&__body {
		max-height: 62vh;
		overflow-y: auto;

		&::-webkit-scrollbar {
			display: none;
			width: 0;
			height: 0;
		}
	}

	&__foot {
		padding-top: 28rpx;
	}
}

.rprice {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	padding: 4rpx 0 2rpx;
	line-height: 1;

	&__caret {
		width: 9rpx;
		height: 9rpx;
		margin-right: 8rpx;
		border-top: 3rpx solid #cf1645;
		border-left: 3rpx solid #cf1645;
		transform: rotate(45deg);
	}

	&__num {
		font-size: 28rpx;
		font-weight: 700;
		line-height: 1;
		color: #cf1645;
	}

	&__unit {
		margin-left: 2rpx;
		font-size: 24rpx;
		font-weight: 700;
		line-height: 1;
		color: #cf1645;
	}
}

.rprod {
	display: flex;
	align-items: center;

	&__img {
		width: 112rpx;
		height: 112rpx;
		margin-right: 20rpx;
		border-radius: 12rpx;
		background: #f6f5f2;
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
		margin-right: 10rpx;
		padding: 2rpx 10rpx;
		font-size: 20rpx;
		color: #e5484d;
		background: #fdecec;
		border-radius: 6rpx;
	}

	&__name {
		font-size: 30rpx;
		font-weight: 600;
		color: #26221c;
	}

	&__weight {
		display: block;
		margin-top: 10rpx;
		font-size: 24rpx;
		color: #9a9388;
	}

	&__num {
		margin-left: 16rpx;
		font-size: 24rpx;
		color: #9a9388;
	}
}

.rdivider {
	height: 1rpx;
	margin: 26rpx 0 6rpx;
	background: #f0ece5;
}

.rrow {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 16rpx 0;

	&__label {
		font-size: 28rpx;
		color: #35302a;
	}

	&__value {
		font-size: 28rpx;
		color: #35302a;

		&.is-red {
			color: #e5484d;
		}

		&.is-green {
			color: #1fa37a;
		}
	}

	&--total {
		.rrow__label {
			font-size: 28rpx;
		}

		.rrow__value {
			font-size: 32rpx;
			font-weight: 700;
		}
	}
}

.rrefund {
	padding: 4rpx 0 8rpx;

	&__top {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
	}

	&__label {
		font-size: 28rpx;
		color: #35302a;
	}

	&__value {
		font-size: 44rpx;
		font-weight: 700;
		color: #e5484d;
	}

	&__formula {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		color: #e5484d;
		text-align: left;
	}
}

.rnote {
	margin-top: 14rpx;
	padding: 16rpx 20rpx;
	font-size: 24rpx;
	line-height: 36rpx;
	color: #8a6a1e;
	background: #fcf4e4;
	border-radius: 12rpx;

	&--warn {
		color: #b4471e;
		background: #fdf0e6;
	}
}

.rrule {
	display: flex;
	align-items: center;
	margin-top: 20rpx;

	&__box {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34rpx;
		height: 34rpx;
		margin-right: 12rpx;
		border: 1rpx solid #d8cfbc;
		border-radius: 6rpx;

		&.is-on {
			background: #c8901c;
			border-color: #c8901c;
		}
	}

	&__tick {
		font-size: 22rpx;
		color: #ffffff;
	}

	&__text {
		font-size: 26rpx;
		color: #35302a;
	}

	&__link {
		font-size: 26rpx;
		color: #a5453d;
	}
}

.rbtn {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 92rpx;
	font-size: 30rpx;
	border-radius: 46rpx;

	&--primary {
		width: 100%;
		font-weight: 700;
		color: #ffffff;
		background: linear-gradient(135deg, #e8b94f 0%, #d8a840 100%);

		&.is-disabled {
			color: #ffffff;
			background: #e6e6e6;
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
