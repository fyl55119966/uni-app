<template>
	<view class="page-root">
		<nav-bar title="联系客服" bg="#FFFAF0" back-icon="/static/icons/ic-back-dark.png" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="hero">
		<view class="hero__badge">
			<image class="hero__logo" src="/static/images/gold/logo.png" mode="aspectFit" />
		</view>
		<text class="hero__name">小程序</text>
		<text class="hero__sub">官方客服中心</text>
	</view>

	<view class="online">
		<view class="online__head">
			<view class="online__dot" />
			<text class="online__title">在线客服</text>
			<text class="online__time">工作时间 9:00 - 21:00</text>
		</view>
		<view class="online__btn" @click="consult">
			<text class="online__play">▶</text>
			<text>立即咨询</text>
		</view>
	</view>

	<view class="card">
		<text class="card__title">常见问题</text>
		<view v-for="(item, index) in faqs" :key="item.q" class="faq" :class="{ 'is-last': index === faqs.length - 1 }"
			@click="ask(item)">
			<view class="faq__icon" :class="'is-' + item.type">
				<image class="faq__img" :src="item.icon" mode="aspectFit" />
			</view>
			<text class="faq__q">{{ item.q }}</text>
			<text class="faq__arrow">›</text>
		</view>
	</view>

	<view class="back" @click="back">返回上一页</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'

export default {
	components: { navBar },
	data() {
		return {
			faqs: [
				{ icon: '/static/icons/svc-order.png', type: 'order', q: '订单/物流问题' },
				{ icon: '/static/icons/svc-pay.png', type: 'pay', q: '支付/退款问题' },
				{ icon: '/static/icons/svc-account.png', type: 'account', q: '账户/实名问题' },
				{ icon: '/static/icons/svc-other.png', type: 'other', q: '其他问题' }
			]
		}
	},
	methods: {
		consult() {
			uni.showToast({ title: '正在接入在线客服', icon: 'none' })
		},
		ask(item) {
			uni.showToast({ title: item.q, icon: 'none' })
		},
		back() {
			uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/home/index' }) })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: 40rpx;
	background: #F5F6F8;
}

.hero {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 42rpx 0 132rpx;
	background: linear-gradient(180deg, #FEAE2C 0%, #F6A00E 100%);

	&__badge {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 140rpx;
		height: 140rpx;
		border-radius: 50%;
		background: #FFFFFF;
		box-shadow: 0 8rpx 24rpx rgba(180, 110, 0, 0.18);
	}

	&__logo {
		width: 100rpx;
		height: 100rpx;
	}

	&__name {
		margin-top: 26rpx;
		font-size: 42rpx;
		font-weight: 700;
		color: #FFFFFF;
	}

	&__sub {
		margin-top: 12rpx;
		font-size: 28rpx;
		color: rgba(255, 255, 255, 0.92);
	}
}

.online {
	margin: -78rpx 24rpx 0;
	padding: 34rpx 32rpx 38rpx;
	background: #FFFFFF;
	border-radius: 16rpx;
	box-shadow: 0 10rpx 30rpx rgba(160, 160, 160, 0.10);

	&__head {
		display: flex;
		align-items: center;
	}

	&__dot {
		width: 12rpx;
		height: 12rpx;
		margin-right: 10rpx;
		border-radius: 50%;
		background: #22C55E;
	}

	&__title {
		font-size: 32rpx;
		font-weight: 700;
		color: #1F1F1F;
	}

	&__time {
		margin-left: 18rpx;
		font-size: 26rpx;
		color: #9A9A9A;
	}

	&__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 96rpx;
		margin-top: 28rpx;
		background: linear-gradient(90deg, #FDB01F 0%, #F59A00 100%);
		border-radius: 999rpx;
		font-size: 34rpx;
		font-weight: 700;
		color: #FFFFFF;
	}

	&__play {
		margin-right: 10rpx;
		font-size: 22rpx;
	}
}

.card {
	margin: 28rpx 24rpx;
	padding: 34rpx 32rpx 0;
	background: #FFFFFF;
	border-radius: 16rpx;
	box-shadow: 0 10rpx 30rpx rgba(160, 160, 160, 0.08);

	&__title {
		display: block;
		padding-bottom: 14rpx;
		font-size: 34rpx;
		font-weight: 700;
		color: #1F1F1F;
	}
}

.faq {
	display: flex;
	align-items: center;
	height: 128rpx;
	border-bottom: 1rpx solid #F2F3F5;

	&.is-last {
		border-bottom: 0;
	}

	&__icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 64rpx;
		height: 64rpx;
		margin-right: 24rpx;
		border-radius: 14rpx;
		font-size: 30rpx;

		&.is-order {
			background: #E8F1FF;
		}

		&.is-pay {
			background: #E7F8EE;
		}

		&.is-account {
			background: #EEF2FF;
		}

		&.is-other {
			background: #FFF4E6;
		}
	}

	&__img {
		width: 40rpx;
		height: 40rpx;
	}

	&__q {
		flex: 1;
		font-size: 32rpx;
		color: #2B2B2B;
	}

	&__arrow {
		font-size: 34rpx;
		color: #C7C9CE;
	}
}

.back {
	margin-top: 20rpx;
	padding: 34rpx 0;
	border-top: 1rpx solid #EDEFF2;
	font-size: 30rpx;
	color: #9A9A9A;
	text-align: center;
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
