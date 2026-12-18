<template>
	<view class="page-root">
		<nav-bar
		title="邀请海报"
		fixed
		bg="#FAF6EB"
		:hairline="true"
		hairline-color="#E7DFCB"
		back-icon="/static/icons/ic-back-dark.png"
	/>
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="body">
		<view class="poster">
			<image class="poster__img" :src="src" mode="aspectFill" />
		</view>

		<view class="save" hover-class="save--hover" @click="savePoster">保存到相册</view>
	</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'

const SRC = '/pages/invite/static/invite-poster.png'

export default {
	components: { navBar },
	data() {
		return {
			src: SRC
		}
	},
	methods: {
		savePoster() {
			// #ifdef H5
			try {
				const a = document.createElement('a')
				a.href = SRC
				a.download = '邀请海报.png'
				document.body.appendChild(a)
				a.click()
				document.body.removeChild(a)
				this.toast('海报已开始下载')
			} catch (e) {
				this.toast('请长按海报保存到相册')
			}
			return
			// #endif

			// 小程序：先确认相册授权状态，再取包内图片的本地路径写入相册
			uni.getSetting({
				success: (res) => {
					const auth = (res && res.authSetting) || {}
					if (auth['scope.writePhotosAlbum'] === false) {
						this.askSetting()
						return
					}
					this.doSave()
				},
				fail: () => this.doSave()
			})
		},
		doSave() {
			uni.getImageInfo({
				src: SRC,
				success: (info) => {
					uni.saveImageToPhotosAlbum({
						filePath: info.path,
						success: () => this.toast('已保存到相册'),
						fail: (err) => {
							const msg = (err && err.errMsg) || ''
							if (msg.indexOf('scope is not declared') > -1 || msg.indexOf('privacy') > -1) {
								uni.showModal({
									title: '需要先声明隐私协议',
									content: '请在小程序后台「设置 → 服务内容声明 → 用户隐私保护指引」中勾选“相册（保存到相册）”，审核通过后即可保存。',
									showCancel: false
								})
								return
							}
							if (msg.indexOf('auth') > -1 || msg.indexOf('deny') > -1) {
								this.askSetting()
								return
							}
							this.toast('保存失败，请重试')
						}
					})
				},
				fail: () => this.toast('海报加载失败')
			})
		},
		askSetting() {
			uni.showModal({
				title: '需要相册权限',
				content: '请在设置中允许保存图片到相册',
				confirmText: '去设置',
				success: (r) => {
					if (r.confirm) uni.openSetting()
				}
			})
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
	background: #24331E;
	padding-bottom: 40rpx;
}

.body {
	padding: 20rpx 35rpx 0;
}

.poster {
	width: 680rpx;
	height: 830rpx;
	margin: 0 auto;

	&__img {
		display: block;
		width: 680rpx;
		height: 830rpx;
		border-radius: 20rpx;
	}
}

.save {
	margin: 44rpx auto 0;
	width: 640rpx;
	height: 96rpx;
	line-height: 96rpx;
	text-align: center;
	border-radius: 48rpx;
	font-size: 32rpx;
	font-weight: 700;
	color: #24331E;
	background: linear-gradient(90deg, #F3C551 0%, #DFAF35 100%);

	&--hover {
		opacity: .9;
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
