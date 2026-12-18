<template>
	<view class="page-root">
		<nav-bar title="设置" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="group">
		<text class="group__title">账户资料</text>
		<view class="card">
			<view class="row" @click="go('/pages/user/profile/index')">
				<image class="row__icon" src="/static/icons/set-person.png" mode="aspectFit" />
				<view class="row__body">
					<text class="row__label">个人资料</text>
					<text class="row__desc">头像、昵称与联系方式</text>
				</view>
				<text class="row__arrow">›</text>
			</view>
			<view class="row" @click="go('/pages/recycle/realname/index')">
				<image class="row__icon" src="/static/icons/set-verify.png" mode="aspectFit" />
				<view class="row__body">
					<text class="row__label">实名认证</text>
					<text class="row__desc">{{ realnameText }}</text>
				</view>
				<text class="row__arrow">›</text>
			</view>
			<view class="row" @click="go('/pages/trade/address/list/index')">
				<image class="row__icon" src="/static/icons/set-address.png" mode="aspectFit" />
				<view class="row__body">
					<text class="row__label">收货地址</text>
					<text class="row__desc">管理常用收货信息</text>
				</view>
				<text class="row__arrow">›</text>
			</view>
		</view>
	</view>

	<view class="group">
		<text class="group__title">账户安全</text>
		<view class="card">
			<view class="row" @click="go('/pages/recycle/security/reset/index')">
				<image class="row__icon" src="/static/icons/set-shield.png" mode="aspectFit" />
				<view class="row__body">
					<text class="row__label">登录密码</text>
					<text class="row__desc">短信验证码校验</text>
				</view>
				<text class="row__arrow">›</text>
			</view>
			<view class="row" @click="go('/pages/recycle/security/pay/index')">
				<image class="row__icon" src="/static/icons/set-shield-check.png" mode="aspectFit" />
				<view class="row__body">
					<text class="row__label">支付密码</text>
					<text class="row__desc">6 位数字密码</text>
				</view>
				<text class="row__arrow">›</text>
			</view>
			<view class="row" @click="go('/pages/recycle/security/cancel/index')">
				<image class="row__icon" src="/static/icons/set-close.png" mode="aspectFit" />
				<view class="row__body">
					<text class="row__label">注销账号</text>
					<text class="row__desc">短信验证码校验</text>
				</view>
				<text class="row__arrow">›</text>
			</view>
		</view>
	</view>

	<view class="group">
		<text class="group__title">服务与绑定</text>
		<view class="card">
			<view class="row" @click="go('/pages/invite/index')">
				<image class="row__icon" src="/static/icons/set-person.png" mode="aspectFit" />
				<view class="row__body">
					<text class="row__label">邀请码</text>
					<text class="row__desc">查看邀请码与邀请奖励</text>
				</view>
				<text class="row__arrow">›</text>
			</view>
			<view class="row" @click="bindWechat">
				<image class="row__icon" src="/static/icons/set-shield.png" mode="aspectFit" />
				<view class="row__body">
					<text class="row__label">微信绑定</text>
					<text class="row__desc">{{ wechatBound ? '已绑定' : '未绑定' }}</text>
				</view>
				<text class="row__arrow">›</text>
			</view>
		</view>
	</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getUser } from '@/utils/token.js'

export default {
	components: { navBar },
	data() {
		return { realname: false, wechatBound: false }
	},
	computed: {
		realnameText() {
			return this.realname ? '已认证' : '上传证件完成实名'
		}
	},
	onShow() {
		const user = getUser() || {}
		this.realname = !!user.realname
		this.wechatBound = !!user.wechatBound
	},
	methods: {
		go(url) {
			uni.navigateTo({ url })
		},
		placeholder(title, desc) {
			uni.navigateTo({ url: '/pages/content/placeholder/index?title=' + encodeURIComponent(title) + '&desc=' + encodeURIComponent(desc) })
		},
		bindWechat() {
			uni.showToast({ title: '微信绑定为 mock，待资质', icon: 'none' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.group {
	padding: 0 26rpx;

	&__title {
		display: block;
		padding: 40rpx 0 12rpx 12rpx;
		font-size: 22rpx;
		line-height: 1.4;
		color: #918981;
	}

	&:first-child &__title {
		padding-top: 18rpx;
	}
}

.card {
	background: #fff;
	border-radius: 15rpx;
	overflow: hidden;
}

.row {
	display: flex;
	align-items: center;
	height: 110rpx;
	padding: 0 38rpx 0 26rpx;
	border-bottom: 1rpx solid #F1ECE2;

	&:last-child {
		border-bottom: 0;
	}

	&__icon {
		flex: none;
		width: 41rpx;
		height: 41rpx;
		margin-right: 20rpx;
	}

	&__body {
		flex: 1;
		min-width: 0;
	}

	&__label {
		display: block;
		font-size: 27rpx;
		font-weight: 600;
		line-height: 1.3;
		color: #2B2B2B;
	}

	&__desc {
		display: block;
		margin-top: 4rpx;
		font-size: 20rpx;
		line-height: 1.3;
		color: #9A948C;
	}

	&__arrow {
		flex: none;
		margin-left: 12rpx;
		font-size: 26rpx;
		line-height: 1;
		color: #C9C4BC;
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
