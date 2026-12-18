<template>
	<view class="page-root">
		<nav-bar title="新手教程" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view v-for="item in guides" :key="item.id" class="card" @click="open(item)">
		<view class="card__body">
			<text class="card__title">{{ item.title }}</text>
			<view class="card__meta">
				<text class="card__pill">官方</text>
				<text class="card__reads">{{ item.reads }} 阅读</text>
			</view>
		</view>
		<view class="card__thumb">
			<image class="card__img" :src="item.image || '/static/images/gold/logo.png'" mode="aspectFit" />
		</view>
	</view>

	<view class="more" @click="wiki">查看黄金百科</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getGuides } from '@/api/content.js'

export default {
	components: { navBar },
	data() {
		return { guides: [] }
	},
	async onLoad() {
		this.guides = await getGuides()
	},
	methods: {
		open(item) {
			uni.navigateTo({ url: `/pages/content/guide-detail/index?id=${item.id}` })
		},
		wiki() {
			uni.navigateTo({ url: '/pages/content/wiki/index' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding: 26rpx 26rpx 60rpx;
	background: #F6F5F2;
}

.card {
	display: flex;
	align-items: center;
	height: 194rpx;
	margin-bottom: 30rpx;
	padding: 0 24rpx 0 28rpx;
	background: #fff;
	border-radius: 16rpx;

	&__body {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	&__title {
		font-size: 32rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__meta {
		display: flex;
		align-items: center;
		margin-top: 18rpx;
	}

	&__pill {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 40rpx;
		padding: 0 14rpx;
		border: 1rpx solid #E8D3A8;
		border-radius: 6rpx;
		font-size: 22rpx;
		line-height: 1;
		color: #B8862B;
	}

	&__reads {
		margin-left: 18rpx;
		font-size: 22rpx;
		color: #8A857D;
	}

	&__thumb {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 202rpx;
		height: 134rpx;
		margin-left: 18rpx;
		background: #F2EDE1;
		border-radius: 10rpx;
	}

	&__img {
		width: 186rpx;
		height: 122rpx;
	}
}

.more {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 82rpx;
	margin-top: 44rpx;
	background: #fff;
	border: 1rpx solid #E0C88F;
	border-radius: 12rpx;
	font-size: 30rpx;
	font-weight: 600;
	color: #A87820;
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
