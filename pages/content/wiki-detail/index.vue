<template>
	<view class="page">
		<nav-bar title="黄金百科" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
			hairline-color="#EFE6D3" />

		<view v-if="article" class="card">
			<view class="card__head">
				<text class="badge">问</text>
				<text class="card__title">{{ article.title }}</text>
			</view>
			<view class="card__meta">
				<text>来源：{{ article.author }}</text>
				<text class="card__time">发布时间：{{ (article.publishedAt || '').slice(0, 10) }}</text>
			</view>
			<view class="card__hr" />
			<rich-text class="card__body" :nodes="article.content" />
		</view>

	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getArticle } from '@/api/content.js'

export default {
	components: { navBar },
	data() {
		return { id: '', article: null }
	},
	onLoad(query) {
		this.id = query.id || ''
		this.load()
	},
	methods: {
		async load() {
			this.article = await getArticle(this.id)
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

.card {
	padding: 30rpx 28rpx 30rpx;
	background: #fff;
	border-radius: 16rpx;

	&__head {
		display: flex;
		align-items: flex-start;
	}

	&__title {
		flex: 1;
		font-size: 40rpx;
		font-weight: 700;
		line-height: 46rpx;
		color: #2B2B2B;
	}

	&__meta {
		display: flex;
		align-items: center;
		margin-top: 18rpx;
		font-size: 20rpx;
		color: #A9A49C;
	}

	&__time {
		margin-left: auto;
	}

	&__hr {
		height: 1rpx;
		margin: 22rpx 0 0;
		background: #F1ECE2;
	}

	&__body {
		display: block;
		margin-top: 22rpx;
		font-size: 26rpx;
		line-height: 40rpx;
		color: #6F6A62;
	}
}

.badge {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	width: 40rpx;
	height: 40rpx;
	margin: 8rpx 14rpx 0 0;
	border: 2rpx solid #D9B97F;
	border-radius: 8rpx;
	font-size: 26rpx;
	line-height: 1;
	color: #AA7920;
}

</style>
