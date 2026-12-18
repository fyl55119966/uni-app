<template>
	<view class="page-root">
		<nav-bar
		title="全国运营中心"
		bg="#FFFAF0"
		back-icon="/static/icons/ic-back-dark.png"
		hairline
		hairline-color="#EADFCA" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	
	<view class="list">
		<view class="card">
			<view
				v-for="(item, index) in centers"
				:key="index"
				class="row"
				hover-class="row--hover"
				:hover-stay-time="80"
				@tap="onCall(item)"
			>
				<view class="row__logo">
					<image class="row__img" :src="item.image || defaultLogo" mode="aspectFit" />
				</view>
				<view class="row__body">
					<text class="row__name">{{ item.name }}</text>
					<text class="row__contact">{{ item.manager }}</text>
					<text class="row__addr">{{ item.address }}</text>
				</view>
			</view>
			<view v-if="!loading && !centers.length" class="empty">暂无运营中心</view>
		</view>
	</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getOperationCenters } from '@/api/home.js'

export default {
	components: { navBar },
	data() {
		return {
			centers: [],
			loading: true,
			defaultLogo: '/static/images/gold/logo.png'
		}
	},
	async onLoad() {
		try {
			this.centers = await getOperationCenters()
		} catch (e) {
			this.centers = []
		} finally {
			this.loading = false
		}
	},
	methods: {
		// 点击整行：直接调起系统拨号（iOS 双卡会弹一次「选择号码」），不再自绘二次确认
		onCall(item) {
			const raw = (item && (item.phone || item.manager)) || ''
			const phone = String(raw).replace(/\D/g, '')
			if (phone.length < 6) {
				uni.showToast({ title: '暂无联系电话', icon: 'none' })
				return
			}
			uni.makePhoneCall({ phoneNumber: phone, fail: () => {} })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: 40rpx;
	// 导航下方保留一段米色过渡到灰底，和参考图一致
	background: linear-gradient(180deg, #FAF7F0 0%, #F6F5F2 360rpx);
}

.list {
	padding: 46rpx 24rpx 0;
}

.card {
	overflow: hidden;
	background: #FFFFFF;
	border: 1rpx solid #ECE5D8;
	border-radius: 16rpx;
}

.row {
	position: relative;
	display: flex;
	align-items: center;
	padding: 40rpx 30rpx;

	// 行分隔线：从名称左侧开始，右侧留出卡片内边距
	& + &::before {
		content: '';
		position: absolute;
		left: 30rpx;
		right: 30rpx;
		top: 0;
		height: 1rpx;
		background: #EDEDED;
	}

	&__logo {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 130rpx;
		height: 130rpx;
		background: #FFFFFF;
		border: 1rpx solid #DDAC2D;
		border-radius: 50%;
	}

	&__img {
		width: 126rpx;
		height: 126rpx;
		border-radius: 50%;
	}

	&--hover {
		background: #FBF8F2;
	}

	&__body {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		margin-left: 20rpx;
	}

	&__name {
		font-size: 34rpx;
		font-weight: 700;
		color: #1F1F1F;
		line-height: 46rpx;
	}

	&__contact {
		margin-top: 10rpx;
		font-size: 24rpx;
		color: #6F6F6F;
		line-height: 34rpx;
	}

	&__addr {
		margin-top: 6rpx;
		font-size: 24rpx;
		color: #6F6F6F;
		line-height: 34rpx;
	}
}

.empty {
	padding: 80rpx 0;
	text-align: center;
	font-size: 26rpx;
	color: #8A8A8A;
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
