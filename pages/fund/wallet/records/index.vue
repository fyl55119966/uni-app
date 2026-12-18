<template>
	<view class="page-root">
		<nav-bar title="充值记录" bg="#FBF7EE" back-icon="/static/icons/ic-back-dark.png" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="filters">
		<view v-for="tab in tabs" :key="tab.key" class="filters__item"
			:class="{ 'is-active': active === tab.key }" @click="active = tab.key">{{ tab.label }}</view>
	</view>

	<view class="sync-row">
		<view class="sync" @click="sync">同步支付状态</view>
	</view>

	<view class="list">
		<view v-for="item in filtered" :key="item.id" class="card">
			<view class="card__head">
				<text class="card__title" :class="'is-' + item.status">{{ statusText(item.status) }}</text>
				<text class="card__time">{{ fmtTime(item.createdAt) }}</text>
			</view>
			<text class="card__amount">¥{{ money(item.amount) }}</text>
			<view class="card__hr" />
			<text class="card__foot" :class="'is-' + item.status">{{ statusText(item.status) }}</text>
		</view>
	</view>

	<text v-if="!filtered.length" class="empty">暂无充值记录</text>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getTransactions, syncRechargeStatus } from '@/api/wallet.js'

export default {
	components: { navBar },
	data() {
		return {
			active: 'all',
			list: [],
			tabs: [
				{ key: 'all', label: '全部' },
				{ key: 'pending', label: '处理中' },
				{ key: 'success', label: '成功' },
				{ key: 'rejected', label: '交易拒绝' },
				{ key: 'closed', label: '已关闭' }
			]
		}
	},
	computed: {
		filtered() {
			const list = this.list.filter((t) => t.type === 'recharge')
			if (this.active === 'all') return list
			return list.filter((t) => t.status === this.active)
		}
	},
	onShow() {
		this.load()
	},
	methods: {
		load() {
			this.list = getTransactions()
		},
		statusText(status) {
			return { pending: '处理中', success: '成功', rejected: '交易拒绝', closed: '已关闭' }[status] || '处理中'
		},
		fmtTime(value) {
			if (!value) return ''
			const d = new Date(String(value).replace(/-/g, '/').replace('T', ' '))
			if (isNaN(d.getTime())) return String(value)
			const pad = (n) => (n < 10 ? '0' + n : '' + n)
			return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' '
				+ pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		sync() {
			const pending = this.list.filter((t) => t.type === 'recharge' && t.status === 'pending')
			if (!pending.length) return uni.showToast({ title: '没有处理中的充值', icon: 'none' })
			pending.forEach((t) => syncRechargeStatus(t.id))
			this.load()
			uni.showToast({ title: '已同步到账', icon: 'none' })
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

.filters {
	display: flex;
	align-items: center;
	padding: 16rpx 24rpx 0;

	&__item {
		flex: none;
		height: 68rpx;
		line-height: 64rpx;
		padding: 0 22rpx;
		margin-right: 14rpx;
		border: 1rpx solid #EDEAE4;
		border-radius: 999rpx;
		background: #FFFFFF;
		font-size: 26rpx;
		color: #4A4A4A;

		&.is-active {
			border-color: #E7C98A;
			background: #FBEFD9;
			color: #A87820;
			font-weight: 600;
		}
	}
}

.sync-row {
	display: flex;
	justify-content: flex-end;
	padding: 18rpx 24rpx 0;
}

.sync {
	height: 64rpx;
	line-height: 60rpx;
	padding: 0 24rpx;
	border: 1rpx solid #E7C98A;
	border-radius: 999rpx;
	background: linear-gradient(180deg, #FDF6E6 0%, #F8EACB 100%);
	font-size: 26rpx;
	color: #B08A45;
}

.list {
	padding: 20rpx 24rpx 0;
}

.card {
	margin-bottom: 20rpx;
	padding: 26rpx 30rpx 22rpx;
	background: #FFFFFF;
	border-radius: 14rpx;

	&__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	&__title {
		font-size: 32rpx;
		font-weight: 700;
		color: #2B2B2B;

		&.is-rejected {
			color: #E34D4D;
		}

		&.is-success {
			color: #1E9E62;
		}

		&.is-pending {
			color: #C89B3C;
		}

		&.is-closed {
			color: #8A8A8A;
		}
	}

	&__time {
		font-size: 24rpx;
		color: #9A958C;
	}

	&__amount {
		display: block;
		margin-top: 16rpx;
		font-size: 48rpx;
		font-weight: 700;
		color: #333333;
	}

	&__hr {
		height: 1rpx;
		margin: 20rpx 0 14rpx;
		background: #F0EEE9;
	}

	&__foot {
		font-size: 26rpx;

		&.is-rejected {
			color: #E34D4D;
		}

		&.is-success {
			color: #1E9E62;
		}

		&.is-pending {
			color: #C89B3C;
		}

		&.is-closed {
			color: #8A8A8A;
		}
	}
}

.empty {
	display: block;
	padding: 160rpx 0;
	text-align: center;
	font-size: 26rpx;
	color: #9A958C;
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
