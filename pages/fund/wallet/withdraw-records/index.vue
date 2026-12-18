<template>
	<view class="page-root">
		<nav-bar title="提现记录" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="tabs">
		<view v-for="tab in tabs" :key="tab.key" class="tabs__item" :class="{ 'is-active': active === tab.key }"
			@click="active = tab.key">{{ tab.label }}</view>
	</view>

	<view class="sync-wrap">
		<view class="sync" @click="sync">
			<text class="sync__text">同步提现状态</text>
		</view>
	</view>

	<view v-for="item in filtered" :key="item.id" class="card">
		<view class="card__top">
			<text class="card__amount">¥{{ money(item.amount) }}</text>
			<text class="card__status" :class="'is-' + item.status">{{ statusText(item.status) }}</text>
		</view>
		<view class="line"><text class="line__label">提现银行卡</text><text class="line__value">尾号 {{ item.cardTail }}</text></view>
		<view class="line"><text class="line__label">服务费</text><text class="line__value">¥{{ money(item.fee) }}</text></view>
		<view class="line"><text class="line__label">到账金额</text><text class="line__value">¥{{ money(item.arrival) }}</text></view>
		<view class="line line--last"><text class="line__label">申请时间</text><text class="line__value">{{ formatTime(item.createdAt) }}</text></view>
	</view>

	<text v-if="!filtered.length" class="empty">暂无提现记录</text>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getWithdrawals, syncWithdrawals } from '@/api/withdraw.js'

export default {
	components: { navBar },
	data() {
		return {
			active: 'all',
			list: [],
			tabs: [
				{ key: 'all', label: '全部' },
				{ key: 'reviewing', label: '审核中' },
				{ key: 'paid', label: '已到账' },
				{ key: 'failed', label: '失败' }
			]
		}
	},
	computed: {
		filtered() {
			if (this.active === 'all') return this.list
			return this.list.filter((item) => item.status === this.active)
		}
	},
	onShow() {
		this.list = getWithdrawals()
	},
	methods: {
		statusText(status) {
			return { reviewing: '审核中', paid: '已到账', failed: '失败' }[status] || '处理中'
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		formatTime(ts) {
			const d = new Date(ts)
			const p = (n) => String(n).padStart(2, '0')
			return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
		},
		sync() {
			const before = this.list.filter((w) => w.status === 'reviewing').length
			this.list = syncWithdrawals()
			uni.showToast({ title: before ? `已同步 ${before} 笔` : '没有需要同步的订单', icon: 'none' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.tabs {
	display: flex;
	align-items: center;
	padding: 22rpx 26rpx 0;

	&__item {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 60rpx;
		margin-right: 20rpx;
		padding: 0 30rpx;
		background: #fff;
		border: 1rpx solid #EDEAE3;
		border-radius: 999rpx;
		font-size: 26rpx;
		color: #6F6A62;

		&.is-active {
			background: #FBF3E2;
			border-color: #E3C88F;
			color: #B8862B;
			font-weight: 600;
		}
	}
}

.sync-wrap {
	display: flex;
	justify-content: flex-end;
	padding: 20rpx 26rpx 0;
}

.sync {
	display: flex;
	align-items: center;
	height: 68rpx;
	padding: 0 28rpx;
	background: #FBF3E2;
	border: 1rpx solid #E9D5AA;
	border-radius: 12rpx;

	&__text {
		font-size: 26rpx;
		color: #B8862B;
	}
}

.empty {
	display: block;
	margin-top: 220rpx;
	font-size: 24rpx;
	color: #A9A49C;
	text-align: center;
}

.card {
	margin: 20rpx 26rpx 0;
	padding: 0 26rpx;
	background: #fff;
	border: 1rpx solid #F0ECE1;
	border-radius: 18rpx;

	&__top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 88rpx;
		border-bottom: 1rpx solid #F3EFE9;
	}

	&__amount {
		font-size: 30rpx;
		font-weight: 600;
		color: #2B2B2B;
	}

	&__status {
		font-size: 24rpx;
		color: #B8862B;

		&.is-paid {
			color: #46BE9B;
		}

		&.is-failed {
			color: #C0504D;
		}
	}
}

.line {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 68rpx;
	border-bottom: 1rpx solid #F3EFE9;

	&--last {
		border-bottom: 0;
	}

	&__label {
		font-size: 24rpx;
		color: #8A857D;
	}

	&__value {
		font-size: 24rpx;
		color: #4D4841;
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
