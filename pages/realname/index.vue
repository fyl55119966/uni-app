<template>
	<view class="page">
		<nav-bar title="实名认证" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
			hairline-color="#EFE6D3" />

		<view class="tabs">
			<view class="tabs__item is-on">个人认证</view>
		</view>

		<view v-if="status === STATUS.APPROVED" class="result">
			<text class="result__icon">✓</text>
			<text class="result__title">{{ tab === 'personal' ? '个人实名已通过' : '企业认证已通过' }}</text>
			<text class="result__desc">现在可以正常下单、回收与提现</text>
			<view class="btn btn--strong" @click="back">返回</view>
		</view>

		<view v-else-if="status === STATUS.REVIEWING" class="review-wrap">
			<view class="steps">
				<view v-for="(node, i) in steps" :key="node" class="steps__cell">
					<view class="steps__dot is-on">{{ i + 1 }}</view>
					<text class="steps__label is-on">{{ node }}</text>
					<view v-if="i < steps.length - 1" class="steps__line" />
				</view>
			</view>
			<view class="review">
				<view class="review__icon">
					<image class="review__ico" src="/static/icons/ic-clock.png" mode="aspectFit" />
				</view>
				<text class="review__title">资料已提交，等待审核</text>
				<text class="review__desc">审核完成前不能进行订购、卖出、回收和提现等资金操作。请稍后返回本页查看审核状态。</text>
				<view v-if="detail" class="review__rows">
					<view class="review__row">
						<text class="review__label">真实姓名</text>
						<text class="review__value">{{ detail.realName }}</text>
					</view>
					<view class="review__row">
						<text class="review__label">身份证号</text>
						<text class="review__value">{{ maskCard(detail.cardId) }}</text>
					</view>
				</view>
				<view class="btn btn--ghost" @click="back">返回设置</view>
			</view>
		</view>

		<template v-else>
			<!-- 个人认证 · 上传证件 -->
			<template v-if="tab === 'personal' && step === 1">
				<view class="steps">
					<view v-for="(node, i) in steps" :key="node" class="steps__cell">
						<view class="steps__dot" :class="{ 'is-on': step >= i + 1 }">{{ i + 1 }}</view>
						<text class="steps__label" :class="{ 'is-on': step >= i + 1 }">{{ node }}</text>
						<view v-if="i < steps.length - 1" class="steps__line" />
					</view>
				</view>

				<view v-if="status === STATUS.REJECTED" class="reject">
					<text class="reject__text">上次提交未通过审核：{{ rejectReason || '请核对资料后重新提交' }}</text>
				</view>

				<view class="head">
					<text class="head__title">上传身份证照片</text>
					<text class="head__sub">请上传本人有效身份证原件，确保证件完整、文字清晰。</text>
				</view>

				<view class="upload-card" @click="pick('front')">
					<image v-if="form.front" class="upload-card__img" :src="form.front" mode="aspectFill" />
					<template v-else>
						<text class="upload-card__plus">＋</text>
						<text class="upload-card__label">身份证人像面</text>
					</template>
				</view>
				<view class="upload-card" @click="pick('back')">
					<image v-if="form.back" class="upload-card__img" :src="form.back" mode="aspectFill" />
					<template v-else>
						<text class="upload-card__plus">＋</text>
						<text class="upload-card__label">身份证国徽面</text>
					</template>
				</view>

				<view class="safe">
					<image class="safe__ico" src="/static/icons/set-shield.png" mode="aspectFit" />
					<text class="safe__text">信息安全保障中，仅用于实名审核</text>
				</view>

				<view class="btn" @click="next">下一步</view>
			</template>

			<!-- 个人认证 · 确认信息 -->
			<template v-else-if="tab === 'personal'">
				<view class="steps">
					<view v-for="(node, i) in steps" :key="node" class="steps__cell">
						<view class="steps__dot" :class="{ 'is-on': step >= i + 1 }">{{ i + 1 }}</view>
						<text class="steps__label" :class="{ 'is-on': step >= i + 1 }">{{ node }}</text>
						<view v-if="i < steps.length - 1" class="steps__line" />
					</view>
				</view>

				<view class="head">
					<text class="head__title">确认身份信息</text>
					<text class="head__sub">请核对证件信息，提交后将进入实名审核。</text>
				</view>

				<view class="card">
					<view class="card__row">
						<text class="card__label">真实姓名</text>
						<input v-model="form.realName" class="card__input" placeholder="请输入真实姓名"
							placeholder-class="card__ph" />
					</view>
					<view class="card__row">
						<text class="card__label">身份证号</text>
						<input v-model="form.idNo" class="card__input" maxlength="18" placeholder="请输入身份证号"
							placeholder-class="card__ph" />
					</view>
				</view>

				<view class="agree" @click="agreed = !agreed">
					<view class="agree__box" :class="{ 'is-on': agreed }">
						<text v-if="agreed" class="agree__tick">✓</text>
					</view>
					<text class="agree__text">本人确认以上资料真实有效，并授权用于实名认证</text>
				</view>

				<view class="btn" @click="submit">提交认证</view>
			</template>

			<!-- 企业认证：上传执照 + 基本信息 同一页 -->
			<template v-else>
				<view class="closed-tip">企业认证通道暂未开放，可先完成个人实名认证</view>
				<view class="head">
					<text class="head__title">上传营业执照</text>
					<text class="head__sub">请上传加盖公章的营业执照原件照片，确保文字清晰可辨。</text>
				</view>

				<view class="upload-card is-tall" @click="pick('license')">
					<image v-if="form.license" class="upload-card__img" :src="form.license" mode="aspectFit" />
					<template v-else>
						<text class="upload-card__plus">＋</text>
						<text class="upload-card__label">营业执照照片</text>
					</template>
				</view>

				<view class="head head--tight">
					<text class="head__title">基本信息</text>
				</view>

				<view class="card">
					<view class="card__row">
						<text class="card__label">企业名称</text>
						<input v-model="form.company" class="card__input" placeholder="请输入企业名称"
							placeholder-class="card__ph" />
					</view>
					<view class="card__row">
						<text class="card__label">社会信用代码</text>
						<input v-model="form.creditCode" class="card__input" maxlength="18" placeholder="请输入统一社会信用代码"
							placeholder-class="card__ph" />
					</view>
					<view class="card__row">
						<text class="card__label">法人姓名</text>
						<input v-model="form.legalName" class="card__input" placeholder="请输入法人姓名"
							placeholder-class="card__ph" />
					</view>
					<view class="card__row">
						<text class="card__label">法人手机号</text>
						<input v-model="form.legalPhone" class="card__input" type="number" maxlength="11"
							placeholder="请输入法人手机号" placeholder-class="card__ph" />
					</view>
					<view class="card__row">
						<text class="card__label">法人身份证号</text>
						<input v-model="form.legalIdNo" class="card__input" maxlength="18" placeholder="请输入法人身份证号"
							placeholder-class="card__ph" />
					</view>
				</view>

				<view class="agree" @click="agreed = !agreed">
					<view class="agree__box" :class="{ 'is-on': agreed }">
						<text v-if="agreed" class="agree__tick">✓</text>
					</view>
					<text class="agree__text">本人确认以上企业资料真实有效，并授权用于企业认证</text>
				</view>

				<view class="btn" @click="submit">提交</view>
			</template>
		</template>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getRealname, submitRealname, uploadImage, REALNAME_STATUS } from '@/api/realname.js'
import { updateProfile } from '@/api/profile.js'

export default {
	components: { navBar },
	data() {
		return {
			STATUS: REALNAME_STATUS,
			tab: 'personal',
			step: 1,
			agreed: false,
			status: REALNAME_STATUS.UNSUBMITTED,
			detail: null,
			rejectReason: '',
			submitting: false,
			uploading: { front: false, back: false, license: false },
			steps: ['上传证件', '确认信息', '提交审核'],
			form: {
				front: '',
				back: '',
				license: '',
				realName: '',
				idNo: '',
				company: '',
				creditCode: '',
				legalName: '',
				legalPhone: '',
				legalIdNo: ''
			}
		}
	},
	onLoad(options) {
		// 调试预览：/pages/realname/index?preview=step2|reviewing|approved|rejected
		// 只在开发环境生效（生产构建时 NODE_ENV=production，这段被编译为 false），
		// 不走接口、不落库；上线前也可整段删除
		const preview = options && options.preview
		if (process.env.NODE_ENV !== 'production' && preview) {
			this.applyPreview(preview)
			return
		}
		this.loadStatus()
	},
	methods: {
		async loadStatus() {
			try {
				const res = await getRealname()
				this.applyRemote(res)
			} catch (e) {
				// 未登录或接口异常时保持「未提交」，不阻塞表单
				this.status = REALNAME_STATUS.UNSUBMITTED
			}
		},
		applyPreview(name) {
			const demo = {
				realName: '一周',
				cardId: '418235452147586687',
				frontImage: '',
				backImage: ''
			}
			this.form.realName = demo.realName
			this.form.idNo = demo.cardId
			this.form.front = demo.frontImage
			this.form.back = demo.backImage
			this.agreed = true
			if (name === 'step2') {
				this.status = REALNAME_STATUS.UNSUBMITTED
				this.step = 2
				return
			}
			if (name === 'reviewing') {
				this.status = REALNAME_STATUS.REVIEWING
				this.detail = {
					realName: demo.realName,
					cardId: demo.cardId,
					frontImage: demo.frontImage,
					backImage: demo.backImage,
					status: REALNAME_STATUS.REVIEWING
				}
				return
			}
			if (name === 'approved') {
				this.status = REALNAME_STATUS.APPROVED
				return
			}
			this.status = REALNAME_STATUS.REJECTED
			this.rejectReason = '身份证照片模糊，请重新上传清晰照片'
		},
		applyRemote(res) {
			if (!res) return
			this.status = Number(res.status)
			if (this.status === REALNAME_STATUS.REVIEWING || this.status === REALNAME_STATUS.APPROVED) this.step = 3
			this.detail = res.detail || null
			this.rejectReason = (res.detail && res.detail.rejectReason) || ''
			if (this.detail) {
				this.form.realName = this.detail.realName || ''
				this.form.idNo = this.detail.cardId || ''
				this.form.front = this.detail.frontImage || ''
				this.form.back = this.detail.backImage || ''
			}
		},
		maskCard(value) {
			const text = String(value || '')
			if (text.length < 8) return text
			return text.slice(0, 4) + '**********' + text.slice(-4)
		},
		switchTab(tab) {
			if (this.status === REALNAME_STATUS.REVIEWING || this.status === REALNAME_STATUS.APPROVED) return
			this.tab = tab
			this.step = 1
			this.agreed = false
		},
		async pick(key) {
			if (this.uploading[key]) return
			let filePath = ''
			try {
				const res = await new Promise((resolve, reject) => {
					uni.chooseImage({
						count: 1,
						sizeType: ['compressed'],
						sourceType: ['album', 'camera'],
						success: resolve,
						fail: reject
					})
				})
				filePath = res.tempFilePaths && res.tempFilePaths[0]
				if (!filePath) {
					uni.showToast({ title: '没有选到图片，请重试', icon: 'none' })
					return
				}
			} catch (e) {
				const msg = (e && (e.errMsg || e.message)) || ''
				if (/cancel/i.test(msg)) return
				let tip = '打开相册失败，请重试'
				if (/privacy|scope|not declared/i.test(msg)) {
					tip = '请在「用户隐私保护指引」勾选相册/摄像头后重试'
				} else if (/deny|denied|auth/i.test(msg)) {
					tip = '请在设置中允许访问相册或相机'
				}
				console.error('[realname] chooseImage fail:', msg)
				uni.showToast({ title: tip, icon: 'none' })
				return
			}
			this.uploading[key] = true
			uni.showLoading({ title: '上传中...', mask: true })
			try {
				const { url } = await uploadImage(filePath)
				this.form[key] = url
			} catch (e) {
				uni.showToast({ title: e.message || '上传失败', icon: 'none' })
			} finally {
				this.uploading[key] = false
				uni.hideLoading()
			}
		},
		next() {
			if (this.tab === 'personal' && (!this.form.front || !this.form.back)) {
				return uni.showToast({ title: '请上传身份证正反面', icon: 'none' })
			}
			if (this.tab === 'company' && !this.form.license) {
				return uni.showToast({ title: '请上传营业执照', icon: 'none' })
			}
			this.step = 2
		},
		async submit() {
			if (this.tab === 'company') {
				return uni.showToast({ title: '企业认证暂未开放，请先完成个人实名', icon: 'none' })
			}
			if (!this.form.front || !this.form.back) {
				return uni.showToast({ title: '请上传身份证正反面', icon: 'none' })
			}
			if (!this.agreed) return uni.showToast({ title: '请先勾选确认', icon: 'none' })
			if (this.submitting) return
			this.submitting = true
			try {
				await submitRealname({
					realName: (this.form.realName || '').trim(),
					cardId: (this.form.idNo || '').trim().toUpperCase(),
					frontImage: this.form.front,
					backImage: this.form.back
				})
			} catch (error) {
				uni.showToast({ title: error.message || '提交失败', icon: 'none' })
				return
			} finally {
				this.submitting = false
			}
			await updateProfile({
				realname: true,
				realnameType: this.tab,
				realName: this.form.realName
			}).catch(() => {})
			this.status = REALNAME_STATUS.REVIEWING
			this.step = 3
			uni.showToast({ title: '提交成功，请等待审核', icon: 'none' })
			this.loadStatus()
		},
		back() {
			uni.navigateBack()
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

/* 顶部两个页签 */
.tabs {
	display: flex;
	align-items: flex-end;
	height: 76rpx;
	padding: 0 26rpx;
	background: transparent;
	border-bottom: 1rpx solid #DDD5C7;

	&__item {
		position: relative;
		height: 76rpx;
		line-height: 76rpx;
		margin-right: 56rpx;
		font-size: 30rpx;
		color: #6F6A62;

		&.is-on {
			color: #B8862B;
			font-weight: 700;

			&::after {
				content: '';
				position: absolute;
				left: 50%;
				bottom: 0;
				width: 46rpx;
				height: 6rpx;
				margin-left: -23rpx;
				border-radius: 3rpx;
				background: #B8862B;
			}
		}
	}
}

/* 三步进度 */
.steps {
	display: flex;
	padding: 70rpx 30rpx 8rpx;

	&__cell {
		position: relative;
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	&__dot {
		position: relative;
		z-index: 2;
		width: 46rpx;
		height: 46rpx;
		line-height: 46rpx;
		text-align: center;
		border-radius: 50%;
		font-size: 28rpx;
		color: #6E6557;
		background: #fff;
		border: 2rpx solid #C9C5BC;

		&.is-on {
			color: #2B2118;
			background: #D4A453;
			border-color: #D4A453;
		}
	}

	&__label {
		margin-top: 14rpx;
		font-size: 22rpx;
		color: #6E6557;

		&.is-on {
			color: #A87110;
		}
	}

	&__line {
		position: absolute;
		top: 22rpx;
		left: 50%;
		width: calc(100% - 60rpx);
		height: 2rpx;
		margin-left: 30rpx;
		background: #B9B3A7;
	}
}

/* 审核中卡片 */
.review {
	margin: 40rpx 26rpx 0;
	padding: 56rpx 32rpx 40rpx;
	background: #fff;
	border-radius: 15rpx;
	border: 1rpx solid #F0ECE1;
	text-align: center;

	&__icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 148rpx;
		height: 148rpx;
		margin: 0 auto;
		border-radius: 50%;
		background: #FBF6EC;
	}

	&__ico {
		width: 72rpx;
		height: 72rpx;
	}

	&__title {
		display: block;
		margin-top: 30rpx;
		font-size: 38rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__desc {
		display: block;
		margin-top: 18rpx;
		font-size: 24rpx;
		line-height: 1.7;
		color: #8A8A8A;
	}

	&__rows {
		margin-top: 34rpx;
		text-align: left;
	}

	&__row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 76rpx;
	}

	&__label {
		font-size: 28rpx;
		color: #6F6A62;
	}

	&__value {
		font-size: 28rpx;
		color: #2B2B2B;
	}
}

.btn.btn--ghost {
	color: #A87110;
	background: #FFFDF8;
	border: 1rpx solid #E7D9B8;
}

/* 标题区 */
.head {
	padding: 40rpx 26rpx 0;
	background: transparent;

	&--tight {
		padding-top: 34rpx;
		padding-bottom: 6rpx;
	}

	&--tight &__title {
		font-size: 32rpx;
	}

	&__title {
		display: block;
		font-size: 40rpx;
		font-weight: 700;
		line-height: 1.25;
		color: #2B2B2B;
	}

	&__sub {
		display: block;
		margin-top: 12rpx;
		font-size: 24rpx;
		line-height: 1.5;
		color: #8A8A8A;
	}
}

/* 上传卡片 */
.upload-card {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 230rpx;
	margin: 28rpx 26rpx 0;
	background: #fff;
	border-radius: 15rpx;
	border: 1rpx solid #F0ECE1;

	&.is-tall {
		height: 410rpx;
	}

	&__img {
		width: 100%;
		height: 100%;
		border-radius: 15rpx;
	}

	&__plus {
		font-size: 46rpx;
		line-height: 1;
		color: #C8A24A;
	}

	&__label {
		margin-top: 12rpx;
		font-size: 24rpx;
		color: #8A8A8A;
	}
}

.safe {
	display: flex;
	align-items: center;
	justify-content: center;
	margin-top: 50rpx;

	&__ico {
		width: 26rpx;
		height: 26rpx;
		margin-right: 8rpx;
	}

	&__text {
		font-size: 22rpx;
		color: #8A8A8A;
	}
}

/* 表单卡 */
.card {
	margin: 24rpx 26rpx 0;
	padding: 0 28rpx;
	background: #fff;
	border-radius: 15rpx;
	border: 1rpx solid #F0ECE1;
	overflow: hidden;

	&__row {
		display: flex;
		align-items: center;
		height: 108rpx;
		border-bottom: 1rpx solid #F3EFE9;

		&:last-child {
			border-bottom: 0;
		}
	}

	&__label {
		flex: none;
		width: 190rpx;
		font-size: 28rpx;
		color: #4D4841;
	}

	&__input {
		flex: 1;
		min-width: 0;
		font-size: 28rpx;
		color: #2B2B2B;
		text-align: left;
	}

	&__ph {
		font-size: 28rpx;
		color: #A9A49C;
	}
}

/* 勾选 */
.agree {
	display: flex;
	align-items: flex-start;
	margin: 26rpx 26rpx 0;

	&__box {
		flex: none;
		width: 35rpx;
		height: 35rpx;
		margin: 2rpx 12rpx 0 0;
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
		flex: 1;
		font-size: 24rpx;
		line-height: 36rpx;
		color: #6F6A62;
	}
}

/* 主按钮 */
.btn {
	margin: 24rpx 26rpx 0;
	height: 78rpx;
	line-height: 78rpx;
	text-align: center;
	border-radius: 15rpx;
	font-size: 32rpx;
	color: #352811;
	background: $gold-gradient;

	&--strong {
		margin-top: 40rpx;
	}
}

/* 结果态 */
.result {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 90rpx 48rpx 0;

	&__icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		background: #FFF4D9;
		font-size: 56rpx;
		color: #B8862B;

		&.is-loading {
			animation: pulse 1s infinite;
		}
	}

	&__title {
		margin-top: 24rpx;
		font-size: 34rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__desc {
		margin-top: 10rpx;
		font-size: 24rpx;
		color: #8A8A8A;
	}

	&__card {
		width: 100%;
		margin-top: 40rpx;
		padding: 8rpx 26rpx;
		background: #FFFFFF;
		border-radius: 20rpx;
		border: 1rpx solid #F0ECE1;
	}

	&__row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 88rpx;

		& + & {
			border-top: 1rpx solid #F4F0E8;
		}
	}

	&__label {
		font-size: 26rpx;
		color: #6E6A62;
	}

	&__value {
		font-size: 26rpx;
		color: #2B2B2B;
	}
}

/* 驳回提示 */
.closed-tip {
	margin: 20rpx 26rpx 0;
	padding: 18rpx 22rpx;
	background: #FFF7E6;
	border-radius: 14rpx;
	font-size: 24rpx;
	line-height: 1.5;
	color: #8A6416;
}

.reject {
	margin: 24rpx 26rpx 0;
	padding: 24rpx 26rpx;
	background: #FFF1F0;
	border-radius: 16rpx;
	border: 1rpx solid #F7D9D5;

	&__title {
		display: block;
		font-size: 28rpx;
		font-weight: 700;
		color: #C6403A;
	}

	&__desc {
		display: block;
		margin-top: 8rpx;
		font-size: 24rpx;
		line-height: 1.5;
		color: #A0524D;
	}

	&__text {
		display: block;
		font-size: 26rpx;
		line-height: 1.6;
		color: #B4524C;
	}
}

.review-wrap {
	background: transparent;
}

@keyframes pulse {
	50% {
		opacity: 0.4;
	}
}
</style>
