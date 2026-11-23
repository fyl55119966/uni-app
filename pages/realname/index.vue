<template>
	<view class="page">
		<nav-bar title="实名认证" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
			hairline-color="#EFE6D3" />

		<view class="tabs">
			<view class="tabs__item" :class="{ 'is-on': tab === 'personal' }" @click="switchTab('personal')">个人认证</view>
			<view class="tabs__item" :class="{ 'is-on': tab === 'company' }" @click="switchTab('company')">企业认证</view>
		</view>

		<view v-if="status === 'approved'" class="result">
			<text class="result__icon">✓</text>
			<text class="result__title">{{ tab === 'personal' ? '个人实名已通过' : '企业认证已通过' }}</text>
			<text class="result__desc">现在可以正常下单、回收与提现</text>
			<view class="btn btn--strong" @click="back">返回</view>
		</view>

		<view v-else-if="status === 'reviewing'" class="result">
			<text class="result__icon is-loading">…</text>
			<text class="result__title">审核中</text>
			<text class="result__desc">预计 2 秒内完成，请稍候</text>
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
import { getProfile, submitRealname, updateProfile } from '@/api/profile.js'

export default {
	components: { navBar },
	data() {
		return {
			tab: 'personal',
			step: 1,
			agreed: false,
			status: '',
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
	onLoad() {
		getProfile().then(({ user }) => {
			if (user.realname) this.status = 'approved'
			this.tab = user.realnameType === 'company' ? 'company' : 'personal'
		})
	},
	methods: {
		switchTab(tab) {
			if (this.status) return
			this.tab = tab
			this.step = 1
			this.agreed = false
		},
		pick(key) {
			uni.chooseImage({
				count: 1,
				success: (res) => {
					this.form[key] = res.tempFilePaths[0]
				}
			})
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
			if (this.tab === 'company' && !this.form.license) {
				return uni.showToast({ title: '请上传营业执照', icon: 'none' })
			}
			if (!this.agreed) return uni.showToast({ title: '请先勾选确认', icon: 'none' })
			const payload = this.tab === 'personal'
				? { type: 'personal', realName: this.form.realName, idNo: this.form.idNo }
				: {
					type: 'company',
					company: this.form.company,
					creditCode: this.form.creditCode,
					legalName: this.form.legalName,
					legalPhone: this.form.legalPhone,
					legalIdNo: this.form.legalIdNo
				}
			try {
				await submitRealname(payload)
			} catch (error) {
				return uni.showToast({ title: error.message, icon: 'none' })
			}
			this.status = 'reviewing'
			setTimeout(async () => {
				await updateProfile({
					realname: true,
					realnameType: this.tab,
					realName: this.form.realName || this.form.legalName,
					company: this.form.company
				})
				this.status = 'approved'
			}, 2000)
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
		width: 250rpx;
		font-size: 28rpx;
		color: #4D4841;
	}

	&__input {
		flex: 1;
		min-width: 0;
		font-size: 28rpx;
		color: #2B2B2B;
		text-align: right;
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
	margin: 14rpx 26rpx 0;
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
}

@keyframes pulse {
	50% {
		opacity: 0.4;
	}
}
</style>
