<template>
	
	<view class="page-root">
		<nav-bar title="绑定银行卡" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
			hairline-color="#EFE6D3" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view class="card">
			<view class="row row--last">
				<text class="row__label">户名</text>
				<text class="row__value">{{ userName }}</text>
			</view>
		</view>

		<view class="card">
			<view class="row">
				<text class="row__label">银行卡号</text>
				<input v-model="form.number" class="row__input" type="number" maxlength="23" placeholder="请输入银行卡号"
					placeholder-class="row__ph" />
			</view>
			<view class="row row--last">
				<text class="row__label">预留手机号</text>
				<input v-model="form.phone" class="row__input" type="number" maxlength="11" placeholder="请输入银行预留手机号"
					placeholder-class="row__ph" />
			</view>
		</view>

		<text class="tip">请输入本人名下的借记卡，用于接收提现资金</text>

		<view class="secure">
			<image class="secure__ico" src="/static/icons/set-shield-check.png" mode="aspectFit" />
			<text class="secure__text">我们将对您的信息进行加密处理，保障您的资金与信息安全</text>
		</view>

		
	</view>
		</scroll-view>
		<view class="bar">
			<view class="bar__btn" :class="{ 'is-disabled': !canSubmit }" @click="submit">下一步</view>
		</view>
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { addCard } from '@/api/bank.js'
import { getUser } from '@/utils/token.js'

export default {
	components: { navBar },
	data() {
		return {
			form: { number: '', phone: '' },
			userName: '实名认证用户'
		}
	},
	computed: {
		canSubmit() {
			return !!(this.form.number.trim() && this.form.phone.trim())
		}
	},
	onLoad() {
		const user = getUser() || {}
		this.userName = user.realName || user.name || '实名认证用户'
	},
	methods: {
		submit() {
			if (!this.canSubmit) return
			const cardNo = this.form.number.replace(/\s/g, '')
			if (!/^\d{16,19}$/.test(cardNo)) {
				uni.showToast({ title: '请输入 16-19 位银行卡号', icon: 'none' })
				return
			}
			if (!/^1[3-9]\d{9}$/.test(this.form.phone)) {
				uni.showToast({ title: '请输入正确的预留手机号', icon: 'none' })
				return
			}
			try {
				addCard(this.form)
				uni.showToast({ title: '绑定成功', icon: 'success' })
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
	padding: 20rpx 26rpx calc(180rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.card {
	margin-top: 20rpx;
	padding: 0 26rpx;
	background: #fff;
	border: 1rpx solid #F0ECE1;
	border-radius: 18rpx;
}

.row {
	display: flex;
	align-items: center;
	height: 96rpx;
	border-bottom: 1rpx solid #F3EFE9;

	&--last {
		border-bottom: 0;
	}

	&__label {
		width: 180rpx;
		font-size: 28rpx;
		color: #2B2B2B;
	}

	&__value {
		flex: 1;
		font-size: 28rpx;
		font-weight: 600;
		color: #2B2B2B;
		text-align: right;
	}

	&__input {
		flex: 1;
		font-size: 28rpx;
		color: #2B2B2B;
	}

	&__ph {
		font-size: 28rpx;
		color: #A9A49C;
	}
}

.tip {
	display: block;
	margin-top: 20rpx;
	font-size: 22rpx;
	line-height: 1.6;
	color: #A9A49C;
}

.secure {
	display: flex;
	align-items: center;
	margin-top: 22rpx;

	&__ico {
		width: 30rpx;
		height: 34rpx;
		margin-right: 10rpx;
	}

	&__text {
		flex: 1;
		font-size: 22rpx;
		line-height: 1.5;
		color: #A69070;
	}
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 14rpx 26rpx calc(20rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;

	&__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 88rpx;
		background: $gold-gradient;
		border-radius: 14rpx;
		font-size: 32rpx;
		font-weight: 600;
		color: #352811;

		&.is-disabled {
			background: #E9E5DC;
			color: #B7B3AC;
		}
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
