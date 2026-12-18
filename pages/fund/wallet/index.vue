<template>
	<view class="page-root">
		<nav-bar title="余额" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="wallet">
		<text class="wallet__label">账户余额（元）</text>
		<text class="wallet__num">{{ money(wallet.balance) }}</text>
		<view class="wallet__meta">
			<text class="wallet__meta-item">总金额：{{ moneyText(wallet.total) }}</text>
			<text class="wallet__meta-item wallet__meta-item--right">已提现：{{ moneyText(wallet.withdrawn) }}</text>
		</view>
		<view class="wallet__actions">
			<view class="wallet__btn" @click="recharge">
				<image class="wallet__btn-ico" src="/static/icons/wal-recharge.png" mode="aspectFit" />
				<text class="wallet__btn-text">充值</text>
			</view>
			<view class="wallet__btn" @click="withdraw">
				<image class="wallet__btn-ico" src="/static/icons/wal-withdraw.png" mode="aspectFit" />
				<text class="wallet__btn-text">提现</text>
			</view>
		</view>
	</view>

	<view class="section">
		<text class="section__title">交易明细</text>

		<view class="sum">
			<text class="sum__item">收入 ¥{{ money(income) }}</text>
			<text class="sum__item">支出 ¥{{ money(expense) }}</text>
		</view>

		<text v-if="loading && !billList.length" class="empty">加载中...</text>
		<text v-else-if="errorText" class="empty">{{ errorText }}</text>
		<text v-else-if="!billList.length" class="empty">暂无交易明细</text>
		<block v-else>
			<view v-for="item in billList" :key="item.id" class="tx">
				<view class="tx__body">
					<text class="tx__title">{{ item.title }}</text>
					<text class="tx__time">{{ txTime(item) }}</text>
				</view>
				<text class="tx__amount" :class="isOut(item) ? 'is-out' : ''">
					{{ isOut(item) ? '-' : '+' }}¥{{ money(item.amount) }}
				</text>
			</view>
		</block>

		<text v-if="loading && billList.length" class="empty">加载中...</text>
		<text v-else-if="!loading && !errorText && billList.length && !hasMore" class="more">没有更多了</text>
	</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getRemoteWallet, getBillList } from '@/api/wallet.js'

function pad(n) {
	return String(n).padStart(2, '0')
}

function dateText(date) {
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function yearStartText() {
	return `${new Date().getFullYear()}-01-01`
}

export default {
	components: { navBar },
	data() {
		return {
			wallet: { balance: 0, total: null, withdrawn: null },
			startDate: yearStartText(),
			endDate: dateText(new Date()),
			typeIndex: 0,
			typeLabels: ['全部', '收入', '支出'],
			billList: [],
			income: '0.00',
			expense: '0.00',
			page: 0,
			limit: 20,
			totalCount: 0,
			hasMore: false,
			loading: false,
			errorText: '',
			billReqId: 0
		}
	},
	computed: {
		typeKey() {
			return ['all', 'income', 'expense'][this.typeIndex]
		}
	},
	async onShow() {
		this.loadWallet()
		this.loadBillList(true)
	},
	onReachBottom() {
		if (this.loading || !this.hasMore || this.errorText) return
		this.loadBillList(false)
	},
	methods: {
		async loadWallet() {
			const remote = await getRemoteWallet()
			this.wallet = {
				balance: remote && remote.balance !== null ? remote.balance : 0,
				total: null,
				withdrawn: null
			}
		},
		async loadBillList(reset) {
			const reqId = ++this.billReqId
			const page = reset ? 1 : this.page + 1
			if (reset) {
				this.billList = []
				this.income = '0.00'
				this.expense = '0.00'
				this.totalCount = 0
				this.hasMore = false
				this.errorText = ''
				this.page = 0
			}
			this.loading = true
			try {
				const res = await getBillList({
					page,
					limit: this.limit
				})
				if (reqId !== this.billReqId) return
				const data = res || {}
				const list = Array.isArray(data.list) ? data.list : []
				this.billList = reset ? list : this.billList.concat(list)
				this.income = data.income !== undefined && data.income !== null ? String(data.income) : '0.00'
				this.expense = data.expense !== undefined && data.expense !== null ? String(data.expense) : '0.00'
				this.page = Number(data.page) || page
				this.totalCount = Number(data.count) || 0
				this.hasMore = this.billList.length < this.totalCount
			} catch (e) {
				if (reqId !== this.billReqId) return
				if (reset) {
					this.billList = []
					this.income = '0.00'
					this.expense = '0.00'
					this.totalCount = 0
					this.hasMore = false
					this.page = 0
					this.errorText = '交易明细加载失败，请稍后重试'
				}
				uni.showToast({ title: '交易明细加载失败，请稍后重试', icon: 'none' })
			} finally {
				if (reqId === this.billReqId) this.loading = false
			}
		},
		onStartDate(event) {
			this.startDate = event.detail.value
			this.loadBillList(true)
		},
		onEndDate(event) {
			this.endDate = event.detail.value
			this.loadBillList(true)
		},
		txTime(item) {
			const raw = (item && (item.add_time_text || item.add_time)) || ''
			if (typeof raw === 'number' || /^\d{10,13}$/.test(String(raw))) {
				let value = Number(raw)
				if (value < 1000000000000) value *= 1000
				const d = new Date(value)
				if (!Number.isNaN(d.getTime())) {
					return `${dateText(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
				}
			}
			return this.fmtTime(raw)
		},
		isOut(item) {
			return Number(item && item.pm) !== 1
		},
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
			this.loadBillList(true)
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
			color: $gold-danger;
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

.more {
	display: block;
	padding: 30rpx 0 10rpx;
	text-align: center;
	font-size: 24rpx;
	color: #A9A49C;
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
