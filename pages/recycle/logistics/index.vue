<template>
	
	<view class="page-root">
		<nav-bar title="填写物流" bg="#FFFAF0" back-icon="/static/icons/ic-back-dark.png" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view class="card">
			<text class="card__title">寄送信息</text>
			<view class="row">
				<text class="row__label">收件人</text>
				<text class="row__value">{{ receiverName }}</text>
			</view>
			<view class="row">
				<text class="row__label">联系电话</text>
				<text class="row__value">{{ receiverPhone }}</text>
			</view>
			<view class="row">
				<text class="row__label">收件地址</text>
				<text class="row__value">{{ receiverAddress }}</text>
			</view>
			<text class="card__note">请核对订单返回的平台收件信息后再寄出黄金。</text>
		</view>

		<view class="card">
			<text class="card__title">物流凭证</text>
			<input
				v-model="company"
				class="input"
				placeholder="请输入快递公司"
				placeholder-class="input__ph"
				maxlength="20"
			/>
			<input
				v-model="no"
				class="input input--last"
				placeholder="请输入物流单号"
				placeholder-class="input__ph"
				maxlength="40"
			/>
		</view>

		
		
	</view>
		</scroll-view>
		<view class="bar">
			<view class="bar__btn" :class="{ 'is-busy': submitting }" @click="submit">
				{{ submitting ? '提交中…' : '确认提交' }}
			</view>
		</view>
		<app-toast />
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getRecycleDetail, deliverRecycleOrder } from '@/api/recycle.js'

import AppToast from '@/components/app-toast/index.vue'
import { showSuccess } from '@/utils/success-toast.js'

export default {
	components: {
		AppToast, navBar },
	data() {
		return {
			orderNo: '',
			order: null,
			company: '',
			no: '',
			submitting: false
		}
	},
	computed: {
		receiverName() {
			return (this.order && this.order.receiverName) || '上金所有金店收货中心'
		},
		receiverPhone() {
			return (this.order && this.order.receiverPhone) || '4000061661'
		},
		receiverAddress() {
			return (this.order && this.order.receiverAddress) || '上海市黄浦区河南中路99号'
		}
	},
	onLoad(query) {
		this.orderNo = (query && (query.orderNo || query.order_id)) || ''
		this.load()
	},
	methods: {
		async load() {
			if (!this.orderNo) return
			try {
				this.order = await getRecycleDetail(this.orderNo)
			} catch (error) {
				this.order = null
			}
		},
		submit() {
			if (this.submitting) return
			const company = String(this.company || '').trim()
			const no = String(this.no || '').trim()
			if (!company) {
				uni.showToast({ title: '请填写快递公司', icon: 'none' })
				return
			}
			if (!no) {
				uni.showToast({ title: '请填写物流单号', icon: 'none' })
				return
			}
			if (!this.orderNo) {
				uni.showToast({ title: '缺少回收订单号', icon: 'none' })
				return
			}
			this.submitting = true
			deliverRecycleOrder({ orderId: this.orderNo, company, no })
				.then(() => {
					this.submitting = false
					showSuccess('提交成功')
					setTimeout(() => {
						const pages = getCurrentPages()
						if (pages.length > 1) uni.navigateBack()
						else uni.redirectTo({ url: '/pages/recycle/list/index' })
					}, 800)
				})
				.catch((error) => {
					this.submitting = false
					uni.showToast({ title: (error && error.message) || '提交失败，请重试', icon: 'none' })
				})
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(160rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.card {
	margin: 24rpx;
	padding: 28rpx;
	background: #FFFFFF;
	border-radius: 24rpx;

	&__title {
		display: block;
		font-size: 32rpx;
		font-weight: 700;
		color: #2B2723;
	}

	&__note {
		display: block;
		margin-top: 16rpx;
		font-size: 22rpx;
		line-height: 34rpx;
		color: #B0A99C;
	}
}

.row {
	display: flex;
	align-items: flex-start;
	justify-content: space-between;
	padding: 22rpx 0;
	border-bottom: 1rpx solid #F5F1E9;

	&:last-of-type {
		border-bottom: 0;
	}

	&__label {
		flex-shrink: 0;
		font-size: 28rpx;
		color: #6B6257;
	}

	&__value {
		margin-left: 24rpx;
		font-size: 28rpx;
		line-height: 40rpx;
		color: #2B2723;
		text-align: right;
	}
}

.input {
	height: 96rpx;
	font-size: 28rpx;
	color: #2B2723;
	border-bottom: 1rpx solid #F5F1E9;

	&--last {
		border-bottom: 0;
	}

	&__ph {
		color: #C4BCAD;
	}
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 20;
	padding: 18rpx 24rpx calc(18rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	border-top: 1rpx solid #F0EBE2;

	&__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 92rpx;
		font-size: 30rpx;
		font-weight: 600;
		color: #FFFFFF;
		border-radius: 14rpx;
		background: linear-gradient(90deg, #E9BC5E 0%, #DD9F2C 100%);

		&.is-busy {
			opacity: 0.7;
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
