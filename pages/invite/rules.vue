<template>
	<view class="page-root">
		<nav-bar
		title="新人奖规则"
		fixed
		bg="#FFFAF0"
		:hairline="true"
		hairline-color="#EBE2DD"
		back-icon="/static/icons/ic-back-dark.png"
	/>
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="body">
		<view class="card">
			<text class="card__title">1、怎样算邀请成功？</text>
			<text class="card__p">(1) 被邀请的新用户通过您的邀请码完成注册，即视为邀请成功。</text>
		</view>

		<view class="card">
			<text class="card__title">2、邀请成功会获得什么？</text>
			<text class="card__p">(1) 受邀新用户完成注册并绑定邀请关系后，完成余额充值并成功下单，可获得5元绑定奖励。</text>
			<text class="card__p">(2) 邀请人每成功邀请1位新用户并在其充值下单后，可获得10元绑定奖励，累计最高50元。</text>
			<text class="card__p">(3) 直接粉丝完成有效订单后，邀请人按订单金额获得0.15%返佣。奖励仅计算一级直接邀请关系。</text>
		</view>

		<view class="card">
			<text class="card__title">3、相关声明</text>
			<text class="card__p">(1) 同一用户的判定：如使用相同手机号、硬件设备注册，或存在其他可合理识别为同一用户的情形，均视为同一用户，不再视为新用户。</text>
			<text class="card__p">(2) 违规处理：如出现包括但不限于批量注册、机器注册、模拟客户端、倒卖奖励、买卖账号、作弊扰乱系统等行为，平台有权将该类账户视为风险账户，取消其参与活动的资格，封禁账号，撤销违规交易，并回收已发放的奖励（含已使用部分）。同时，平台保留拒绝其参与后续活动的权利，并依法追究相关法律责任。</text>
			<text class="card__p">(3) 活动调整：在法律允许范围内，平台有权根据实际情况对活动规则进行适当调整。</text>
		</view>

		<text class="note">注：本活动最终解释权归本平台所有。</text>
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
	background: #F4F3EF;
	padding-bottom: 60rpx;
}

.body {
	padding: 34rpx 30rpx 0;
}

.card {
	margin-bottom: 16rpx;
	padding: 26rpx 24rpx 28rpx;
	border: 2rpx solid #EEE9E1;
	border-radius: 13rpx;
	background: #FFFFFF;

	&__title {
		display: block;
		font-size: 30rpx;
		font-weight: 700;
		line-height: 42rpx;
		color: #2B2B2B;
	}

	&__p {
		display: block;
		margin-top: 10rpx;
		font-size: 27rpx;
		line-height: 43rpx;
		color: #3F3B38;
	}
}

.note {
	display: block;
	margin: 10rpx 2rpx 0;
	font-size: 24rpx;
	line-height: 36rpx;
	color: #8C8377;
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
