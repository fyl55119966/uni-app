<template>
	<view class="page">
		<view class="card">
			<view class="check">
				<view class="check__tick"></view>
			</view>
			<view class="title">订购订单创建成功</view>
			<view class="desc">业务单号：{{ orderNo || '—' }}。最终状态以后端记录为准。</view>
			<view class="actions">
				<view class="btn btn--ghost" @click="goMine">返回我的</view>
				<view class="btn btn--primary" @click="goOrder">查看订单</view>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	data() {
		return {
			orderNo: ''
		}
	},
	onLoad(query) {
		this.orderNo = decodeURIComponent((query && query.orderNo) || '')
	},
	methods: {
		goMine() {
			uni.reLaunch({ url: '/pages/mine/index' })
		},
		goOrder() {
			if (!this.orderNo) {
				uni.reLaunch({ url: '/pages/trade/orders/index' })
				return
			}
			// 以详情页为根页，详情页返回固定回订购列表（reLaunch），不回到本成功页
			uni.reLaunch({
				url: '/pages/trade/order_detail/index?orderNo=' + encodeURIComponent(this.orderNo)
			})
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	background: #FAF7F0;
	padding-top: var(--status-bar-height, 0);
	padding-left: 24rpx;
	padding-right: 24rpx;
	box-sizing: border-box;
	display: flex;
	flex-direction: column;
	justify-content: center;
}

.card {
	background: #FFFFFF;
	border-radius: 28rpx;
	padding: 80rpx 40rpx 56rpx;
	text-align: center;
	box-shadow: 0 8rpx 30rpx rgba(217, 169, 74, 0.08);
	color: #262626;
}

.check {
	width: 148rpx;
	height: 148rpx;
	margin: 0 auto 44rpx;
	border: 10rpx solid #E9CD8F;
	border-radius: 30rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	box-sizing: border-box;
}

.check__tick {
	width: 56rpx;
	height: 92rpx;
	border-right: 14rpx solid #E9CD8F;
	border-bottom: 14rpx solid #E9CD8F;
	transform: rotate(45deg) translate(-10rpx, -8rpx);
	border-radius: 6rpx;
}

.title {
	font-size: 36rpx;
	font-weight: 700;
	line-height: 1.5;
}

.desc {
	margin-top: 28rpx;
	font-size: 26rpx;
	color: #8C8C8C;
	line-height: 1.7;
	word-break: break-all;
}

.actions {
	margin-top: 56rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 24rpx;
}

.btn {
	flex: 1;
	max-width: 260rpx;
	height: 80rpx;
	border-radius: 16rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 30rpx;
	font-weight: 600;
	box-sizing: border-box;
}

.btn--ghost {
	background: #FFFFFF;
	border: 2rpx solid #D9B25C;
	color: #C9983A;
}

.btn--primary {
	background: linear-gradient(135deg, #E8B94F 0%, #D8A840 100%);
	color: #2B1D07;
}
</style>
