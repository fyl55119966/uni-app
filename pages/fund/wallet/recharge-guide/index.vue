<template>
	<view class="page-root">
		<nav-bar title="使用指引" bg="#FEFAEF" back-icon="/static/icons/ic-back-dark.png" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="guide">
		<view class="card">
			<view class="card__head">
				<text class="card__title">支付宝充值</text>
				<text class="card__sub">请按照以下步骤进行充值</text>
				<text class="card__note">给您带来的不便，敬请谅解！</text>
			</view>
			<view class="card__body">
				<text class="step">1、微信搜索「招金所有金店001」服务号。</text>
				<text class="step">2、点击「关注服务号」。</text>
				<text class="step">3、进入服务号底部菜单栏点击「用户充值」。</text>
				<text class="step">4、点击微信右上角「···」。</text>
				<text class="step">5、点击：「在浏览器中打开」，输入您的账号密码/手机验证码进行登录。</text>
				<text class="step">6、输入充值金额，点击：「立即充值」，充值成功后则发放至您的余额账户。</text>
			</view>
		</view>

		<view class="qr">
			<image class="qr__img" src="/pages/fund/static/gzh-qr.png" mode="aspectFit" show-menu-by-longpress />
		</view>
		<text class="qr__tip">长按识别公众号</text>
	</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'

export default {
	components: { navBar }
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(60rpx + env(safe-area-inset-bottom));
	background: #FBFBFB;
}

.guide {
	padding: 24rpx;
}

.card {
	overflow: hidden;
	background: #FFFFFF;
	border-radius: 20rpx;

	&__head {
		padding: 44rpx 40rpx 34rpx;
		background: #F7C737;
	}

	&__title {
		display: block;
		font-size: 42rpx;
		font-weight: 700;
		line-height: 58rpx;
		color: #2B2B2B;
		text-align: center;
	}

	&__sub {
		display: block;
		margin-top: 14rpx;
		font-size: 28rpx;
		line-height: 40rpx;
		color: #2B2B2B;
		text-align: center;
	}

	&__note {
		display: block;
		margin-top: 18rpx;
		font-size: 24rpx;
		line-height: 34rpx;
		color: #8C6A1E;
		text-align: center;
	}

	&__body {
		padding: 34rpx 40rpx 40rpx;
	}
}

.step {
	display: block;
	font-size: 28rpx;
	line-height: 48rpx;
	color: #333333;

	& + .step {
		margin-top: 12rpx;
	}
}

.qr {
	margin: 56rpx auto 0;
	padding: 28rpx;
	width: 500rpx;
	background: #FFFFFF;
	border-radius: 16rpx;
	box-sizing: content-box;

	&__img {
		width: 500rpx;
		height: 500rpx;
	}

	&__tip {
		display: block;
		margin-top: 22rpx;
		font-size: 24rpx;
		line-height: 34rpx;
		color: #9A9A9A;
		text-align: center;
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
