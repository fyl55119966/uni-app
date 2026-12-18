<template>
	<view class="page-root">
		<nav-bar title="教程详情" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view v-if="article" class="card">
		<text class="card__title">{{ article.title }}</text>
		<view class="card__meta">
			<text class="card__pill">{{ article.source || '官方' }}</text>
			<text class="card__time">{{ article.publishedAt }}</text>
			<text class="card__reads">{{ article.reads }} 阅读</text>
		</view>

		<image v-for="(item, i) in shots" :key="i" class="card__shot" :class="{ 'card__shot--qr': item.qr }"
			:src="item.src" mode="widthFix" />

		<rich-text v-if="article.content" class="card__body" :nodes="article.content" />
	</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getGuides, getArticle } from '@/api/content.js'

export default {
	components: { navBar },
	data() {
		return { id: '', article: null }
	},
	computed: {
		shots() {
			if (!this.article) return []
			let list = this.article.images || []
			if (!list.length) {
				const m = String(this.article.content || '').match(/<img[^>]+src="([^"]+)"/g) || []
				list = m.map((tag) => tag.replace(/.*src="([^"]+)".*/, '$1'))
			}
			return list.map((src) => ({ src, qr: src.indexOf('kf-qr') > -1 }))
		}
	},
	onLoad(query) {
		this.id = query.id || ''
		this.load()
	},
	methods: {
		async load() {
			// 详情走 /article/details/{id}，取不到再回退列表项
			try {
				const detail = await getArticle(this.id)
				if (detail) {
					this.article = Object.assign({}, detail, {
						reads: detail.views,
						images: detail.images || []
					})
					return
				}
			} catch (e) {
				console.warn('[guide-detail] 详情失败：', e && (e.message || e))
			}
			const list = await getGuides().catch(() => [])
			this.article = list.find((item) => String(item.id) === String(this.id)) || null
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding: 26rpx;
	background: #F6F5F2;
}

.card {
	padding: 30rpx 26rpx 26rpx;
	background: #fff;
	border-radius: 16rpx;

	&__title {
		display: block;
		font-size: 36rpx;
		font-weight: 700;
		line-height: 48rpx;
		color: #2B2B2B;
	}

	&__meta {
		display: flex;
		align-items: center;
		margin-top: 18rpx;
		font-size: 22rpx;
		color: #8A857D;
	}

	&__pill {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 38rpx;
		padding: 0 14rpx;
		margin-right: 14rpx;
		border: 1rpx solid #E8D3A8;
		border-radius: 6rpx;
		font-size: 22rpx;
		line-height: 1;
		color: #B8862B;
	}

	&__time {
		margin-right: 10rpx;
		color: #8A857D;
	}

	&__reads {
		margin-left: 12rpx;
		color: #8A857D;
	}

	&__shot {
		display: block;
		width: 100%;
		margin-top: 22rpx;
		border-radius: 8rpx;
	}

	&__shot--qr {
		width: 460rpx;
		margin: 22rpx auto 0;
	}

	&__body {
		display: block;
		margin-top: 22rpx;
		font-size: 26rpx;
		line-height: 40rpx;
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
