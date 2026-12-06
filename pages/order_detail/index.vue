<template>
	<view class="page">
		<nav-bar title="订购详情" bg="#FFFAF0" />

		<view v-if="!order" class="missing">
			<text class="missing__title">订单不存在或已删除</text>
			<text class="missing__desc">请从「我的订购」重新进入</text>
			<view class="missing__btn" @click="goOrders">返回我的订购</view>
		</view>

		<block v-if="order">
			<view class="status">
				<text class="status__title">{{ statusText }}</text>
				<text class="status__desc">{{ statusDesc }}</text>
				<view v-if="tailDeadlineText" class="status__deadline">
					<text class="status__deadline-label">尾款截止</text>
					<text class="status__deadline-date">{{ tailDeadlineText }}</text>
				</view>
			</view>

			<view class="card">
				<text class="card__title">商品信息</text>
				<view class="card__line" />
				<view class="goods">
					<image class="goods__img" :src="order.image" mode="aspectFill" />
					<view class="goods__body">
						<text class="goods__title">{{ order.title }}</text>
						<text class="goods__gram">{{ gramText }}</text>
					</view>
				</view>
			</view>

			<view class="card">
				<text class="card__title">费用明细</text>
				<view class="card__line" />
				<view class="row">
					<text class="row__label">订购金价</text>
					<text class="row__value">{{ priceText }}</text>
				</view>
				<view class="row">
					<text class="row__label">黄金金额</text>
					<text class="row__value">¥{{ money(order.goods) }}</text>
				</view>
				<view class="row">
					<text class="row__label">工费</text>
					<text class="row__value">¥{{ money(order.laborFee) }}</text>
				</view>
				<view class="row row--total">
					<text class="row__label">订单总额</text>
					<text class="row__value">¥{{ money(order.total) }}</text>
				</view>
				<view v-if="order.depositPaid" class="row row--deposit">
					<text class="row__label">已付定金</text>
					<text class="row__value">¥{{ money(order.deposit) }}</text>
				</view>
				<view v-if="order.depositPaid && !order.balancePaid" class="row row--tail">
					<text class="row__label">待付尾款</text>
					<text class="row__value">¥{{ money(tailDisplay) }}</text>
				</view>
			</view>

			<view class="card">
				<text class="card__title">订单信息</text>
				<view class="card__line" />
				<view class="row">
					<text class="row__label">订单号</text>
					<text class="row__value">{{ order.orderNo }}</text>
				</view>
				<view class="row">
					<text class="row__label">下单时间</text>
					<text class="row__value">{{ order.createdAtText }}</text>
				</view>
				<view v-if="coolingText" class="row">
					<text class="row__label">可退订时间</text>
					<text class="row__value">{{ coolingText }}</text>
				</view>
				<view v-if="tailDeadlineText" class="row">
					<text class="row__label">尾款截止时间</text>
					<text class="row__value">{{ tailDeadlineText }}</text>
				</view>
			</view>

			<view v-if="showBar" class="bar">
				<view
					v-if="canRefund || canceling"
					class="bar__btn bar__btn--ghost"
					:class="canceling ? 'is-disabled' : ''"
					@click="refund"
				>{{ canceling ? '退订处理中' : '退订' }}</view>
				<view v-if="needAddress" class="bar__btn bar__btn--primary" @click="pickAddress">选择收货地址</view>
				<view v-if="payText" class="bar__btn bar__btn--primary" @click="action">{{ payText }}</view>
			</view>

			<refund-sheet :show="showRefund" :order-no="orderNo" @close="showRefund = false" @success="onRefunded" />
		</block>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getOrder } from '@/api/order.js'
import refundSheet from '@/components/refund-sheet/index.vue'
import { getGoldOrderDetail } from '@/api/gold-order.js'

const STATUS_MAP = {
	pending_deposit: '待付定金',
	pending_balance: '待付尾款',
	pending_pickup: '待提货',
	performing: '履约中',
	receiving: '待收货',
	paid: '已完成',
	closed: '已关闭',
	breach: '已违约'
}

// 3.8 gold_status → 本地状态
const STATUS_BY_CODE = {
	10: 'pending_deposit',
	20: 'pending_balance',
	21: 'pending_balance',
	30: 'performing',
	40: 'receiving',
	50: 'paid',
	60: 'performing',
	85: 'breach'
}

export default {
	components: { navBar, refundSheet },
	data() {
		return {
			orderNo: '',
			order: null,
			loading: false,
			showRefund: false
		}
	},
	computed: {
		statusText() {
			if (!this.order) return ''
			return this.order.statusText || STATUS_MAP[this.order.status] || '处理中'
		},
		statusDesc() {
			if (!this.order) return ''
			if (this.order.balancePaid) return '交易已完成，感谢您的订购'
			if (!this.order.depositPaid) return '请尽快支付定金，超时订单将关闭'
			return '请在截止时间前支付尾款'
		},
		gramText() {
			const g = Number(this.order.gram || 0)
			return g ? g.toFixed(4) + 'g' : '—'
		},
		priceText() {
			const p = Number(this.order.price || 0)
			return p ? '¥' + p.toFixed(2) + '/g' : '—'
		},
		tailDeadlineText() {
			return this.fmt(this.order && this.order.tailDeadline)
		},
		coolingText() {
			return this.fmt(this.order && this.order.coolingUntil)
		},
		canRefund() {
			if (!this.order) return false
			if (this.order.balancePaid || this.order.status === 'closed' || this.order.status === 'breach') return false
			if (this.order.canceling) return false
			if (this.order.canCancel) return true
			return Number(this.order.coolingUntil || 0) > 0
		},
		canceling() {
			return !!(this.order && this.order.canceling)
		},
		tailDisplay() {
			if (!this.order) return 0
			return Number(this.order.estimatedTail || 0) || Number(this.order.tail || 0)
		},
		payText() {
			if (!this.order) return ''
			if (!this.order.depositPaid) return '支付定金¥' + this.money(this.order.deposit)
			if (!this.order.balancePaid) return '支付尾款¥' + this.money(this.tailDisplay)
			return ''
		},
		needAddress() {
			// 30 全款待发货：支付尾款后必须选择收货地址（3.7）
			return !!(this.order && this.order.status === 'performing')
		},
		showBar() {
			return this.canRefund || !!this.payText || this.needAddress
		}
	},
	onLoad(query) {
		this.orderNo = query.orderNo || ''
		this.load()
	},
	onShow() {
		if (this.orderNo) this.load()
	},
	methods: {
		pickAddress() {
			uni.navigateTo({
				url: `/pages/address/list/index?select=1&pick=gold&orderNo=${this.orderNo}`
			})
		},
		async load() {
			if (this.loading || !this.orderNo) return
			this.loading = true
			try {
				const remote = await this.loadGoldOrder()
				this.order = remote || (await this.loadLocalOrder())
			} finally {
				this.loading = false
			}
		},
		async loadGoldOrder() {
			try {
				const d = await getGoldOrderDetail(this.orderNo)
				if (!d || !d.orderNo) return null
				const code = Number(d.status || 0)
				return {
					orderNo: d.orderNo,
					image: d.image,
					title: d.title || '投资金条',
					gram: Number(d.gram || 0) || Number(d.weight || 0) || Number(d.unitWeight || 0),
					price: d.price,
					goods: d.goods,
					laborFee: d.laborFee,
					total: d.total,
					deposit: d.deposit,
					tail: d.tail,
					estimatedTail: d.estimatedTail,
					depositPaid: d.depositPaid,
					balancePaid: d.balancePaid,
					statusCode: code,
					statusText: d.statusText,
					status: STATUS_BY_CODE[code] || (d.balancePaid ? 'paid' : d.depositPaid ? 'pending_balance' : 'pending_deposit'),
					canCancel: d.canCancel,
					canceling: d.canceling,
					refundAmount: d.refundAmount,
					coolingUntil: d.coolingUntil,
					tailDeadline: d.tailDeadline,
					createdAtText: d.addTimeText || this.fmt((d.addTime || 0) * 1000)
				}
			} catch (e) {
				return null
			}
		},
		async loadLocalOrder() {
			const o = await getOrder(this.orderNo)
			if (!o) return null
			const paid = (o.payments || []).filter((p) => p.status === 'success').reduce((s, p) => s + Number(p.amount), 0)
			return {
				orderNo: o.orderNo,
				image: o.image,
				title: o.title,
				gram: o.gram,
				price: 0,
				goods: o.total,
				laborFee: 0,
				total: o.total,
				deposit: o.deposit,
				tail: o.balance,
				depositPaid: paid > 0,
				balancePaid: o.status === 'paid',
				status: o.status,
				statusText: '',
				coolingUntil: 0,
				tailDeadline: 0,
				createdAtText: this.fmt(o.createdAt)
			}
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		fmt(ts) {
			const n = Number(ts || 0)
			if (!n) return ''
			const d = new Date(n < 1e12 ? n * 1000 : n)
			const p = (x) => String(x).padStart(2, '0')
			return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
		},
		goOrders() {
			uni.reLaunch({ url: '/pages/orders/index' })
		},
		action() {
			const stage = this.order.depositPaid ? 'balance' : 'deposit'
			uni.navigateTo({ url: `/pages/cashier/index?orderNo=${this.orderNo}&stage=${stage}` })
		},
		refund() {
			if (this.canceling) {
				uni.showToast({ title: '退订申请处理中', icon: 'none' })
				return
			}
			this.showRefund = true
		},
		onRefunded() {
			this.showRefund = false
			uni.showToast({ title: '退订成功', icon: 'success' })
			this.load()
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(200rpx + env(safe-area-inset-bottom));
	background: $gold-cream-50;
}

.missing {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 120rpx 40rpx;

	&__title {
		font-size: 30rpx;
		color: $gold-ink-900;
	}

	&__desc {
		margin-top: 12rpx;
		font-size: 24rpx;
		color: $gold-ink-400;
	}

	&__btn {
		margin-top: 32rpx;
		padding: 18rpx 56rpx;
		font-size: 28rpx;
		color: #FFFFFF;
		background: linear-gradient(135deg, #E8B94F 0%, #D8A840 100%);
		border-radius: 48rpx;
	}
}

.status {
	display: flex;
	flex-direction: column;
	padding: 28rpx 32rpx 32rpx;
	background: #D8A840;

	&__title {
		font-size: 44rpx;
		font-weight: 700;
		color: #FFFFFF;
		letter-spacing: 2rpx;
	}

	&__desc {
		margin-top: 10rpx;
		font-size: 26rpx;
		color: #FCF4BE;
	}

	&__deadline {
		display: flex;
		align-items: baseline;
		margin-top: 16rpx;
	}

	&__deadline-label {
		font-size: 26rpx;
		color: #FCF4BE;
	}

	&__deadline-date {
		margin-left: 12rpx;
		font-size: 30rpx;
		font-weight: 500;
		color: #FFFFFF;
		letter-spacing: 1rpx;
	}
}

.card {
	margin: 24rpx 24rpx 0;
	padding: 28rpx 28rpx 12rpx;
	background: #FFFFFF;
	border-radius: 24rpx;

	&__title {
		font-size: 32rpx;
		font-weight: 700;
		color: #1F1B14;
	}

	&__line {
		height: 1rpx;
		margin: 20rpx 0 8rpx;
		background: #F5F1E9;
	}
}

.goods {
	display: flex;
	align-items: center;
	padding: 8rpx 0 16rpx;

	&__img {
		width: 180rpx;
		height: 180rpx;
		flex-shrink: 0;
		border-radius: 12rpx;
		background: #F7F3EA;
	}

	&__body {
		display: flex;
		flex-direction: column;
		margin-left: 24rpx;
	}

	&__title {
		font-size: 32rpx;
		font-weight: 700;
		color: #1F1B14;
	}

	&__gram {
		margin-top: 12rpx;
		font-size: 28rpx;
		color: #A8A196;
	}
}

.row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 16rpx 0;

	&__label {
		font-size: 28rpx;
		color: #6C655A;
	}

	&__value {
		font-size: 28rpx;
		color: #2B2723;
	}

	&--total,
	&--tail {
		.row__label,
		.row__value {
			font-weight: 700;
		}
	}

	&--total .row__value {
		color: #B89840;
	}

	&--deposit .row__value {
		color: #30A070;
	}

	&--tail .row__label,
	&--tail .row__value {
		color: #DC8418;
	}
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	display: flex;
	align-items: center;
	padding: 16rpx 24rpx calc(16rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	box-shadow: 0 -6rpx 24rpx rgba(160, 140, 100, 0.08);

	&__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 92rpx;
		font-size: 30rpx;
		border-radius: 16rpx;

		&--ghost {
			flex: 0 0 280rpx;
			color: #4A443B;
			background: #FFFFFF;
			border: 1rpx solid #E7DFCF;

			&.is-disabled {
				color: #A8A196;
				background: #F7F4EE;
			}
		}

		&--primary {
			flex: 1;
			margin-left: 20rpx;
			font-weight: 700;
			color: #FFFFFF;
			background: linear-gradient(135deg, #E8B94F 0%, #D8A840 100%);
		}
	}
}

</style>
