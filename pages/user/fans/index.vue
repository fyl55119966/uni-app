<template>
	
	<view class="page-root">
		<nav-bar title="粉丝" back-icon="/static/icons/ic-back-dark.png" :hairline="true" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view class="summary">
			<view class="summary__cell">
				<text class="summary__label">实名/粉丝总数</text>
				<text class="summary__value">{{ summary.realname }}/{{ summary.total }}</text>
			</view>
			<view class="summary__cell">
				<text class="summary__label">收益金额(元)</text>
				<text class="summary__value">{{ money(summary.earning) }}</text>
			</view>
			<view class="summary__cell">
				<text class="summary__label">消费金额(元)</text>
				<text class="summary__value">{{ money(summary.consumed) }}</text>
			</view>
			<view class="summary__cell">
				<text class="summary__label">充值金额(元)</text>
				<text class="summary__value">{{ money(summary.recharge) }}</text>
			</view>
		</view>

		<view class="searchbar">
			<view class="search">
					<image class="search__icon" src="/static/icons/ic-search-grey.png" mode="aspectFit" />
					<input v-model="keyword" class="search__input" placeholder="搜索姓名/手机号/会员号"
						placeholder-class="search__ph" @confirm="search" />
			</view>
			<text class="searchbar__btn" @click="search">搜索</text>
		</view>

		<view class="filters">
			<view v-for="item in filters" :key="item.key" class="filters__item" :class="{ 'is-on': sort === item.key && sortAsc }"
				@click="toggleSort(item.key)">
				<text class="filters__label">{{ item.label }}</text>
				<view class="filters__caret" :class="{ 'is-up': sort === item.key && sortAsc }"></view>
			</view>
		</view>

		<view v-if="loading" class="empty">
			<text class="empty__text">加载中...</text>
		</view>
		<view v-else class="list">
			<view v-for="item in list" :key="item.uid" class="fan">
				<view class="fan__head">
					<view class="fan__title">
						<text class="fan__name">{{ item.nickname }}</text>
						<text v-if="item.real_name_text" class="fan__badge">{{ item.real_name_text }}</text>
					</view>
					<text class="fan__member">会员号 {{ item.member_no }}</text>
				</view>
				<view class="fan__meta">
					<text>注册：{{ item.register_time_text }}</text>
					<text v-if="item.phone" class="fan__dot"> · </text>
					<text v-if="item.phone" class="fan__phone">手机：{{ item.phone }}</text>
				</view>
				<view class="fan__stats">
					<view class="fan__stat">
						<text class="fan__stat-label">下级粉丝</text>
						<text class="fan__stat-value">{{ item.fan_count || 0 }}</text>
					</view>
					<view class="fan__stat">
						<text class="fan__stat-label">消费金额</text>
						<text class="fan__stat-value">¥{{ money(item.consume_amount) }}</text>
					</view>
					<view class="fan__stat">
						<text class="fan__stat-label">收益</text>
						<text class="fan__stat-value">¥{{ money(item.income_amount) }}</text>
					</view>
					<view class="fan__stat">
						<text class="fan__stat-label">充值金额</text>
						<text class="fan__stat-value">¥{{ money(item.recharge_amount) }}</text>
					</view>
				</view>
			</view>
		</view>

		<view v-if="!loading && !list.length" class="empty">
			<image class="empty__icon" src="/static/icons/fans-empty.png" mode="aspectFit" />
			<text class="empty__text">{{ error || '暂无粉丝' }}</text>
		</view>
		<view v-if="loadingMore" class="more">加载中...</view>

		
	</view>
		</scroll-view>
		<view class="tabbar">
			<image class="tabbar__icon" src="/static/icons/fans-me.png" mode="aspectFit" />
			<text class="tabbar__text">我的粉丝</text>
		</view>
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getFans } from '@/api/fans.js'

export default {
	components: { navBar },
	data() {
		return {
			keyword: '',
			sort: 'time',
			sortAsc: false,
			list: [],
			summary: { realname: 0, total: 0, earning: 0, consumed: 0, recharge: 0 },
			role: 0,
			roleText: '',
			page: 1,
			limit: 20,
			count: 0,
			hasMore: false,
			loading: false,
			loadingMore: false,
			error: '',
			requestSeq: 0,
			filters: [
				{ key: 'time', label: '时间' },
				{ key: 'consumed', label: '消费金额' },
				{ key: 'earning', label: '收益' }
			]
		}
	},
	onShow() {
		this.load(true)
	},
	onReachBottom() {
		this.loadMore()
	},
	methods: {
		buildParams() {
			const sortMap = { time: 'time', consumed: 'consume', earning: 'income' }
			const params = {
				tab: 'all',
				sort: sortMap[this.sort] || 'time',
				order: this.sortAsc ? 'asc' : 'desc',
				page: this.page,
				limit: this.limit
			}
			const keyword = this.keyword.trim()
			if (keyword) params.keyword = keyword
			return params
		},
		async load(reset = true) {
			if (!reset && (this.loading || this.loadingMore || !this.hasMore)) return
			if (reset) {
				this.page = 1
				this.list = []
				this.count = 0
				this.hasMore = false
				this.error = ''
			}
			const seq = ++this.requestSeq
			if (reset) this.loading = true
			else this.loadingMore = true
			try {
				const res = (await getFans(this.buildParams())) || {}
				if (seq !== this.requestSeq) return
				const rows = Array.isArray(res.list) ? res.list : []
				this.list = reset ? rows : this.list.concat(rows)
				const s = res.summary || {}
				this.summary = {
					realname: Number(s.real_name_total) || 0,
					total: Number(s.fan_total) || 0,
					earning: s.income || 0,
					consumed: s.consume || 0,
					recharge: s.recharge || 0
				}
				this.role = Number(res.role) || 0
				this.roleText = res.role_text || ''
				this.count = Number(res.count) || 0
				this.page = Number(res.page) || this.page
				this.hasMore = this.list.length < this.count && rows.length >= this.limit
			} catch (e) {
				if (seq !== this.requestSeq) return
				this.error = (e && e.message) || '加载失败，请稍后重试'
				if (reset) {
					this.list = []
					this.count = 0
					this.hasMore = false
					this.summary = { realname: 0, total: 0, earning: 0, consumed: 0, recharge: 0 }
				} else {
					this.page = Math.max(1, this.page - 1)
				}
				uni.showToast({ title: this.error, icon: 'none' })
			} finally {
				if (seq === this.requestSeq) {
					this.loading = false
					this.loadingMore = false
				}
			}
		},
		loadMore() {
			if (this.loading || this.loadingMore || !this.hasMore) return
			this.page += 1
			this.load(false)
		},
		search() {
			this.keyword = this.keyword.trim()
			this.load(true)
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		toggleSort(key) {
			if (this.sort === key) this.sortAsc = !this.sortAsc
			else {
				this.sort = key
				this.sortAsc = true
			}
			this.load(true)
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(140rpx + env(safe-area-inset-bottom));
	background: #F5F4F0;
}

.summary {
	display: flex;
	flex-wrap: wrap;
	margin: 20rpx 24rpx 0;
	padding: 12rpx 0;
	background: linear-gradient(135deg, #FEF3D3 0%, #FFF8E7 52%, #EFF9F1 100%);
	border: 1rpx solid #EFE6D2;
	border-radius: $gold-radius-lg;

	&__cell {
		width: 50%;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 16rpx 0;
	}

	&__label {
		font-size: 24rpx;
		color: #8A8A8A;
	}

	&__value {
		margin-top: 10rpx;
		font-family: "Songti SC", "STSong", Georgia, serif;
		font-size: 40rpx;
		font-weight: 700;
		color: #1F1F1F;
	}
}

.searchbar {
	display: flex;
	align-items: center;
	margin: 20rpx 24rpx 0;
}

.search {
	display: flex;
	align-items: center;
	flex: 1;
	height: 76rpx;
	padding: 0 22rpx;
	background: #fff;
	border-radius: $gold-radius-pill;

	&__icon {
		width: 44rpx;
		height: 44rpx;
		margin-right: 14rpx;
	}

	&__input {
		flex: 1;
		font-size: 26rpx;
		color: $gold-ink-900;
	}

	&__ph {
		font-size: 26rpx;
		color: #808080;
	}
}

.searchbar__btn {
	margin-left: 22rpx;
	font-size: 28rpx;
	color: #303133;
}

.filters {
	display: flex;
	margin: 18rpx 24rpx 0;
	padding: 20rpx 0;
	background: #fff;
	border-radius: $gold-radius;

	&__item {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	&__label {
		font-size: 28rpx;
		color: #666666;
	}

	&__item.is-on &__label {
		color: $gold-600;
		font-weight: 600;
	}

	&__caret {
		width: 10rpx;
		height: 10rpx;
		margin-left: 10rpx;
		margin-top: -6rpx;
		border-right: 2rpx solid #999999;
		border-bottom: 2rpx solid #999999;
		transform: rotate(45deg);
		transition: transform 0.2s, margin 0.2s;

		&.is-up {
			margin-top: 4rpx;
			transform: rotate(-135deg);
		}
	}

	&__item.is-on &__caret {
		border-color: $gold-600;
	}
}

.list {
	padding: 20rpx 24rpx 0;
}

.fan {
	margin-bottom: 16rpx;
	padding: 30rpx 28rpx 26rpx;
	background: #fff;
	border-radius: $gold-radius-lg;
	box-shadow: 0 2rpx 14rpx rgba(31, 31, 31, 0.06);

	&__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	&__title {
		display: flex;
		align-items: center;
		min-width: 0;
	}

	&__name {
		font-size: 32rpx;
		font-weight: 700;
		color: #242424;
	}

	&__badge {
		margin-left: 12rpx;
		padding: 4rpx 12rpx;
		background: #FFF2CC;
		border-radius: 10rpx;
		font-size: 20rpx;
		color: #B58A38;
		line-height: 1.2;
	}

	&__member {
		margin-left: 16rpx;
		font-size: 22rpx;
		color: #9A9A9A;
		white-space: nowrap;
	}

	&__meta {
		margin-top: 12rpx;
		font-size: 22rpx;
		color: #9A9A9A;
		line-height: 1.5;
	}

	&__dot {
		color: #9A9A9A;
	}

	&__phone {
		color: $gold-600;
	}

	&__stats {
		display: flex;
		flex-wrap: wrap;
		margin-top: 20rpx;
	}

	&__stat {
		width: 33.333%;
		display: flex;
		flex-direction: column;
		margin-bottom: 18rpx;
	}

	&__stat-label {
		font-size: 22rpx;
		color: #9A9A9A;
	}

	&__stat-value {
		margin-top: 8rpx;
		font-size: 28rpx;
		font-weight: 600;
		color: #242424;
	}
}

.empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 90rpx 0 60rpx;

	&__icon {
		width: 180rpx;
		height: 180rpx;
	}

	&__text {
		margin-top: 22rpx;
		font-size: 26rpx;
		color: #8A8A8A;
	}
}

.more {
	padding: 20rpx 0 30rpx;
	text-align: center;
	font-size: 24rpx;
	color: #8A8A8A;
}

.tabbar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 100;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: calc(110rpx + env(safe-area-inset-bottom));
	padding-bottom: env(safe-area-inset-bottom);
	background: #fff;
	border-top: 1rpx solid #F1F1F1;

	&__icon {
		width: 44rpx;
		height: 44rpx;
	}

	&__text {
		margin-top: 4rpx;
		font-size: 24rpx;
		color: #28344B;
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
