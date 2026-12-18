<template>
	
	<view class="page-root">
		<nav-bar title="回收详情" bg="#FFFAF0" back-icon="/static/icons/ic-back-dark.png" :back-to="backTo" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<block v-if="order">
			<view class="status">
				<text class="status__title">{{ order.statusText || statusText(order.status) }}</text>
				<text class="status__desc">{{ statusDesc }}</text>
				<view v-if="deadlineText" class="status__deadline">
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
						<text class="goods__name">商品回收</text>
						<text class="goods__spec">{{ weightText(order.declareWeight) }}g × {{ order.num }}</text>
					</view>
				</view>
			</view>

			<view class="card">
				<text class="card__title">费用明细</text>
				<view class="card__line" />
				<view class="row">
					<text class="row__label">申报克重</text>
					<text class="row__value">{{ weightText(order.declareWeight) }}g</text>
				</view>
				<view class="row">
					<text class="row__label">验收克重</text>
					<text class="row__value">{{ order.inspectWeight > 0 ? weightText(order.inspectWeight) + 'g' : '待验收' }}</text>
				</view>
				<view class="row">
					<text class="row__label">回收金价</text>
					<text class="row__value">¥{{ money(order.recyclePrice) }}/g</text>
				</view>
				<view v-if="showLive" class="row">
					<text class="row__label">当前回收价</text>
					<text class="row__value">¥{{ money(order.currentPrice) }}/g</text>
				</view>
				<view v-if="showLive" class="row">
					<text class="row__label">整单盈亏</text>
					<text class="row__value" :class="order.pnlAmount >= 0 ? 'is-up' : 'is-down'">
						{{ order.pnlAmount >= 0 ? '+' : '' }}¥{{ money(order.pnlAmount) }}
					</text>
				</view>
				<view v-if="order.status === 30">
					<view class="row">
						<text class="row__label">实际回收金额</text>
						<text class="row__value">¥{{ money(order.actualTotal) }}</text>
					</view>
				</view>
				<view class="row row--strong">
					<text class="row__label">预计回收金额</text>
					<text class="row__value is-gold">¥{{ money(order.settleTotal) }}</text>
				</view>
				<view v-if="order.status !== 80" class="row">
					<text class="row__label">服务费</text>
					<text class="row__value">¥{{ money(serviceFee) }}</text>
				</view>
				<view v-if="order.status === 30" class="row">
					<text class="row__label">结算金额</text>
					<text class="row__value">¥{{ money(order.settleAmount) }}</text>
				</view>
				<view v-if="depositLabel" class="row">
					<text class="row__label">{{ depositLabel }}</text>
					<text class="row__value is-green">¥{{ money(depositValue) }}</text>
				</view>
				<view class="row row--strong">
					<text class="row__label is-orange">{{ finalLabel }}</text>
					<text class="row__value is-orange">{{ finalAmountText }}</text>
				</view>
			</view>

			<view class="card">
				<text class="card__title">订单信息</text>
				<view class="card__line" />
				<view class="row">
					<text class="row__label">订单号</text>
					<text class="row__value">{{ order.orderId }}</text>
				</view>
				<view class="row">
					<text class="row__label">创建时间</text>
					<text class="row__value">{{ order.addTimeText || formatTime(order.addTime) }}</text>
				</view>
				<view v-if="order.status === 10 && order.payTime" class="row">
					<text class="row__label">可退订时间</text>
					<text class="row__value">{{ order.coolingUntil ? formatTime(order.coolingUntil) : '—' }}</text>
				</view>
				<block v-if="order.status !== 80">
					<view class="row">
						<text class="row__label">平台收货人</text>
						<text class="row__value">{{ receiverText }}</text>
					</view>
					<view class="row">
						<text class="row__label">平台收货地址</text>
						<text class="row__value">{{ order.receiverAddress || '—' }}</text>
					</view>
					<view class="row">
						<text class="row__label">物流公司</text>
						<text class="row__value">{{ order.logisticsCompany || '未填写' }}</text>
					</view>
					<view class="row">
						<text class="row__label">物流单号</text>
						<text class="row__value">{{ order.logisticsNo || '未填写' }}</text>
					</view>
				</block>
			</view>

			<recycle-refund-sheet
				:show="refundShow"
				:order-no="orderNo"
				:image="productImage"
				:num="order.num"
				@close="refundShow = false"
				@success="onRefunded"
			/>

			
		</block>

		<view v-else-if="!loading" class="empty">
			<text class="empty__text">{{ errorText || '回收单不存在或已删除' }}</text>
		</view>
		
	</view>
		</scroll-view>
		<view v-if="order" class="bar">
				<template v-if="order.status === 10 && !order.payTime">
					<view class="bar__btn is-primary is-full" @click="payDeposit">缴纳保证金</view>
				</template>
				<template v-else-if="order.status === 10">
					<view v-if="order.canCancel === 1" class="bar__btn is-ghost" @click="cancelOrder">申请退订</view>
					<view v-else class="bar__btn is-disabled">{{ refundHint }}</view>
					<view class="bar__btn is-primary" @click="openDeliver">填写物流</view>
				</template>
				<template v-else>
					<view class="bar__btn is-primary is-full" @click="backList">返回订单列表</view>
				</template>
			</view>
		<app-toast />
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import recycleRefundSheet from '@/components/recycle-refund-sheet/index.vue'
import { getRecycleDetail } from '@/api/recycle.js'
import { getMine } from '@/api/mine.js'

import AppToast from '@/components/app-toast/index.vue'
import { showSuccess } from '@/utils/success-toast.js'

export default {
	components: {
		AppToast, navBar, recycleRefundSheet },
	data() {
		return {
			orderNo: '',
			fromList: false,
			order: null,
			refundShow: false,
			loading: false,
			errorText: '',
			tickTimer: null,
			nowTick: Date.now()
		}
	},
	computed: {
		// 从列表进来时用 navigateBack 返回，保留列表的 tab 与滚动位置；
		// 从支付流程（redirectTo）进来时列表不在页面栈里，仍回到列表页
		backTo() {
			return this.fromList ? '' : '/pages/recycle/list/index'
		},
		statusDesc() {
			const st = this.order ? this.order.status : 0
			if (st === 10) return this.order && this.order.payTime ? '请按要求寄出商品并填写物流信息' : '请先缴纳保证金，超时订单将关闭'
			if (st === 20) return '平台已收货，验收后按实际克重结算'
			if (st === 30) return '回收已完成，款项已结清'
			if (st === 70) return '回收订单已关闭，退款结果以账户账单为准'
			if (st === 80) return '订单已关闭'
			if (st === 85) return '订单已违约，保证金不予退还'
			if (st === 99) return '订单状态异常，请联系客服'
			return ''
		},
		deadlineLabel() {
			const st = this.order ? this.order.status : 0
			if (st === 10 && !this.order.payTime) return '缴纳截止'
			if (st === 10) return '交货截止'
			return ''
		},
		deadlineText() {
			if (!this.order) return ''
			if (this.order.status === 10 && !this.order.payTime) {
				const payDeadline = (this.order.addTime || 0) + 30 * 60
				return payDeadline ? this.formatTime(payDeadline) : ''
			}
			if (this.order.status === 10 && this.order.deliverDeadline) return this.formatTime(this.order.deliverDeadline)
			return ''
		},
		showLive() {
			const st = this.order ? this.order.status : 0
			return (st === 10 || st === 20) && this.order.currentPrice > 0
		},
		serviceFee() {
			if (!this.order) return 0
			if (this.order.serviceFee > 0) return this.order.serviceFee
			return (Number(this.order.settleTotal || 0) * Number(this.order.serviceFeeRate || 0)) / 100
		},
		depositLabel() {
			const st = this.order ? this.order.status : 0
			if (st === 80) return ''
			if (st === 10 || st === 20) return '定金'
			if (st === 30) return '退还保证金'
			if (st === 85) return '已扣保证金'
			if (st === 99) return '退款金额'
			return '原付定金'
		},
		depositValue() {
			if (!this.order) return 0
			if (this.order.status === 30) return this.order.depositReturn
			if (this.order.status === 99) return this.order.refundAmount
			return this.order.depositAmount
		},
		finalLabel() {
			const st = this.order ? this.order.status : 0
			if (st === 70 || st === 80) return '订单已关闭'
			if (st === 85) return '最终到账'
			if (st === 99) return '退款状态'
			return '最终回收金额'
		},
		finalAmountText() {
			if (!this.order) return '—'
			const st = this.order.status
			if (st === 10 || st === 20) return this.order.finalAmountText || '待验收后结算'
			if (st === 30) return this.order.finalAmount === null || this.order.finalAmount === undefined ? (this.order.finalAmountText || '待结算') : '¥' + this.money(this.order.finalAmount)
			if (st === 99) return this.order.finalAmountText || '退款异常'
			if (st === 85) return '¥0.00'
			return '¥0.00'
		},
		receiverText() {
			if (!this.order) return ''
			return [this.order.receiverName, this.order.receiverPhone].filter(Boolean).join(' ') || '—'
		},
		productImage() {
			return (this.order && this.order.productImage) || ''
		},
		refundHint() {
			const ts = this.order ? this.order.coolingUntil : 0
			const sec = Math.max(0, ts - Math.floor(this.nowTick / 1000))
			if (sec > 0) return this.durationText(sec) + '后可退订'
			return '暂不可退订'
		}
	},
	onLoad(query) {
		this.orderNo = (query && (query.orderNo || query.order_id)) || ''
		this.fromList = !!(query && query.from === 'list')
		this.load()
	},
	onShow() {
		this.startTick()
		// 从填写物流/支付等页面返回时重新拉详情，避免状态还是旧的（还能再点“填写物流”）
		if (this.orderNo) this.load()
	},
	onHide() {
		this.stopTick()
	},
	onUnload() {
		this.stopTick()
	},
	onPullDownRefresh() {
		this.load().finally(() => uni.stopPullDownRefresh())
	},
	methods: {
		startTick() {
			this.stopTick()
			this.nowTick = Date.now()
			this.tickTimer = setInterval(() => {
				this.nowTick = Date.now()
			}, 1000)
		},
		stopTick() {
			if (this.tickTimer) {
				clearInterval(this.tickTimer)
				this.tickTimer = null
			}
		},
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
		weightText(value) {
			return Number(value || 0).toFixed(4)
		},
		durationText(sec) {
			if (sec <= 0) return '00分00秒'
			const days = Math.floor(sec / 86400)
			const hours = Math.floor((sec % 86400) / 3600)
			const mins = Math.floor((sec % 3600) / 60)
			const secs = sec % 60
			const pad = (n) => (n < 10 ? '0' + n : '' + n)
			if (days > 0) return `${days}天${pad(hours)}时${pad(mins)}分${pad(secs)}秒`
			if (hours > 0) return `${hours}时${pad(mins)}分${pad(secs)}秒`
			return `${mins}分${pad(secs)}秒`
		},
		formatTime(ts) {
			const n = Number(ts)
			if (!n) return ''
			const d = new Date(n * 1000)
			const pad = (v) => (v < 10 ? '0' + v : '' + v)
			return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
		},
		payDeposit() {
			const url = `/pages/trade/pay-password/index?orderId=${encodeURIComponent(this.orderNo)}&amount=${this.money(this.order.depositAmount)}`
			getMine()
				.then((mine) => {
					const balance = mine && mine.nowMoney ? Number(mine.nowMoney).toFixed(2) : ''
					uni.navigateTo({ url: url + (balance ? `&balance=${balance}` : '') })
				})
				.catch(() => {
					uni.navigateTo({ url })
				})
		},
		openDeliver() {
			if (!this.order || !this.order.payTime) {
				uni.showToast({ title: '请先缴纳保证金', icon: 'none' })
				return
			}
			uni.navigateTo({ url: `/pages/recycle/logistics/index?orderNo=${encodeURIComponent(this.orderNo)}` })
		},
		cancelOrder() {
			if (!this.orderNo) return
			this.refundShow = true
		},
		onRefunded() {
			this.refundShow = false
			showSuccess('订单已退订')
			this.load()
		},
		backList() {
			if (this.fromList) {
				uni.navigateBack({
					delta: 1,
					fail: () => uni.reLaunch({ url: '/pages/recycle/list/index' })
				})
				return
			}
			uni.reLaunch({ url: '/pages/recycle/list/index' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(150rpx + env(safe-area-inset-bottom));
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
	border-radius: 24rpx;

	&__title {
		display: block;
		font-size: 32rpx;
		font-weight: 700;
		color: #2B2723;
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
		width: 140rpx;
		height: 140rpx;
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
		color: #2B2723;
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
	padding: 18rpx 0;
	border-bottom: 1rpx solid #F5F1E9;

	&:last-child {
		border-bottom: 0;
	}

	&--strong .row__label,
	&--strong .row__value {
		font-weight: 700;
	}

	&__label {
		font-size: 28rpx;
		color: #6B6257;

		&.is-orange {
			color: #C77B1E;
		}
	}

	&__value {
		font-size: 28rpx;
		color: #2B2B2B;

		&.is-gold {
			color: #B8862B;
		}

		&.is-green {
			color: #2E9E6B;
		}

		&.is-orange {
			color: #C77B1E;
		}

		&.is-up {
			color: #2E9E6B;
		}

		&.is-down {
			color: #D74842;
		}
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

		&.is-full {
			flex: 1;
		}

		&.is-ghost {
			flex: 1 1 0;
			min-width: 0;
			color: #4A443B;
			border: 1rpx solid #EFE8D7;
		}

		&.is-disabled {
			flex: 1 1 0;
			min-width: 0;
			margin-right: 16rpx;
			color: #B9B3A6;
			background: #F3F0EA;
		}

		&.is-primary {
			flex: 1.2 1 0;
			margin-left: 16rpx;
			color: #FFFFFF;
			background: linear-gradient(90deg, #E9BC5E 0%, #DD9F2C 100%);

			&.is-full {
				margin-left: 0;
			}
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
