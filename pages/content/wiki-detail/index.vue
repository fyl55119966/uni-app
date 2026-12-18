<template>
	<view class="page-root">
		<nav-bar title="黄金百科" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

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
		<rich-text v-if="article.content" class="card__body" :nodes="article.content" />
	</view>

	<text v-else-if="!loading" class="empty">内容加载失败，请稍后重试</text>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getArticle } from '@/api/content.js'

export default {
	components: { navBar },
	data() {
		return { id: '', article: null, loading: true }
	},
	onLoad(query) {
		// 首页/列表用 encodeURIComponent 拼参数，小程序 onLoad 拿到的可能还是编码串，
		// 不先解码会在详情页先闪一下 %E8%80%81… 这类乱码，再被接口数据覆盖。
		const decode = (v) => {
			if (v === undefined || v === null || v === '') return v
			const s = String(v)
			try {
				return decodeURIComponent(s)
			} catch (e) {
				return s
			}
		}
		const q = query || {}
		this.query = {
			id: decode(q.id),
			title: decode(q.title),
			source: decode(q.source),
			date: decode(q.date),
			views: decode(q.views)
		}
		this.id = this.query.id || ''
		// 先用列表带过来的信息渲染头部，避免网络慢/失败时整页空白
		if (this.query.title) {
			this.article = {
				id: this.id,
				title: this.query.title || '',
				source: this.query.source || '',
				author: this.query.source || '',
				publishedAt: this.query.date || '',
				views: Number(this.query.views || 0),
				content: ''
			}
			this.loading = false
		}
		this.load()
	},
	methods: {
		async load() {
			let article = null
			try {
				article = await getArticle(this.id)
			} catch (e) {
				console.warn('[wiki-detail] 详情请求失败', this.id, e && (e.message || e.errMsg || e))
			}
			if (!article && this.query.title) {
				article = {
					id: this.id,
					title: this.query.title,
					source: this.query.source || '',
					author: this.query.source || '',
					publishedAt: this.query.date || '',
					views: Number(this.query.views || 0),
					content: ''
				}
			}
			if (!article) console.warn('[wiki-detail] 无数据', this.id)
			this.article = article
			this.loading = false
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

.empty {
	display: block;
	padding-top: 200rpx;
	font-size: 24rpx;
	color: #A9A49C;
	text-align: center;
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
