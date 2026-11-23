<template>
	<view class="page">
		<view class="navwrap">
			<nav-bar title="回收申请" back-icon="/static/icons/ic-back-dark.png" bg="#FFFAF0" />
		</view>

		<view class="steps">
			<view v-for="(item, i) in steps" :key="item.label" class="steps__item">
				<image class="steps__icon" :src="item.icon" mode="aspectFit" />
				<text class="steps__label">{{ item.label }}</text>
				<text v-if="i < steps.length - 1" class="steps__arrow">›</text>
			</view>
		</view>

		<view class="chart">
			<view class="periods">
				<view v-for="item in periods" :key="item.key" class="periods__item"
					:class="{ 'is-on': period === item.key }" @click="selectPeriod(item.key)">{{ item.label }}</view>
			</view>
			<view class="chart__head">
				<text class="chart__time">{{ clock }}</text>
				<text class="chart__price">¥{{ live.toFixed(2) }}</text>
			</view>
			<coin-chart :points="chart.points" :x-labels="axisLabels" :height="420" :interactive="true"
				:snap-to-labels="period !== 'today'" :time-labels="tipTimes" />
		</view>

		<view class="form">
			<view class="row" @click="openPicker">
				<text class="row__label">商品名称:</text>
				<view class="row__value">
					<text class="row__strong">{{ product ? product.label : '选择商品' }}</text>
					<text class="row__chev">›</text>
				</view>
			</view>
			<view class="row">
				<text class="row__label">数量（件）：</text>
				<view class="stepper">
					<view class="stepper__btn" :class="{ 'is-off': quantity <= 1 }" @click="dec">−</view>
					<text class="stepper__num">{{ quantity }}</text>
					<view class="stepper__btn is-plus" @click="inc">+</view>
				</view>
			</view>
			<view class="row">
				<text class="row__label">商品数量:</text>
				<text class="row__strong">{{ weight }}g</text>
			</view>
			<view class="row row--stack">
				<view class="row__top">
					<text class="row__label">回收单价:</text>
					<text class="row__strong">¥{{ unitPrice.toFixed(2) }}/克</text>
				</view>
				<text class="row__sub">实时金价 ¥{{ live.toFixed(2) }} − ¥0.5</text>
			</view>
			<view class="row row--stack">
				<view class="row__top">
					<text class="row__label">结算总额:</text>
					<text class="row__strong">¥{{ total.toFixed(2) }}</text>
				</view>
				<text class="row__sub">回收单价 × 商品数量</text>
			</view>
			<view class="row row--stack">
				<view class="row__top">
					<text class="row__label">保证金（10%）:</text>
					<text class="row__strong">¥{{ deposit.toFixed(2) }}</text>
				</view>
				<text class="row__sub">结算总额 × 10%，寄货前缴纳</text>
			</view>
		</view>

		<text class="note">回收价 = 实时金价 − ¥0.5/克，随金价实时变化；预约后按约定价结算。</text>

		<view class="footbar">
			<view v-if="shortfall > 0" class="footbar__tip">
				<text>余额不足，还需充值 ¥{{ shortfall.toFixed(2) }}（当前余额 ¥{{ balance.toFixed(2) }}）</text>
			</view>
			<view class="agree" @click="agreed = !agreed">
				<view class="agree__box" :class="{ 'is-on': agreed }" />
				<text class="agree__text">阅读并签署</text>
				<text class="agree__link" @click.stop="openContract">《投资金条回收电子合同》</text>
			</view>
			<view class="submit" @click="submit">{{ shortfall > 0 ? '余额不足，去充值' : '立即预约' }}</view>
		</view>
		<view v-if="pickerVisible" class="picker-mask" @click="closePicker" />

		<view v-if="pickerVisible" class="picker">
			<view class="picker__handle" />
			<text class="picker__title">选择回收商品</text>
			<text class="picker__sub">选择常用商品，或在列表底部手动输入克重</text>
			<scroll-view scroll-y class="picker__list">
				<view v-for="item in products" :key="item.gram" class="picker__row" @click="pickGram = item.gram">
					<view class="picker__radio" :class="{ 'is-on': pickGram === item.gram }" />
					<image class="picker__thumb" :src="item.image" mode="aspectFill" />
					<view class="picker__body">
						<text class="picker__name">实物黄金</text>
						<text class="picker__gram">克重：<text class="picker__gram-num">{{ item.gram }}g</text></text>
					</view>
					<text class="picker__dep">10%定金：<text class="picker__dep-num">¥{{ money(unitPrice * item.gram * 0.1) }}</text></text>
				</view>
				<view class="picker__row is-custom" @click="pickGram = 'custom'">
					<view class="picker__radio" :class="{ 'is-on': pickGram === 'custom' }" />
					<view class="picker__body">
						<text class="picker__name">自定义克重</text>
						<text class="picker__gram">没有对应商品时，可直接输入实际克重</text>
					</view>
					<view class="picker__input">
						<input v-model="customGram" type="digit" placeholder="0.0" placeholder-class="picker__ph" />
						<text class="picker__unit">g</text>
					</view>
				</view>
			</scroll-view>
			<view class="picker__actions">
				<view class="picker__btn" @click="closePicker">关闭</view>
				<view class="picker__btn is-main" @click="confirmProduct">确认选择</view>
			</view>
		</view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { requireLogin, hasRealname } from '@/utils/guard.js'
import { createRecycle } from '@/api/recycle.js'
import coinChart from '@/components/coin-chart/index.vue'
import { getCoinChart } from '@/api/coins.js'
import { getMine } from '@/api/mine.js'

const PRODUCTS = [
	{ label: '实物黄金 1g', gram: 1, image: '/static/images/gold/recycle-1g.png' },
	{ label: '实物黄金 5g', gram: 5, image: '/static/images/gold/recycle-5g.png' },
	{ label: '实物黄金 15g', gram: 15, image: '/static/images/gold/recycle-15g.png' },
	{ label: '实物黄金 30g', gram: 30, image: '/static/images/gold/recycle-30g.png' },
	{ label: '实物黄金 100g', gram: 100, image: '/static/images/gold/recycle-100g.png' }
]

export default {
	components: { navBar, coinChart },
	data() {
		return {
			steps: [
				{ label: '选择商品', icon: '/static/icons/rcy-pick.png' },
				{ label: '缴纳保证金', icon: '/static/icons/rcy-deposit.png' },
				{ label: '寄客验货交收', icon: '/static/icons/rcy-ship.png' },
				{ label: '以约定价结算', icon: '/static/icons/rcy-settle.png' }
			],
			periods: [
				{ key: 'today', label: '今日' },
				{ key: '5d', label: '近5日' },
				{ key: '7d', label: '近7日' },
				{ key: '30d', label: '近30日' }
			],
			period: 'today',
			chart: { points: [], xLabels: [], latest: { time: '--', price: 0 } },
			axisLabels: [],
			tipTimes: [],
			clock: '',
			live: 781.37,
			balance: 0,
			product: null,
			products: PRODUCTS,
			pickerVisible: false,
			pickGram: 30,
			customGram: '',
			quantity: 1,
			agreed: false,
			series: []
		}
	},
	computed: {
		shortfall() {
			const need = Number(this.deposit || 0)
			const rest = Number(this.balance || 0)
			return need > rest ? need - rest : 0
		},
		unitPrice() {
			return Math.max(0, this.live - 0.5)
		},
		weight() {
			if (!this.product) return 0
			return this.product.gram * this.quantity
		},
		total() {
			return this.unitPrice * this.weight
		},
		deposit() {
			return this.total * 0.1
		}
	},
	onShow() {
			this.loadBalance()

		if (!requireLogin('/pages/recycle/apply/index')) return
	},
	onReady() {
		this.tickClock()
		this._clockTimer = setInterval(() => this.tickClock(), 1000)
		this.loadChart()
		this._refresh = setInterval(() => this.loadChart(), 30000)
	},
	onUnload() {
		clearInterval(this._refresh)
		clearInterval(this._clockTimer)
	},
	methods: {
		tickClock() {
			const now = new Date()
			const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
			this.clock = `${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
		},
		async loadBalance() {
			try {
				const res = await getMine()
				const info = (res && res.user) || res || {}
				this.balance = Number(info.balance || 0)
			} catch (e) {
				this.balance = 0
			}
		},
		async loadChart() {
			const chart = await getCoinChart({ period: this.period })
			this.chart = chart
			this.live = chart.latest.price || this.live
			this.tipTimes = this.buildTipTimes(chart)
			this.axisLabels = this.buildAxisLabels()
		},
		buildAxisLabels() {
			const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
			const now = new Date()
			if (this.period === 'today') {
				return ['00:00', '03:00', '06:00', '09:00', '12:00', `${pad(now.getHours())}:${pad(now.getMinutes())}`]
			}
			const count = 6
			const days = this.period === '5d' ? 5 : this.period === '7d' ? 7 : 30
			return new Array(count).fill(0).map((_, i) => {
				const t = new Date(now.getTime() - ((days * (count - 1 - i)) / (count - 1)) * 86400000)
				return `${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
			})
		},
				buildTipTimes(chart) {
			const count = (chart.points || []).length
			const now = new Date()
			const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
			if (this.period === 'today') {
				const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
				const span = now.getTime() - start
				return new Array(count).fill(0).map((_, i) => {
					const t = new Date(start + (span * i) / Math.max(1, count - 1))
					return `${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}`
				})
			}
			const days = this.period === '5d' ? 5 : this.period === '7d' ? 7 : 30
			return new Array(count).fill(0).map((_, i) => {
				const t = new Date(now.getTime() - ((days - 1) * (count - 1 - i) * 86400000) / Math.max(1, count - 1))
				return `${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
			})
		},
		selectPeriod(key) {
			if (this.period === key) return
			this.period = key
			this.loadChart()
		},
		openPicker() {
			this.pickerVisible = true
			this.pickGram = this.product ? this.product.gram : 30
			this.customGram = this.product && this.product.custom ? String(this.product.gram) : ''
		},
		closePicker() {
			this.pickerVisible = false
		},
		confirmProduct() {
			if (this.pickGram === 'custom') {
				const weight = Number(this.customGram)
				if (!weight || weight <= 0) {
					return uni.showToast({ title: '请输入克重', icon: 'none' })
				}
				this.product = { label: `自定义 ${weight}g`, gram: weight, custom: true }
			} else {
				this.product = this.products.find((item) => item.gram === this.pickGram) || null
			}
			this.pickerVisible = false
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		inc() {
			this.quantity += 1
		},
		dec() {
			if (this.quantity > 1) this.quantity -= 1
		},
		openContract() {
			uni.navigateTo({ url: '/pages/recycle/contract/index' })
		},
		async submit() {
			if (!this.product) {
				uni.showToast({ title: '请先选择回收商品', icon: 'none' })
				this.openPicker()
				return
			}
			if (this.shortfall > 0) {
				return uni.navigateTo({ url: '/pages/wallet/recharge/index' })
			}
			if (!hasRealname()) {
				return uni.showModal({
					title: '需要实名认证',
					content: '完成实名认证后才可发起回收',
					confirmText: '去实名',
					success: (res) => {
						if (res.confirm) uni.navigateTo({ url: '/pages/realname/index' })
					}
				})
			}
			if (!this.agreed) return uni.showToast({ title: '请先阅读并签署回收合同', icon: 'none' })
			const recycle = await createRecycle({
				type: 'bar',
				gram: this.product.gram,
				quantity: this.quantity,
				grade: '99.99%',
				mode: 'ship',
				price: this.unitPrice,
				total: this.total,
				deposit: this.deposit
			})
			uni.showToast({ title: '预约成功', icon: 'success' })
			setTimeout(() => {
				uni.navigateTo({
					url: `/pages/placeholder/index?title=${encodeURIComponent('预约成功')}&desc=${encodeURIComponent('回收单 ' + recycle.recycleNo + ' 已生成，请在「我的回收」查看')}`
				})
			}, 700)
		}
	}
}
</script>

<style lang="scss" scoped>
.navwrap {
	margin: 0 -24rpx;
}

.page {
	min-height: 100vh;
	padding: 0 24rpx calc(300rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.steps {
	margin-top: 18rpx;
	display: flex;
	align-items: flex-start;
	padding: 24rpx 8rpx;
	background: #FFFFFF;
	border-radius: 16rpx;

	&__item {
		position: relative;
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	&__icon {
		width: 56rpx;
		height: 56rpx;
	}

	&__label {
		margin-top: 12rpx;
		font-size: 22rpx;
		color: #4A4A4A;
	}

	&__arrow {
		position: absolute;
		right: -8rpx;
		top: 12rpx;
		font-size: 26rpx;
		color: #D6D3CC;
	}
}


.periods {
	display: flex;

	&__item {
		flex: 1;
		height: 60rpx;
		line-height: 60rpx;
		margin: 0 6rpx;
		text-align: center;
		border: 1rpx solid #EEECE7;
		border-radius: 999rpx;
		font-size: 26rpx;
		color: #6B6B6B;

		&:first-child {
			margin-left: 0;
		}

		&:last-child {
			margin-right: 0;
		}

		&.is-on {
			background: #F6C64B;
			border-color: #F6C64B;
			color: #FFFFFF;
			font-weight: 600;
		}
	}
}

.chart {
	margin-top: 20rpx;
	padding: 20rpx 24rpx 12rpx;
	background: #FFFFFF;
	border-radius: 16rpx;


	&__head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		margin-top: 20rpx;
	}

	&__time {
		font-size: 28rpx;
		color: #8A8A8A;
	}

	&__price {
		font-size: 32rpx;
		font-weight: 700;
		color: #20996B;
	}

}

.form {
	margin-top: 20rpx;
	padding: 0 24rpx;
	background: #FFFFFF;
	border-radius: 16rpx;
}

.row {
	display: flex;
	align-items: center;
	min-height: 96rpx;
	border-bottom: 1rpx solid #F2F1ED;

	&:last-child {
		border-bottom: 0;
	}

	&--stack {
		display: block;
		padding: 20rpx 0;
	}

	&__top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
	}

	&__label {
		flex: 1;
		font-size: 28rpx;
		color: #4A4A4A;
	}

	&__value {
		display: flex;
		align-items: center;
	}

	&__strong {
		font-size: 30rpx;
		font-weight: 700;
		color: #1F1F1F;
	}

	&__chev {
		margin-left: 8rpx;
		font-size: 30rpx;
		color: #C7C4BD;
	}

	&__sub {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		color: #9A9791;
		text-align: right;
	}
}

.stepper {
	display: flex;
	align-items: center;

	&__btn {
		width: 56rpx;
		height: 56rpx;
		line-height: 56rpx;
		text-align: center;
		font-size: 34rpx;
		color: #8A8A8A;
		background: #F4F3EF;
		border-radius: 10rpx;

		&.is-plus {
			background: #F6C64B;
			color: #FFFFFF;
		}

		&.is-off {
			color: #CFCCC5;
		}
	}

	&__num {
		width: 80rpx;
		text-align: center;
		font-size: 32rpx;
		font-weight: 700;
		color: #1F1F1F;
	}
}

.note {
	display: block;
	margin: 20rpx 4rpx 0;
	font-size: 24rpx;
	line-height: 36rpx;
	color: #9A9791;
}

.footbar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 20;
	padding: 12rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
	background: #FAF8F4;

	&__tip {
		display: flex;
		justify-content: center;
		margin-bottom: 4rpx;
		padding: 14rpx 20rpx;
		border-radius: 10rpx;
		background: #FDF0F0;
		font-size: 24rpx;
		color: #E5484D;
	}
}

.agree {
	display: flex;
	align-items: center;
	margin-top: 8rpx;
	padding: 16rpx 0;

	&__box {
		width: 32rpx;
		height: 32rpx;
		margin-right: 14rpx;
		border: 2rpx solid #CFCCC5;
		border-radius: 6rpx;

		&.is-on {
			border-color: $gold-600;
			background: $gold-600;
		}
	}

	&__text {
		font-size: 26rpx;
		color: #444444;
	}

	&__link {
		font-size: 26rpx;
		color: #B07D18;
		font-weight: 600;
		text-decoration: underline;
	}
}

.submit {
	height: 96rpx;
	line-height: 96rpx;
	text-align: center;
	font-size: 32rpx;
	font-weight: 700;
	color: #FFFFFF;
	background: $gold-gradient;
	border-radius: 999rpx;
}

.picker-mask {
	position: fixed;
	left: 0;
	top: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.45);
	z-index: 299;
}

.picker {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 300;
	padding: 0 24rpx calc(20rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	border-radius: 24rpx 24rpx 0 0;

	&__handle {
		width: 72rpx;
		height: 8rpx;
		margin: 16rpx auto 0;
		border-radius: 999rpx;
		background: #E2E2E2;
	}

	&__title {
		display: block;
		margin-top: 20rpx;
		text-align: center;
		font-size: 34rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__sub {
		display: block;
		margin-top: 8rpx;
		text-align: center;
		font-size: 24rpx;
		color: #999999;
	}

	&__list {
		max-height: 62vh;
		margin-top: 16rpx;
	}

	&__row {
		display: flex;
		align-items: center;
		padding: 20rpx 0;
		border-bottom: 1rpx solid #F2F2F2;

		&.is-custom {
			border-bottom: 0;
		}
	}

	&__radio {
		flex: none;
		width: 34rpx;
		height: 34rpx;
		margin-right: 20rpx;
		border: 2rpx solid #D8D8D8;
		border-radius: 50%;
		box-sizing: border-box;

		&.is-on {
			border-color: #E9AB17;
			background: radial-gradient(circle, #E9AB17 0 9rpx, transparent 9rpx);
		}
	}

	&__thumb {
		flex: none;
		width: 96rpx;
		height: 96rpx;
		margin-right: 20rpx;
		border-radius: 12rpx;
	}

	&__body {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	&__name {
		font-size: 30rpx;
		font-weight: 600;
		color: #2B2B2B;
	}

	&__gram {
		margin-top: 6rpx;
		font-size: 24rpx;
		color: #8A8A8A;
	}

	&__dep {
		flex: none;
		margin-left: 16rpx;
		font-size: 24rpx;
		color: #8A8A8A;
	}

	&__dep-num {
		color: #E5484D;
		font-weight: 600;
	}

	&__gram-num {
		font-weight: 700;
		color: #5F5F5F;
	}

	&__input {
		flex: none;
		display: flex;
		align-items: center;
		width: 180rpx;
		height: 68rpx;
		padding: 0 14rpx;
		border: 2rpx solid #E8D3A8;
		border-radius: 10rpx;
		box-sizing: border-box;

		input {
			flex: 1;
			width: 100%;
			text-align: right;
			font-size: 32rpx;
			font-weight: 700;
			color: #8C8C8C;
		}
	}

	&__ph {
		color: #8C8C8C;
		font-weight: 700;
	}

	&__unit {
		margin-left: 6rpx;
		font-size: 30rpx;
		font-weight: 700;
		color: #9C7A2E;
	}

	&__actions {
		display: flex;
		margin-top: 20rpx;
	}

	&__btn {
		flex: 1;
		height: 88rpx;
		line-height: 88rpx;
		text-align: center;
		border: 1rpx solid #E8D3A8;
		border-radius: 12rpx;
		font-size: 30rpx;
		color: #A87820;

		&.is-main {
			margin-left: 20rpx;
			border-color: transparent;
			background: linear-gradient(180deg, #F8D27E 0%, #E9AB17 100%);
			color: #FFFFFF;
			font-weight: 600;
		}
	}
}

</style>