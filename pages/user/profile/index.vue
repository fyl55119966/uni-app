<template>
	<view class="page-root">
		<nav-bar title="个人资料" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
		hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="avatar-card" @click="chooseAvatar">
		<view class="avatar-card__pic">
			<image class="avatar-card__img" :src="avatarSrc" mode="aspectFill" />
			<view v-if="uploading" class="avatar-card__mask" />
		</view>
		<view class="avatar-card__body">
			<text class="avatar-card__title">修改头像</text>
			<text class="avatar-card__hint">{{ uploading ? '正在上传，请稍候…' : '点击上传头像，支持相册或拍照' }}</text>
		</view>
		<text class="avatar-card__arrow">›</text>
	</view>

	<view class="card">
		<view class="row">
			<text class="row__label">昵称</text>
			<input v-model="form.name" class="row__input" maxlength="20" placeholder="请输入昵称"
				placeholder-class="row__ph" />
		</view>
		<view class="row">
			<text class="row__label">绑定手机号</text>
			<text class="row__value">{{ phoneText }}</text>
		</view>
		<view class="row" @click="openAddress">
			<text class="row__label">收货地址</text>
			<text class="row__value row__value--right">管理收货地址</text>
			<text class="row__arrow">›</text>
		</view>
		<view class="row">
			<text class="row__label">性别</text>
			<view class="chips">
				<text v-for="item in genders" :key="item" class="chips__item"
					:class="{ 'is-on': form.gender === item }" @click="form.gender = item">{{ item }}</text>
			</view>
		</view>
		<view class="row">
			<text class="row__label">邮箱</text>
			<input v-model="form.email" class="row__input" placeholder="请输入邮箱" placeholder-class="row__ph" />
		</view>
		<view class="row">
			<text class="row__label">注册时间</text>
			<text class="row__value">{{ registerText }}</text>
		</view>
	</view>

	<view class="save-btn" @click="save">保存资料</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getProfile, updateProfile } from '@/api/profile.js'
import { USE_MOCK } from '@/api/config.js'
import { joinUrl, upgradeMediaUrl } from '@/api/request.js'
import { getToken } from '@/utils/token.js'

const DEFAULT_AVATAR = '/static/images/gold/avatar.png'

// 把本地临时文件转成可持久化的 dataURL（H5 用 fetch+FileReader，小程序用 FileSystemManager）
function fileToDataUrl(path) {
	return new Promise((resolve) => {
		// #ifdef H5
		fetch(path)
			.then((res) => res.blob())
			.then((blob) => {
				const reader = new FileReader()
				reader.onload = () => resolve(String(reader.result || ''))
				reader.onerror = () => resolve('')
				reader.readAsDataURL(blob)
			})
			.catch(() => resolve(''))
		// #endif
		// #ifndef H5
		uni.getFileSystemManager().readFile({
			filePath: path,
			encoding: 'base64',
			success: (res) => {
				const ext = (path.split('.').pop() || 'jpg').toLowerCase()
				const mime = ext === 'png' ? 'png' : 'jpeg'
				resolve('data:image/' + mime + ';base64,' + res.data)
			},
			fail: () => resolve('')
		})
		// #endif
	})
}

export default {
	components: { navBar },
	data() {
		return {
			form: { avatar: '', name: '', phone: '', gender: '保密', email: '', registerAt: '' },
			genders: ['男', '女', '保密'],
			uploading: false
		}
	},
	computed: {
		avatarSrc() {
			const avatar = String(this.form.avatar || '')
			if (!avatar) return DEFAULT_AVATAR
			// H5 的临时路径是 blob:，刷新后失效，回退默认头像
			if (avatar.indexOf('blob:') === 0) return DEFAULT_AVATAR
			return avatar
		},
		phoneText() {
			const phone = String(this.form.phone || '')
			if (phone.length < 8) return phone
			return phone.slice(0, 3) + '****' + phone.slice(-4)
		},
		registerText() {
			const raw = String(this.form.registerAt || '').trim()
			if (!raw) return ''
			// 统一成「YYYY-MM-DD HH:mm:ss」：兼容 ISO（带 T / 时区）与已有空格分隔两种来源
			const text = raw.replace('T', ' ').replace(/(?:Z|[+-]\d{2}:?\d{2})$/, '')
			const matched = text.match(/(\d{4})-(\d{2})-(\d{2})\s*(\d{2})?(:\d{2})?(:\d{2})?/)
			if (!matched) return text
			const [, y, m, d, hh, mm, ss] = matched
			return `${y}-${m}-${d} ${hh || '00'}:${(mm || ':00').slice(1)}:${(ss || ':00').slice(1)}`
		}
	},
	onLoad() {
		this.load()
	},
	methods: {
		async load() {
			const { user } = await getProfile()
			this.form = { ...this.form, ...user }
		},
		chooseAvatar() {
			if (this.uploading) return
			if (typeof uni.showActionSheet !== 'function' || typeof uni.chooseImage !== 'function') {
				this.pickFileH5()
				return
			}
			// 先给一个明确反馈，再按选择唤起相册/相机
			uni.showActionSheet({
				itemList: ['从相册选择', '拍照'],
				success: (sheet) => {
					const fromCamera = sheet.tapIndex === 1
					this.pickImage(fromCamera ? ['camera'] : ['album'])
				},
				fail: () => {}
			})
		},
		pickImage(sourceType) {
			uni.chooseImage({
				count: 1,
				sizeType: ['compressed'],
				sourceType,
				success: (res) => {
					const tempPath = (res.tempFilePaths || [])[0]
					if (tempPath) {
						this.uploadAvatar(tempPath)
					} else {
						uni.showToast({ title: '没有选中图片', icon: 'none' })
					}
				},
				fail: (err) => {
					const msg = (err && err.errMsg) || ''
					// 用户主动取消不提示
					if (msg.indexOf('cancel') >= 0) return
					// 未在「用户隐私保护指引」声明相册/相机权限时，微信会直接拒绝
					if (msg.indexOf('privacy') >= 0 || msg.indexOf('api scope') >= 0) {
						uni.showToast({ title: '小程序未声明相册权限，改为从聊天选择图片', icon: 'none' })
						this.pickMessageFile()
						return
					}
					uni.showToast({ title: msg || '打开相册失败，请检查相册/相机权限', icon: 'none' })
					this.pickFileH5()
				}
			})
		},
		// 微信兜底：从聊天记录里选图片（chooseMessageFile 不需要相册隐私声明）
		pickMessageFile() {
			// #ifdef MP
			uni.chooseMessageFile({
				count: 1,
				type: 'image',
				success: (res) => {
					const file = (res.tempFiles || [])[0]
					if (file && file.path) {
						this.uploadAvatar(file.path)
					} else {
						uni.showToast({ title: '没有选中图片', icon: 'none' })
					}
				},
				fail: (err) => {
					const msg = (err && err.errMsg) || ''
					if (msg.indexOf('cancel') >= 0) return
					uni.showToast({ title: msg || '选择图片失败', icon: 'none' })
				}
			})
			// #endif
			// #ifdef H5
			this.pickFileH5()
			// #endif
		},
		// H5 兜底：直接创建 file input（部分内嵌浏览器/iframe 里 uni.chooseImage 不可用）
		pickFileH5() {
			// #ifdef H5
			const input = document.createElement('input')
			input.type = 'file'
			input.accept = 'image/*'
			input.style.position = 'fixed'
			input.style.left = '-9999px'
			document.body.appendChild(input)
			input.addEventListener('change', () => {
				const file = input.files && input.files[0]
				if (file) {
					const reader = new FileReader()
					reader.onload = () => {
						const url = String(reader.result || '')
						if (url) this.applyAvatar(url)
					}
					reader.onerror = () => uni.showToast({ title: '读取图片失败', icon: 'none' })
					reader.readAsDataURL(file)
				}
				document.body.removeChild(input)
			})
			input.click()
			// #endif
		},
		async applyAvatar(url) {
			if (!url) return
			this.uploading = true
			try {
				await updateProfile({ avatar: url })
				this.form.avatar = url
				uni.showToast({ title: '头像已更新', icon: 'success' })
			} catch (error) {
				uni.showToast({ title: error.message || '头像上传失败', icon: 'none' })
			} finally {
				this.uploading = false
			}
		},
		async uploadAvatar(tempPath) {
			this.uploading = true
			try {
				let url = ''
				if (USE_MOCK) {
					// mock：本地转 dataURL 模拟上传结果，可直接持久化
					url = await fileToDataUrl(tempPath)
					if (!url) url = tempPath
					await new Promise((resolve) => setTimeout(resolve, 300))
				} else {
					url = await this.uploadToServer(tempPath)
				}
				await updateProfile({ avatar: url })
				this.form.avatar = url
				uni.showToast({ title: '头像已更新', icon: 'success' })
			} catch (error) {
				uni.showToast({ title: error.message || '头像上传失败', icon: 'none' })
			} finally {
				this.uploading = false
			}
		},
		uploadToServer(tempPath) {
			return new Promise((resolve, reject) => {
				uni.uploadFile({
					url: joinUrl('/upload/image'),
					filePath: tempPath,
					name: 'file',
					header: { 'Authori-zation': 'Bearer ' + (getToken() || '') },
					success: (res) => {
						let body = res.data
						try {
							body = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
						} catch (e) {
							return reject(new Error('上传返回解析失败'))
						}
						const data = (body && body.data) || {}
						const url = upgradeMediaUrl(data.url || data.path || '')
						if (!url) return reject(new Error((body && body.msg) || '上传失败'))
						resolve(url)
					},
					fail: (err) => reject(new Error((err && err.errMsg) || '上传失败'))
				})
			})
		},
		openAddress() {
			uni.navigateTo({ url: '/pages/trade/address/list/index' })
		},
		async save() {
			if (!this.form.name) return uni.showToast({ title: '请输入昵称', icon: 'none' })
			await updateProfile({
				name: this.form.name,
				avatar: this.form.avatar,
				gender: this.form.gender,
				email: this.form.email
			})
			uni.showToast({ title: '资料已保存', icon: 'success' })
			setTimeout(() => uni.navigateBack(), 600)
		}
	}
}
</script>

<style lang="scss" scoped>
@keyframes avatar-spin {
	to {
		transform: rotate(360deg);
	}
}

.page {
	min-height: 100vh;
	padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.avatar-card {
	display: flex;
	align-items: center;
	margin: 28rpx 26rpx 0;
	padding: 32rpx 28rpx;
	background: #fff;
	border: 1rpx solid #F0ECE1;
	border-radius: 15rpx;

	&__pic {
		position: relative;
		flex: none;
		width: 88rpx;
		height: 88rpx;
	}

	&__img {
		width: 88rpx;
		height: 88rpx;
		border-radius: 50%;
		border: 2rpx solid #B08A3E;
		background: #4A423A;
	}

	&__mask {
		position: absolute;
		left: 0;
		top: 0;
		right: 0;
		bottom: 0;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.45);

		&::after {
			content: '';
			position: absolute;
			left: 50%;
			top: 50%;
			width: 30rpx;
			height: 30rpx;
			margin: -15rpx 0 0 -15rpx;
			border: 3rpx solid rgba(255, 255, 255, 0.35);
			border-top-color: #fff;
			border-radius: 50%;
			animation: avatar-spin 0.8s linear infinite;
		}
	}

	&__body {
		flex: 1;
		min-width: 0;
		margin-left: 24rpx;
	}

	&__title {
		display: block;
		font-size: 30rpx;
		font-weight: 600;
		line-height: 1.3;
		color: #2B2B2B;
	}

	&__hint {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		line-height: 1.3;
		color: #8A8A8A;
	}

	&__arrow {
		flex: none;
		margin-left: 12rpx;
		font-size: 26rpx;
		line-height: 1;
		color: #C9C4BC;
	}
}

.card {
	margin: 31rpx 26rpx 0;
	padding: 0 28rpx;
	background: #fff;
	border: 1rpx solid #F0ECE1;
	border-radius: 15rpx;
	overflow: hidden;
}

.row {
	display: flex;
	align-items: center;
	height: 94rpx;
	border-bottom: 1rpx solid #F3EFE9;

	&:last-child {
		border-bottom: 0;
	}

	&__label {
		flex: none;
		width: 165rpx;
		font-size: 28rpx;
		line-height: 1.2;
		color: #4D4841;
	}

	&__value {
		flex: 1;
		min-width: 0;
		font-size: 28rpx;
		color: #3D3D3D;

		&--right {
			text-align: right;
		}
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

	&__arrow {
		flex: none;
		margin-left: 8rpx;
		font-size: 26rpx;
		line-height: 1;
		color: #C9C4BC;
	}
}

.chips {
	display: flex;
	align-items: center;

	&__item {
		height: 62rpx;
		line-height: 60rpx;
		margin-right: 18rpx;
		padding: 0 26rpx;
		border: 1rpx solid #EDE8DF;
		border-radius: 999rpx;
		font-size: 26rpx;
		color: #6F6A62;

		&:last-child {
			margin-right: 0;
		}

		&.is-on {
			border-color: #E8D3A8;
			background: #FFF4D9;
			color: #B8862B;
		}
	}
}

.save-btn {
	margin: 42rpx 26rpx 0;
	height: 84rpx;
	line-height: 84rpx;
	text-align: center;
	border-radius: 15rpx;
	font-size: 32rpx;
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
