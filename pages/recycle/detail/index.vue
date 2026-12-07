<template>
	<view class="page">
		<nav-bar title="回收详情" bg="#FFFAF0" back-icon="/static/icons/ic-back-dark.png" />

		<block v-if="order">
			<view class="status">
				<text class="status__title">{{ order.statusText || statusText(order.status) }}</text>
				<text class="status__desc">{{ statusDesc }}</text>
				<view v-if="deadlineText && deadlineLabel" class="status__deadline">
					<text class="status__deadline-label">{{ deadlineLabel }}</text>
					<text class="status__deadline-date">{{ deadlineText }}</text>
				</view>
			</view>

			<view class="card">
				<text class="card__title">商品信息</text>
				<view class="card__line" />
				<view class="goods">
					<image class="goods__img" :src="order.productImage" mode="aspectFill" />
					<view class="goods__body">
						<text class="goods__name">{{ order.productName || '投资金条' }}</text>
						<text class="goods__spec">{{ order.declareWeight }}g × {{ order.num }} 件</text>
					</view>
				</view>
			</view>

			<view class="card">
				<text class="card__title">费用明细</text>
				<view class="card__line" />
				<view class="row">
					<text class="row__label">约定回收价</text>
					<text class="row__value">¥{{ money(order.recyclePrice) }}/g</text>
				</view>
				<view v-if="order.currentPrice > 0" class="row">
					<text class="row__label">当前回收价</text>
					<text class="row__value">¥{{ money(order.currentPrice) }}/g</text>
				</view>
				<view class="row">
					<text class="row__label">申报克重</text>
					<text class="row__value">{{ order.declareWeight }}g</text>
				</view>
				<view class="row">
					<text class="row__label">结算总额</text>
					<text class="row__value">¥{{ money(order.settleTotal) }}</text>
				</view>
				<view class="row">
					<text class="row__label">保证金（{{ order.depositRatio }}%）</text>
					<text class="row__value">¥{{ money(order.depositAmount) }}</text>
				</view>
				<view class="row">
					<text class="row__label">服务费率</text>
					<text class="row__value">{{ order.serviceFeeRate }}%</text>
				</view>
				<view v-if="order.serviceFee > 0" class="row">
					<text class="row__label">服务费</text>
					<text class="row__value">¥{{ money(order.serviceFee) }}</text>
				</view>
				<view v-if="order.inspectWeight > 0" class="row">
					<text class="row__label">验收克重</text>
					<text class="row__value">{{ order.inspectWeight }}g</text>
				</view>
				<view v-if="order.actualTotal > 0" class="row">
					<text class="row__label">实际回收金额</text>
					<text class="row__value">¥{{ money(order.actualTotal) }}</text>
				</view>
				<view v-if="order.settleAmount > 0" class="row">
					<text class="row__label">结算金额</text>
					<text class="row__value">¥{{ money(order.settleAmount) }}</text>
				</view>
				<view v-if="order.pnlAmount" class="row">
					<text class="row__label">整单盈亏</text>
					<text class="row__value" :class="order.pnlAmount >= 0 ? 'is-up' : 'is-down'">
						{{ order.pnlAmount >= 0 ? '+' : '' }}¥{{ money(order.pnlAmount) }}
					</text>
				</view>
				<view v-if="order.depositReturn > 0" class="row">
					<text class="row__label">退还保证金</text>
					<text class="row__value">¥{{ money(order.depositReturn) }}</text>
				</view>
				<view class="row row--strong">
					<text class="row__label">最终回收金额</text>
					<text class="row__value">{{ finalAmountText }}</text>
				</view>
			</view>

			<view class="card">
				<text class="card__title">回收信息</text>
				<view class="card__line" />
				<view class="row">
					<text class="row__label">订单号</text>
					<text class="row__value">{{ order.orderId }}</text>
				</view>
				<view class="row">
					<text class="row__label">创建时间</text>
					<text class="row__value">{{ order.addTimeText || formatTime(order.addTime) }}</text>
				</view>
				<view v-if="order.coolingUntil" class="row">
					<text class="row__label">可退订时间</text>
					<text class="row__value">{{ formatTime(order.coolingUntil) }}</text>
				</view>
				<view v-if="order.deliverDeadline" class="row">
					<text class="row__label">交货截止时间</text>
					<text class="row__value">{{ formatTime(order.deliverDeadline) }}</text>
				</view>
				<view v-if="order.payTime" class="row">
					<text class="row__label">缴纳保证金</text>
					<text class="row__value">{{ formatTime(order.payTime) }}</text>
				</view>
				<view v-if="order.deliverTime" class="row">
					<text class="row__label">寄出时间</text>
					<text class="row__value">{{ formatTime(order.deliverTime) }}</text>
				</view>
				<view v-if="order.inspectTime" class="row">
					<text class="row__label">验收时间</text>
					<text class="row__value">{{ formatTime(order.inspectTime) }}</text>
				</view>
				<view v-if="order.finishTime" class="row">
					<text class="row__label">完成时间</text>
					<text class="row__value">{{ formatTime(order.finishTime) }}</text>
				</view>
				<view v-if="order.cancelTime" class="row">
					<text class="row__label">退订时间</text>
					<text class="row__value">{{ formatTime(order.cancelTime) }}</text>
				</view>
				<view v-if="order.logisticsNo || order.logisticsCompany" class="row">
					<text class="row__label">物流信息</text>
					<text class="row__value">{{ (order.logisticsCompany ? order.logisticsCompany + ' ' : '') + order.logisticsNo }}</text>
				</view>
				<view v-if="order.receiverAddress" class="row row--stack">
					<text class="row__label">寄送信息</text>
					<text class="row__name">{{ order.receiverName }} {{ order.receiverPhone }}</text>
					<text class="row__sub">{{ order.receiverAddress }}</text>
				</view>
			</view>

			<recycle-refund-sheet :show="refundShow" :order-no="orderNo" @close="refundShow = false" @success="onRefunded" />

			<recycle-deliver-sheet :show="deliverShow" :order-no="orderNo" @close="deliverShow = false" @success="onDelivered" />

			<view class="bar">
				<view class="bar__btn is-ghost" @click="openContract">查看合同</view>
				<view v-if="order.status === 10" class="bar__btn is-primary" @click="openDeliver">填写物流</view>
				<view v-if="order.canCancel === 1" class="bar__btn is-ghost" @click="cancelOrder">申请退订</view>
			</view>
		</block>

		<view v-else-if="!loading" class="empty">
			<text class="empty__text">{{ errorText || '回收单不存在或已删除' }}</text>
		</view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import recycleRefundSheet from '@/components/recycle-refund-sheet/index.vue'
import recycleDeliverSheet from '@/components/recycle-deliver-sheet/index.vue'
import { getRecycleDetail } from '@/api/recycle.js'

export default {
	components: { navBar, recycleRefundSheet, recycleDeliverSheet },
	data() {
		return {
			orderNo: '',
			order: null,
			refundShow: false,
			deliverShow: false,
			loading: false,
			errorText: ''
		}
	},
	computed: {
		statusDesc() {
			const st = this.order ? this.order.status : 0
			if (st === 10) return this.order && this.order.payTime ? '保证金已缴纳，请尽快寄出金条' : '请先缴纳保证金，超时订单将关闭'
			if (st === 20) return '平台验收中，完成后按验收克重结算'
			if (st === 30) return '回收已完成，款项已结清'
			if (st === 70) return '订单已退订，退款已退回账户余额'
			if (st === 80) return '订单已关闭'
			if (st === 85) return '订单已违约，保证金按实测差额扣除'
			if (st === 99) return '订单状态异常，请联系客服'
			return ''
		},
		deadlineLabel() {
			const st = this.order ? this.order.status : 0
			if (st === 10 && !this.order.payTime) return '缴纳截止'
			if (st === 10) return '寄出截止'
			return ''
		},
		deadlineText() {
			if (!this.order) return ''
			if (this.order.status === 10 && !this.order.payTime) {
				const payDeadline = (this.order.addTime || 0) + 30 * 60
				return payDeadline ? this.formatTime(payDeadline) : ''
			}
			return this.order.deliverDeadline ? this.formatTime(this.order.deliverDeadline) : ''
		},
		finalAmountText() {
			if (!this.order) return '—'
			if (this.order.finalAmount === null || this.order.finalAmount === undefined) {
				return this.order.finalAmountText || '待验收后结算'
			}
			return '¥' + this.money(this.order.finalAmount)
		}
	},
	onLoad(query) {
		this.orderNo = (query && (query.orderNo || query.order_id)) || ''
		this.load()
	},
	onPullDownRefresh() {
		this.load().finally(() => uni.stopPullDownRefresh())
	},
	methods: {
		async load() {
			if (!this.orderNo) {
				this.errorText = '缺少回收订单号'
				return
			}
			this.loading = true
			try {
				this.order = await getRecycleDetail(this.orderNo)
				if (!this.order) this.errorText = '回收单不存在或已删除'
			} catch (error) {
				this.order = null
				this.errorText = (error && error.message) || '回收单加载失败'
			} finally {
				this.loading = false
			}
		},
		statusText(status) {
			return { 10: '待交货', 20: '待验收', 30: '交货完成', 70: '已退订', 80: '已关闭', 85: '已违约', 99: '异常' }[status] || '处理中'
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		formatTime(ts) {
			const n = Number(ts)
			if (!n) return ''
			const d = new Date(n * 1000)
			const pad = (v) => (v < 10 ? '0' + v : '' + v)
			return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
		},
		openDeliver() {
			if (!this.order || !this.order.payTime) {
				uni.showToast({ title: '请先缴纳保证金', icon: 'none' })
				return
			}
			this.deliverShow = true
		},
		onDelivered() {
			this.deliverShow = false
			uni.showToast({ title: '物流已提交', icon: 'none' })
			this.load()
		},
		openContract() {
			uni.navigateTo({ url: '/pages/recycle/contract/index?orderNo=' + this.orderNo })
		},
		cancelOrder() {
			if (!this.orderNo) return
			this.refundShow = true
		},

		onRefunded() {
			this.refundShow = false
			uni.showToast({ title: '退订成功', icon: 'none' })
			this.load()
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(140rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.status {
	padding: 30rpx 30rpx 34rpx;
	background: #D8A840;

	&__title {
		display: block;
		font-size: 44rpx;
		font-weight: 700;
		color: #FFFFFF;
	}

	&__desc {
		display: block;
		margin-top: 12rpx;
		font-size: 26rpx;
		color: #FCF4BE;
	}

	&__deadline {
		display: flex;
		align-items: baseline;
		margin-top: 8rpx;
	}

	&__deadline-label {
		font-size: 26rpx;
		color: #FCF4BE;
	}

	&__deadline-date {
		margin-left: 8rpx;
		font-size: 30rpx;
		font-weight: 500;
		letter-spacing: 1rpx;
		color: #FFFFFF;
	}
}

.card {
	margin: 24rpx;
	padding: 24rpx 28rpx 12rpx;
	background: #FFFFFF;
	border: 1rpx solid #F0ECE1;
	border-radius: 20rpx;
	box-shadow: 0 10rpx 26rpx rgba(150, 128, 88, 0.07);

	&__title {
		display: block;
		font-size: 32rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__line {
		height: 1rpx;
		margin: 18rpx 0 6rpx;
		background: #F5F1E9;
	}
}

.goods {
	display: flex;
	align-items: center;
	padding: 20rpx 0 24rpx;

	&__img {
		width: 160rpx;
		height: 160rpx;
		flex-shrink: 0;
		border-radius: 12rpx;
		background: #F6F2EA;
	}

	&__body {
		flex: 1;
		min-width: 0;
		margin-left: 22rpx;
	}

	&__name {
		display: block;
		font-size: 32rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__spec {
		display: block;
		margin-top: 10rpx;
		font-size: 26rpx;
		color: #B0A99C;
	}
}

.row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 16rpx 0;
	border-bottom: 1rpx solid #F5F1E9;

	&:last-child {
		border-bottom: 0;
	}

	&--stack {
		flex-direction: column;
		align-items: flex-start;
	}

	&--strong .row__label,
	&--strong .row__value {
		font-weight: 700;
	}

	&__label {
		font-size: 28rpx;
		color: #6B6257;
	}

	&__value {
		font-size: 28rpx;
		color: #2B2B2B;

		&.is-up {
			color: #D74842;
		}

		&.is-down {
			color: #00A870;
		}
	}

	&__name {
		margin-top: 8rpx;
		font-size: 28rpx;
		color: #2B2B2B;
	}

	&__sub {
		margin-top: 4rpx;
		font-size: 26rpx;
		color: #8B8378;
	}
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 20;
	display: flex;
	padding: 18rpx 24rpx calc(18rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	border-top: 1rpx solid #F0EBE2;

	&__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 92rpx;
		padding: 0 12rpx;
		border-radius: 14rpx;
		font-size: 28rpx;
		white-space: nowrap;
		font-weight: 600;

		&.is-ghost {
			flex: 1 1 0;
			min-width: 0;
			color: #4A443B;
			border: 1rpx solid #EFE8D7;
		}

		&.is-primary {
			flex: 1.2 1 0;
			margin-left: 16rpx;
			color: #2A1A08;
			background: linear-gradient(90deg, #E9BC5E 0%, #DD9F2C 100%);
		}
	}
}

.empty {
	padding-top: 160rpx;
	text-align: center;

	&__text {
		font-size: 28rpx;
		color: #8B8378;
	}
}
</style>
