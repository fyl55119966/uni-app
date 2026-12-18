<template>
	
	<view class="page-root">
		<nav-bar title="申请开票" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
			hairline-color="#EFE6D3" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view class="card">
			<view class="row" @click="pick">
				<text class="row__label">选择已完成订单</text>
				<text class="row__value" :class="{ 'is-empty': !selected }">{{ selected ? selected.title : '未选择' }}</text>
			</view>
			<view class="hr" />
			<text class="note">这里只提交订单信息，发票内容由客服在管理台核对，页面不展示抬头、税号、邮箱或发票号码。</text>
		</view>

		<view v-for="item in orders" :key="item.orderNo" class="order-row" :class="{ 'is-on': selected && selected.orderNo === item.orderNo }"
			@click="selected = item">
			<view class="order-row__body">
				<text class="order-row__title">{{ item.title }}</text>
				<text class="order-row__no">{{ item.orderNo }} · {{ formatTime(item.createdAt) }}</text>
			</view>
			<text class="order-row__amount">¥{{ money(item.total) }}</text>
			<view class="order-row__radio" :class="{ 'is-on': selected && selected.orderNo === item.orderNo }" />
		</view>

		<view v-if="!orders.length" class="card card--empty">
			<text class="empty">暂无可以申请开票的已完成订单</text>
		</view>

		<view v-if="selected" class="card">
			<view class="line"><text class="line__label">订单号</text><text class="line__value">{{ selected.orderNo }}</text></view>
			<view class="line"><text class="line__label">开票金额</text><text class="line__value is-on">¥{{ money(selected.total) }}</text></view>
		</view>

		
	</view>
		</scroll-view>
		<view class="bar">
			<view class="bar__btn" :class="{ 'is-disabled': !selected }" @click="submit">提交开票申请</view>
		</view>
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { applyInvoice, eligibleOrders } from '@/api/promo.js'

export default {
	components: { navBar },
	data() {
		return { orders: [], selected: null }
	},
	onShow() {
		this.load()
	},
	methods: {
		async load() {
			this.orders = await eligibleOrders()
		},
		pick() {
			if (!this.orders.length) return
			uni.showActionSheet({
				itemList: this.orders.map((o) => `${o.title} ¥${this.money(o.total)}`),
				success: (res) => {
					this.selected = this.orders[res.tapIndex]
				}
			})
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		formatTime(ts) {
			const d = new Date(ts || Date.now())
			const p = (n) => String(n).padStart(2, '0')
			return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
		},
		async submit() {
			if (!this.selected) return
			try {
				await applyInvoice(this.selected.orderNo)
				uni.showToast({ title: '已提交开票申请', icon: 'success' })
				setTimeout(() => uni.navigateBack(), 700)
			} catch (error) {
				uni.showToast({ title: error.message, icon: 'none' })
			}
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding: 24rpx 26rpx calc(180rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.card {
	padding: 0 28rpx 24rpx;
	background: #fff;
	border-radius: 18rpx;

	& + & {
		margin-top: 20rpx;
	}

	&--empty {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 84rpx;
		padding: 0;
	}
}

.row {
	display: flex;
	align-items: center;
	height: 88rpx;

	&__label {
		font-size: 28rpx;
		color: #2B2B2B;
	}

	&__value {
		flex: 1;
		font-size: 26rpx;
		color: #2B2B2B;
		text-align: right;

		&.is-empty {
			color: #A9A49C;
		}
	}
}

.hr {
	height: 1rpx;
	background: #F3EFE9;
}

.note {
	display: block;
	padding-top: 16rpx;
	font-size: 24rpx;
	line-height: 38rpx;
	color: #8A857D;
}

.empty {
	font-size: 24rpx;
	color: #A9A49C;
}

.order-row {
	display: flex;
	align-items: center;
	margin-top: 20rpx;
	padding: 24rpx 28rpx;
	background: #fff;
	border-radius: 18rpx;

	&__body {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	&__title {
		font-size: 26rpx;
		color: $gold-ink-900;
	}

	&__no {
		margin-top: 6rpx;
		font-size: 20rpx;
		color: $gold-ink-300;
	}

	&__amount {
		margin: 0 18rpx;
		font-size: 26rpx;
		color: $gold-600;
	}

	&__radio {
		width: 32rpx;
		height: 32rpx;
		border: 2rpx solid $gold-ink-300;
		border-radius: 50%;

		&.is-on {
			border-color: $gold-600;
			background: radial-gradient(circle, $gold-600 0 45%, transparent 46%);
		}
	}
}

.line {
	display: flex;
	justify-content: space-between;
	padding: 10rpx 0;

	&__label {
		font-size: 24rpx;
		color: $gold-ink-500;
	}

	&__value {
		font-size: 24rpx;
		color: $gold-ink-900;

		&.is-on {
			color: $gold-600;
			font-weight: 600;
		}
	}
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 14rpx 26rpx calc(20rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;

	&__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 88rpx;
		background: $gold-gradient;
		border-radius: 12rpx;
		font-size: 32rpx;
		font-weight: 600;
		color: #352811;

		&.is-disabled {
			background: #E9E5DC;
			color: #B7B3AC;
		}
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
