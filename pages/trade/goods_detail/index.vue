<template>
	
	<view class="page-root">
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view v-if="loading && !detail" class="state">
			<text class="state__text">加载中…</text>
		</view>
		<view v-else-if="!detail" class="state" @click="retryLoad">
			<text class="state__text">{{ loadError || '商品加载失败' }}</text>
			<text class="state__sub">点击重试</text>
		</view>

		<image v-if="detail" class="gallery" :src="detail.images[0]" mode="aspectFill" />

		<view v-if="detail" class="detail">
			<view class="detail__top">
				<text class="detail__title">{{ detail.title }}</text>
				<view class="detail__chip">
					<image class="detail__chip-icon" src="/static/icons/ic-ship.png"
						mode="aspectFit" />
					<text class="detail__chip-text">{{ logged ? deliveryText : '登录后选择配送方式' }}</text>
				</view>
			</view>
			<text v-if="detail.subtitle" class="detail__sub">{{ detail.subtitle }}</text>

			<view v-if="!logged" class="tip">商品信息与库存可直接查看，登录后获取服务端实时结算价并订购。</view>

			<view class="detail__hr" />

			<view class="spec">
				<text class="spec__label">选择规格</text>
				<scroll-view class="spec__scroll" scroll-x="true" :show-scrollbar="false">
					<view class="spec__row">
						<view v-for="g in specs" :key="g" class="spec__pill" :class="{ 'is-active': g === gram }"
							@click="selectGram(g)">
							{{ g }}g
						</view>
					</view>
				</scroll-view>
				<text class="spec__hint">规格 {{ gram }}g</text>
			</view>

			<view v-if="logged" class="price">
				<view class="line">
					<text class="line__label">当前实时金价</text>
					<text class="line__value line__value--red">¥{{ priceText }}/g</text>
				</view>
				<view class="line">
					<text class="line__label">下单商品款</text>
					<text class="line__value">¥{{ goodsText }}</text>
				</view>
				<view class="line">
					<text class="line__label">提货工费</text>
					<text class="line__value">¥{{ laborText }}/g × {{ gram }}g = ¥{{ laborTotalText }}</text>
				</view>
				<view class="line line--total">
					<text class="line__label">预计订单总额</text>
					<text class="line__value">¥{{ totalText }}</text>
				</view>
				<view class="line line--pay">
					<text class="line__label">本次下单支付</text>
					<text class="line__value">¥{{ payText }}</text>
				</view>
				<view class="line">
					<text class="line__label">可用库存</text>
					<text class="line__value">{{ detail.stock }}件</text>
				</view>
				<view class="line">
					<text class="line__label">单笔限购</text>
					<text class="line__value">{{ detail.limit }}件</text>
				</view>
				<view class="line">
					<text class="line__label">配送方式</text>
					<text class="line__value">{{ deliveryText }}</text>
				</view>
			</view>

			<view v-else class="price">
				<view class="line">
					<text class="line__label">定价方式</text>
					<text class="line__value">实时金价计价</text>
				</view>
				<view class="line">
					<text class="line__label">商品工费</text>
					<text class="line__value">¥{{ laborText }}/g</text>
				</view>
				<view class="line">
					<text class="line__label">可用库存</text>
					<text class="line__value">{{ detail.stock }}件</text>
				</view>
				<view class="line">
					<text class="line__label">单笔限购</text>
					<text class="line__value">{{ detail.limit }}件</text>
				</view>
				<view class="line">
					<text class="line__label">配送方式</text>
					<text class="line__value">登录后选择配送方式</text>
				</view>
			</view>
		</view>

		<view class="hold" />

		

		
	</view>
		</scroll-view>
		<view class="head">
			<nav-bar title="商品详情" :bg="navBg" :color="navColor" :back-icon="navBackIcon" :hairline="scrolled"
				hairline-color="#EFE6D3" :title-size="36" :fixed="true" :overlay="true" />
		</view>
		<view v-if="detail" class="bar">
			<view class="bar__rules" @click="showRules = true">订购规则</view>
			<view class="bar__buy" @click="buy">立即订购</view>
		</view>
		<view v-if="showRules" class="buy-tip">
			<view class="buy-tip__mask" @click="showRules = false" />
			<view class="buy-tip__dialog">
				<text class="buy-tip__title">购买说明</text>
				<text class="buy-tip__text">下单时支付商品款；黄金商品工费在提货环节另行支付，最终金额和状态以后端为准。</text>
				<view class="buy-tip__btn" @click="showRules = false">确定</view>
			</view>
		</view>
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getFavorites, toggleFavorite } from '@/utils/favorite.js'
import { isLoggedIn } from '@/utils/guard.js'
import { getBar, getCoin } from '@/api/coins.js'
import { getProduct } from '@/api/shop.js'
import { confirmGoldOrder } from '@/api/gold-order.js'
import { setQuote } from '@/utils/quote-store.js'
import { requireLogin, canBuyNow } from '@/utils/guard.js'

export default {
	components: { navBar },
	data() {
		return {
			type: 'bar',
			id: '',
			detail: null,
			loading: false,
			scrolled: false,
			loadError: '',
			gram: 30,
			favorites: [],
			showRules: false
		}
	},
	computed: {
		navBg() {
			return this.scrolled ? '#FFFAEF' : 'transparent'
		},
		navColor() {
			return this.scrolled ? '#2B2723' : '#FFFFFF'
		},
		navBackIcon() {
			return '/static/icons/ic-back-dark.png'
		},
		logged() {
			return isLoggedIn()
		},
		specs() {
			if (!this.detail) return []
			const raw = this.detail.specs || [this.detail.gram]
			return raw
				.map((g) => Number(String(g).replace(/[^\d.]/g, '')))
				.filter((g) => g > 0)
		},
		priceText() {
			return Number(this.unitPrice).toFixed(2)
		},
		unitPrice() {
			if (!this.detail) return 0
			return Number(this.detail.unit || this.detail.price || 0)
		},
		laborText() {
			return Number(this.detail ? this.detail.labor : 0).toFixed(2)
		},
		goods() {
			if (!this.detail) return 0
			return Number(this.gram) > 0 ? Number(this.gram) * this.unitPrice : this.unitPrice
		},
		laborTotal() {
			if (!this.detail) return 0
			return Number(this.gram) * Number(this.detail.labor)
		},
		total() {
			return this.goods + this.laborTotal
		},
		goodsText() {
			return this.goods.toFixed(2)
		},
		laborTotalText() {
			return this.laborTotal.toFixed(2)
		},
		totalText() {
			return this.total.toFixed(2)
		},
		payText() {
			return this.goods.toFixed(2)
		},
		deliveryText() {
			return (this.detail && this.detail.delivery ? this.detail.delivery : []).join('、')
		},
		favorite() {
			return this.favorites.includes(String(this.detail && this.detail.id))
		}
	},
	onPageScroll(e) {
		const next = (e && e.scrollTop) > 60
		if (next !== this.scrolled) this.scrolled = next
	},
	onLoad(query) {
		this.type = query.type || 'bar'
		this.id = query.id || ''
		this.gram = Number(query.gram || 30)
		this.favorites = getFavorites()
		this.load()
	},
	methods: {
		async load() {
			this.loading = true
			this.loadError = ''
			try {
				if (this.type === 'bar') {
					let bar = null
					try {
						bar = await getBar(this.gram)
					} catch (e) {
						// 真实环境没有 /goods/bar 接口时静默降级
						bar = null
					}
					this.detail = bar || (await this.loadBarFromCoin())
				} else {
					this.detail = await getProduct(this.id)
				}
			} catch (e) {
				this.detail = null
				this.loadError = (e && e.message) || '商品加载失败'
			} finally {
				this.loading = false
			}
			if (!this.detail) return
			if (this.detail.gram) this.gram = Number(String(this.detail.gram).replace('g', '')) || 0
		},
		// 用金币页同一份数据（/product/detail/6 规格 + /gold/price）拼出标准金条详情
		async loadBarFromCoin() {
			const coin = await getCoin()
			const grams = (coin.specs || []).map((item) => Number(item))
			const spec = (coin.specMap && coin.specMap[this.gram]) || {}
			const gram = Number(spec.gram || this.gram || grams[0] || 30)
			const price = Number(coin.price || 0)
			const fee = Number(spec.fee != null ? spec.fee : coin.laborFee || 0)
			const ratio = Number(spec.ratio != null ? spec.ratio : coin.depositRatio || 0)
			this.gram = gram
			return {
				id: `bar-${gram}`,
				type: 'bar',
				title: `${gram}g 标准金条`,
				subtitle: '足金9999 · 投资金条',
				images: [spec.image || `/static/images/gold/coin-${gram}.png`],
				gram,
				specs: grams.length ? grams : [gram],
				price,
				labor: fee,
				depositRatio: ratio,
				stock: Number(spec.stock || 99),
				limit: 5,
				delivery: ['快递配送', '到店自提']
			}
		},
		retryLoad() {
			this.load()
		},
		selectGram(gram) {
			this.gram = gram
			if (this.type === 'bar') {
				this.detail = { ...this.detail, title: `${gram}g 标准金条`, images: [`/static/images/gold/coin-${gram}.png`] }
			}
		},
		toggleFav() {
			if (!isLoggedIn()) {
				const q = this.type === 'bar' ? `type=bar&gram=${this.gram}` : `type=jewelry&id=${this.id}`
				uni.navigateTo({ url: '/pages/user/login/index?redirect=' + encodeURIComponent('/pages/trade/goods_detail/index?' + q) })
				return
			}
			const key = String(this.detail.id)
			this.favorites = toggleFavorite(key)
		},
		openService() {
			uni.navigateTo({ url: '/pages/content/placeholder/index?title=' + encodeURIComponent('联系客服') })
		},
		async buy() {
			if (!requireLogin(`/pages/trade/goods_detail/index?type=${this.type}&id=${this.id}&gram=${this.gram}`)) return
			if (!canBuyNow()) {
				uni.showToast({ title: '现在休市中', icon: 'none' })
				return
			}
			const url = `/pages/trade/order_confirm/index?type=${this.type}&id=${this.detail.id}&gram=${this.gram}`

			// 饰品下单前先走后端试算（POST /gold/order/confirm），金额以服务端为准
			if (this.type !== 'bar' && !this.buying) {
				this.buying = true
				uni.showLoading({ title: '计价中…', mask: true })
				try {
					const quote = await confirmGoldOrder({
						product_id: Number(this.detail.productId || this.detail.id) || 0,
						sku_id: Number(this.detail.skuId || 0) || 0,
						num: 1
					})
					if (!quote) throw new Error('该商品暂不支持在线订购')
					setQuote(quote)
					this.buying = false
					uni.hideLoading()
					uni.navigateTo({ url: url + '&quote=1' })
					return
				} catch (error) {
					uni.hideLoading()
					this.buying = false
					console.warn('[goods_detail] 试算失败：', error && error.message)
					uni.showToast({ title: (error && error.message) || '计价失败，请稍后重试', icon: 'none', duration: 2400 })
					return
				}
			}

			uni.navigateTo({ url })
		}
	}
}
</script>

<style lang="scss" scoped>
.state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 240rpx 0;

	&__text {
		font-size: 28rpx;
		color: #8C8377;
	}

	&__sub {
		margin-top: 14rpx;
		font-size: 24rpx;
		color: #A87820;
	}
}

.page {
	min-height: 100vh;
	padding-bottom: calc(142rpx + env(safe-area-inset-bottom));
	background: #F5F4F0;
}

.head {
	position: absolute;
	left: 0;
	right: 0;
	top: 0;
	z-index: 10;
	background: rgba(0, 0, 0, 0.47);
}

.gallery {
	display: block;
	width: 100%;
	height: 648rpx;
	background: $gold-cream-200;
}

.detail {
	position: relative;
	z-index: 2;
	margin: -5rpx 29rpx 0;
	padding: 26rpx 26rpx 24rpx;
	background: #fff;
	border-radius: $gold-radius-lg;

	&__top {
		display: flex;
		align-items: center;
	}

	&__title {
		flex: 1;
		font-size: 38rpx;
		font-weight: 700;
		color: $gold-ink-900;
	}

	&__chip {
		display: flex;
		align-items: center;
		flex: none;
		height: 52rpx;
		margin-left: 16rpx;
		padding: 0 16rpx;
		border: 1rpx solid #E8D3A8;
		border-radius: 10rpx;
	}

	&__chip-icon {
		width: 26rpx;
		height: 26rpx;
		margin-right: 8rpx;
	}

	&__chip-text {
		font-size: 24rpx;
		color: #A87820;
	}

	&__sub {
		display: block;
		margin-top: 10rpx;
		font-size: 26rpx;
		color: $gold-ink-400;
	}

	&__hr {
		height: 1rpx;
		margin-top: 34rpx;
		background: $gold-line;
	}
}


.tip {
	margin-top: 20rpx;
	padding: 20rpx 22rpx;
	background: #F9F4EA;
	border-radius: 10rpx;
	font-size: 24rpx;
	line-height: 1.6;
	color: #827C74;
}

.spec {
	display: flex;
	align-items: center;
	height: 126rpx;

	&__label {
		flex: none;
		margin-right: 6rpx;
		font-size: 27rpx;
		white-space: nowrap;
		color: $gold-ink-800;
	}

	&__scroll {
		flex: 1;
		overflow: hidden;
	}

	&__row {
		display: inline-flex;
		align-items: center;
	}

	&__pill {
		flex: none;
		height: 76rpx;
		margin-left: 14rpx;
		padding: 0 18rpx;
		white-space: nowrap;
		border: 2rpx solid #ECD199;
		border-radius: 8rpx;
		font-size: 26rpx;
		line-height: 72rpx;
		color: #A87820;

		&.is-active {
			border-color: #ECD199;
			background: #FFF4D9;
		}
	}

	&__hint {
		flex: none;
		margin-left: 16rpx;
		font-size: 24rpx;
		white-space: nowrap;
		color: $gold-ink-300;
	}
}

.price {
	margin-bottom: 0;
	padding: 21rpx 22rpx;
	border: 2rpx solid #F1E9D9;
	background: #FFFAF0;
	border-radius: 12rpx;
}

.line {
	display: flex;
	align-items: flex-start;
	justify-content: space-between;
	padding: 13.5rpx 0;

	&__label {
		font-size: 27rpx;
		color: #6F6860;
	}

	&__value {
		max-width: 470rpx;
		text-align: right;
		font-size: 27rpx;
		color: #6F6860;
	}

	&__value--red {
		color: #D74842;
	}

	&--total {
		margin-top: 4rpx;
		padding-top: 18rpx;
		border-top: 1rpx solid #EFE7D6;

		.line__label,
		.line__value {
			font-size: 30rpx;
			font-weight: 700;
			color: #A87820;
		}

		.line__value {
			font-size: 40rpx;
		}
	}
}

/* 底部操作栏 */
.hold {
	height: calc(150rpx + env(safe-area-inset-bottom));
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 20;
	display: flex;
	align-items: center;
	height: calc(118rpx + env(safe-area-inset-bottom));
	padding: 0 24rpx env(safe-area-inset-bottom);
	background: #FAF8F4;
	box-sizing: border-box;

	&__rules,
	&__buy {
		flex: 1;
		height: 86rpx;
		line-height: 86rpx;
		text-align: center;
		font-size: 32rpx;
		border-radius: 11rpx;
	}

	&__rules {
		margin-right: 20rpx;
		color: #A87820;
		background: #FFFFFF;
		border: 1rpx solid #E8D3A8;
	}

	&__buy {
		color: #352811;
		background: $gold-gradient;
	}
}

/* 购买说明弹窗 */
.buy-tip {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 200;
	display: flex;
	align-items: center;
	justify-content: center;

	&__mask {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.42);
	}

	&__dialog {
		position: relative;
		z-index: 2;
		width: 660rpx;
		padding: 46rpx 46rpx 38rpx;
		background: #fff;
		border-radius: 20rpx;
		box-sizing: border-box;
	}

	&__title {
		display: block;
		text-align: center;
		font-size: 34rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__text {
		display: block;
		margin-top: 26rpx;
		font-size: 30rpx;
		line-height: 1.65;
		text-align: center;
		color: #4A4A4A;
	}

	&__btn {
		margin-top: 40rpx;
		height: 88rpx;
		line-height: 88rpx;
		text-align: center;
		font-size: 32rpx;
		color: #B07D18;
		background: #F3F1EE;
		border-radius: 12rpx;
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
