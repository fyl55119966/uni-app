<template>
	<view class="landing">
		<text class="landing__text">{{ tip }}</text>
	</view>
</template>

<script>
	import { getToken } from '@/utils/token.js'

	/**
	 * 旧邀请码落地页（CRMEB 路径 pages/users/login/index）。
	 * 小程序码目前仍按后端 invite_path 生成，指向这里；
	 * 后端不改路径的情况下，这个页面只做一件事：把邀请码带到新的注册页。
	 * 已登录的人不需要注册，直接回首页。
	 */
	export default {
		data() {
			return {
				tip: '正在进入注册…'
			}
		},
		onLoad(options) {
			const raw = (options && (options.invite_code || options.inviteCode || options.scene || options.code)) || ''
			let code = ''
			try {
				code = decodeURIComponent(raw)
			} catch (e) {
				code = raw
			}
			code = String(code || '').replace(/\s+/g, '').toUpperCase().slice(0, 32)

			if (getToken()) {
				this.tip = '正在进入首页…'
				uni.reLaunch({ url: '/pages/home/index' })
				return
			}

			const query = code ? '?invite_code=' + encodeURIComponent(code) : ''
			uni.reLaunch({ url: '/pages/user/register/index' + query })
		}
	}
</script>

<style lang="scss" scoped>
	.landing {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 100vh;
		background: #F6F5F0;

		&__text {
			font-size: 26rpx;
			color: #8C8377;
		}
	}
</style>
