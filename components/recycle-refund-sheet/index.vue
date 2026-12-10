<template>
	<view>
		<view v-if="show" class="rmask" @click="close" @touchmove.stop.prevent />
		<view v-if="show" class="rsheet" @touchmove.stop.prevent>
			<view class="rsheet__head">
				<text class="rsheet__title">确认退订</text>
				<text class="rsheet__close" @click="close">✕</text>
			</view>

			<view v-if="preview" class="rsheet__body">
				<view class="rrefund">
					<text class="rrefund__label">预估退款</text>
					<text class="rrefund__value">¥{{ money(preview.refundAmount) }}</text>
				</view>

				<view class="rrow">
					<text class="rrow__label">回收价</text>
					<text class="rrow__value">{{ money(preview.recyclePrice) }} → {{ money(preview.currentPrice) }} /g</text>
				</view>
				<view class="rrow">
					<text class="rrow__label">整单盈亏</text>
					<text class="rrow__value" :class="preview.pnlAmount >= 0 ? 'is-up' : 'is-down'">
						{{ preview.pnlAmount >= 0 ? '+' : '-' }}¥{{ money(Math.abs(preview.pnlAmount)) }}
					</text>
				</view>
				<view class="rrow">
					<text class="rrow__label">克重</text>
					<text class="rrow__value">{{ Number(preview.weight || 0).toFixed(4) }}g</text>
				</view>
				<view class="rrow">
					<text class="rrow__label">已缴保证金</text>
					<text class="rrow__value">¥{{ money(preview.depositAmount) }}</text>
				</view>
				<view v-if="preview.serviceFeeRefund > 0" class="rrow">
					<text class="rrow__label">服务费退款</text>
					<text class="rrow__value">¥{{ money(preview.serviceFeeRefund) }}</text>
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
					<text class="rrule__text">我已阅读并同意</text>
					<text class="rrule__link" @click.stop="openRules">《退订规则》</text>
				</view>
			</view>

			<view class="rsheet__foot">
				<view class="rbtn rbtn--ghost" @click="close">再想想</view>
				<view class="rbtn rbtn--primary" :class="submitDisabled ? 'is-disabled' : ''" @click="submit">
					{{ submitting ? '提交中…' : '确认退订' }}
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import { previewRecycleCancel, cancelRecycleOrder } from '@/api/recycle.js'
import { isMarketAllowed } from '@/utils/market.js'

export default {
	name: 'recycle-refund-sheet',
	props: {
		show: { type: Boolean, default: false },
		orderNo: { type: String, default: '' }
	},
	data() {
		return {
			preview: null,
			agree: false,
			submitting: false,
			coolingLeft: 0,
			marketClosed: false,
			coolingTimer: null
		}
	},
	computed: {
		coolingActive() {
			const p = this.preview
			if (!p) return false
			return !!p.isCooling || this.coolingLeft > 0
		},
		coolingLeftText() {
			const s = Math.max(0, this.coolingLeft)
			const p = (n) => String(n).padStart(2, '0')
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
			if (val) this.open()
			else this.stopCooling()
		}
	},
	beforeDestroy() {
		this.stopCooling()
	},
	methods: {
		open() {
			this.preview = null
			this.agree = false
			this.submitting = false
			this.coolingLeft = 0
			this.marketClosed = !isMarketAllowed()
			if (!this.orderNo) {
				this.close()
				return
			}
			uni.showLoading({ title: '试算中…', mask: true })
			previewRecycleCancel(this.orderNo)
				.then((data) => {
					uni.hideLoading()
					this.preview = data
					this.startCooling()
				})
				.catch((e) => {
					uni.hideLoading()
					uni.showToast({ title: (e && e.message) || '退订试算失败', icon: 'none' })
					this.close()
				})
		},
		close() {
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
	padding: 32rpx 32rpx calc(28rpx + env(safe-area-inset-bottom));
	background: #ffffff;
	border-radius: 28rpx 28rpx 0 0;
	box-shadow: 0 -10rpx 40rpx rgba(60, 48, 30, 0.12);
	animation: sheet-in 0.22s ease-out;

	&__head {
		display: flex;
		align-items: center;
		justify-content: center;
		position: relative;
		padding-bottom: 8rpx;
	}

	&__title {
		font-size: 34rpx;
		font-weight: 700;
		color: #1f1b14;
	}

	&__close {
		position: absolute;
		right: 0;
		top: -4rpx;
		font-size: 32rpx;
		color: #a8a196;
	}

	&__body {
		max-height: 62vh;
		overflow-y: auto;
	}

	&__foot {
		display: flex;
		align-items: center;
		padding-top: 24rpx;
	}
}

.rrefund {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 20rpx 0 24rpx;

	&__label {
		font-size: 26rpx;
		color: #8b8378;
	}

	&__value {
		margin-top: 10rpx;
		font-size: 64rpx;
		font-weight: 700;
		color: #b89840;
		letter-spacing: 1rpx;
	}
}

.rrow {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 14rpx 0;
	border-top: 1rpx solid #f5f1e9;

	&__label {
		font-size: 26rpx;
		color: #8b8378;
	}

	&__value {
		font-size: 26rpx;
		color: #2b2723;

		&.is-up {
			color: #d74842;
		}

		&.is-down {
			color: #00a870;
		}
	}
}

.rnote {
	margin-top: 16rpx;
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
	margin-top: 24rpx;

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
		font-size: 24rpx;
		color: #8b8378;
	}

	&__link {
		font-size: 24rpx;
		color: #a47722;
	}
}

.rbtn {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 88rpx;
	font-size: 30rpx;
	border-radius: 16rpx;

	&--ghost {
		flex: 0 0 240rpx;
		color: #4a443b;
		background: #ffffff;
		border: 1rpx solid #e7dfcf;
	}

	&--primary {
		flex: 1;
		margin-left: 20rpx;
		font-weight: 700;
		color: #ffffff;
		background: linear-gradient(135deg, #e8b94f 0%, #d8a840 100%);

		&.is-disabled {
			color: #fff6e2;
			background: #e5d6b8;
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
