<template>
	<view class="page-root">
		<nav-bar
		title="注册账号"
		fixed
		bg="#FFFAF0"
		:hairline="true"
		hairline-color="#F7F4E5"
		back-icon="/static/icons/ic-back-dark.png"
	/>
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="body">
		<text class="title">创建招金所有金店账户</text>
		<text class="desc">输入手机号后先填图形验证码，再获取短信验证码完成注册。</text>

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
				<text class="row__label">图形码</text>
				<input
					class="row__input"
					v-model="captcha"
					maxlength="4"
					placeholder="请输入图形验证码"
					placeholder-class="row__ph"
				/>
				<view class="row__captcha" @click="refreshCaptcha">
					<image v-if="captchaUrl" class="row__captcha-img" :src="captchaUrl" mode="aspectFit" />
					<text v-else class="row__captcha-text">{{ captchaCode }}</text>
				</view>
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
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { register, sendRegisterSms, verifyCode, captchaImageUrl } from '@/api/auth.js'
import { USE_MOCK } from '@/api/config.js'

export default {
	components: { navBar },
	data() {
		return {
			inviteCode: '',
			phone: '',
			captcha: '',
			captchaKey: '',
			captchaUrl: '',
			captchaAt: 0,
			captchaTimer: null,
			captchaCode: '',
			captchaLoading: false,
			realMode: !USE_MOCK,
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
		this.initCaptcha()
	},
	onUnload() {
		if (this.timer) clearInterval(this.timer)
		this.stopCaptchaTimer()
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
		async initCaptcha() {
			this.captcha = ''
			if (!this.realMode) {
				this.fakeCaptcha()
				return
			}
			this.captchaLoading = true
			try {
				const res = await verifyCode()
				this.captchaKey = (res && res.key) || ''
				this.captchaUrl = captchaImageUrl(this.captchaKey)
				if (!this.captchaKey) throw new Error('验证码 key 为空')
				this.captchaAt = Date.now()
				this.startCaptchaTimer()
			} catch (e) {
				this.captchaUrl = ''
				this.toast(e.message || '验证码加载失败')
			} finally {
				this.captchaLoading = false
			}
		},
		refreshCaptcha() {
			this.captcha = ''
			if (!this.realMode) {
				this.fakeCaptcha()
				return
			}
			// 每次都重新取 key：key 只有 5 分钟有效期，复用会导致图形码对不上
			this.initCaptcha()
		},
		startCaptchaTimer() {
			this.stopCaptchaTimer()
			this.captchaTimer = setTimeout(() => {
				this.initCaptcha()
			}, 5 * 60 * 1000)
		},
		stopCaptchaTimer() {
			if (this.captchaTimer) {
				clearTimeout(this.captchaTimer)
				this.captchaTimer = null
			}
		},
		captchaExpired() {
			return !!this.captchaAt && Date.now() - this.captchaAt > 5 * 60 * 1000
		},
		fakeCaptcha() {
			const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
			let code = ''
			for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)]
			this.captchaCode = code
			this.captchaUrl = ''
		},
		async sendCode() {
			if (this.counting) return
			if (!/^1\d{10}$/.test(this.phone)) {
				this.toast('请输入正确的手机号')
				return
			}
			if (!this.realMode) {
				this.toast('测试环境验证码 123456')
				this.startCountdown()
				return
			}
			if (!this.captcha.trim()) {
				this.toast('请先输入图形验证码')
				return
			}
			if (!this.captchaKey || this.captchaExpired()) {
				this.toast('图形验证码已过期，请重新输入')
				this.initCaptcha()
				return
			}
			try {
				await sendRegisterSms({
					phone: this.phone,
					type: 'register',
					key: this.captchaKey,
					captcha: this.captcha.trim()
				})
				uni.showToast({ title: '验证码已发送', icon: 'none' })
				this.startCountdown()
			} catch (e) {
				this.toast((e && e.message) || '发送失败，请重试')
				this.initCaptcha()
			}
		},
		startCountdown() {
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
						url: '/pages/user/login/index?redirect=/pages/home/index&phone=' + encodeURIComponent(phone)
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

	&__captcha {
		flex: 0 0 190rpx;
		height: 62rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		background: #F7F4EC;
		border-radius: 8rpx;
		overflow: hidden;
	}

	&__captcha-img {
		width: 182rpx;
		height: 58rpx;
	}

	&__captcha-text {
		font-size: 28rpx;
		font-weight: 600;
		letter-spacing: 4rpx;
		color: #6B5A38;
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
