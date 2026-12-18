<template>
	<view class="page-root">
		<nav-bar title="设置支付密码" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="head">
		<text class="head__title">设置支付密码</text>
		<text class="head__desc">短信验证码安全校验接入后，将发送至已绑定手机号 {{ phoneText }}</text>
	</view>

	<view class="card">
		<view class="field">
			<text class="field__label">验证码</text>
			<input v-model="code" class="field__input" type="number" maxlength="6" placeholder="请输入验证码"
				placeholder-class="field__ph" />
			<text class="field__code" :class="{ 'is-off': left > 0 || !smsVerify }" @click="sendCode">{{ left > 0 ? left + 's' : '获取验证码' }}</text>
		</view>
		<view class="field">
			<text class="field__label">新密码</text>
			<input v-model="password" class="field__input" type="number" password maxlength="6" placeholder="请输入6位数字"
				placeholder-class="field__ph" />
		</view>
		<view class="field">
			<text class="field__label">确认密码</text>
			<input v-model="confirm" class="field__input" type="number" password maxlength="6" placeholder="请再次输入"
				placeholder-class="field__ph" />
		</view>
	</view>

	<text class="note">支付密码仅用于资金、订购和卖出等敏感操作。</text>

	<view class="btn" @click="submit">确认修改</view>
	<app-toast />
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getPayPwdStatus, setPayPwd } from '@/api/paypwd.js'

import AppToast from '@/components/app-toast/index.vue'
import { showSuccess } from '@/utils/success-toast.js'

export default {
	components: {
		AppToast, navBar },
	data() {
		return {
			code: '',
			password: '',
			confirm: '',
			left: 0,
			timer: null,
			phone: '',
			smsVerify: 0,
			isSet: 0,
			submitting: false
		}
	},
	computed: {
		phoneText() {
			return this.phone || '（未绑定手机号）'
		}
	},
	onLoad() {
		this.loadStatus()
	},
	onUnload() {
		if (this.timer) clearInterval(this.timer)
	},
	methods: {
		async loadStatus() {
			try {
				const data = await getPayPwdStatus()
				this.phone = (data && data.phone) || ''
				this.smsVerify = Number((data && data.sms_verify) || 0)
				this.isSet = Number((data && data.is_set) || 0)
			} catch (error) {
				// 状态拿不到不阻塞填写，提交时后端仍会校验
			}
		},
		sendCode() {
			if (this.left > 0) return
			if (!this.smsVerify) {
				uni.showToast({ title: '短信服务暂未开通', icon: 'none' })
				return
			}
			this.left = 60
			uni.showToast({ title: '验证码已发送', icon: 'none' })
			this.timer = setInterval(() => {
				this.left -= 1
				if (this.left <= 0) clearInterval(this.timer)
			}, 1000)
		},
		async submit() {
			if (this.submitting) return
			if (!/^\d{6}$/.test(String(this.password || ''))) {
				return uni.showToast({ title: '支付密码必须为6位数字', icon: 'none' })
			}
			if (this.password !== this.confirm) {
				return uni.showToast({ title: '两次输入的支付密码不一致', icon: 'none' })
			}
			if (this.smsVerify && !this.code.trim()) {
				return uni.showToast({ title: '请输入验证码', icon: 'none' })
			}
			this.submitting = true
			try {
				await setPayPwd({
					password: this.password,
					confirm_password: this.confirm,
					code: this.smsVerify ? this.code.trim() : ''
				})
				// 本地也记一份，收银台 mock 校验用同一个密码
				uni.setStorageSync('gold_pay_pwd', this.password)
				showSuccess('支付密码设置成功')
				setTimeout(() => uni.navigateBack(), 800)
			} catch (error) {
				uni.showToast({ title: (error && error.message) || '设置失败，请重试', icon: 'none' })
			} finally {
				this.submitting = false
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
