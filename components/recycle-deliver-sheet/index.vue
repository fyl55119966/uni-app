<template>
	<view v-if="show" class="dwrap">
	<view class="dmask" @click="close" />
	<view class="dsheet">
		<view class="dsheet__bar" />
		<text class="dsheet__title">填写物流信息</text>
		<text class="dsheet__sub">寄出后请填写物流，平台收到并验收后开始结算</text>

		<view class="dsheet__field">
			<text class="dsheet__label">物流公司</text>
			<input v-model="company" class="dsheet__input" placeholder="如：顺丰速运" placeholder-class="dsheet__ph" maxlength="20" />
		</view>
		<view class="dsheet__field">
			<text class="dsheet__label">物流单号</text>
			<input v-model="no" class="dsheet__input" placeholder="请输入物流单号" placeholder-class="dsheet__ph" maxlength="40" />
		</view>

		<view v-if="errorText" class="dsheet__error">{{ errorText }}</view>

		<view class="dsheet__actions">
			<view class="dsheet__btn" @click="close">取消</view>
			<view class="dsheet__btn is-main" :class="{ 'is-busy': submitting }" @click="submit">
				{{ submitting ? '提交中…' : '确认提交' }}
			</view>
		</view>
	</view>
	</view>
</template>

<script>
import { deliverRecycleOrder } from '@/api/recycle.js'

export default {
	props: {
		show: { type: Boolean, default: false },
		orderNo: { type: String, default: '' }
	},
	data() {
		return {
			company: '',
			no: '',
			errorText: '',
			submitting: false
		}
	},
	watch: {
		show(v) {
			if (v) {
				this.company = ''
				this.no = ''
				this.errorText = ''
				this.submitting = false
			}
		}
	},
	methods: {
		close() {
			if (this.submitting) return
			this.$emit('close')
		},
		async submit() {
			if (this.submitting) return
			const company = String(this.company || '').trim()
			const no = String(this.no || '').trim()
			if (!company) {
				this.errorText = '请填写物流公司'
				return
			}
			if (!no) {
				this.errorText = '请填写物流单号'
				return
			}
			this.errorText = ''
			this.submitting = true
			try {
				await deliverRecycleOrder({ orderId: this.orderNo, company, no })
				this.submitting = false
				this.$emit('success')
			} catch (error) {
				this.submitting = false
				this.errorText = (error && error.message) || '提交失败，请重试'
			}
		}
	}
}
</script>

<style lang="scss" scoped>
.dwrap {
	position: relative;
	z-index: 310;
}

.dmask {
	position: fixed;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	z-index: 310;
	background: rgba(0, 0, 0, 0.45);
}

.dsheet {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 311;
	display: flex;
	flex-direction: column;
	padding: 16rpx 28rpx calc(24rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	border-radius: 28rpx 28rpx 0 0;
	animation: dsheet-in 0.22s ease-out;

	&__bar {
		width: 72rpx;
		height: 8rpx;
		margin: 0 auto 14rpx;
		border-radius: 4rpx;
		background: #EDE7DA;
	}

	&__title {
		display: block;
		text-align: center;
		font-size: 34rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__sub {
		display: block;
		margin-top: 8rpx;
		text-align: center;
		font-size: 22rpx;
		color: #B0A99C;
	}

	&__field {
		display: flex;
		align-items: center;
		margin-top: 22rpx;
		padding: 0 24rpx;
		height: 92rpx;
		background: #FBF8F1;
		border: 1rpx solid #F0E9DA;
		border-radius: 16rpx;
	}

	&__label {
		width: 150rpx;
		font-size: 28rpx;
		color: #6B6357;
	}

	&__input {
		flex: 1;
		font-size: 28rpx;
		color: #2B2B2B;
		text-align: right;
	}

	&__ph {
		color: #C4BCAD;
	}

	&__error {
		margin-top: 18rpx;
		padding: 16rpx 20rpx;
		font-size: 24rpx;
		color: #C0392B;
		background: #FDEFEC;
		border-radius: 12rpx;
	}

	&__actions {
		display: flex;
		margin-top: 28rpx;
	}

	&__btn {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 88rpx;
		font-size: 30rpx;
		font-weight: 600;
		color: #4A443B;
		background: #FFFFFF;
		border: 1rpx solid #E6E0D2;
		border-radius: 16rpx;

		&.is-main {
			margin-left: 20rpx;
			flex: 1.4;
			color: #FFFFFF;
			background: linear-gradient(135deg, #E8C06A, #D8A840);
			border-color: transparent;
		}

		&.is-busy {
			opacity: 0.7;
		}
	}
}

@keyframes dsheet-in {
	from { transform: translateY(100%); }
	to { transform: translateY(0); }
}
</style>
