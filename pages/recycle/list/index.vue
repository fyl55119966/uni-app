<template>
	<view class="page">
		<nav-bar title="我的订单" bg="#FFFAF0" back-icon="/static/icons/ic-back-dark.png" />
		<view class="head">
			<text class="head__title">我的回收</text>
			<view class="head__price">
				<view class="head__caret" />
				<text class="head__num">¥{{ price }}</text>
				<text class="head__unit">/g</text>
			</view>
		</view>

		<view class="tabs">
			<view v-for="tab in tabs" :key="tab.key" class="tabs__item" :class="{ 'is-active': active === tab.key }"
				@click="switchTab(tab.key)">{{ tab.label }}</view>
		</view>

		<view class="list">
			<view v-for="item in list" :key="item.orderId" class="card">
				<view class="card__head">
					<text class="card__no">{{ item.orderId }}</text>
					<text class="card__status" :class="'is-' + item.status">{{ item.statusText || statusText(item.status) }}</text>
				</view>

				<view class="card__main">
					<image class="card__img" :src="item.productImage" mode="aspectFill" />
					<view class="card__body">
						<text class="card__title">{{ item.productName || '投资金条' }}</text>
						<text class="card__spec">{{ item.declareWeight }}g × {{ item.num }} 件 · 99.99%</text>
						<text class="card__price">回收价 ¥{{ money(item.recyclePrice) }}/g</text>
					</view>
					<view class="card__sum">
						<text class="card__total">¥{{ money(item.settleTotal) }}</text>
						<text class="card__deposit">保证金 ¥{{ money(item.depositAmount) }}</text>
					</view>
				</view>

				<view class="steps">
					<view v-for="(node, i) in nodes" :key="node" class="step" :class="{ 'is-on': i <= stepIndex(item.status) }">
						<view class="step__dot" />
						<text class="step__text">{{ node }}</text>
					</view>
				</view>

				<recycle-deliver-sheet :show="deliverShow" :order-no="deliverNo" @close="deliverShow = false" @success="onDelivered" />

				<view class="card__actions">
					<view v-if="item.canCancel === 1" class="card__btn card__btn--refund" @click.stop="refund(item)">退订</view>
					<view v-if="item.status === 10" class="card__btn card__btn--primary" @click.stop="openDeliver(item)">填写物流</view>
					<view class="card__btn" @click.stop="openContract(item)">查看合同</view>
					<view class="card__btn" @click.stop="detail(item)">查看详情</view>
				</view>

				<text v-if="item.status === 85" class="card__error">{{ item.finalAmountText || '违约扣款：按实测差额扣除保证金' }}</text>
			</view>
		</view>

		<view v-if="loading" class="empty">
			<text class="empty__text">加载中…</text>
		</view>

		<view v-else-if="!list.length" class="empty">
			<text class="empty__text">暂无回收订单</text>
		</view>

		<recycle-refund-sheet :show="refundShow" :order-no="refundNo" @close="refundShow = false" @success="onRefunded" />
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import recycleDeliverSheet from '@/components/recycle-deliver-sheet/index.vue'
import recycleRefundSheet from '@/components/recycle-refund-sheet/index.vue'
import { listRecycles, RECYCLE_TABS } from '@/api/recycle.js'
import { getCoin } from '@/api/coins.js'

export default {
	components: { navBar, recycleRefundSheet, recycleDeliverSheet },
	data() {
		return {
			active: 'all',
			list: [],
			refundShow: false,
			deliverShow: false,
			deliverNo: '',
			refundNo: '',
			price: '861.42',
			tabs: RECYCLE_TABS,
			nodes: ['提交', '寄出', '验收', '完成'],
			page: 1,
			limit: 10,
			count: 0,
			loading: false,
			hasMore: true
		}
	},
	onShow() {
		this.load(true)
	},
	onReachBottom() {
		this.load(false)
	},
	methods: {
		async load(reset = true) {
			if (this.loading) return
			if (!reset && !this.hasMore) return
			if (reset) {
				this.page = 1
				this.list = []
			}
			this.loading = true
			try {
				const coin = await getCoin().catch(() => null)
				if (coin && coin.price) this.price = Number(coin.price).toFixed(2)
				const res = await listRecycles({ tab: this.active, page: this.page, limit: this.limit })
				const rows = res.list || []
				this.list = reset ? rows : this.list.concat(rows)
				this.count = res.count || this.list.length
				this.hasMore = rows.length >= this.limit
			} catch (error) {
				uni.showToast({ title: (error && error.message) || '回收单加载失败', icon: 'none' })
			} finally {
				this.loading = false
			}
		},
		switchTab(key) {
			if (this.active === key) return
			this.active = key
			this.load(true)
		},
		statusText(status) {
			return {
				10: '待交货',
				20: '待验收',
				30: '交货完成',
				70: '已退订',
				80: '已关闭',
				85: '已违约',
				99: '异常'
			}[status] || '处理中'
		},
		stepIndex(status) {
			return { 10: 0, 20: 2, 30: 3, 70: 0, 80: 0, 85: 2, 99: 0 }[status] ?? 0
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		openDeliver(item) {
			if (!item.payTime) {
				uni.showToast({ title: '请先缴纳保证金', icon: 'none' })
				return
			}
			this.deliverNo = item.orderId
			this.deliverShow = true
		},
		onDelivered() {
			this.deliverShow = false
			uni.showToast({ title: '物流已提交', icon: 'none' })
			this.load(true)
		},
		refund(item) {
			if (!item || !item.orderId) return
			this.refundNo = item.orderId
			this.refundShow = true
		},

		onRefunded() {
			this.refundShow = false
			uni.showToast({ title: '退订成功', icon: 'none' })
			this.load(true)
		},
		openContract(item) {
			uni.navigateTo({ url: '/pages/recycle/contract/index?orderNo=' + item.orderId })
		},
		detail(item) {
			uni.navigateTo({ url: '/pages/recycle/detail/index?orderNo=' + item.orderId })
		},
		apply() {
			uni.navigateTo({ url: '/pages/recycle/apply/index' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 92rpx;
	padding: 0 30rpx;
	background: #FFF8DF;

	&__title {
		font-size: 32rpx;
		font-weight: 700;
		color: #9C782C;
	}

	&__price {
		display: flex;
		align-items: center;
	}

	&__caret {
		width: 9rpx;
		height: 9rpx;
		margin-right: 8rpx;
		margin-top: 4rpx;
		border-top: 3rpx solid #CF1645;
		border-left: 3rpx solid #CF1645;
		transform: rotate(45deg);
	}

	&__num {
		font-size: 28rpx;
		font-weight: 700;
		color: #CF1645;
	}

	&__unit {
		font-size: 24rpx;
		font-weight: 700;
		color: #CF1645;
	}
}

.tabs {
	display: flex;
	background: #fff;

	&__item {
		position: relative;
		flex: 1;
		height: 78rpx;
		line-height: 78rpx;
		text-align: center;
		font-size: 26rpx;
		color: #666666;

		&.is-active {
			color: #B8862B;
			font-weight: 600;

			&::after {
				content: '';
				position: absolute;
				left: 50%;
				bottom: 0;
				width: 50rpx;
				height: 6rpx;
				margin-left: -25rpx;
				border-radius: 2rpx;
				background: #B8862B;
			}
		}
	}
}

.list {
	padding: 20rpx 24rpx 0;
}

.card {
	margin-bottom: 20rpx;
	padding: 24rpx;
	background: #fff;
	border-radius: $gold-radius-lg;

	&__head {
		display: flex;
		justify-content: space-between;
		font-size: 22rpx;
		color: $gold-ink-400;
	}

	&__status {
		color: $gold-600;

		&.is-breach {
			color: $gold-danger;
		}
	}

	&__main {
		display: flex;
		margin-top: 18rpx;
	}

	&__img {
		width: 120rpx;
		height: 120rpx;
		border-radius: $gold-radius;
		background: $gold-cream-200;
	}

	&__body {
		flex: 1;
		display: flex;
		flex-direction: column;
		margin-left: 18rpx;
	}

	&__title {
		font-size: 26rpx;
		color: $gold-ink-900;
	}

	&__spec {
		margin-top: 6rpx;
		font-size: 22rpx;
		color: $gold-ink-400;
	}

	&__price {
		margin-top: auto;
		font-size: 22rpx;
		color: $gold-ink-500;
	}

	&__sum {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
	}

	&__total {
		font-size: 30rpx;
		font-weight: 700;
		color: $gold-600;
	}

	&__deposit {
		margin-top: 6rpx;
		font-size: 20rpx;
		color: $gold-ink-300;
	}

	&__actions {
		display: flex;
		justify-content: flex-end;
		margin-top: 18rpx;
	}

	&__link {
		margin-left: 20rpx;
		padding: 8rpx 18rpx;
		border: 1rpx solid $gold-400;
		border-radius: $gold-radius-pill;
		font-size: 22rpx;
		color: $gold-600;
	}

	&__error {
		margin-top: 14rpx;
		font-size: 22rpx;
		color: $gold-danger;
	}
}

.steps {
	display: flex;
	margin-top: 22rpx;
}

.step {
	flex: 1;
	display: flex;
	flex-direction: column;
	align-items: center;

	&__dot {
		width: 14rpx;
		height: 14rpx;
		border-radius: 50%;
		background: $gold-200;
	}

	&__text {
		margin-top: 8rpx;
		font-size: 20rpx;
		color: $gold-ink-300;
	}

	&.is-on &__dot {
		background: $gold-600;
	}

	&.is-on &__text {
		color: $gold-600;
	}
}

.empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding-top: 30rpx;

	&__text {
		font-size: 26rpx;
		color: $gold-ink-300;
	}

}


.card__actions {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: flex-end;
	margin-top: 16rpx;
}

.card__btn {
	flex: 0 0 auto;
	display: flex;
	align-items: center;
	justify-content: center;
	height: 70rpx;
	margin-left: 12rpx;
	padding: 0 22rpx;
	font-size: 26rpx;
	font-weight: 600;
	white-space: nowrap;
	color: #352E24;
	background: #FFF9EF;
	border: 1rpx solid #EFE9D2;
	border-radius: 14rpx;
}

.card__btn--primary {
	color: #FFFFFF;
	background: linear-gradient(135deg, #E8C06A, #D8A840);
	border-color: transparent;
}

.card__btn--refund {
	color: #A47722;
	background: #FFFFFF;
	border: 1rpx solid #EFE8D7;
}
</style>
