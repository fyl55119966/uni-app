<template>
	<view class="page-root">
		<nav-bar title="百科知识" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view v-if="loading" class="card card--skeleton">
		<view v-for="n in 3" :key="'sk' + n" class="item item--sk" :class="{ 'is-last': n === 3 }">
			<view class="item__row">
				<view class="sk sk--badge" />
				<view class="sk sk--title" />
			</view>
			<view class="item__row">
				<view class="sk sk--badge" />
				<view class="sk sk--text" />
			</view>
			<view class="item__meta">
				<view class="sk sk--meta" />
				<view class="sk sk--meta sk--meta-r" />
			</view>
		</view>
	</view>

	<view v-else-if="articles.length" class="card">
		<view v-for="(item, index) in articles" :key="item.id" class="item" :class="{ 'is-last': index === articles.length - 1 }"
			@click="open(item)">
			<view class="item__row">
				<text class="badge">问</text>
				<text class="item__title">{{ item.title }}</text>
			</view>
			<view v-if="item.excerpt" class="item__row">
				<text class="badge badge--a">答</text>
				<text class="item__excerpt">{{ item.excerpt }}</text>
			</view>
			<view class="item__meta">
				<text class="item__source">{{ item.source }}</text>
				<text class="item__right">{{ item.date }}</text>
				<text class="item__views">{{ item.views }}人浏览</text>
			</view>
		</view>
	</view>

	<text v-else class="empty">暂无百科内容</text>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getArticles } from '@/api/content.js'

export default {
	components: { navBar },
	data() {
		return { articles: [], loading: true }
	},
	async onLoad() {
		try {
			this.articles = await getArticles()
		} catch (e) {
			this.articles = []
		} finally {
			this.loading = false
		}
	},
	methods: {
		open(item) {
			const q = [
				'id=' + encodeURIComponent(item.id),
				'title=' + encodeURIComponent(item.title || ''),
				'source=' + encodeURIComponent(item.source || ''),
				'date=' + encodeURIComponent((item.publishedAt || '').slice(0, 10)),
				'views=' + encodeURIComponent(item.views || 0)
			].join('&')
			uni.navigateTo({ url: '/pages/content/wiki-detail/index?' + q })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding: 24rpx 26rpx 40rpx;
	background: #F6F5F2;
}

.card {
	background: #fff;
	border-radius: 16rpx;
	overflow: hidden;
}

.card--skeleton {
	pointer-events: none;
}

.item {
	padding: 26rpx 28rpx 22rpx;
	border-bottom: 1rpx solid #F1ECE2;

	&.is-last {
		border-bottom: 0;
	}

	&__row {
		display: flex;
		align-items: flex-start;
	}

	&__row + &__row {
		margin-top: 16rpx;
	}

	&__title {
		flex: 1;
		font-size: 32rpx;
		font-weight: 700;
		line-height: 44rpx;
		color: #2B2B2B;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	&__excerpt {
		flex: 1;
		font-size: 28rpx;
		line-height: 40rpx;
		color: #6F6A62;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	&__meta {
		display: flex;
		align-items: center;
		margin-top: 18rpx;
		font-size: 20rpx;
		color: #A9A49C;
	}

	&__source {
		margin-right: 20rpx;
	}

	&__right {
		margin-left: auto;
		margin-right: 20rpx;
	}

	&__views {
		flex-shrink: 0;
	}
}

.badge {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	width: 38rpx;
	height: 38rpx;
	margin: 4rpx 12rpx 0 0;
	border: 2rpx solid #D9B97F;
	border-radius: 8rpx;
	font-size: 24rpx;
	line-height: 1;
	color: #AA7920;

	&--a {
		border-color: #8FD3C1;
		color: #18735B;
	}
}

.empty {
	display: block;
	margin-top: 240rpx;
	text-align: center;
	font-size: 24rpx;
	color: #756F66;
}

/* 骨架屏：首屏用灰条占位，避免先闪「暂无百科内容」 */
.sk {
	background: #F1EDE4;
	border-radius: 6rpx;
	animation: sk-pulse 1.2s ease-in-out infinite;

	&--badge {
		flex-shrink: 0;
		width: 38rpx;
		height: 38rpx;
		margin: 4rpx 12rpx 0 0;
		border-radius: 8rpx;
	}

	&--title {
		flex: 1;
		height: 30rpx;
		margin-top: 7rpx;
		max-width: 88%;
	}

	&--text {
		flex: 1;
		height: 26rpx;
		margin-top: 7rpx;
		max-width: 96%;
	}

	&--meta {
		width: 120rpx;
		height: 20rpx;
	}

	&--meta-r {
		width: 90rpx;
		margin-left: auto;
	}
}

.item--sk {
	&:nth-child(2) .sk {
		animation-delay: 0.12s;
	}

	&:nth-child(3) .sk {
		animation-delay: 0.24s;
	}
}

@keyframes sk-pulse {
	0% { opacity: 1; }
	50% { opacity: 0.55; }
	100% { opacity: 1; }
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
