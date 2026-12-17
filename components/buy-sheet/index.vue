<template>
	<view v-if="visible" class="buy-mask" @click="onMask" @touchmove.stop.prevent>
		<view class="buy-sheet" @click.stop>
			<view class="buy-sheet__bar"></view>
			<text class="buy-sheet__title">确认订购信息</text>

			<view class="buy-sheet__product">
				<image class="buy-sheet__thumb" :src="thumb" mode="aspectFill" />
				<view class="buy-sheet__info">
					<text class="buy-sheet__name">实物黄金</text>
					<text class="buy-sheet__spec">{{ gram }}g 规格</text>
				</view>
				<view class="stepper">
					<view class="stepper__btn" :class="{ 'is-disabled': num <= 1 }" @click="step(-1)">-</view>
					<text class="stepper__num">{{ num }}</text>
					<view class="stepper__btn" :class="{ 'is-disabled': num >= maxNum }" @click="step(1)">+</view>
				</view>
			</view>

			<text class="buy-sheet__label">选择规格</text>
			<view class="buy-sheet__chips">
				<view v-for="item in specs" :key="item" class="chip" :class="{ 'chip--active': Number(item) === Number(gram) }"
					@click="pickGram(item)">{{ item }}g</view>
			</view>

			<view class="buy-sheet__rows">
				<view class="row">
					<text class="row__label">总克重</text>
					<text class="row__value row__value--purple">{{ totalWeightText }}g</text>
				</view>
				<view class="row">
					<text class="row__label">订购金价（元/克）</text>
					<text class="row__value">¥{{ money(price) }}</text>
				</view>
				<view class="row">
					<text class="row__label">重量总价</text>
					<text class="row__value">¥{{ money(weightAmount) }}</text>
				</view>
				<view class="row">
					<text class="row__label">工费</text>
					<text class="row__value">¥{{ money(feeAmount) }}</text>
				</view>
				<view class="row">
					<text class="row__label">预计订单总额</text>
					<text class="row__value">¥{{ money(total) }}</text>
				</view>
				<view class="row row--deposit">
					<view class="row__main">
						<text class="row__label">定金（{{ ratioText }}%）</text>
						<text class="row__note">具体收取金额以服务端实时结算为准</text>
					</view>
					<text class="row__value row__value--red">¥{{ money(deposit) }}</text>
				</view>
				<view class="row">
					<text class="row__label">预计尾款</text>
					<text class="row__value">¥{{ money(tail) }}</text>
				</view>
			</view>

			<view class="buy-sheet__agree">
				<view class="agree__box" :class="{ 'is-checked': agreed }" @click="agreed = !agreed">
					<text v-if="agreed" class="agree__tick">✓</text>
				</view>
				<text class="agree__text" @click="agreed = !agreed">阅读并签署 </text>
				<text class="agree__link" @click="openContract">《订购合同》</text>
			</view>

			<view class="buy-sheet__btn" :class="{ 'is-disabled': !agreed }" @click="confirm">确定订购</view>
		</view>
	</view>
</template>

<script>
	export default {
		name: 'buy-sheet',
		props: {
			visible: {
				type: Boolean,
				default: false
			},
			coin: {
				type: Object,
				default: () => ({})
			},
			gram: {
				type: Number,
				default: 30
			},
			livePrice: {
				type: Number,
				default: 0
			},
			image: {
				type: String,
				default: ''
			}
		},
		data() {
			return {
				num: 1,
				agreed: true
			}
		},
		computed: {
			thumb() {
				// 用本地金条图，避免后端图片地址在 H5/小程序端加载失败导致空白
				return '/static/images/gold/coin-' + this.gram + 'g.png'
			},
			specs() {
				return (this.coin && this.coin.specs) || []
			},
			spec() {
				const map = (this.coin && this.coin.specMap) || {}
				return map[this.gram] || {}
			},
			maxNum() {
				const stock = Number(this.spec.stock || 0)
				return stock > 0 ? Math.min(5, stock) : 5
			},
			price() {
				const live = Number(this.livePrice || 0)
				if (live > 0) return live
				return Number((this.coin && this.coin.price) || 0)
			},
			fee() {
				return Number(this.spec.fee || 0)
			},
			ratio() {
				return Number(this.spec.ratio || 0)
			},
			ratioText() {
				return String(Number(this.ratio.toFixed(2)))
			},
			totalWeight() {
				return Number(this.gram) * this.num
			},
			totalWeightText() {
				return this.totalWeight.toFixed(4)
			},
			weightAmount() {
				return this.round2(this.price * this.totalWeight)
			},
			feeAmount() {
				return this.round2(this.fee * this.totalWeight)
			},
			total() {
				return this.round2(this.weightAmount + this.feeAmount)
			},
			deposit() {
				return this.round2(this.total * this.ratio / 100)
			},
			tail() {
				return this.round2(this.total - this.deposit)
			}
		},
		watch: {
			visible(val) {
				console.log('[buy-sheet] visible', val)
				if (val) {
					this.num = 1
					this.agreed = true
				}
			},
			gram() {
				this.num = 1
			}
		},
		methods: {
			money(value) {
				return Number(value || 0).toFixed(2)
			},
			round2(value) {
				return Math.round(Number(value || 0) * 100) / 100
			},
			step(delta) {
				const next = this.num + delta
				if (next < 1 || next > this.maxNum) return
				this.num = next
			},
			pickGram(gram) {
				if (Number(gram) === Number(this.gram)) return
				this.$emit('gram-change', Number(gram))
			},
			onMask() {
				this.$emit('close')
			},
			openContract() {
				uni.navigateTo({ url: '/pages/trade/contract/index' })
			},
			confirm() {
				if (!this.agreed) {
					uni.showToast({ title: '请先阅读并签署订购合同', icon: 'none' })
					return
				}
				this.$emit('confirm', { gram: Number(this.gram), num: this.num })
			}
		}
	}
</script>

<style lang="scss" scoped>
	.buy-mask {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 320;
		display: flex;
		align-items: flex-end;
		background: rgba(0, 0, 0, 0.45);
	}

	.buy-sheet {
		width: 100%;
		padding: 14rpx 30rpx calc(28rpx + env(safe-area-inset-bottom));
		background: #F9F8F4;
		border-radius: 24rpx 24rpx 0 0;
		animation: buy-up 0.24s ease-out;

		&__bar {
			width: 88rpx;
			height: 8rpx;
			margin: 0 auto 18rpx;
			border-radius: 4rpx;
			background: #E5DECF;
		}

		&__title {
			display: block;
			text-align: center;
			font-size: 36rpx;
			font-weight: 700;
			color: #26221C;
		}

		&__product {
			display: flex;
			align-items: center;
			margin-top: 30rpx;
			padding-bottom: 34rpx;
			border-bottom: 1rpx solid #EFE9DC;
		}

		&__thumb {
			width: 96rpx;
			height: 96rpx;
			border-radius: 10rpx;
			background: #F1EADF;
		}

		&__info {
			flex: 1;
			margin-left: 20rpx;
			display: flex;
			flex-direction: column;
		}

		&__name {
			font-size: 30rpx;
			font-weight: 700;
			color: #2B2723;
		}

		&__spec {
			margin-top: 8rpx;
			font-size: 24rpx;
			color: #8A8378;
		}

		&__label {
			display: block;
			margin-top: 34rpx;
			font-size: 26rpx;
			color: #4B453B;
		}

		&__chips {
			display: flex;
			margin-top: 20rpx;
			padding-bottom: 34rpx;
			border-bottom: 1rpx solid #EFE9DC;
		}

		&__rows {
			padding: 6rpx 0 4rpx;
		}

		&__agree {
			display: flex;
			align-items: center;
			margin-top: 28rpx;
		}

		&__btn {
			display: flex;
			align-items: center;
			justify-content: center;
			height: 92rpx;
			margin-top: 24rpx;
			border-radius: 46rpx;
			font-size: 32rpx;
			font-weight: 600;
			color: #FFFFFF;
			background: linear-gradient(90deg, #DFB04F, #CF9729);

			&.is-disabled {
				opacity: 0.6;
			}
		}
	}

	.stepper {
		display: flex;
		align-items: center;

		&__btn {
			display: flex;
			align-items: center;
			justify-content: center;
			width: 56rpx;
			height: 56rpx;
			border-radius: 8rpx;
			background: #F1EADF;
			font-size: 32rpx;
			color: #6B6257;

			&.is-disabled {
				color: #C9C3B7;
			}
		}

		&__num {
			width: 64rpx;
			text-align: center;
			font-size: 28rpx;
			color: #2B2723;
		}
	}

	.chip {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 56rpx;
		margin-right: 12rpx;
		border-radius: 28rpx;
		background: #FFFFFF;
		border: 1rpx solid #E6DCCB;
		font-size: 26rpx;
		color: #6B6257;

		&:last-child {
			margin-right: 0;
		}

		&--active {
			background: #D7A554;
			border-color: #D7A554;
			font-weight: 600;
			color: #FFFFFF;
		}
	}

	.row {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		padding: 18rpx 0;

		&__main {
			display: flex;
			flex-direction: column;
		}

		&--deposit {
			align-items: center;
		}

		&__label {
			font-size: 26rpx;
			color: #4B453B;
		}

		&__note {
			margin-top: 6rpx;
			font-size: 20rpx;
			color: #A79E8E;
		}

		&__value {
			font-size: 28rpx;
			color: #2B2723;

			&--purple {
				font-weight: 600;
				color: #805CBA;
			}

			&--red {
				font-size: 32rpx;
				font-weight: 700;
				color: #DE4D45;
			}
		}
	}

	.agree {
		&__box {
			display: flex;
			align-items: center;
			justify-content: center;
			width: 32rpx;
			height: 32rpx;
			border-radius: 6rpx;
			border: 1rpx solid #D7C9B0;
			background: #FFFFFF;

			&.is-checked {
				background: #D7A554;
				border-color: #D7A554;
			}
		}

		&__tick {
			font-size: 24rpx;
			line-height: 1;
			color: #FFFFFF;
		}

		&__text {
			margin-left: 12rpx;
			font-size: 24rpx;
			color: #4B453B;
		}

		&__link {
			font-size: 24rpx;
			color: #CFA237;
			text-decoration: underline;
		}
	}

	@keyframes buy-up {
		from {
			transform: translateY(100%);
		}

		to {
			transform: translateY(0);
		}
	}
</style>
