<template>
	<view class="page-root">
		<nav-bar title="平台补贴" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="hero">
		<text class="hero__label">剩余可抵扣补贴</text>
		<view class="hero__amount">
			<text class="hero__sign">¥</text>
			<text class="hero__num">{{ money(subsidy.amount - subsidy.used) }}</text>
		</view>
		<text class="hero__status">{{ subsidy.status }}</text>
	</view>

	<view class="stats">
		<view class="stats__item">
			<text class="stats__label">已发放</text>
			<text class="stats__value">¥{{ money(subsidy.amount) }}</text>
		</view>
		<view class="stats__item">
			<text class="stats__label">已抵扣</text>
			<text class="stats__value">¥{{ money(subsidy.used) }}</text>
		</view>
	</view>

	<view class="rules">
		<text class="rules__title">使用规则</text>
		<text v-for="(rule, i) in subsidy.rules" :key="i" class="rules__text">{{ rule }}</text>
	</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getSubsidy } from '@/api/promo.js'

export default {
	components: { navBar },
	data() {
		return { subsidy: { amount: 0, used: 0, status: '', expireAt: '', rules: [] } }
	},
	onShow() {
		this.subsidy = getSubsidy()
	},
	methods: {
		money(value) {
			return Number(value || 0).toFixed(2)
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding: 24rpx 26rpx 60rpx;
	background: #F6F5F2;
}

.hero {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 40rpx 30rpx 34rpx;
	background: linear-gradient(150deg, #FFF7E3 0%, #FFFCF4 100%);
	border-radius: 16rpx;

	&__label {
		font-size: 26rpx;
		color: #8A7A5C;
	}

	&__amount {
		display: flex;
		align-items: baseline;
		margin-top: 12rpx;
		color: #A87820;
	}

	&__sign {
		font-size: 44rpx;
		font-weight: 600;
	}

	&__num {
		font-size: 84rpx;
		font-weight: 700;
		letter-spacing: 1rpx;
	}

	&__status {
		margin-top: 18rpx;
		padding: 8rpx 26rpx;
		background: #FFF4D9;
		border: 1rpx solid #EBD9AE;
		border-radius: 999rpx;
		font-size: 24rpx;
		color: #B8862B;
	}
}

.stats {
	display: flex;
	margin-top: 18rpx;

	&__item {
		flex: 1;
		padding: 20rpx 22rpx 22rpx;
		background: #FFFBF2;
		border-radius: 16rpx;

		& + & {
			margin-left: 18rpx;
		}
	}

	&__label {
		font-size: 24rpx;
		line-height: 1.2;
		color: #8A7A5C;
	}

	&__value {
		display: block;
		margin-top: 8rpx;
		font-size: 32rpx;
		line-height: 1.2;
		font-weight: 700;
		color: #A87820;
	}
}

.rules {
	margin-top: 18rpx;
	padding: 24rpx 28rpx 30rpx;
	background: #fff;
	border-radius: 16rpx;

	&__title {
		font-size: 32rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__text {
		display: block;
		margin-top: 16rpx;
		font-size: 24rpx;
		line-height: 34rpx;
		color: #6F6A62;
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
