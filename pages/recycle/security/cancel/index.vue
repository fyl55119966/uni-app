<template>
	<view class="page-root">
		<nav-bar title="注销账号" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="warn">
		<text class="warn__title">注销前请确认</text>
		<text class="warn__p">账号不能存在未支付订单、处理中提现、可用余额、金币克重或未完成发票申请。注销申请提交后需要等待系统检查。</text>
		<text class="warn__p">短信验证码安全校验接入前，当前不会提交注销请求。</text>
	</view>

	<view class="card">
		<view class="field">
			<text class="field__label">短信验证码</text>
			<input v-model="code" class="field__input" type="number" maxlength="6" placeholder="请输入验证码"
				placeholder-class="field__ph" />
			<text class="field__code" :class="{ 'is-off': left > 0 }" @click="sendCode">{{ left > 0 ? left + 's' : '获取验证码' }}</text>
		</view>
		<view class="field">
			<text class="field__label">注销原因</text>
			<input v-model="reason" class="field__input" maxlength="120" placeholder="选填" placeholder-class="field__ph" />
		</view>
	</view>

	<view class="agree" @click="agreed = !agreed">
		<view class="agree__box" :class="{ 'is-on': agreed }">
			<text v-if="agreed" class="agree__tick">✓</text>
		</view>
		<text class="agree__text">我已阅读并理解账号注销须知</text>
	</view>

	<view class="btn" :class="{ 'is-on': agreed }" @click="submit">申请注销账号</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { cancelAccount } from '@/api/account.js'

export default {
	components: { navBar },
	data() {
		return { code: '', reason: '', agreed: false, left: 0, timer: null }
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
		submit() {
			if (!this.code.trim() || !this.agreed) {
				return uni.showToast({ title: '请完成验证并确认注销须知', icon: 'none' })
			}
			uni.showModal({
				title: '确认注销账号',
				content: '注销后将退出登录，历史订单仍保留 30 天。确定继续？',
				success: async (res) => {
					if (!res.confirm) return
					try {
						await cancelAccount({ code: this.code, reason: this.reason, agreed: this.agreed })
						uni.showToast({ title: '注销申请已提交', icon: 'success' })
						setTimeout(() => uni.reLaunch({ url: '/pages/user/login/index' }), 600)
					} catch (error) {
						uni.showToast({ title: error.message, icon: 'none' })
					}
				}
			})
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

.warn {
	margin: 30rpx 26rpx 0;
	padding: 32rpx 28rpx;
	background: #fff;
	border: 1rpx solid #EBB4AB;
	border-radius: 18rpx;

	&__title {
		display: block;
		font-size: 31rpx;
		font-weight: 700;
		line-height: 1.3;
		color: #B54135;
	}

	&__p {
		display: block;
		margin-top: 20rpx;
		font-size: 24rpx;
		line-height: 37rpx;
		color: #756F66;
	}
}

.card {
	margin: 26rpx 26rpx 0;
	background: #fff;
	border-radius: 15rpx;
	overflow: hidden;
}

.field {
	display: flex;
	align-items: center;
	height: 94rpx;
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
		width: 160rpx;
		font-size: 28rpx;
		line-height: 1.2;
		color: #4D4841;
	}

	&__input {
		flex: 1;
		min-width: 0;
		font-size: 28rpx;
		color: #2B2B2B;
	}

	&__ph {
		font-size: 28rpx;
		color: #A9A49C;
	}

	&__code {
		flex: none;
		margin-left: 16rpx;
		font-size: 26rpx;
		color: #B8862B;

		&.is-off {
			color: #C0BBB2;
		}
	}
}

.agree {
	display: flex;
	align-items: center;
	margin: 28rpx 26rpx 0;

	&__box {
		flex: none;
		width: 35rpx;
		height: 35rpx;
		border: 1rpx solid #C9C4BC;
		border-radius: 6rpx;
		background: #fff;

		&.is-on {
			border-color: #C8A24A;
			background: #C8A24A;
		}
	}

	&__tick {
		display: block;
		text-align: center;
		font-size: 22rpx;
		line-height: 33rpx;
		color: #fff;
	}

	&__text {
		margin-left: 18rpx;
		font-size: 26rpx;
		color: #4A4A4A;
	}
}

.btn {
	margin: 36rpx 26rpx 0;
	height: 85rpx;
	line-height: 85rpx;
	text-align: center;
	border-radius: 15rpx;
	font-size: 32rpx;
	color: #A12F25;
	background: #DAC5C1;

	&.is-on {
		color: #352811;
		background: $gold-gradient;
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
