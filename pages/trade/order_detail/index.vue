<template>
	
	<view class="page-root">
		<nav-bar title="订购详情" bg="#FFFAF0" back-icon="/static/icons/ic-back-dark.png" :back-icon-size="44" :back-to="fromOrders ? '' : '/pages/trade/orders/index?tab=all'" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view v-if="!order && !loaded" class="skeleton">
			<view class="skeleton__status">
				<view class="skeleton__bar skeleton__bar--status-title" />
				<view class="skeleton__bar skeleton__bar--status-desc" />
			</view>
			<view class="skeleton__card">
				<view class="skeleton__bar skeleton__bar--card-title" />
				<view class="skeleton__line" />
				<view class="skeleton__goods">
					<view class="skeleton__thumb" />
					<view class="skeleton__goods-body">
						<view class="skeleton__bar skeleton__bar--goods" />
						<view class="skeleton__bar skeleton__bar--gram" />
					</view>
				</view>
			</view>
			<view class="skeleton__card">
				<view class="skeleton__bar skeleton__bar--card-title" />
				<view class="skeleton__line" />
				<view v-for="n in 6" :key="n" class="skeleton__row">
					<view class="skeleton__bar skeleton__bar--label" />
					<view class="skeleton__bar skeleton__bar--value" />
				</view>
			</view>
			<view class="skeleton__card">
				<view class="skeleton__bar skeleton__bar--card-title" />
				<view class="skeleton__line" />
				<view v-for="n in 2" :key="n" class="skeleton__row">
					<view class="skeleton__bar skeleton__bar--label" />
					<view class="skeleton__bar skeleton__bar--value" />
				</view>
			</view>
		</view>

		<view v-else-if="!order" class="missing">
			<text class="missing__title">订单不存在或已删除</text>
			<text class="missing__desc">请从「我的订购」重新进入</text>
			<view class="missing__btn" @click="goOrders">返回我的订购</view>
		</view>

		<block v-if="order">
			<view class="status">
				<text class="status__title">{{ statusText }}</text>
				<text class="status__desc">{{ statusDesc }}</text>
				<view v-if="deadlineText && !isRefunded && !isCancelled" class="status__deadline">
					<text class="status__deadline-label">{{ deadlineLabel }}</text>
					<text class="status__deadline-date">{{ deadlineText }}</text>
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
				<view v-if="isPendingDeposit" class="row row--deposit">
					<text class="row__label">待付定金</text>
					<text class="row__value">¥{{ money(order.deposit) }}</text>
				</view>
				<view v-if="isPendingDeposit" class="row row--tail">
					<text class="row__label">预计尾款</text>
					<text class="row__value">¥{{ money(tailDisplay) }}</text>
				</view>
				<view v-if="order.depositPaid" class="row row--deposit">
					<text class="row__label">{{ isRefunded ? '原付定金' : '已付定金' }}</text>
					<text class="row__value">¥{{ money(order.deposit) }}</text>
				</view>
				<view v-if="isPerforming || isReceiving || isDone" class="row">
					<text class="row__label">实付总额</text>
					<text class="row__value">¥{{ money(order.payPrice) }}</text>
				</view>
				<view v-if="order.depositPaid && !order.balancePaid && !isRefunded" class="row row--tail">
					<text class="row__label">预计尾款</text>
					<text class="row__value">¥{{ money(tailDisplay) }}</text>
				</view>
				<view v-if="isRefunded" class="row row--closed">
					<text class="row__label">订单已关闭</text>
					<text class="row__value">¥0.00</text>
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
				<view v-if="coolingText && !isRefunded && !isCancelled && !order.balancePaid && !order.paid" class="row">
					<text class="row__label">可退订时间</text>
					<text class="row__value">{{ coolingText }}</text>
				</view>
				<view v-if="deadlineText && !isRefunded && !isCancelled" class="row">
					<text class="row__label">{{ deadlineLabel }}时间</text>
					<text class="row__value">{{ deadlineText }}</text>
				</view>
			</view>

			<view v-if="showReceiver" class="card">
				<text class="card__title">收货信息</text>
				<view class="card__line" />
				<view v-if="order.receiverName" class="row">
					<text class="row__label">收货人</text>
					<text class="row__value">{{ order.receiverName }}</text>
				</view>
				<view v-if="order.receiverPhone" class="row">
					<text class="row__label">手机号</text>
					<text class="row__value">{{ order.receiverPhone }}</text>
				</view>
				<view v-if="order.receiverAddress" class="row row--address">
					<text class="row__label">收货地址</text>
					<text class="row__value">{{ order.receiverAddress }}</text>
				</view>
				<view v-if="!order.receiverName && !order.receiverPhone && !order.receiverAddress" class="row">
					<text class="row__label">状态</text>
					<text class="row__value">已选择收货地址</text>
				</view>
			</view>

			

			
		</block>
		
		
	</view>
		</scroll-view>
		<view v-if="showBar" class="bar">
				<view
					v-if="canRefund || refundCooling || refundProcessing"
					class="bar__btn bar__btn--ghost"
					:class="{ 'is-disabled': refundCooling || refundProcessing, 'bar__btn--single': actionCount === 1 }"
					@click="refund"
				>{{ refundCooling ? coolingLeftText : refundProcessing ? '退订处理中' : '退订' }}</view>
				<view v-if="showReturnList" class="bar__btn bar__btn--primary" :class="{ 'bar__btn--single': actionCount === 1 }" @click="goOrders">返回订单列表</view>
				<view v-if="isReceiving" class="bar__btn bar__btn--primary" :class="{ 'bar__btn--single': actionCount === 1, 'is-disabled': confirmingReceive }" @click="confirmReceive">{{ confirmingReceive ? '提交中…' : '确认收货' }}</view>
				<view v-if="needAddress" class="bar__btn bar__btn--primary" :class="{ 'bar__btn--single': actionCount === 1 }" @click="pickAddress">选择收货地址</view>
				<view v-if="payText" class="bar__btn bar__btn--primary" :class="{ 'bar__btn--single': actionCount === 1 }" @click="action">{{ payText }}</view>
			</view>
		<refund-sheet
				:show="showRefund"
				:order-no="orderNo"
				:gold-state="goldState"
				:image="order && order.image"
				:title="order && order.title"
				:num="order && order.num"
				:gram="order && order.gram"
				@close="showRefund = false"
				@success="onRefunded"
			/>
		<view v-if="showBalanceSheet" class="bs-mask" @click="showBalanceSheet = false" @touchmove.stop.prevent>
			<view class="bs" @click.stop @touchmove.stop.prevent>
				<view class="bs__handle" />
				<text class="bs__title">{{ paySheetTitle }}</text>
				<text class="bs__amount"><text class="bs__sign">¥</text>{{ money(payAmount) }}</text>
				<view class="bs__card">
					<view class="bs__icon">
						<image class="bs__icon-img" src="/static/icons/wal-pay.png" mode="aspectFit" />
					</view>
					<view class="bs__card-body">
						<text class="bs__card-name">余额支付</text>
						<text class="bs__card-balance">可用余额：¥{{ money(payBalance) }}</text>
					</view>
					<view class="bs__check">
						<view class="bs__tick" />
					</view>
				</view>
				<text class="bs__short">余额不足，还需充值 ¥{{ money(shortfall) }}</text>
				<view class="bs__actions">
					<view class="bs__btn bs__btn--ghost" @click="showBalanceSheet = false">取消</view>
					<view class="bs__btn bs__btn--primary" @click="goRecharge">去充值</view>
				</view>
			</view>
		</view>
		<app-toast />
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getOrder } from '@/api/order.js'
import refundSheet from '@/components/refund-sheet/index.vue'
import { getGoldOrderDetail, receiveGoldOrder } from '@/api/gold-order.js'
import { ensurePayPwdSet } from '@/utils/pay-guard.js'
import { showSuccess } from '@/utils/success-toast.js'
import { fetchBalance } from '@/utils/balance.js'
import { createGoldPriceState, createGoldPriceController } from '@/utils/gold-price.js'
import { isMarketCheckSkipped } from '@/utils/market.js'

const STATUS_MAP = {
	pending_deposit: '待付定金',
	pending_balance: '待付尾款',
	pending_pickup: '待提货',
	performing: '履约中',
	receiving: '待收货',
	paid: '已完成',
	closed: '已关闭',
	cancelled: '已取消',
	refunded: '已退订',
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
	70: 'refunded',
	80: 'cancelled',
	60: 'performing',
	85: 'breach',
	99: 'closed'
}

import AppToast from '@/components/app-toast/index.vue'

export default {
	components: {
		AppToast, navBar, refundSheet },
	data() {
		return {
			orderNo: '',
			order: null,
			loading: false,
			loaded: false,
			fromOrders: false,
			pendingAction: '',
			actionTriggered: false,
			goldState: createGoldPriceState({ skipMarket: isMarketCheckSkipped() }),
			showRefund: false,
			showBalanceSheet: false,
			payBalance: 0,
			checkingPay: false,
			confirmingReceive: false,
			clock: Date.now()
		}
	},
	computed: {
		statusText() {
			if (!this.order) return ''
			// 状态标题取后端 gold_status_text；缺失时才用本地映射
			return this.order.statusText || STATUS_MAP[this.order.status] || '处理中'
		},
		statusDesc() {
			if (!this.order) return ''
			// 标题下的描述取后端 order_type_text
			return this.order.orderTypeText || ''
		},
		isCancelled() {
			if (!this.order) return false
			return this.order.status === 'cancelled' || this.order.statusText === '已取消'
		},
		isRefunded() {
			if (!this.order) return false
			return this.order.status === 'refunded' || this.order.statusText === '已退订'
		},
		isPendingDeposit() {
			if (!this.order) return false
			return this.order.statusCode === 10 || this.order.status === 'pending_deposit'
		},
		gramText() {
			if (!this.order) return '—'
			const g = Number(this.order.gram || 0)
			return g ? g.toFixed(4) + 'g' : '—'
		},
		priceText() {
			if (!this.order) return '—'
			const p = Number(this.order.price || 0)
			return p ? '¥' + p.toFixed(2) + '/g' : '—'
		},
		tailDeadlineText() {
			if (this.order && (this.order.balancePaid || this.order.paid || ['performing', 'receiving', 'paid'].includes(this.order.status))) return ''
			return this.fmt(this.order && this.order.tailDeadline)
		},
		depositDeadlineText() {
			// 3.2：创建后 30 分钟内需支付定金，否则自动取消
			const at = Number((this.order && this.order.addTime) || 0)
			return at ? this.fmt(at + 30 * 60) : ''
		},
		deadlineText() {
			if (!this.order) return ''
			return this.order.status === 'pending_deposit' ? this.depositDeadlineText : this.tailDeadlineText
		},
		deadlineLabel() {
			return this.order && this.order.status === 'pending_deposit' ? '定金截止' : '尾款截止'
		},
		coolingText() {
			return this.fmt(this.order && this.order.coolingUntil)
		},
		canRefund() {
			if (!this.order) return false
			if (this.isRefunded) return false
			if (this.order.balancePaid || this.order.status === 'closed' || this.order.status === 'breach') return false
			if (this.refundProcessing) return false
			// 是否可退订完全以后端 can_cancel 为准，不再用冷却时间兜底
			return this.order.canCancel === true
		},
		canceling() {
			return !!(this.order && this.order.canceling)
		},
		refundProcessing() {
			// 后端在支付后的 10 分钟退订冷却期内也会返回 canceling=1，这只是冷却锁；
			// 全款已付（不可退订）或仍处于冷却期时，都不显示「退订处理中」
			if (!this.order || !this.order.canceling) return false
			if (this.order.balancePaid) return false
			const coolingUntil = Number(this.order.coolingUntil || 0) * 1000
			return coolingUntil <= Date.now()
		},
		refundCooling() {
			if (!this.order) return false
			if (this.isRefunded || this.isCancelled || this.isDone || this.isBreach || this.isClosedStatus) return false
			if (this.order.balancePaid || this.order.paid || !this.order.depositPaid) return false
			const until = Number(this.order.coolingUntil || 0) * 1000
			return until > this.clock
		},
		coolingLeftText() {
			const until = Number((this.order && this.order.coolingUntil) || 0) * 1000
			const left = Math.max(0, Math.ceil((until - this.clock) / 1000))
			const d = Math.floor(left / 86400)
			const h = Math.floor((left % 86400) / 3600)
			const m = Math.floor((left % 3600) / 60)
			const s = left % 60
			if (d) return d + '天' + h + '时后可退订'
			if (h) return h + '时' + m + '分后可退订'
			if (m) return m + '分' + s + '秒后可退订'
			return s + '秒后可退订'
		},
		tailDisplay() {
			// 详情按接口口径展示「预计尾款」= 当前金价计算值；最终以支付时后台实时金价为准
			if (!this.order) return 0
			return Number(this.order.estimatedTail || 0) || Number(this.order.tail || 0)
		},
		payText() {
			if (!this.order) return ''
			if (this.isRefunded || this.isCancelled || this.isPerforming || this.isReceiving || this.isDone || this.isBreach || this.isClosedStatus) return ''
			if (!this.order.depositPaid) return '支付定金¥' + this.money(this.order.deposit)
			if (!this.order.balancePaid) return '支付尾款¥' + this.money(this.tailDisplay)
			return ''
		},
		payAmount() {
			if (!this.order) return 0
			if (this.order.depositPaid && !this.order.balancePaid) return Number(this.tailDisplay || 0)
			return Number(this.order.deposit || 0)
		},
		paySheetTitle() {
			if (this.order && this.order.depositPaid && !this.order.balancePaid) return '支付订单尾款'
			return '支付订单定金'
		},
		shortfall() {
			return Math.max(0, Number(this.payAmount || 0) - Number(this.payBalance || 0))
		},
		showReturnList() {
			if (!this.order) return false
			if (this.isRefunded || this.isCancelled) return true
			if (this.isDone || this.isBreach || this.isClosedStatus) return true
			if (this.isPerforming) return !this.needAddress
			return false
		},
		actionCount() {
			return [this.canRefund || this.refundCooling || this.refundProcessing, this.showReturnList, this.isReceiving, this.needAddress, !!this.payText].filter(Boolean).length
		},
		isPerforming() {
			// 待履约（后端 30/60 状态）需要展示已选收货地址
			return !!(this.order && (this.order.statusCode === 30 || this.order.statusCode === 60 || this.order.status === 'performing'))
		},
		isReceiving() {
			return !!(this.order && (this.order.statusCode === 40 || this.order.status === 'receiving'))
		},
		isDone() {
			return !!(this.order && (this.order.statusCode === 50 || this.order.status === 'paid'))
		},
		isBreach() {
			return !!(this.order && (this.order.statusCode === 85 || this.order.status === 'breach'))
		},
		isClosedStatus() {
			return !!(this.order && (this.order.statusCode === 99 || this.order.status === 'closed'))
		},
		needAddress() {
			// 3.7：仅 30 全款待发货需要补充收货地址；已有收件信息或后端标记已选地址则不再提示
			return !!(this.order && this.order.statusCode === 30 && !this.hasReceiver && !this.order.addressSelected)
		},
		hasReceiver() {
			return !!(this.order && (this.order.receiverName || this.order.receiverPhone || this.order.receiverAddress || this.order.addressSelected))
		},
		showReceiver() {
			return !!((this.isPerforming || this.isReceiving || this.isDone) && this.hasReceiver)
		},
		showBar() {
			return this.showReturnList || this.canRefund || this.refundCooling || this.refundProcessing || this.isReceiving || !!this.payText || this.needAddress
		}
	},
	onLoad(query) {
		this.orderNo = query.orderNo || ''
		// 从「我的订购」列表进来：navigateBack 保留原 tab；其余入口（支付后 reLaunch 等）固定回订购列表
		this.fromOrders = query.from === 'orders'
		this.pendingAction = (query && query.action) || ''
		this.load()
	},
	onShow() {
		if (this.orderNo) this.load()
		this.startCoolingClock()
		this.initGoldPrice().start()
	},
	onHide() {
		this.stopCoolingClock()
		if (this._goldPrice) this._goldPrice.stop()
	},
	onUnload() {
		this.stopCoolingClock()
		if (this._goldPrice) this._goldPrice.destroy()
	},
	methods: {
		initGoldPrice() {
			if (this._goldPrice) return this._goldPrice
			this._goldPrice = createGoldPriceController(this, {
				state: this.goldState,
				skipMarket: isMarketCheckSkipped()
			})
			return this._goldPrice
		},
		startCoolingClock() {
			this.stopCoolingClock()
			this.clock = Date.now()
			this._coolingTimer = setInterval(() => {
				this.clock = Date.now()
			}, 1000)
		},
		stopCoolingClock() {
			if (this._coolingTimer) {
				clearInterval(this._coolingTimer)
				this._coolingTimer = null
			}
		},
		pickAddress() {
			uni.navigateTo({
				url: `/pages/trade/address/list/index?select=1&pick=gold&orderNo=${this.orderNo}`
			})
		},
		async load() {
			if (this.loading || !this.orderNo) {
				if (!this.orderNo) this.loaded = true
				return
			}
			this.loading = true
			try {
				const remote = await this.loadGoldOrder()
				this.order = remote || (await this.loadLocalOrder())
			} finally {
				this.loading = false
				this.loaded = true
			}
			this.runPendingAction()
		},
		runPendingAction() {
			if (!this.pendingAction || this.actionTriggered || !this.order) return
			const action = this.pendingAction
			this.pendingAction = ''
			this.actionTriggered = true
			this.$nextTick(() => {
				if (action === 'refund') {
					if (this.refundCooling || this.refundProcessing) {
						this.refund()
						return
					}
					if (!this.canRefund) {
						uni.showToast({ title: '当前订单暂不可退订', icon: 'none' })
						return
					}
					this.refund()
					return
				}
				if (action === 'receive') {
					if (!this.isReceiving) {
						uni.showToast({ title: '当前订单暂不可确认收货', icon: 'none' })
						return
					}
					this.confirmReceive()
					return
				}
				if (action === 'address') {
					if (!this.needAddress) {
						uni.showToast({ title: '当前订单无需补充收货地址', icon: 'none' })
						return
					}
					this.pickAddress()
					return
				}
				if (action === 'pay') {
					if (!this.payText) {
						uni.showToast({ title: '当前订单暂不可支付', icon: 'none' })
						return
					}
					this.action()
				}
			})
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
					num: Number(d.num || 1) || 1,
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
					orderTypeText: d.orderTypeText,
					payPrice: d.payPrice,
					receiverName: d.receiverName,
					receiverPhone: d.receiverPhone,
					receiverAddress: d.receiverAddress,
					addressSelected: d.addressSelected,
					status: STATUS_BY_CODE[code] || (d.balancePaid ? 'paid' : d.depositPaid ? 'pending_balance' : 'pending_deposit'),
					canCancel: d.canCancel,
					canceling: d.canceling,
					refundAmount: d.refundAmount,
					coolingUntil: d.coolingUntil,
					tailDeadline: d.tailDeadline,
					addTime: d.addTime,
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
				num: Number(o.num || 1) || 1,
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
			uni.reLaunch({ url: '/pages/trade/orders/index?tab=all' })
		},
		async action() {
			if (!this.order || !this.payText) return
			if (this.checkingPay) return
			this.checkingPay = true
			try {
				if (this.order.statusCode) {
					this.payBalance = await fetchBalance()
					if (Number(this.payAmount || 0) > Number(this.payBalance || 0)) {
						this.showBalanceSheet = true
						return
					}
				}
				this.submitPay()
			} finally {
				this.checkingPay = false
			}
		},
		goRecharge() {
			this.showBalanceSheet = false
			uni.navigateTo({ url: '/pages/fund/wallet/recharge/index' })
		},
		async submitPay() {
			if (!this.order) return
			// 真实金币订单统一进支付密码页；本地 mock 订单仍走收银台的本地支付
			if (this.order.statusCode) {
				const ready = await ensurePayPwdSet()
				if (!ready) return
				const isTail = this.order.depositPaid && !this.order.balancePaid
				const scene = isTail ? 'gold-balance' : 'gold-deposit'
				const amount = isTail ? this.tailDisplay : this.order.deposit
				const fromParam = '&from=detail'
				const payUrl = `/pages/trade/pay-password/index?scene=${scene}&orderId=${encodeURIComponent(this.orderNo)}&amount=${this.money(amount)}${fromParam}`
				return uni.navigateTo({ url: payUrl })
			}
			const stage = this.order.depositPaid ? 'balance' : 'deposit'
			uni.navigateTo({ url: `/pages/trade/cashier/index?orderNo=${this.orderNo}&stage=${stage}` })
		},
		refund() {
			if (this.refundCooling) {
				uni.showToast({ title: '支付定金后10分钟内不可退订，' + this.coolingLeftText, icon: 'none' })
				return
			}
			if (this.refundProcessing) {
				uni.showToast({ title: '退订申请处理中', icon: 'none' })
				return
			}
			this.showRefund = true
		},
		confirmReceive() {
			if (!this.isReceiving || this.confirmingReceive) return
			uni.showModal({
				title: '确认收货',
				content: '请确认您已收到商品并检查无误。确认后订单将变为「已完成」，该操作不可撤销。',
				confirmText: '确认收货',
				cancelText: '取消',
				success: (res) => {
					if (!res.confirm) return
					this.submitReceive()
				}
			})
		},
		async submitReceive() {
			if (this.confirmingReceive || !this.isReceiving) return
			this.confirmingReceive = true
			try {
				await receiveGoldOrder(this.orderNo)
				showSuccess('确认收货成功')
				this.load()
			} catch (e) {
				uni.showToast({ title: (e && e.message) || '确认收货失败，请重试', icon: 'none' })
			} finally {
				this.confirmingReceive = false
			}
		},
		onRefunded() {
			this.showRefund = false
			showSuccess('退订成功')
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

.skeleton {
	padding-bottom: 24rpx;

	&__status {
		display: flex;
		flex-direction: column;
		padding: 28rpx 32rpx 32rpx;
		background: #D8A840;
	}

	&__bar {
		background: #EFE9DF;
		border-radius: 8rpx;
		animation: skeleton-pulse 1.4s ease-in-out infinite;
	}

	&__status &__bar {
		background: rgba(255, 255, 255, 0.42);
	}

	&__bar--status-title {
		width: 300rpx;
		height: 44rpx;
	}

	&__bar--status-desc {
		width: 420rpx;
		height: 26rpx;
		margin-top: 16rpx;
	}

	&__card {
		margin: 24rpx 24rpx 0;
		padding: 28rpx 28rpx 16rpx;
		background: #FFFFFF;
		border-radius: 24rpx;
	}

	&__bar--card-title {
		width: 140rpx;
		height: 32rpx;
	}

	&__line {
		height: 1rpx;
		margin: 20rpx 0 8rpx;
		background: #F5F1E9;
	}

	&__goods {
		display: flex;
		align-items: center;
		padding: 8rpx 0 16rpx;
	}

	&__thumb {
		width: 180rpx;
		height: 180rpx;
		flex-shrink: 0;
		border-radius: 12rpx;
		background: #F7F3EA;
		animation: skeleton-pulse 1.4s ease-in-out infinite;
	}

	&__goods-body {
		display: flex;
		flex-direction: column;
		margin-left: 24rpx;
	}

	&__bar--goods {
		width: 220rpx;
		height: 32rpx;
	}

	&__bar--gram {
		width: 140rpx;
		height: 26rpx;
		margin-top: 14rpx;
	}

	&__row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16rpx 0;
	}

	&__bar--label {
		width: 130rpx;
		height: 26rpx;
	}

	&__bar--value {
		width: 150rpx;
		height: 26rpx;
	}
}

@keyframes skeleton-pulse {
	0%,
	100% {
		opacity: 1;
	}

	50% {
		opacity: 0.55;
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

	&--address {
		align-items: flex-start;

		.row__label {
			flex: 0 0 auto;
		}

		.row__value {
			flex: 1;
			margin-left: 32rpx;
			text-align: right;
			line-height: 1.5;
			word-break: break-all;
		}
	}

	&--closed .row__label,
	&--closed .row__value {
		color: #DC8418;
		font-weight: 700;
	}
}

.bs-mask {
	position: fixed;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	z-index: 1000;
	display: flex;
	align-items: flex-end;
	background: rgba(0, 0, 0, 0.55);
}

.bs {
	width: 100%;
	box-sizing: border-box;
	padding: 18rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	border-radius: 36rpx 36rpx 0 0;

	&__handle {
		width: 84rpx;
		height: 8rpx;
		margin: 0 auto 28rpx;
		background: #E7E1D7;
		border-radius: 4rpx;
	}

	&__title {
		display: block;
		text-align: center;
		font-size: 36rpx;
		font-weight: 700;
		color: #2B2723;
	}

	&__amount {
		display: block;
		margin-top: 18rpx;
		text-align: center;
		font-size: 64rpx;
		font-weight: 700;
		color: #C8A246;
		line-height: 1.2;
	}

	&__sign {
		font-size: 38rpx;
	}

	&__card {
		display: flex;
		align-items: center;
		margin-top: 32rpx;
		padding: 22rpx 24rpx;
		background: #FEFBF3;
		border: 2rpx solid #F2E6CF;
		border-radius: 24rpx;
	}

	&__icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 68rpx;
		height: 68rpx;
		flex-shrink: 0;
		background: #F8E9C6;
		border-radius: 16rpx;
	}

	&__icon-img {
		width: 38rpx;
		height: 38rpx;
	}

	&__card-body {
		display: flex;
		flex: 1;
		flex-direction: column;
		margin-left: 18rpx;
	}

	&__card-name {
		font-size: 30rpx;
		font-weight: 600;
		color: #2B2723;
	}

	&__card-balance {
		margin-top: 8rpx;
		font-size: 24rpx;
		color: #A9A196;
	}

	&__check {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 34rpx;
		height: 34rpx;
		border: 2rpx solid #D8A840;
		border-radius: 8rpx;
	}

	&__tick {
		width: 14rpx;
		height: 8rpx;
		border-left: 3rpx solid #D8A840;
		border-bottom: 3rpx solid #D8A840;
		transform: rotate(-45deg);
	}

	&__short {
		display: block;
		margin-top: 24rpx;
		text-align: center;
		font-size: 24rpx;
		color: #C85F5F;
	}

	&__actions {
		display: flex;
		margin-top: 28rpx;
	}

	&__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1;
		height: 88rpx;
		font-size: 30rpx;
		border-radius: 48rpx;

		&--ghost {
			color: #4A443B;
			background: #FFFFFF;
			border: 2rpx solid #EFE8DA;
		}

		&--primary {
			margin-left: 20rpx;
			font-weight: 700;
			color: #FFFFFF;
			background: linear-gradient(135deg, #E8B94F 0%, #D8A840 100%);
		}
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

		&--single {
			margin-left: 0;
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
