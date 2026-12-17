<template>
	<view class="nav-root">
		<view v-if="fixed && !overlay" class="nav__hold" :style="{ height: 'calc(88rpx + ' + statusBarHeight + 'px)' }"></view>
		<view class="nav" :class="{ 'nav--fixed': fixed, 'nav--hairline': hairline }"
			:style="{ background: bg, paddingTop: statusBarHeight + 'px', borderBottomColor: hairlineColor }">
			<view v-if="back" class="nav__back" @click="goBack">
				<image class="nav__back-icon" :src="backIcon" :style="{ width: backIconSize + 'rpx', height: backIconSize + 'rpx' }" mode="aspectFit" />
			</view>
			<text class="nav__title" :style="{ fontSize: titleSize + 'rpx', color: color || '' }">{{ title }}</text>
			<view class="nav__right">
				<slot name="right" />
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'nav-bar',
	props: {
		title: { type: String, default: '' },
		back: { type: Boolean, default: true },
		customBack: { type: Boolean, default: false },
		backTo: { type: String, default: '' },
		bg: { type: String, default: 'transparent' },
		backIcon: { type: String, default: '/static/icons/ic-back-dark.png' },
		backIconSize: { type: Number, default: 40 },
		titleSize: { type: Number, default: 34 },
		color: { type: String, default: '' },
		fixed: { type: Boolean, default: true },
		// overlay：固定但不占位（内容从导航下方穿透显示，用于头图沉浸式页面）
		overlay: { type: Boolean, default: false },
		hairline: { type: Boolean, default: false },
		hairlineColor: { type: String, default: '#F1EADB' }
	},
	data() {
		return {
			statusBarHeight: 0
		}
	},
	created() {
		const info = uni.getSystemInfoSync()
		this.statusBarHeight = info.statusBarHeight || 0
	},
	methods: {
		goBack() {
			if (this.customBack) {
				this.$emit('back')
				return
			}
			// backTo：页面自己指定返回目标（例如登录页固定回首页）
			if (this.backTo) {
				uni.reLaunch({ url: this.backTo })
				return
			}
			const pages = getCurrentPages()
			if (pages.length > 1) {
				uni.navigateBack()
			} else {
				uni.reLaunch({ url: '/pages/home/index' })
			}
		}
	}
}
</script>

<style lang="scss" scoped>
.nav-root {
	position: relative;
}

.nav {
	position: relative;
	display: flex;
	align-items: center;
	height: 88rpx;
	box-sizing: content-box;

	&--fixed {
		position: fixed;
		z-index: 90;
		top: 0;
		right: 0;
		left: 0;
	}

	&__hold {
		width: 100%;
	}

	&--hairline {
		border-bottom: 1rpx solid #F1EADB;
	}

	&__back {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 88rpx;
		height: 88rpx;
	}

	&__back-icon {
		width: 40rpx;
		height: 40rpx;
	}

	&__title {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 88rpx;
		line-height: 88rpx;
		text-align: center;
		font-size: 34rpx;
		font-weight: 700;
		color: $gold-ink-900;
		pointer-events: none;
	}

	&__right {
		position: relative;
		z-index: 2;
		margin-left: auto;
		margin-right: 24rpx;
	}
}
</style>
