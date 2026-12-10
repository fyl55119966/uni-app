<template>
	<view v-if="state.visible" class="at-overlay">
		<view class="at-card" :class="cardClass">
			<view v-if="state.mode === 'success'" class="at-check" />
			<text class="at-text">{{ state.text }}</text>
		</view>
	</view>
</template>

<script>
import { toastState } from '@/utils/success-toast.js'

export default {
	name: 'app-toast',
	computed: {
		state() {
			return toastState
		},
		cardClass() {
			return this.state.mode === 'text' ? 'at-card--text' : 'at-card--success'
		}
	}
}
</script>

<style lang="scss" scoped>
.at-overlay {
	position: fixed;
	top: 0;
	right: 0;
	bottom: 0;
	left: 0;
	z-index: 9999;
	display: flex;
	align-items: center;
	justify-content: center;
	pointer-events: none;
}

.at-card {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	box-sizing: border-box;
	background: #4C4C4C;
	border-radius: 24rpx;
	box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.18);

	&--success {
		width: 250rpx;
		min-height: 236rpx;
		padding: 34rpx 18rpx 28rpx;
	}

	&--text {
		width: 420rpx;
		padding: 26rpx 24rpx;
	}
}

.at-check {
	width: 54rpx;
	height: 100rpx;
	margin-top: 6rpx;
	border-right: 14rpx solid #FFFFFF;
	border-bottom: 14rpx solid #FFFFFF;
	transform: rotate(45deg);
}

.at-text {
	margin-top: 26rpx;
	font-size: 30rpx;
	line-height: 44rpx;
	text-align: center;
	color: #FFFFFF;
	word-break: break-all;
}

.at-card--text .at-text {
	margin-top: 0;
	font-size: 28rpx;
	line-height: 42rpx;
}
</style>
