<template>
	<view class="page">
		<nav-bar
			title="注册账号"
			fixed
			bg="#FFFAF0"
			:hairline="true"
			hairline-color="#F7F4E5"
			back-icon="/static/icons/ic-back-dark.png"
		/>

		<view class="body">
			<text class="title">创建上金所有金店账户</text>
			<text class="desc">短信验证码服务安全校验接入后开放注册，当前不会发送或提交资料。</text>

			<view class="form">
				<view class="row">
					<text class="row__label">手机号</text>
					<input
						class="row__input"
						v-model="phone"
						type="number"
						maxlength="11"
						placeholder="请输入手机号"
						placeholder-class="row__ph"
					/>
				</view>

				<view class="row">
					<text class="row__label">验证码</text>
					<input
						class="row__input"
						v-model="code"
						type="number"
						maxlength="6"
						placeholder="请输入验证码"
						placeholder-class="row__ph"
					/>
					<text class="row__link" :class="{ 'is-disabled': counting }" @click="sendCode">
						{{ counting ? countdown + 's 后重发' : '获取验证码' }}
					</text>
				</view>

				<view class="row">
					<text class="row__label">登录密码</text>
					<input
						class="row__input"
						v-model="password"
						password
						maxlength="20"
						placeholder="请设置8位以上密码"
						placeholder-class="row__ph"
					/>
				</view>

				<view class="row">
					<text class="row__label">邀请码</text>
					<text class="row__code">{{ inviteCode || '扫码进入后自动填入' }}</text>
				</view>
			</view>

			<view class="agree" @click="agreed = !agreed">
				<view class="agree__box" :class="{ 'is-on': agreed }">
					<text v-if="agreed" class="agree__tick">✓</text>
				</view>
				<text class="agree__text">我已阅读并同意《用户协议》和《隐私政策》</text>
			</view>

			<view class="submit" hover-class="submit--hover" @click="submit">完成注册</view>
		</view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { register } from '@/api/auth.js'

export default {
	components: { navBar },
	data() {
		return {
			inviteCode: '',
			phone: '',
			code: '',
			password: '',
			agreed: false,
			counting: false,
			countdown: 60,
			timer: null,
			submitting: false
		}
	},
	onLoad(options) {
		const raw = (options && (options.invite_code || options.inviteCode || options.scene)) || ''
		this.inviteCode = this.decodeCode(raw)
	},
	onUnload() {
		if (this.timer) clearInterval(this.timer)
	},
	methods: {
		// 扫码进入时可能是 invite_code=xxx、scene=xxx，或被 URL 编码过
		decodeCode(raw) {
			if (!raw) return ''
			let code = String(raw)
			try {
				code = decodeURIComponent(code)
			} catch (e) {}
			return code.replace(/\s+/g, '').toUpperCase().slice(0, 32)
		},
		sendCode() {
			if (this.counting) return
			if (!/^1\d{10}$/.test(this.phone)) {
				this.toast('请输入正确的手机号')
				return
			}
			// 短信服务未开通，先给出提示，接入后在这里调用发送接口
			this.toast('短信服务暂未开通')
			this.counting = true
			this.countdown = 60
			this.timer = setInterval(() => {
				this.countdown -= 1
				if (this.countdown <= 0) {
					clearInterval(this.timer)
					this.timer = null
					this.counting = false
				}
			}, 1000)
		},
		submit() {
			if (!/^1\d{10}$/.test(this.phone)) {
				this.toast('请输入正确的手机号')
				return
			}
			if (!this.code) {
				this.toast('请输入验证码')
				return
			}
			if (this.password.length < 8) {
				this.toast('请设置8位以上密码')
				return
			}
			if (!this.agreed) {
				this.toast('请先阅读并同意《用户协议》和《隐私政策》')
				return
			}
			this.doRegister()
		},
		async doRegister() {
			if (this.submitting) return
			this.submitting = true
			uni.showLoading({ title: '提交中...', mask: true })
			try {
				await register({
					account: this.phone,
					password: this.password,
					captcha: this.code,
					invite_code: this.inviteCode
				})
				uni.hideLoading()
				// 注册接口目前不返回 token，需要再登录一次
				uni.showToast({ title: '注册成功，请登录', icon: 'success' })
				const phone = this.phone
				setTimeout(() => {
					uni.reLaunch({
						url: '/pages/login/index?redirect=/pages/home/index&phone=' + encodeURIComponent(phone)
					})
				}, 800)
			} catch (e) {
				uni.hideLoading()
				uni.showToast({ title: this.mapError(e), icon: 'none' })
			} finally {
				this.submitting = false
			}
		},
		mapError(e) {
			const msg = (e && e.message) || ''
			const code = Number(e && (e.bizCode || e.code))
			if (code === 410073) return '邀请码无效，请重新扫码'
			if (code === 410028 || code === 410026) return '该手机号已注册，请直接登录'
			if (code === 410009 || code === 410010 || code === 410004) return '验证码无效，请重新获取'
			if (code === 410326 || code === 410011) return '密码需 8-16 位且含字母和数字'
			return msg || '注册失败，请稍后再试'
		},
		toast(title) {
			uni.showToast({ title, icon: 'none' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	background: #F6F5F0;
}

.body {
	padding: 40rpx 30rpx 0;
}

.title {
	display: block;
	font-size: 40rpx;
	font-weight: 700;
	line-height: 56rpx;
	color: #2A2722;
}

.desc {
	display: block;
	margin-top: 12rpx;
	width: 682rpx;
	margin-left: -4rpx;
	font-size: 24rpx;
	line-height: 34rpx;
	color: #7C7B77;
}

.form {
	margin-top: 30rpx;
	padding: 0 2rpx;
	border-radius: 16rpx;
	background: #FFFFFF;
}

.row {
	display: flex;
	align-items: center;
	height: 91rpx;
	padding: 0 22rpx;
	position: relative;

	& + .row::before {
		content: '';
		position: absolute;
		left: 24rpx;
		right: 24rpx;
		top: 0;
		height: 1rpx;
		background: #F2F0EA;
	}

	&__label {
		width: 156rpx;
		font-size: 24rpx;
		color: #4A4A46;
	}

	&__input {
		flex: 1;
		height: 91rpx;
		font-size: 23rpx;
		color: #252525;
	}

	&__ph {
		font-size: 23rpx;
		color: #7E7E7E;
	}

	&__link {
		font-size: 24rpx;
		color: #A5834C;

		&.is-disabled {
			color: #BDB6A8;
		}
	}

	&__code {
		flex: 1;
		font-size: 23rpx;
		color: #252525;
	}
}

.agree {
	display: flex;
	align-items: center;
	margin-top: 26rpx;
	padding: 0 4rpx;

	&__box {
		width: 28rpx;
		height: 28rpx;
		margin-right: 14rpx;
		border-radius: 8rpx;
		border: 2rpx solid #D8D3C8;
		display: flex;
		align-items: center;
		justify-content: center;

		&.is-on {
			background: #C99A2E;
			border-color: #C99A2E;
		}
	}

	&__tick {
		font-size: 20rpx;
		line-height: 20rpx;
		color: #FFFFFF;
	}

	&__text {
		font-size: 20rpx;
		color: #8A8272;
	}
}

.submit {
	margin-top: 40rpx;
	height: 86rpx;
	line-height: 86rpx;
	text-align: center;
	border-radius: 12rpx;
	font-size: 30rpx;
	font-weight: 700;
	color: #3D2800;
	background: linear-gradient(90deg, #ECC35A 0%, #DAA32C 100%);

	&--hover {
		opacity: .92;
	}
}
</style>
