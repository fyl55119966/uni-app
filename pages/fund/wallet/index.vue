<template>
	<view class="page">
		<nav-bar title="余额" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
			hairline-color="#EFE6D3" />

		<view class="wallet">
			<text class="wallet__label">账户余额（元）</text>
			<text class="wallet__num">{{ money(wallet.balance) }}</text>
			<view class="wallet__meta">
				<text class="wallet__meta-item">总金额：{{ moneyText(wallet.total) }}</text>
				<text class="wallet__meta-item wallet__meta-item--right">已提现：{{ moneyText(wallet.withdrawn) }}</text>
			</view>
			<view class="wallet__actions">
				<view class="wallet__btn wallet__btn--pay" @click="recharge">
					<image class="wallet__btn-ico" src="/static/icons/wal-pay.png" mode="aspectFit" />
					<text class="wallet__btn-text">充值</text>
				</view>
				<view class="wallet__btn" @click="withdraw">
					<image class="wallet__btn-ico" src="/static/icons/wal-coin.png" mode="aspectFit" />
					<text class="wallet__btn-text">提现</text>
				</view>
			</view>
		</view>

		<view class="section">
			<text class="section__title">交易明细</text>

			<view class="dates">
				<view class="dates__box">
					<picker mode="date" :value="startDate" @change="startDate = $event.detail.value">
						<view class="dates__inner">
							<text class="dates__text">{{ startDate }}</text>
							<image class="dates__ico" src="/static/icons/ic-cal.png" mode="aspectFit" />
						</view>
					</picker>
				</view>
				<text class="dates__sep">至</text>
				<view class="dates__box">
					<picker mode="date" :value="endDate" @change="endDate = $event.detail.value">
						<view class="dates__inner">
							<text class="dates__text">{{ endDate }}</text>
							<image class="dates__ico" src="/static/icons/ic-cal.png" mode="aspectFit" />
						</view>
					</picker>
				</view>
			</view>

			<picker class="type" mode="selector" :range="typeLabels" :value="typeIndex" @change="onType">
				<view class="type__inner">
					<text class="type__text">类型：{{ typeLabels[typeIndex] }}</text>
					<text class="type__caret">⌄</text>
				</view>
			</picker>

			<view class="sum">
				<text class="sum__item">收入 ¥{{ money(income) }}</text>
				<text class="sum__item">支出 ¥{{ money(outcome) }}</text>
			</view>

			<view v-for="item in filtered" :key="item.id" class="tx">
				<view class="tx__body">
					<text class="tx__title">{{ item.title }}</text>
					<text class="tx__time">{{ fmtTime(item.createdAt) }}</text>
				</view>
				<text class="tx__amount" :class="item.direction === 'out' ? 'is-out' : ''">
					{{ item.direction === 'out' ? '-' : '+' }}¥{{ money(item.amount) }}
				</text>
			</view>

			<text v-if="!filtered.length" class="empty">暂无交易明细</text>
		</view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getWallet, getRemoteWallet } from '@/api/wallet.js'

export default {
	components: { navBar },
	data() {
		return {
			wallet: { balance: 0, total: 0, withdrawn: 0, transactions: [] },
			startDate: '2026-01-01',
			endDate: '2026-11-23',
			typeIndex: 0,
			typeLabels: ['全部', '收入', '支出']
		}
	},
	computed: {
		typeKey() {
			return ['all', 'in', 'out'][this.typeIndex]
		},
		filtered() {
			const list = this.wallet.transactions || []
			if (this.typeKey === 'all') return list
			return list.filter((t) => t.direction === this.typeKey)
		},
		income() {
			return this.filtered
				.filter((t) => t.direction === 'in' && t.status === 'success')
				.reduce((s, t) => s + Number(t.amount), 0)
		},
		outcome() {
			return this.filtered
				.filter((t) => t.direction === 'out' && t.status === 'success')
				.reduce((s, t) => s + Number(t.amount), 0)
		}
	},
	async onShow() {
		const remote = await getRemoteWallet()
		if (remote) {
			this.wallet = {
				balance: remote.balance,
				total: remote.total,
				withdrawn: remote.withdrawn,
				transactions: remote.transactions || []
			}
			return
		}
		// 拿不到真实余额时不展示本地 mock 流水，避免把测试数据当真实余额
		this.wallet = { balance: 0, total: null, withdrawn: null, transactions: [] }
	},
	methods: {
		fmtTime(value) {
			const raw = String(value || '').trim()
			if (!raw) return ''
			const text = raw.replace('T', ' ').replace(/(?:Z|[+-]\d{2}:?\d{2})$/, '')
			const matched = text.match(/(\d{4})-(\d{2})-(\d{2})\s*(\d{2})?(:\d{2})?(:\d{2})?/)
			if (!matched) return text
			const [, y, m, d, hh, mm, ss] = matched
			return `${y}-${m}-${d} ${hh || '00'}:${(mm || ':00').slice(1)}:${(ss || ':00').slice(1)}`
		},

		money(value) {
			return Number(value || 0).toFixed(2)
		},
		moneyText(value) {
			if (value === null || value === undefined || value === '') return '—'
			return '¥' + Number(value).toFixed(2)
		},
		onType(event) {
			this.typeIndex = Number(event.detail.value)
		},
		recharge() {
			uni.navigateTo({ url: '/pages/fund/wallet/recharge/index' })
		},
		withdraw() {
			uni.navigateTo({ url: '/pages/fund/wallet/withdraw/index' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.wallet {
	margin: 26rpx 26rpx 0;
	padding: 34rpx 30rpx 24rpx;
	background: #fff;
	border: 1rpx solid #F0ECE1;
	border-radius: 18rpx;

	&__label {
		font-size: 24rpx;
		color: #8A857D;
	}

	&__num {
		display: block;
		margin-top: 6rpx;
		font-size: 72rpx;
		font-weight: 700;
		line-height: 1.1;
		color: #A87820;
	}

	&__meta {
		display: flex;
		margin-top: 16rpx;
	}

	&__meta-item {
		font-size: 24rpx;
		color: #6F6A62;

		&--right {
			margin-left: auto;
		}
	}

	&__actions {
		display: flex;
		margin-top: 38rpx;
	}

	&__btn {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 78rpx;
		margin-right: 20rpx;
		background: #FFFAF0;
		border: 1rpx solid #EBD9AE;
		border-radius: 12rpx;

		&:last-child {
			margin-right: 0;
		}
	}

	&__btn-ico {
		width: 34rpx;
		height: 34rpx;
		margin-right: 10rpx;
	}

	&__btn--pay &__btn-ico {
		width: 38rpx;
		height: 26rpx;
	}

	&__btn-text {
		font-size: 28rpx;
		color: #A87820;
	}
}

.section {
	margin-top: 34rpx;
	padding: 0 26rpx;

	&__title {
		font-size: 34rpx;
		font-weight: 700;
		color: #2B2B2B;
	}
}

.dates {
	display: flex;
	align-items: center;
	margin-top: 20rpx;

	&__box {
		flex: 1;
		height: 68rpx;
		background: #fff;
		border: 1rpx solid #E8E2D4;
		border-radius: 10rpx;
	}

	&__inner {
		display: flex;
		align-items: center;
		height: 68rpx;
		padding: 0 16rpx;
	}

	&__text {
		flex: 1;
		font-size: 26rpx;
		text-align: center;
		color: #6F6A62;
	}

	&__ico {
		width: 26rpx;
		height: 26rpx;
		margin-left: 10rpx;
	}

	&__sep {
		flex: none;
		margin: 0 16rpx;
		font-size: 26rpx;
		color: #6F6A62;
	}
}

.type {
	display: block;
	margin-top: 16rpx;
	background: #fff;
	border: 1rpx solid #E8E2D4;
	border-radius: 10rpx;

	&__inner {
		display: flex;
		align-items: center;
		height: 68rpx;
		padding: 0 16rpx;
	}

	&__text {
		flex: 1;
		font-size: 26rpx;
		color: #6F6A62;
	}

	&__caret {
		font-size: 24rpx;
		color: #A9A49C;
	}
}

.sum {
	display: flex;
	margin-top: 18rpx;
	padding-bottom: 16rpx;
	border-bottom: 1rpx solid #EFE7D6;

	&__item {
		margin-right: 34rpx;
		font-size: 24rpx;
		color: #8A857D;
	}
}

.tx {
	display: flex;
	align-items: center;
	padding: 22rpx 0;
	border-bottom: 1rpx solid #EFE7D6;

	&:last-child {
		border-bottom: 0;
	}

	&__body {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	&__title {
		font-size: 28rpx;
		color: #2B2B2B;
	}

	&__time {
		margin-top: 8rpx;
		font-size: 22rpx;
		color: #A9A49C;
	}

	&__amount {
		font-size: 30rpx;
		font-weight: 600;
		color: #46BE9B;

		&.is-out {
			color: #2B2B2B;
		}
	}
}

.empty {
	display: block;
	padding: 80rpx 0;
	text-align: center;
	font-size: 24rpx;
	color: #A9A49C;
}
</style>
