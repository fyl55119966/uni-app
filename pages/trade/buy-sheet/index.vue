<template>
	<view class="page">
		<!-- 背景：复刻金币页顶部（抽屉打开时被遮罩压暗），只用于视觉对照 -->
		<view class="backdrop">
			<view class="top">
				<view class="top__price">
					<text class="top__price-sign">¥</text>
					<text class="top__price-value">{{ priceText }}</text>
					<text class="top__price-unit">/g</text>
				</view>
				<text class="top__title">金币</text>
			</view>
			<view class="specs">
				<view v-for="g in gramList" :key="g" class="specs__item"
					:class="{ 'is-active': g === activeGram }">{{ g }}g</view>
			</view>
			<view class="hero-wrap">
				<image class="hero__img" :src="heroImage" mode="aspectFill" />
			</view>
		</view>

		<view class="mask" @tap="close" />

		<view class="sheet">
			<view class="sheet__grabber" />
			<view class="sheet__body">
				<text class="sheet__title">确认订购信息</text>

				<view class="goods">
					<image class="goods__img" :src="heroImage" mode="aspectFill" />
					<view class="goods__info">
						<text class="goods__name">实物黄金</text>
						<text class="goods__spec">{{ activeGram }}g 规格</text>
					</view>
					<view class="stepper">
						<view class="stepper__btn" :class="{ 'is-disabled': num <= 1 }" @tap="changeNum(-1)">−</view>
						<text class="stepper__num">{{ num }}</text>
						<view class="stepper__btn stepper__btn--plus" @tap="changeNum(1)">+</view>
					</view>
				</view>

				<view class="hr" />

				<text class="sheet__label">选择规格</text>
				<view class="pills">
					<view v-for="g in gramList" :key="g" class="pill" :class="{ 'is-active': g === activeGram }"
						@tap="selectGram(g)">{{ g }}g</view>
				</view>

				<view class="hr" />

				<view class="amounts">
					<view class="amt">
						<text class="amt__k">总克重</text>
						<text class="amt__v amt__v--purple">{{ weightText }}</text>
					</view>
					<view class="amt">
						<text class="amt__k">订购金价（元/克）</text>
						<text class="amt__v">¥{{ priceText }}</text>
					</view>
					<view class="amt">
						<text class="amt__k">重量总价</text>
						<text class="amt__v">¥{{ goodsText }}</text>
					</view>
					<view class="amt">
						<text class="amt__k">工费</text>
						<text class="amt__v">¥{{ laborText }}</text>
					</view>
					<view class="amt">
						<text class="amt__k">预计订单总额</text>
						<text class="amt__v">¥{{ totalText }}</text>
					</view>
					<view class="amt">
						<text class="amt__k">定金（{{ ratioText }}%）</text>
						<text class="amt__v amt__v--red">¥{{ depositText }}</text>
					</view>
					<text class="amt__note">具体收取金额以服务端实时结算为准</text>
					<view class="amt">
						<text class="amt__k">预计尾款</text>
						<text class="amt__v">¥{{ tailText }}</text>
					</view>
				</view>
			</view>

			<view class="action">
				<view class="agree" @tap="toggleAgree">
					<view class="agree__box" :class="{ 'is-on': agreed }">
						<text v-if="agreed" class="agree__tick">✓</text>
					</view>
					<text class="agree__text">阅读并签署 <text class="agree__link" @tap.stop="openContract">《订购合同》</text></text>
				</view>
				<view class="submit" :class="{ 'is-disabled': !agreed || submitting }" @tap="submit">
					{{ submitting ? '提交中…' : '确定订购' }}
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { getCoin, getGoldPrice } from '@/api/coins.js'
	import { confirmGoldOrder } from '@/api/gold-order.js'
	import { setQuote } from '@/utils/quote-store.js'
	import { isMarketCheckSkipped } from '@/utils/market.js'

	export default {
		data() {
			return {
				coin: { id: 6, name: '', price: 0, specs: [], specMap: {}, images: [] },
				gold: null,
				activeGram: 30,
				num: 1,
				agreed: true,
				submitting: false
			}
		},
		computed: {
			marketSkipped() {
				return isMarketCheckSkipped()
			},
			gramList() {
				return (this.coin.specs || []).map(Number)
			},
			spec() {
				return (this.coin.specMap && this.coin.specMap[this.activeGram]) || null
			},
			price() {
				if (this.gold && this.gold.price) return Number(this.gold.price)
				return Number(this.coin.price) || 0
			},
			priceText() {
				if (this.gold && this.gold.priceStr) return this.gold.priceStr
				return this.price.toFixed(2)
			},
			fee() {
				return this.spec ? Number(this.spec.fee) || 0 : 0
			},
			ratio() {
				return this.spec && this.spec.ratio ? Number(this.spec.ratio) : 10
			},
			ratioText() {
				return String(Math.round(this.ratio))
			},
			weightText() {
				return (this.activeGram * this.num).toFixed(4) + 'g'
			},
			goodsText() {
				return (this.price * this.activeGram * this.num).toFixed(2)
			},
			laborText() {
				return (this.fee * this.activeGram * this.num).toFixed(2)
			},
			total() {
				return this.price * this.activeGram * this.num + this.fee * this.activeGram * this.num
			},
			totalText() {
				return this.total.toFixed(2)
			},
			depositNum() {
				return Number((this.total * this.ratio / 100).toFixed(2))
			},
			depositText() {
				return this.depositNum.toFixed(2)
			},
			tailText() {
				return (this.total - this.depositNum).toFixed(2)
			},
			heroImage() {
				return this.specImage(this.activeGram)
			}
		},
		onLoad(query) {
			const gram = Number((query && query.gram) || 0)
			if (gram > 0) this.activeGram = gram
			const num = parseInt((query && query.num) || '1', 10)
			this.num = num > 0 ? Math.min(num, 99) : 1
			this.load()
		},
		onShow() {
			this.startPricePolling()
		},
		onHide() {
			this.stopPricePolling()
		},
		onUnload() {
			this.stopPricePolling()
		},
		methods: {
			async load() {
				try {
					const coin = await getCoin()
					this.coin = coin
					const list = (coin.specs || []).map(Number)
					if (list.length && list.indexOf(this.activeGram) < 0) this.activeGram = list[0]
				} catch (e) {
					console.warn('[buy-sheet] 商品数据加载失败', e && (e.message || e))
				}
				this.refreshPrice()
			},
			async refreshPrice() {
				try {
					const gold = await getGoldPrice()
					if (gold && gold.price) {
						this.gold = gold
						this.coin.price = Number(gold.price)
					}
				} catch (e) {
					// 行情接口异常时沿用商品详情里的价格
				}
			},
			// 实时金价轮询：金币页同一口径，2 秒一次；页面隐藏/离开即停
			startPricePolling(interval = 2000) {
				this.stopPricePolling()
				this._priceTimer = setInterval(() => this.pollPrice(), interval)
			},
			stopPricePolling() {
				if (this._priceTimer) {
					clearInterval(this._priceTimer)
					this._priceTimer = null
				}
			},
			async pollPrice() {
				if (this._polling) return
				// 休市后停轮询，金额停留在最后一次有效行情；开发环境跳过休市校验时继续刷新
				if (!this.marketSkipped && this.gold && this.gold.isTrading === false) {
					this.stopPricePolling()
					return
				}
				this._polling = true
				try {
					const gold = await getGoldPrice()
					this._failCount = 0
					if (gold && gold.price) {
						this.gold = gold
						this.coin.price = Number(gold.price)
					}
					if (!this.marketSkipped && gold && gold.isTrading === false) this.stopPricePolling()
				} catch (e) {
					this._failCount = (this._failCount || 0) + 1
					if (this._failCount === 3) {
						uni.showToast({ title: '行情更新中', icon: 'none' })
						this.startPricePolling(10000)
					}
				} finally {
					this._polling = false
				}
			},
			specImage(gram) {
				const spec = this.coin.specMap && this.coin.specMap[gram]
				if (spec && spec.image) return spec.image
				if (this.coin.images && this.coin.images[0]) return this.coin.images[0]
				return `/static/images/gold/coin-${gram}g.png`
			},
			selectGram(gram) {
				const next = Number(gram)
				if (!next || next === this.activeGram) return
				this.activeGram = next
				// 与金币页顶部 tab / 轮播双向联动（金币页 onLoad 注册）
				uni.$emit('coins:set-gram', next)
			},
			changeNum(delta) {
				const next = this.num + delta
				if (next < 1 || next > 99) return
				this.num = next
			},
			toggleAgree() {
				this.agreed = !this.agreed
			},
			openContract() {
				uni.navigateTo({ url: '/pages/trade/contract/index' })
			},
			close() {
				const pages = getCurrentPages ? getCurrentPages() : []
				if (pages.length > 1) {
					uni.navigateBack({ delta: 1 })
				} else {
					uni.redirectTo({ url: '/pages/gold/coins/index' })
				}
			},
			async submit() {
				if (this.submitting) return
				if (!this.agreed) {
					return uni.showToast({ title: '请先阅读并签署《订购合同》', icon: 'none' })
				}
				if (!this.spec) {
					return uni.showToast({ title: '商品数据加载中，请稍候', icon: 'none' })
				}
				this.submitting = true
				try {
					const quote = await confirmGoldOrder({
						product_id: Number(this.coin.id) || 6,
						sku_id: Number(this.spec.id) || 0,
						num: this.num
					})
					setQuote(quote)
					uni.navigateTo({
						url: `/pages/trade/order_confirm/index?type=bar&gram=${this.activeGram}&num=${this.num}&quote=1`
					})
				} catch (e) {
					uni.showToast({ title: (e && e.message) || '试算失败，请稍后重试', icon: 'none' })
				} finally {
					this.submitting = false
				}
			}
		}
	}
</script>

<style lang="scss" scoped>
	$num-sans: "PingFang SC", "Helvetica Neue", Arial, sans-serif;
	$spec-serif: "Songti SC", "STSong", Georgia, serif;

	.page {
		position: relative;
		height: 100vh;
		overflow: hidden;
		background: #FFFFFF;
	}

	/* ---- 背景（金币页顶部） ---- */
	.backdrop {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 0;
		background: #FFFFFF;
	}

	.top {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		height: calc(88rpx + var(--status-bar-height));
		padding-top: var(--status-bar-height);
		background: #FFD36A;

		&__price {
			position: absolute;
			left: 28rpx;
			bottom: 5rpx;
			display: flex;
			align-items: center;
			height: 62rpx;
			padding: 0 18rpx;
			background: #FFF9E9;
			border-radius: 5rpx;
		}

		&__price-sign {
			margin-right: 2rpx;
			font-family: $num-sans;
			font-size: 28rpx;
			line-height: 1;
			color: #D74842;
		}

		&__price-value {
			font-family: $num-sans;
			font-size: 36rpx;
			font-weight: 600;
			line-height: 1;
			color: #D74842;
		}

		&__price-unit {
			margin-left: 2rpx;
			font-family: $num-sans;
			font-size: 30rpx;
			line-height: 1;
			color: #D74842;
		}

		&__title {
			font-family: "PingFang SC", "Source Han Sans SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
			font-size: 38rpx;
			font-weight: 700;
			color: #1A1A1A;
		}
	}

	.specs {
		display: flex;
		margin: 14rpx 32rpx 0;

		&__item {
			position: relative;
			flex: 1;
			display: flex;
			align-items: center;
			justify-content: center;
			height: 70rpx;
			background: #FFF4D5;
			border-radius: 5rpx;
			font-family: $spec-serif;
			font-size: 30rpx;
			font-weight: 700;
			letter-spacing: 2rpx;
			color: #D9B763;

			& + & {
				margin-left: 10rpx;
			}

			&.is-active {
				background: #D9B33F;
				color: #fff;

				&::after {
					content: '';
					position: absolute;
					left: 50%;
					bottom: -12rpx;
					transform: translateX(-50%);
					border-left: 12rpx solid transparent;
					border-right: 12rpx solid transparent;
					border-top: 12rpx solid #D9B33F;
				}
			}
		}
	}

	.hero-wrap {
		margin: 20rpx 32rpx 0;
	}

	.hero__img {
		display: block;
		width: 100%;
		height: 508rpx;
	}

	.mask {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		z-index: 40;
		background: rgba(0, 0, 0, 0.5);
		animation: mask-in 0.2s ease-out both;
	}

	/* ---- 抽屉 ---- */
	.sheet {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 50;
		display: flex;
		flex-direction: column;
		max-height: calc(100vh - 40rpx);
		background: #F9F8F4;
		border-radius: 20rpx 20rpx 0 0;
		box-shadow: 0 -10rpx 40rpx rgba(35, 28, 15, 0.12);
		animation: sheet-up 0.26s cubic-bezier(0.2, 0.8, 0.2, 1) both;

		&__grabber {
			flex: none;
			width: 72rpx;
			height: 6rpx;
			margin: 16rpx auto 0;
			border-radius: 3rpx;
			background: #D6D3CE;
		}

		&__body {
			flex: 1 1 auto;
			min-height: 0;
			padding: 0 30rpx;
			overflow-y: auto;
			-webkit-overflow-scrolling: touch;

			&::-webkit-scrollbar {
				display: none;
				width: 0;
				height: 0;
			}
		}

		&__title {
			display: block;
			margin-top: 20rpx;
			font-size: 34rpx;
			font-weight: 700;
			line-height: 52rpx;
			text-align: center;
			color: #1A1A1A;
		}

		&__label {
			display: block;
			margin-top: 22rpx;
			font-size: 28rpx;
			line-height: 40rpx;
			color: #8C8880;
		}
	}

	.goods {
		display: flex;
		align-items: flex-start;
		margin-top: 27rpx;

		&__img {
			flex: none;
			width: 130rpx;
			height: 130rpx;
			border-radius: 10rpx;
			background: #F1EDE3;
		}

		&__info {
			flex: 1;
			display: flex;
			flex-direction: column;
			margin-left: 23rpx;
			padding-top: 2rpx;
			min-width: 0;
		}

		&__name {
			font-size: 28rpx;
			font-weight: 700;
			line-height: 44rpx;
			color: #1A1A1A;
		}

		&__spec {
			margin-top: 6rpx;
			font-size: 26rpx;
			line-height: 36rpx;
			color: #8C8880;
		}
	}

	.stepper {
		flex: none;
		display: flex;
		align-items: center;
		width: 156rpx;
		height: 64rpx;
		margin-top: 2rpx;
		border: 1rpx solid #F0EDE6;
		border-radius: 8rpx;
		overflow: hidden;
		background: #FFFFFF;

		&__btn {
			width: 51rpx;
			height: 64rpx;
			display: flex;
			align-items: center;
			justify-content: center;
			font-family: $num-sans;
			font-size: 34rpx;
			line-height: 1;
			color: #5C5850;
			background: #FFFFFF;

			&--plus {
				background: #FBFAF7;
			}

			&.is-disabled {
				color: #C9C4BA;
			}
		}

		&__num {
			width: 52rpx;
			height: 64rpx;
			line-height: 64rpx;
			text-align: center;
			font-family: $num-sans;
			font-size: 30rpx;
			color: #1F1D1A;
			background: #FBFAF7;
		}
	}

	.hr {
		height: 1rpx;
		margin-top: 31rpx;
		background: #EFEDE8;
	}

	.pills {
		display: flex;
		margin-top: 19rpx;
	}

	.pill {
		flex: 1;
		height: 52rpx;
		line-height: 52rpx;
		text-align: center;
		border: 1rpx solid #EFE9DC;
		border-radius: 26rpx;
		background: #FFFFFF;
		box-sizing: border-box;
		font-family: $num-sans;
		font-size: 28rpx;
		color: #4E4A43;

		& + & {
			margin-left: 16rpx;
		}

		&.is-active {
			border-color: transparent;
			background: linear-gradient(180deg, #DDB25E 0%, #D3A344 100%);
			font-weight: 600;
			color: #FFFFFF;
		}
	}

	.amounts {
		margin-top: 17rpx;
		padding-bottom: 10rpx;
	}

	.amt {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 61rpx;
		font-size: 28rpx;
		line-height: 61rpx;

		&__k {
			color: #4A4640;
		}

		&__v {
			font-family: $num-sans;
			color: #1F1D1A;
		}

		&__v--purple {
			color: #8462BD;
		}

		&__v--red {
			color: #DF4B3A;
		}

		&__note {
			display: block;
			margin-top: 2rpx;
			font-size: 22rpx;
			line-height: 32rpx;
			color: #A8A39A;
		}
	}

	.action {
		flex: none;
		padding: 30rpx 30rpx calc(14rpx + env(safe-area-inset-bottom));
		border-top: 1rpx solid #EFEDE8;
		background: #F9F8F4;
	}

	.agree {
		display: flex;
		align-items: center;
		height: 32rpx;

		&__box {
			flex: none;
			display: flex;
			align-items: center;
			justify-content: center;
			width: 32rpx;
			height: 32rpx;
			border: 2rpx solid #C9C4BA;
			border-radius: 6rpx;
			box-sizing: border-box;
			background: #FFFFFF;

			&.is-on {
				border-color: #C99A3D;
				background: #C99A3D;
			}
		}

		&__tick {
			font-size: 20rpx;
			font-weight: 700;
			line-height: 1;
			color: #FFFFFF;
		}

		&__text {
			margin-left: 18rpx;
			font-size: 26rpx;
			line-height: 32rpx;
			color: #3D3A35;
		}

		&__link {
			color: #B08A45;
			text-decoration: underline;
		}
	}

	.submit {
		height: 88rpx;
		margin-top: 9rpx;
		border-radius: 44rpx;
		background: linear-gradient(180deg, #DDB257 0%, #D2A337 100%);
		font-size: 34rpx;
		font-weight: 700;
		line-height: 88rpx;
		text-align: center;
		color: #FFFFFF;

		&.is-disabled {
			opacity: 0.6;
		}
	}

	@keyframes mask-in {
		from {
			opacity: 0;
		}

		to {
			opacity: 1;
		}
	}

	@keyframes sheet-up {
		from {
			transform: translateY(100%);
		}

		to {
			transform: translateY(0);
		}
	}
</style>
