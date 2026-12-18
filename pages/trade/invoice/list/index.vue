<template>
	
	<view class="page-root">
		<nav-bar title="发票管理" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
			hairline-color="#EFE6D3" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<scroll-view class="chips" scroll-x :show-scrollbar="false">
			<view class="chips__inner">
				<view v-for="tab in tabs" :key="tab.key" class="chips__item" :class="{ 'is-active': active === tab.key }"
					@click="active = tab.key">{{ tab.label }}</view>
			</view>
		</scroll-view>

		<view v-for="item in filtered" :key="item.id" class="card">
			<view class="card__top">
				<text class="card__title">{{ item.title }}</text>
				<text class="card__status" :class="'is-' + item.status">{{ statusText(item.status) }}</text>
			</view>
			<view class="line"><text class="line__label">订单号</text><text class="line__value">{{ item.orderNo }}</text></view>
			<view class="line"><text class="line__label">开票金额</text><text class="line__value">¥{{ money(item.amount) }}</text></view>
			<view class="line"><text class="line__label">申请时间</text><text class="line__value">{{ formatTime(item.createdAt) }}</text></view>
			<text v-if="item.status === 'sent'" class="card__hint">发票已由客服发送至预留邮箱，请注意查收</text>
		</view>

		<text v-if="!filtered.length" class="empty">暂无发票记录</text>

		
	</view>
		</scroll-view>
		<view class="bar">
			<view class="bar__btn" @click="apply">申请开票</view>
		</view>
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getInvoices } from '@/api/promo.js'

export default {
	components: { navBar },
	data() {
		return {
			active: 'all',
			list: [],
			tabs: [
				{ key: 'all', label: '全部' },
				{ key: 'submitted', label: '已提交' },
				{ key: 'issued', label: '发票已开' },
				{ key: 'sent', label: '客服已发送' }
			]
		}
	},
	computed: {
		filtered() {
			if (this.active === 'all') return this.list
			return this.list.filter((i) => i.status === this.active)
		}
	},
	onShow() {
		this.list = getInvoices()
	},
	methods: {
		statusText(status) {
			return { submitted: '已提交', issued: '发票已开', sent: '客服已发送' }[status] || '处理中'
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		formatTime(ts) {
			const d = new Date(ts)
			const p = (n) => String(n).padStart(2, '0')
			return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
		},
		apply() {
			uni.navigateTo({ url: '/pages/trade/invoice/apply/index' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(180rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.chips {
	box-sizing: border-box;
	width: 100%;
	white-space: nowrap;
	padding: 24rpx 26rpx 8rpx;

	&__inner {
		display: inline-flex;
	}

	&__item {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 76rpx;
		padding: 0 30rpx;
		margin-right: 16rpx;
		background: #fff;
		border: 1rpx solid #EDEAE3;
		border-radius: 999rpx;
		font-size: 26rpx;
		color: #756F66;

		&.is-active {
			background: #FFF4D9;
			border-color: #EBD9AE;
			color: #856213;
			font-weight: 600;
		}
	}
}

.empty {
	display: block;
	margin-top: 240rpx;
	text-align: center;
	font-size: 24rpx;
	color: #756F66;
}

.card {
	margin: 20rpx 26rpx 0;
	padding: 24rpx 28rpx;
	background: #fff;
	border-radius: 16rpx;

	&__top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-bottom: 12rpx;
	}

	&__title {
		flex: 1;
		font-size: 28rpx;
		font-weight: 600;
		color: $gold-ink-900;
	}

	&__status {
		margin-left: 16rpx;
		font-size: 24rpx;
		color: $gold-600;
	}

	&__hint {
		display: block;
		margin-top: 12rpx;
		font-size: 22rpx;
		color: $gold-ink-300;
	}
}

.line {
	display: flex;
	justify-content: space-between;
	padding: 8rpx 0;

	&__label {
		font-size: 22rpx;
		color: $gold-ink-400;
	}

	&__value {
		font-size: 22rpx;
		color: $gold-ink-800;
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
