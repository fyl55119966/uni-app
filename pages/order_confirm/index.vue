<template>
	<view class="page">
		<nav-bar title="确认订单" bg="#FFFAF0" />

		<view v-if="detail" class="card goods">
			<image class="goods__img" :src="detail.images[0]" mode="aspectFill" />
			<view class="goods__body">
				<text class="goods__title">{{ detail.title }}</text>
				<text class="goods__spec">规格 {{ gram }}g · 数量 1</text>
			</view>
		</view>

		<view class="card addr">
			<text class="card__head">收货地址</text>
			<view class="addr__row">
				<text v-if="address" class="addr__who">{{ address.name }} {{ address.phone }}</text>
				<text v-if="address" class="addr__text">{{ address.region }}{{ address.detail }}</text>
				<text v-else class="addr__empty" @click="pickAddress">请选择收货地址 ›</text>
			</view>
		</view>

		<view class="card">
			<text class="card__head">配送方式</text>
			<view class="ways">
				<view class="ways__btn" :class="{ 'is-on': mode === 'express' }" @click="setMode('express')">快递配送</view>
				<view class="ways__btn" :class="{ 'is-on': mode === 'pickup' }" @click="setMode('pickup')">到店自提</view>
			</view>
		</view>

		<view class="card price">
			<view class="line">
				<text class="line__label">当前实时金价</text>
				<text class="line__value">¥{{ priceText }}/g</text>
			</view>
			<view class="line">
				<text class="line__label">下单商品款</text>
				<text class="line__value">¥{{ goodsText }}</text>
			</view>
			<view class="line">
				<text class="line__label">提货工费</text>
				<text class="line__value">¥{{ laborText }}</text>
			</view>
			<view class="line">
				<text class="line__label">预计订单总额</text>
				<text class="line__value">¥{{ totalText }}</text>
			</view>
			<view class="line line--pay">
				<text class="line__label">本次需付</text>
				<text class="line__value">¥{{ goodsText }}</text>
			</view>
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
			<view class="bar__btn" :class="{ 'is-disabled': !canSubmit }" @click="submit">支付商品款并创建订单</view>
		</view>

	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getBar } from '@/api/coins.js'
import { getProduct } from '@/api/shop.js'
import { getCheckout, createOrder } from '@/api/order.js'
import { requireLogin } from '@/utils/guard.js'

export default {
	components: { navBar },
	data() {
		return {
			type: 'bar',
			id: '',
			gram: 30,
			detail: null,
			checkout: { stores: [], addresses: [] },
			mode: 'express',
			storeId: '',
			addressId: '',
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
			return this.goods.toFixed(2)
		},
		priceText() {
			return this.price.toFixed(2)
		},
		laborText() {
			return (this.gramNum * this.labor).toFixed(2)
		},
		totalText() {
			return (this.goods + this.gramNum * this.labor).toFixed(2)
		},
		canSubmit() {
			return Boolean(this.detail) && this.agreed
		}
	},
	created() {
		const info = uni.getSystemInfoSync ? uni.getSystemInfoSync() : {}
		this.statusBarHeight = info.statusBarHeight || 0
	},
	onLoad(query) {
		if (!requireLogin('/pages/order_confirm/index?' + this.queryString(query))) return
		this.type = query.type || 'bar'
		this.id = query.id || ''
		this.gram = Number(query.gram || 30)
		this.load()
	},
	methods: {
		queryString(query) {
			return Object.keys(query || {})
				.map((k) => `${k}=${encodeURIComponent(query[k])}`)
				.join('&')
		},
		async load() {
			this.detail = this.type === 'bar' ? await getBar(this.gram) : await getProduct(this.id)
			this.checkout = await getCheckout()
			if (this.detail && Number(this.detail.gram) > 0) {
				this.gram = Number(String(this.detail.gram).replace('g', '')) || this.gram
			}
			if (!this.storeId) this.storeId = this.checkout.stores[0] ? this.checkout.stores[0].id : ''
			const def = this.checkout.addresses.find((a) => a.isDefault) || this.checkout.addresses[0]
			if (!this.addressId && def) this.addressId = def.id
		},
		openRules() {
			uni.navigateTo({ url: '/pages/rules/index' })
		},
		setMode(mode) {
			this.mode = mode
			if (mode === 'pickup' && !this.storeId && this.checkout.stores.length) {
				this.storeId = this.checkout.stores[0].id
			}
		},
		pickAddress() {
			if (!this.checkout.addresses.length) {
				return uni.showToast({ title: '请先在地址管理中新增收货地址', icon: 'none' })
			}
			uni.showActionSheet({
				itemList: this.checkout.addresses.map((a) => `${a.name} ${a.phone} ${a.detail}`),
				success: ({ tapIndex }) => {
					this.addressId = this.checkout.addresses[tapIndex].id
				}
			})
		},
		async submit() {
			if (this.submitting) return
			if (!this.agreed) {
				return uni.showToast({ title: '请先阅读并同意订购规则', icon: 'none' })
			}
			if (this.mode === 'express' && !this.addressId) {
				return uni.showToast({ title: '请选择收货地址', icon: 'none' })
			}
			if (this.mode === 'pickup' && !this.storeId) {
				return uni.showToast({ title: '请选择自提门店', icon: 'none' })
			}
			this.submitting = true
			try {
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
				// 临时：先跳到 CRMEB 原生收银台预览（自建收银台为 /pages/cashier/index）
				uni.navigateTo({
					url: `/pages/goods/cashier/index?order_id=${order.orderNo}`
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
	background: #F6F5F2;
}

.card {
	margin: 24rpx 24rpx 0;
	padding: 28rpx 30rpx;
	background: #fff;
	border: 1rpx solid #F0EDE6;
	border-radius: 16rpx;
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
		border-radius: 12rpx;
		background: $gold-cream-200;
	}

	&__body {
		flex: 1;
		display: flex;
		flex-direction: column;
		margin-left: 22rpx;
	}

	&__title {
		font-size: 30rpx;
		font-weight: 500;
		color: #2B2B2B;
	}

	&__spec {
		margin-top: 12rpx;
		font-size: 26rpx;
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
	padding-bottom: 20rpx;
}

.line {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 0;
	font-size: 28rpx;

	& + & {
		border-top: 1rpx solid #F5F2EC;
	}

	&__label {
		color: #4A4A4A;
	}

	&__value {
		color: #333333;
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
		width: 34rpx;
		height: 34rpx;
		border: 2rpx solid #CFCAC1;
		border-radius: 50%;
		box-sizing: border-box;
		margin-right: 14rpx;

		&.is-on {
			border-color: #D9A133;
			background: #FFFFFF;
		}
	}

	&__tick {
		font-size: 24rpx;
		font-weight: 700;
		line-height: 1;
		color: #D9A133;
	}

	&__text {
		font-size: 26rpx;
		color: #8A8A8A;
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
	padding: 16rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
	background: #F5F4F0;

	&__btn {
		height: 96rpx;
		border-radius: 12rpx;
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
