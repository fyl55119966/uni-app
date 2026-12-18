<template>
	<view class="page-root">
		<nav-bar title="重置登录密码" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="head">
		<text class="head__title">重置登录密码</text>
		<text class="head__desc">短信验证码安全校验接入后，将发送至已绑定手机号 180****3002</text>
	</view>

	<view class="card">
		<view class="field">
			<text class="field__label">验证码</text>
			<input v-model="code" class="field__input" type="number" maxlength="6" placeholder="请输入验证码"
				placeholder-class="field__ph" />
			<text class="field__code" :class="{ 'is-off': left > 0 }" @click="sendCode">{{ left > 0 ? left + 's' : '获取验证码' }}</text>
		</view>
		<view class="field">
			<text class="field__label">新密码</text>
			<input v-model="password" class="field__input" password maxlength="16" placeholder="请输入新登录密码"
				placeholder-class="field__ph" />
		</view>
		<view class="field">
			<text class="field__label">确认密码</text>
			<input v-model="confirm" class="field__input" password maxlength="16" placeholder="请再次输入"
				placeholder-class="field__ph" />
		</view>
	</view>

	<text class="note">登录密码更新后，其他设备上的登录状态将失效。</text>

	<view class="btn" @click="submit">确认修改</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { resetPassword } from '@/api/account.js'

export default {
	components: { navBar },
	data() {
		return { code: '', password: '', confirm: '', left: 0, timer: null }
	},
	onUnload() {
		if (this.timer) clearInterval(this.timer)
	},
	methods: {
		sendCode() {
			if (this.left > 0) return
			this.left = 60
			uni.showToast({ title: '验证码已发送（演示 123456）', icon: 'none' })
			this.timer = setInterval(() => {
				this.left -= 1
				if (this.left <= 0) clearInterval(this.timer)
			}, 1000)
		},
		async submit() {
			if (!this.code.trim() || !this.password || !this.confirm) {
				return uni.showToast({ title: '请完整填写验证信息', icon: 'none' })
			}
			if (this.password !== this.confirm) return uni.showToast({ title: '两次密码不一致', icon: 'none' })
			try {
				await resetPassword({ phone: '180****3002', code: this.code, password: this.password })
				uni.showToast({ title: '登录密码已更新', icon: 'success' })
				setTimeout(() => uni.navigateBack(), 600)
			} catch (error) {
				uni.showToast({ title: error.message, icon: 'none' })
			}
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

.head {
	padding: 60rpx 30rpx 0;

	&__title {
		display: block;
		font-size: 42rpx;
		font-weight: 700;
		line-height: 1.2;
		color: #2A2A2A;
	}

	&__desc {
		display: block;
		margin-top: 16rpx;
		font-size: 24rpx;
		line-height: 1.5;
		color: #7E7A73;
	}
}

.card {
	margin: 44rpx 26rpx 0;
	background: #fff;
	border-radius: 15rpx;
	overflow: hidden;
}

.field {
	display: flex;
	align-items: center;
	height: 93rpx;
	padding: 0 28rpx;
	position: relative;

	& + &::before {
		content: '';
		position: absolute;
		top: 0;
		left: 10rpx;
		right: 10rpx;
		height: 1rpx;
		background: #F1ECE2;
	}

	&__label {
		flex: none;
		width: 162rpx;
		font-size: 30rpx;
		line-height: 1.2;
		color: #2B2B2B;
	}

	&__input {
		flex: 1;
		min-width: 0;
		font-size: 30rpx;
		color: #2B2B2B;
	}

	&__ph {
		font-size: 30rpx;
		color: #A9A49C;
	}

	&__code {
		flex: none;
		margin-left: 16rpx;
		font-size: 28rpx;
		color: #B8862B;

		&.is-off {
			color: #C0BBB2;
		}
	}
}

.note {
	display: block;
	margin: 29rpx 30rpx 0;
	font-size: 20rpx;
	line-height: 1.5;
	color: #9A948C;
}

.btn {
	margin: 36rpx 26rpx 0;
	height: 87rpx;
	line-height: 87rpx;
	text-align: center;
	border-radius: 15rpx;
	font-size: 32rpx;
	font-weight: 700;
	color: #352811;
	background: $gold-gradient;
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
