<template>
	<view class="page">
		<nav-bar :title="navTitle" bg="#FEFAEF" />

		<view v-if="detail" class="card goods">
			<image class="goods__img" :src="detail.images[0]" mode="aspectFill" />
			<view class="goods__body">
				<text class="goods__title">{{ detail.title }}</text>
				<text class="goods__spec">规格 {{ gram }}g · 数量 {{ num }}</text>
			</view>
		</view>

		<view v-if="type !== 'bar'" class="card addr" @click="pickAddress">
			<text class="card__head">收货地址</text>
			<view class="addr__row">
				<text v-if="address" class="addr__who">{{ address.name }} {{ address.phone }}</text>
				<text v-if="address" class="addr__text">{{ address.region }}{{ address.detail }}</text>
				<text v-else class="addr__empty">请选择收货地址 ›</text>
			</view>
		</view>

		<view v-if="type !== 'bar'" class="card">
			<text class="card__head">配送方式</text>
			<view class="ways">
				<view class="ways__btn" :class="{ 'is-on': mode === 'express' }" @click="setMode('express')">快递配送</view>
				<view class="ways__btn" :class="{ 'is-on': mode === 'pickup' }" @click="setMode('pickup')">到店自提</view>
			</view>
		</view>

		<view v-if="type === 'bar'" class="card coupon">
			<text class="card__head">优惠券</text>
			<text class="coupon__sub">{{ couponText }}</text>
		</view>

		<view class="card price" :class="{ 'price--bar': type === 'bar' }">
			<template v-if="type === 'bar'">
				<view class="line">
					<text class="line__label">当前实时金价</text>
					<text class="line__value">¥{{ priceText }}/g</text>
				</view>
				<view class="line">
					<text class="line__label">黄金金额</text>
					<text class="line__value">¥{{ goodsText }}</text>
				</view>
				<view class="line">
					<text class="line__label">工费</text>
					<text class="line__value">¥{{ laborText }}</text>
				</view>
				<view class="line">
					<text class="line__label">预计订单总额</text>
					<text class="line__value">¥{{ totalText }}</text>
				</view>
				<view class="line">
					<text class="line__label">预计定金（{{ depositRatioText }}%）</text>
					<text class="line__value">¥{{ depositText }}</text>
				</view>
				<view class="line line--tail">
					<text class="line__label">预计尾款</text>
					<text class="line__value">¥{{ tailText }}</text>
				</view>
				<text class="price__note">提交后以最终成交金额为准</text>
			</template>
			<template v-else>
				<view class="line">
					<text class="line__label">当前订购金价</text>
					<text class="line__value">¥{{ priceText }}/g</text>
				</view>
				<view class="line">
					<text class="line__label">商品克重</text>
					<text class="line__value">{{ weightText }}g</text>
				</view>
				<view class="line">
					<text class="line__label">货款</text>
					<text class="line__value">¥{{ goodsText }}</text>
				</view>
				<view class="line">
					<text class="line__label">工费（¥{{ feeText }}/g）</text>
					<text class="line__value">¥{{ laborText }}</text>
				</view>
				<view class="line">
					<text class="line__label">订单总额</text>
					<text class="line__value">¥{{ totalText }}</text>
				</view>
				<view class="line">
					<text class="line__label">定金（{{ depositRatioText }}%）</text>
					<text class="line__value">¥{{ depositText }}</text>
				</view>
				<view class="line">
					<text class="line__label">待付尾款</text>
					<text class="line__value">¥{{ tailText }}</text>
				</view>
				<view class="line line--pay">
					<text class="line__label">本次需付定金</text>
					<text class="line__value">¥{{ depositText }}</text>
				</view>
				<view v-if="q" class="price__tip">
					金额由后端试算：工费 ¥{{ feeText }}/g · 预计尾款 ¥{{ estimatedText }}（随行情变动，以支付时为准）
				</view>
			</template>
		</view>
		<view class="card rules">
			<text class="card__head">订购规则</text>
			<view class="rules__row" @click="agreed = !agreed">
				<view class="rules__check" :class="{ 'is-on': agreed }">
					<text v-if="agreed" class="rules__tick">✓</text>
				</view>
				<text class="rules__text">我已阅读并同意<text class="rules__link" @click.stop="openRules">《订购规则》</text></text>
			</view>
		</view>

		<view class="bar">
			<view class="bar__btn" :class="{ 'is-disabled': !canSubmit }" @click="submit">{{ submitLabel }}</view>
		</view>

	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getBar } from '@/api/coins.js'
import { getProduct, getProductMock } from '@/api/shop.js'
import { getCheckout, createOrder } from '@/api/order.js'
import { confirmGoldOrder, createGoldOrder } from '@/api/gold-order.js'
import { takeQuote } from '@/utils/quote-store.js'
import { getCoin } from '@/api/coins.js'
import { getAddresses } from '@/api/address.js'
import { requireLogin } from '@/utils/guard.js'

export default {
	components: { navBar },
	data() {
		return {
			type: 'bar',
			id: '',
			gram: 30,
			num: 1,
			detail: null,
			quote: null,
			checkout: { stores: [], addresses: [] },
			mode: 'express',
			storeId: '',
			addressId: '',
			pickedAddress: null,
			agreed: false,

			submitting: false,
			statusBarHeight: 0
		}
	},
	computed: {
		store() {
			return this.checkout.stores.find((s) => s.id === this.storeId) || this.checkout.stores[0] || {}
		},
		address() {
			if (this.pickedAddress) return this.pickedAddress
			return this.checkout.addresses.find((a) => a.id === this.addressId) || null
		},
		gramNum() {
			if (!this.detail) return this.gram
			return Number(String(this.detail.gram || '').replace(/[^\d.]/g, '')) || this.gram
		},
		price() {
			if (!this.detail) return 0
			return Number(this.detail.unit || this.detail.price) || 0
		},
		labor() {
			return this.detail ? Number(this.detail.labor) || 0 : 0
		},
		goods() {
			if (!this.detail) return 0
			return this.gramNum > 0 ? this.gramNum * this.price : this.price
		},
		goodsText() {
			if (this.q) return this.q.goodsAmount.toFixed(2)
			return this.goods.toFixed(2)
		},
		priceText() {
			if (this.q) return this.q.goldPrice.toFixed(2)
			return this.price.toFixed(2)
		},
		laborText() {
			if (this.q) return this.q.laborFee.toFixed(2)
			return (this.gramNum * this.labor).toFixed(2)
		},
		totalText() {
			if (this.q) return this.q.orderTotal.toFixed(2)
			return (this.goods + this.gramNum * this.labor).toFixed(2)
		},
		q() {
			return this.quote || null
		},
		weightText() {
			const w = this.q ? this.q.weight : this.gramNum
			return Number(w || 0).toFixed(2)
		},
		feeText() {
			return (this.q ? this.q.goldFee : this.labor).toFixed(2)
		},
		depositRatioText() {
			const r = this.q ? this.q.depositRatio : this.detail && this.detail.depositRatio
			return Number(r || 0).toFixed(0)
		},
		depositText() {
			if (this.q) return this.q.depositAmount.toFixed(2)
			return (this.goods * (Number(this.depositRatioText) / 100)).toFixed(2)
		},
		tailText() {
			if (this.q) return this.q.tailAmount.toFixed(2)
			return (this.goods + this.gramNum * this.labor - Number(this.depositText)).toFixed(2)
		},
		estimatedText() {
			return this.q ? this.q.estimatedTailAmount.toFixed(2) : this.tailText
		},
		canSubmit() {
			return Boolean(this.detail)
		},
		navTitle() {
			return this.type === 'bar' ? '确认订购' : '确认订单'
		},
		submitLabel() {
			return this.type === 'bar' ? '支付定金并创建订单' : '支付商品款并创建订单'
		},
		couponText() {
			const list = (this.checkout && this.checkout.coupons) || []
			return list.length ? `有 ${list.length} 张优惠券可用` : '暂不可用于订单结算'
		}
	},
	created() {
		const info = uni.getSystemInfoSync ? uni.getSystemInfoSync() : {}
		this.statusBarHeight = info.statusBarHeight || 0
	},
	onLoad(query) {
		this.useCachedQuote = String((query && query.quote) || '') === '1'
		if (!requireLogin('/pages/trade/order_confirm/index?' + this.queryString(query))) return
		this.type = query.type || 'bar'
		this.id = query.id || ''
		this.gram = Number(query.gram || 30)
		const num = parseInt((query && query.num) || '1', 10)
		this.num = num > 0 ? Math.min(num, 99) : 1
		this.load()
	},
	methods: {
		queryString(query) {
			return Object.keys(query || {})
				.map((k) => `${k}=${encodeURIComponent(query[k])}`)
				.join('&')
		},
		async load() {
			if (this.type === 'bar') {
				// 订购抽屉已试算：优先用缓存结果，保证与抽屉金额一致
				let cached = null
				if (this.useCachedQuote) cached = takeQuote()
				if (cached) {
					this.applyQuote(cached)
				} else {
					await this.loadQuote()
				}
			} else {
				// 商品详情页点「立即订购」时已完成试算，先取出缓存，避免被后面的商品请求异常打断
				if (this.useCachedQuote) {
					const cached = takeQuote()
					if (cached) this.quote = cached
				}
				try {
					this.detail = await getProduct(this.id)
				} catch (error) {
					console.warn('[order_confirm] 商品接口不可用，使用本地 mock：', error && error.message)
					this.detail = getProductMock(this.id)
				}
			}
			try {
				this.checkout = await getCheckout()
			} catch (error) {
				// 后端没有 /order/checkout 时不影响试算与下单
				this.checkout = { stores: [], addresses: [], coupons: [], subsidy: null }
			}
			this.applyDefaultAddress()
			if (this.detail && Number(this.detail.gram) > 0) {
				this.gram = Number(String(this.detail.gram).replace('g', '')) || this.gram
			}
			const stores = (this.checkout && this.checkout.stores) || []
			const addresses = (this.checkout && this.checkout.addresses) || []
			if (!this.storeId) this.storeId = stores[0] ? stores[0].id : ''
			const def = addresses.find((a) => a.isDefault) || addresses[0]
			if (!this.addressId && def) this.addressId = def.id
		},
		applyDefaultAddress() {
			if (this.pickedAddress) return
			const list = getAddresses() || []
			if (!list.length) return
			const target = list.find((a) => a.isDefault) || list[0]
			this.pickedAddress = target
			this.addressId = target.id
		},
		async loadQuote() {
			try {
				const coin = await getCoin()
				const spec = (coin.specMap && coin.specMap[this.gram]) || null
				const skuId = spec && spec.id ? Number(spec.id) : 0
				if (!skuId) throw new Error('未找到该克重的规格')
				const quote = await confirmGoldOrder({ product_id: Number(coin.id) || 6, sku_id: skuId, num: this.num })
				this.applyQuote(quote)
			} catch (error) {
				this.quote = null
				uni.showToast({ title: (error && error.message) || '试算失败', icon: 'none' })
			}
		},
		applyQuote(quote) {
			if (!quote) return
			this.quote = quote
			// 数量>1 时 quote.weight 是总克重，单件克重优先取 unit_weight
			const unitGram = Number(quote.unitWeight) > 0
				? Number(quote.unitWeight)
				: (Number(quote.weight) > 0 && this.num > 1
					? Number((Number(quote.weight) / this.num).toFixed(4))
					: Number(quote.weight) || this.gram)
			this.detail = {
				id: `bar-${unitGram || this.gram}`,
				type: 'bar',
				title: quote.productName || `${unitGram || this.gram}g 标准金条`,
				images: [quote.productImage || `/static/images/gold/coin-${unitGram || this.gram}.webp`],
				gram: unitGram || this.gram,
				price: quote.goldPrice,
				labor: quote.goldFee,
				depositRatio: quote.depositRatio
			}
			if (Number(this.detail.gram) > 0) this.gram = Number(this.detail.gram)
		},
		openRules() {
			uni.navigateTo({ url: '/pages/content/rules/index' })
		},
		setMode(mode) {
			this.mode = mode
			if (mode === 'pickup' && !this.storeId && this.checkout.stores.length) {
				this.storeId = this.checkout.stores[0].id
			}
		},
		pickAddress() {
			uni.navigateTo({
				url: '/pages/trade/address/list/index?select=1',
				events: {
					picked: (item) => {
						if (!item) return
						this.pickedAddress = item
						this.addressId = item.id
					}
				}
			})
		},
		async submit() {
			if (this.submitting) return
			if (!this.agreed) {
				return uni.showToast({ title: '请先阅读并同意订购规则', icon: 'none' })
			}
			if (this.type !== 'bar' && this.mode === 'express' && !this.addressId) {
				return uni.showToast({ title: '请选择收货地址', icon: 'none' })
			}
			if (this.type !== 'bar' && this.mode === 'pickup' && !this.storeId) {
				return uni.showToast({ title: '请选择自提门店', icon: 'none' })
			}
			this.submitting = true
			try {
				if (this.type === 'bar') {
					const spec = this.quote || {}
					const created = await createGoldOrder({
						product_id: spec.productId || Number(this.id) || 6,
						sku_id: spec.skuId || 0,
						num: this.num
					})
					this.submitting = false
					const deposit = Number(created.depositAmount || spec.depositAmount || 0)
					// 先把「我的订购」放到支付页下面：这样支付页返回手势/返回键也直接回列表
					const payUrl = '/pages/trade/pay-password/index?scene=gold-deposit&orderId=' + encodeURIComponent(created.orderNo) +
						'&amount=' + deposit
					const listUrl = '/pages/trade/orders/index?tab=all'
					return uni.redirectTo({
						url: listUrl,
						success: () => uni.navigateTo({ url: payUrl, animationType: 'none' }),
						fail: () => uni.navigateTo({ url: payUrl })
					})
				}
				const order = await createOrder({
					type: this.type,
					goodsId: this.detail.id,
					title: this.detail.title,
					image: this.detail.images[0],
					price: this.price,
					labor: this.labor,
					gram: this.gram,
					mode: this.mode,
					storeId: this.mode === 'pickup' ? this.storeId : '',
					addressId: this.mode === 'express' ? this.addressId : '',
					total: this.goods + this.gramNum * this.labor,
					deposit: this.goods,
					balance: this.gramNum * this.labor
				})
				// 临时：先跳到 CRMEB 原生收银台预览（自建收银台为 /pages/trade/cashier/index）
				uni.navigateTo({
					url: `/pages/trade/goods/cashier/index?order_id=${order.orderNo}`
				})
			} finally {
				this.submitting = false
			}
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(200rpx + env(safe-area-inset-bottom));
	background: #F5F3EF;
}

.card {
	margin: 24rpx 24rpx 0;
	padding: 34rpx;
	background: #fff;
	border-radius: 20rpx;
	box-sizing: border-box;
}

.card__head {
	display: block;
	font-size: 32rpx;
	font-weight: 700;
	line-height: 1.2;
	color: #2B2B2B;
}

.goods {
	display: flex;
	align-items: center;

	&__img {
		width: 146rpx;
		height: 146rpx;
		border-radius: 16rpx;
		background: $gold-cream-200;
	}

	&__body {
		flex: 1;
		display: flex;
		flex-direction: column;
		margin-left: 24rpx;
	}

	&__title {
		font-size: 34rpx;
		font-weight: 500;
		color: #2B2B2B;
	}

	&__spec {
		margin-top: 14rpx;
		font-size: 28rpx;
		color: #8A8A8A;
	}
}

.addr {
	&__row {
		display: flex;
		align-items: flex-start;
		margin-top: 22rpx;
	}

	&__who {
		flex: none;
		margin-right: 20rpx;
		font-size: 28rpx;
		font-weight: 600;
		line-height: 40rpx;
		color: #2B2B2B;
	}

	&__text {
		flex: 1;
		font-size: 26rpx;
		line-height: 40rpx;
		color: #8C8C8C;
	}

	&__empty {
		font-size: 28rpx;
		color: #8C8C8C;
	}
}

.ways {
	display: flex;
	margin-top: 22rpx;

	&__btn {
		flex: 1;
		height: 76rpx;
		border: 1rpx solid #EDEAE3;
		border-radius: 10rpx;
		font-size: 28rpx;
		line-height: 74rpx;
		text-align: center;
		color: #B0ABA2;
		background: #FFFFFF;

		& + & {
			margin-left: 20rpx;
		}

		&.is-on {
			border-color: #E8D3A8;
			background: #FDF6E8;
			color: #B07D18;
		}
	}
}

.price {
	padding-bottom: 26rpx;

	&--bar {
		padding-top: 10rpx;
		padding-bottom: 30rpx;

		.line {
			padding: 20rpx 0;

			& + .line {
				border-top: none;
			}
		}
	}

	&__note {
		display: block;
		margin-top: 8rpx;
		font-size: 24rpx;
		line-height: 34rpx;
		color: #9C968D;
	}

	&__tip {
		margin-top: 12rpx;
		padding-top: 14rpx;
		border-top: 1rpx dashed #EFE3CB;
		font-size: 22rpx;
		line-height: 32rpx;
		color: #A87820;
	}
}

.coupon {
	&__sub {
		display: block;
		margin-top: 16rpx;
		font-size: 28rpx;
		line-height: 40rpx;
		color: #9C968D;
	}
}

.line {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 0;
	font-size: 30rpx;

	& + & {
		border-top: 1rpx solid #F5F2EC;
	}

	&__label {
		color: #3C3C3C;
	}

	&__value {
		color: #333333;
	}

	&--tail {
		.line__label,
		.line__value {
			font-weight: 700;
			color: #1F1F1F;
		}
	}

	&--pay {
		padding-top: 26rpx;
		padding-bottom: 6rpx;

		.line__label,
		.line__value {
			font-size: 32rpx;
			font-weight: 700;
			color: #1F1F1F;
		}
	}
}

.rules {
	&__row {
		display: flex;
		align-items: center;
		margin-top: 24rpx;
	}

	&__check {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40rpx;
		height: 40rpx;
		border: 2rpx solid #CFCAC1;
		border-radius: 50%;
		box-sizing: border-box;
		margin-right: 16rpx;

		&.is-on {
			border-color: #D9A133;
			background: #FFFFFF;
		}
	}

	&__tick {
		font-size: 26rpx;
		font-weight: 700;
		line-height: 1;
		color: #D9A133;
	}

	&__text {
		font-size: 28rpx;
		color: #6F6A62;
	}

	&__link {
		color: #C08A22;
		text-decoration: underline;
	}
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 20;
	padding: 18rpx 24rpx calc(22rpx + env(safe-area-inset-bottom));
	background: #F5F3EF;

	&__btn {
		height: 98rpx;
		border-radius: 49rpx;
		background: $gold-gradient;
		font-size: 32rpx;
		font-weight: 700;
		line-height: 96rpx;
		text-align: center;
		color: #352811;

		&.is-disabled {
			background: #E5E1D8;
			color: #B9B4AC;
		}
	}
}

.mask {
	position: fixed;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	z-index: 199;
	display: flex;
	align-items: flex-end;
	background: rgba(0, 0, 0, 0.45);
}

.sheet {
	width: 100%;
	padding: 32rpx 30rpx calc(28rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	border-radius: 24rpx 24rpx 0 0;
	box-sizing: border-box;

	&__title {
		display: block;
		font-size: 34rpx;
		font-weight: 700;
		text-align: center;
		color: #2B2B2B;
	}

	&__body {
		max-height: 60vh;
		margin-top: 24rpx;
	}

	&__p {
		display: block;
		font-size: 28rpx;
		line-height: 46rpx;
		color: #4A4A4A;
	}

	&__btn {
		height: 88rpx;
		margin-top: 28rpx;
		border-radius: 12rpx;
		background: $gold-gradient;
		font-size: 30rpx;
		font-weight: 600;
		line-height: 88rpx;
		text-align: center;
		color: #352811;
	}
}
</style>
