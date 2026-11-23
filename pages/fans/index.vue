<template>
	<view class="page">
		<nav-bar title="粉丝" back-icon="/static/icons/ic-back-dark.png" :hairline="true" />

		<view class="tabs">
			<view v-for="tab in tabs" :key="tab.key" class="tabs__item" :class="{ 'is-active': active === tab.key }"
				@click="switchTab(tab)">
				<text class="tabs__label">{{ tab.label }}</text>
				<view v-if="active === tab.key" class="tabs__line"></view>
			</view>
		</view>

		<view v-if="showDate" class="datebar">
			<picker mode="date" :value="startDate || today" @change="onStartChange">
				<view class="datebar__field" :class="{ 'is-ph': !startDate }">{{ startDate || '开始日期' }}</view>
			</picker>
			<text class="datebar__sep">至</text>
			<picker mode="date" :value="endDate || today" @change="onEndChange">
				<view class="datebar__field" :class="{ 'is-ph': !endDate }">{{ endDate || '结束日期' }}</view>
			</picker>
			<view class="datebar__btn" @click="applyDate">确定</view>
		</view>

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
					placeholder-class="search__ph" />
			</view>
			<text class="searchbar__btn" @click="keyword = keyword.trim()">搜索</text>
		</view>

		<view class="filters">
			<view v-for="item in filters" :key="item.key" class="filters__item" :class="{ 'is-on': sort === item.key && sortAsc }"
				@click="toggleSort(item.key)">
				<text class="filters__label">{{ item.label }}</text>
				<view class="filters__caret" :class="{ 'is-up': sort === item.key && sortAsc }"></view>
			</view>
		</view>

		<view class="list">
			<view v-for="item in filtered" :key="item.id" class="fan">
				<image class="fan__avatar" :src="item.avatar || '/static/images/gold/avatar.png'" mode="aspectFill" />
				<view class="fan__body">
					<view class="fan__top">
						<text class="fan__name">{{ item.name }}</text>
						<text class="fan__level">一级</text>
					</view>
					<text class="fan__meta">{{ item.memberNo }} · {{ item.joinedAt }}</text>
					<view class="fan__nums">
						<text>消费 ¥{{ money(item.consumed) }}</text>
						<text>充值 ¥{{ money(item.recharge) }}</text>
						<text class="is-on">收益 ¥{{ money(item.earning) }}</text>
					</view>
				</view>
			</view>
		</view>

		<view v-if="!filtered.length" class="empty">
			<image class="empty__icon" src="/static/icons/fans-empty.png" mode="aspectFit" />
			<text class="empty__text">暂无粉丝</text>
		</view>

		<view class="tabbar">
			<image class="tabbar__icon" src="/static/icons/fans-me.png" mode="aspectFit" />
			<text class="tabbar__text">我的粉丝</text>
		</view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getFans } from '@/api/fans.js'

function dayStart(offset = 0) {
	const d = new Date()
	d.setHours(0, 0, 0, 0)
	d.setDate(d.getDate() - offset)
	return d.getTime()
}

export default {
	components: { navBar },
	data() {
		return {
			active: 'all',
			customDate: '',
			keyword: '',
			sort: 'time',
			sortAsc: false,
			list: [],
			summary: { realname: 0, total: 0, earning: 0, consumed: 0, recharge: 0 },
			code: '',
			showInvite: false,
			showDate: false,
			startDate: '',
			endDate: '',
			today: '',
			tabs: [
				{ key: 'all', label: '全部' },
				{ key: 'today', label: '今日' },
				{ key: 'yesterday', label: '昨日' },
				{ key: 'week', label: '近七天' },
				{ key: 'custom', label: '时间筛选' }
			],
			filters: [
				{ key: 'time', label: '时间' },
				{ key: 'consumed', label: '消费金额' },
				{ key: 'earning', label: '收益' }
			]
		}
	},
	computed: {
		filtered() {
			const keyword = this.keyword.trim()
			let list = this.list.slice()
			const now = new Date()
			if (this.active === 'today') list = list.filter((item) => (item.ts || 0) >= dayStart(0))
			if (this.active === 'yesterday') list = list.filter((item) => (item.ts || 0) >= dayStart(1) && (item.ts || 0) < dayStart(0))
			if (this.active === 'week') list = list.filter((item) => (item.ts || 0) >= dayStart(6))
			if (this.active === 'custom' && this.customDate) {
				const start = new Date(this.customDate + 'T00:00:00').getTime()
				list = list.filter((item) => (item.ts || 0) >= start && (item.ts || 0) < start + 86400000)
			}
			if (keyword) {
				list = list.filter((item) => [item.name, item.phone, item.memberNo].some((value) => String(value || '').includes(keyword)))
			}
			const dir = this.sortAsc ? 1 : -1
			if (this.sort === 'consumed') list.sort((a, b) => dir * (Number(a.consumed || 0) - Number(b.consumed || 0)))
			else if (this.sort === 'earning') list.sort((a, b) => dir * (Number(a.earning || 0) - Number(b.earning || 0)))
			else list.sort((a, b) => dir * (Number(a.ts || 0) - Number(b.ts || 0)))
			return list
		}
	},
	onShow() {
		const d = new Date()
		const mm = ('0' + (d.getMonth() + 1)).slice(-2)
		const dd = ('0' + d.getDate()).slice(-2)
		this.today = d.getFullYear() + '-' + mm + '-' + dd
		this.load()
	},
	methods: {
		async load() {
			const data = await getFans()
			this.list = data.list
			this.summary = data.summary
			this.code = data.code
		},
		switchTab(tab) {
			if (tab.key === 'custom') {
				this.showDate = !this.showDate
				return
			}
			this.showDate = false
			this.active = tab.key
		},
		onStartChange(e) {
			this.startDate = e.detail.value
			if (!this.endDate || this.endDate < this.startDate) this.endDate = this.startDate
		},
		onEndChange(e) {
			this.endDate = e.detail.value
			if (this.endDate < this.startDate) this.startDate = this.endDate
		},
		applyDate() {
			this.customDate = this.startDate + '~' + this.endDate
			this.active = 'custom'
			this.showDate = false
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
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(140rpx + env(safe-area-inset-bottom));
	background: $gold-cream-50;
}

.tabs {
	display: flex;
	background: #fff;

	&__item {
		position: relative;
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 88rpx;
	}

	&__label {
		font-size: 28rpx;
		color: #666666;
	}

	&__item.is-active &__label {
		color: #343F52;
		font-weight: 700;
	}

	&__line {
		position: absolute;
		left: 50%;
		bottom: 8rpx;
		width: 44rpx;
		height: 6rpx;
		margin-left: -22rpx;
		background: $gold-600;
		border-radius: 3rpx;
	}
}

.datebar {
	display: flex;
	align-items: center;
	padding: 20rpx 24rpx;
	background: #fff;

	&__field {
		width: 236rpx;
		height: 60rpx;
		line-height: 60rpx;
		text-align: center;
		font-size: 24rpx;
		color: #4A4A4A;
		background: #FFFCF4;
		border: 1rpx solid #EFE3C8;
		border-radius: 8rpx;

		&.is-ph {
			color: #B9B4AC;
		}
	}

	&__sep {
		margin: 0 16rpx;
		font-size: 24rpx;
		color: #8A8A8A;
	}

	&__btn {
		flex: 1;
		margin-left: 16rpx;
		height: 60rpx;
		line-height: 60rpx;
		text-align: center;
		font-size: 26rpx;
		font-weight: 600;
		color: #FFFFFF;
		background: $gold-gradient;
		border-radius: 8rpx;
	}
}

.summary {
	display: flex;
	flex-wrap: wrap;
	margin: 20rpx 24rpx 0;
	padding: 12rpx 0;
	background: linear-gradient(180deg, #FFF4DB 0%, #FFF9EE 100%);
	border: 1rpx solid #F1E5C8;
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
		font-family: 'DIN Alternate', 'Helvetica Neue', Arial, sans-serif;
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
	display: flex;
	margin-bottom: 16rpx;
	padding: 24rpx;
	background: #fff;
	border-radius: $gold-radius-lg;

	&__avatar {
		width: 88rpx;
		height: 88rpx;
		border-radius: 50%;
		background: $gold-cream-200;
	}

	&__body {
		flex: 1;
		margin-left: 18rpx;
	}

	&__top {
		display: flex;
		align-items: center;
	}

	&__name {
		font-size: 28rpx;
		font-weight: 600;
		color: $gold-ink-900;
	}

	&__level {
		margin-left: 10rpx;
		padding: 2rpx 10rpx;
		background: $gold-100;
		border-radius: 6rpx;
		font-size: 18rpx;
		color: $gold-600;
	}

	&__meta {
		display: block;
		margin-top: 6rpx;
		font-size: 20rpx;
		color: $gold-ink-300;
	}

	&__nums {
		display: flex;
		margin-top: 10rpx;
		font-size: 20rpx;
		color: $gold-ink-400;

		text {
			margin-right: 18rpx;
		}

		.is-on {
			color: $gold-600;
		}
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

</style>
