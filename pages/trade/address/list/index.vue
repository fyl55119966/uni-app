<template>
	
	<view class="page-root">
		<nav-bar title="收货地址" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
			hairline-color="#EFE6D3" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view v-if="list.length" class="list">
			<view v-for="item in list" :key="item.id" class="card" @click="choose(item)">
				<view class="card__top">
					<text class="card__name">{{ item.name }}</text>
					<text class="card__phone">{{ item.phone }}</text>
					<text v-if="item.isDefault" class="card__tag">默认</text>
				</view>
				<text class="card__addr">{{ item.region }} {{ item.detail }}</text>

				<view class="card__foot">
					<view class="card__default" @click.stop="makeDefault(item)">
						<view class="card__radio" :class="{ 'is-on': item.isDefault }" />
						<text class="card__default-text">设为默认</text>
					</view>
					<view class="card__ops">
						<text class="card__op" @click.stop="edit(item)">编辑</text>
						<text class="card__op" @click.stop="remove(item)">删除</text>
					</view>
				</view>
			</view>
		</view>

		<view v-else class="empty">
			<text class="empty__title">暂无收货地址</text>
			<text class="empty__desc">添加常用地址后，下单时可快速选择</text>
		</view>

		
		
	</view>
		</scroll-view>
		<view class="bar">
			<view class="bar__btn" @click="add">＋ 新增收货地址</view>
		</view>
		<app-toast />
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getAddresses, setDefaultAddress, removeAddress } from '@/api/address.js'
import { submitGoldAddress } from '@/api/gold-order.js'
import { showSuccess } from '@/utils/success-toast.js'

import AppToast from '@/components/app-toast/index.vue'

export default {
	components: {
		AppToast, navBar },
	data() {
		return { list: [], selectMode: false, pick: '', orderNo: '', submitting: false }
	},
	onLoad(options) {
		this.selectMode = String((options && options.select) || '') === '1'
		// pick=gold：支付尾款后为金币订单补充收货地址（3.7）
		this.pick = String((options && options.pick) || '')
		this.orderNo = String((options && options.orderNo) || '')
	},
	onShow() {
		this.list = getAddresses()
	},
	methods: {
		add() {
			uni.navigateTo({ url: '/pages/trade/address/edit/index' })
		},
		choose(item) {
			if (!this.selectMode) {
				this.edit(item)
				return
			}
			if (this.pick === 'gold') {
				this.confirmGoldAddress(item)
				return
			}
			const channel = this.getOpenerEventChannel ? this.getOpenerEventChannel() : null
			if (channel && channel.emit) channel.emit('picked', item)
			uni.navigateBack()
		},
		confirmGoldAddress(item) {
			if (this.submitting) return
			const address = `${item.region || ''}${item.detail || ''}`
			uni.showModal({
				title: '确认收货地址',
				content: `收货人：${item.name}\n手机号：${item.phone}\n地址：${address}`,
				confirmText: '确认选择',
				cancelText: '取消',
				success: (res) => {
					if (res.confirm) this.fillGoldAddress(item)
				}
			})
		},
		async fillGoldAddress(item) {
			if (this.submitting) return
			if (!this.orderNo) {
				return uni.showToast({ title: '缺少订单号，请返回重试', icon: 'none' })
			}
			this.submitting = true
			uni.showLoading({ title: '提交中…', mask: true })
			try {
				await submitGoldAddress({
					orderId: this.orderNo,
					realName: item.name,
					phone: item.phone,
					address: `${item.region || ''}${item.detail || ''}`
				})
			} catch (error) {
				uni.hideLoading()
				this.submitting = false
				return uni.showToast({ title: (error && error.message) || '地址提交失败', icon: 'none' })
			}
			uni.hideLoading()
			this.submitting = false
			showSuccess('收货地址已提交')
			const pages = getCurrentPages()
			if (pages.length > 1) {
				uni.navigateBack()
				return
			}
			uni.reLaunch({ url: '/pages/trade/order_detail/index?orderNo=' + encodeURIComponent(this.orderNo) })
		},
		edit(item) {
			uni.navigateTo({ url: '/pages/trade/address/edit/index?id=' + item.id })
		},
		makeDefault(item) {
			this.list = setDefaultAddress(item.id)
			uni.showToast({ title: '已设为默认', icon: 'none' })
		},
		remove(item) {
			uni.showModal({
				title: '删除地址',
				content: '删除后不可恢复，确认删除？',
				success: (res) => {
					if (!res.confirm) return
					this.list = removeAddress(item.id)
					uni.showToast({ title: '已删除', icon: 'none' })
				}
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

.list {
	padding: 24rpx 26rpx 0;
}

.card {
	margin-bottom: 20rpx;
	padding: 28rpx 28rpx 10rpx;
	background: #fff;
	border-radius: 18rpx;

	&__top {
		display: flex;
		align-items: center;
	}

	&__name {
		font-size: 30rpx;
		font-weight: 600;
		color: #2B2B2B;
	}

	&__phone {
		margin-left: 18rpx;
		font-size: 26rpx;
		color: #6F6A62;
	}

	&__tag {
		margin-left: auto;
		padding: 6rpx 18rpx;
		border: 1rpx solid #E0C489;
		border-radius: 999rpx;
		font-size: 22rpx;
		color: #B8862B;
	}

	&__addr {
		display: block;
		margin-top: 14rpx;
		font-size: 24rpx;
		line-height: 36rpx;
		color: #6F6A62;
	}

	&__foot {
		display: flex;
		align-items: center;
		height: 88rpx;
		margin-top: 18rpx;
		border-top: 1rpx solid #F3EFE9;
	}

	&__default {
		display: flex;
		align-items: center;
	}

	&__radio {
		width: 32rpx;
		height: 32rpx;
		margin-right: 12rpx;
		border: 2rpx solid #D3CEC5;
		border-radius: 50%;
		background: #fff;

		&.is-on {
			border: 9rpx solid #C8A24A;
			box-sizing: border-box;
		}
	}

	&__default-text {
		font-size: 24rpx;
		color: #6F6A62;
	}

	&__ops {
		display: flex;
		align-items: center;
		margin-left: auto;
	}

	&__op {
		margin-left: 34rpx;
		font-size: 24rpx;
		color: #6F6A62;
	}
}

.empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding-top: 180rpx;

	&__title {
		font-size: 28rpx;
		color: #6F6A62;
	}

	&__desc {
		margin-top: 12rpx;
		font-size: 24rpx;
		color: #A9A49C;
	}
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 16rpx 26rpx calc(16rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.bar__btn {
	height: 88rpx;
	line-height: 88rpx;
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
