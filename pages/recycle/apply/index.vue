<template>
	
	<view class="page-root">
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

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
				<text class="chart__price" :style="{ color: liveColor }">¥{{ unitPrice.toFixed(2) }}</text>
			</view>
			<view class="chart-wrap">
				<coin-chart ref="chart" v-show="!pickerVisible" :collapsed="false" :points="chart.points" :x-labels="chart.xLabels"
					:height="420" :interactive="true"
					:time-labels="chart.pointTimes" :x-ratios="chart.ratios" :label-ratios="chart.labelRatios"
					:label-points="chart.labelPointIndex" :free-pointer="period === 'today'" :range="period"
					:anchor-current="period === 'today'" />
				<view v-if="chart.xLabels.length === 0 && !pickerVisible" class="chart-state" @click="retryTrend">
					<image class="chart-state__icon" src="/static/icons/ic-clock-retry.png" mode="aspectFit" />
					<text class="chart-state__text">{{ chartError ? '走势加载失败，点击重试' : chartHint }}</text>
				</view>
			</view>
		</view>

		<view class="form">
			<view class="row" @click="openPicker">
				<text class="row__label">商品名称:</text>
				<view class="row__value">
					<text class="row__strong">{{ product ? product.name + ' ' + product.skuName : '选择商品' }}</text>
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
				<text class="row__sub">实时金价 ¥{{ livePriceText }} − ¥0.5</text>
			</view>
			<view class="row row--stack">
				<view class="row__top">
					<text class="row__label">结算总额:</text>
					<text class="row__strong">¥{{ total.toFixed(2) }}</text>
				</view>
				<text class="row__sub">回收单价 × 商品数量{{ weight > 0 ? '（' + weight + 'g）' : '' }}</text>
			</view>
			<view class="row row--stack">
				<view class="row__top">
					<text class="row__label">保证金（{{ depositPercent }}%）:</text>
					<text class="row__strong">¥{{ deposit.toFixed(2) }}</text>
				</view>
				<text class="row__sub">结算总额 × {{ depositPercent }}%，寄货前缴纳</text>
			</view>
		</view>

		<text class="note">{{ noteText }}</text>

		
		

		
	</view>
		</scroll-view>
		<view class="navwrap">
			<nav-bar title="回收申请" back-icon="/static/icons/ic-back-dark.png" bg="#FFFAF0" />
		</view>
		<view class="footbar">
			<view v-if="shortfall > 0" class="footbar__tip">
				<text>余额不足，还需充值 ¥{{ shortfall.toFixed(2) }}（当前余额 ¥{{ displayBalance.toFixed(2) }}）</text>
			</view>
			<view class="agree" @click="agreed = !agreed">
				<view class="agree__box" :class="{ 'is-on': agreed }">
					<text v-if="agreed" class="agree__tick">✓</text>
				</view>
				<text class="agree__text">阅读并签署</text>
				<text class="agree__link" @click.stop="openContract">《{{ contractTitle }}》</text>
			</view>
			<view class="submit" @click="submit">{{ shortfall > 0 ? '余额不足，去充值' : '立即预约' }}</view>
		</view>
		<view v-if="pickerVisible" class="picker-mask" @click="closePicker" @touchmove.stop.prevent />
		<view v-if="pickerVisible" class="picker" @touchmove.stop.prevent>
			<view class="picker__handle" />
			<text class="picker__title">选择回收商品</text>
			<text class="picker__sub">选择常用商品，或在列表底部手动输入克重</text>
			<scroll-view scroll-y class="picker__list" :show-scrollbar="false">
				<view v-for="item in products" :key="item.skuId" class="picker__row" @click="pickSkuId = item.skuId">
					<view class="picker__radio" :class="{ 'is-on': pickSkuId === item.skuId }" />
					<image class="picker__thumb" :src="item.image" mode="aspectFill" />
					<view class="picker__body">
						<text class="picker__name">{{ item.name }}</text>
						<text class="picker__gram">克重：<text class="picker__gram-num">{{ item.weight }}g</text></text>
					</view>
					<text class="picker__dep">10%定金：<text class="picker__dep-num">¥{{ money(pickerDeposit(item)) }}</text></text>
				</view>
				<view class="picker__row is-custom" @click="pickSkuId = 'custom'">
					<view class="picker__radio" :class="{ 'is-on': pickSkuId === 'custom' }" />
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
import { getRecycleProducts, confirmRecycle, createRecycleOrder, getRecycleConfig } from '@/api/recycle.js'
import coinChart from '@/components/coin-chart/index.vue'
import { getGoldTrend } from '@/api/coins.js'
import { buildChartData, emptyChart } from '@/utils/gold-chart.js'
import { fetchBalance } from '@/utils/balance.js'
import { createGoldPriceState, createGoldPriceController } from '@/utils/gold-price.js'
import { isMarketCheckSkipped } from '@/utils/market.js'

// 临时开关：为 true 时「立即预约」跳过实名认证校验（用户要求先放行，恢复时改回 false）
const SKIP_REALNAME = true

export default {
	components: { navBar, coinChart },
	data() {
		return {
			steps: [
				{ label: '选择商品', icon: '/static/icons/rcy-pick-v2.png' },
				{ label: '缴纳保证金', icon: '/static/icons/rcy-deposit-v2.png' },
				{ label: '寄客验货交收', icon: '/static/icons/rcy-ship-v2.png' },
				{ label: '以约定价结算', icon: '/static/icons/rcy-settle-v2.png' }
			],
			periods: [
				{ key: 'today', label: '今日' },
				{ key: '5d', label: '近5日' },
				{ key: '7d', label: '近7日' },
				{ key: '30d', label: '近30日' }
			],
			period: 'today',
			chart: { points: [], xLabels: [], labelRatios: null, labelPointIndex: null, pointTimes: [], ratios: [] },
			trend: null,
			clock: '',
			goldState: createGoldPriceState({ skipMarket: isMarketCheckSkipped() }),
			chartError: false,
			chartHint: '正在加载历史金价...',
			// 3.1 回收配置：保证金比例/服务费率/限额/收件信息/合同名
			config: {
				depositRatio: 10,
				serviceFeeRate: 0.1,
				deliverDays: 7,
				coolingMinutes: 10,
				orderMaxWeight: 0,
				dailyLimitWeight: 0,
				receiverName: '',
				receiverPhone: '',
				receiverAddress: '',
				contractTitle: '投资金条回收电子合同'
			},
			balance: 0,
			product: null,
			// 4.1 回收试算结果：有值时页面金额全部以接口为准，没有时退回本地估算
			trial: null,
			submitting: false,
			products: [],
			productsLoaded: false,
			pickerVisible: false,
			pickSkuId: null,
			customGram: '',
			quantity: 1,
			agreed: false,
			series: []
		}
	},
	computed: {
		// 试算成功后所有金额一律取接口值；未接入或试算失败时退回本地估算，页面仍可预览
		shortfall() {
			const need = Number(this.deposit || 0)
			const rest = Number(this.displayBalance || 0)
			return need > rest ? need - rest : 0
		},
		unitPrice() {
			return this.live > 0 ? Math.max(0, this.live - 0.5) : 0
		},
		live() {
			return Number(this.goldState.displayPrice) || 0
		},
		depositRatio() {
			if (this.trial && this.trial.depositRatio > 0) return Number(this.trial.depositRatio) / 100
			const pct = Number(this.config.depositRatio || 0)
			return (pct > 0 ? pct : 10) / 100
		},
		depositPercent() {
			return Math.round(this.depositRatio * 100)
		},
		weight() {
			if (!this.product) return 0
			return this.product.weight * this.quantity
		},
		total() {
			return this.unitPrice * this.weight
		},
		deposit() {
			return this.total * this.depositRatio
		},
		displayBalance() {
			if (this.trial) return Number(this.trial.balance || 0)
			return Number(this.balance || 0)
		},
		contractTitle() {
			return (this.trial && this.trial.contractTitle) || this.config.contractTitle || '投资金条回收电子合同'
		},
		livePriceText() {
			return Number(this.live) > 0 ? Number(this.live).toFixed(2) : '--'
		},
		liveColor() {
			return (this.goldState && this.goldState.priceColor) || '#9A9791'
		},
		noteText() {
			return '回收价 = 实时金价 − ¥0.5/克，随金价实时变化；预约后按约定价结算。'
		}
	},
	watch: {
		product() {
			this.scheduleTrial()
		},
		quantity() {
			this.scheduleTrial()
		},
		pickerVisible(val) {
			if (!val) this.$nextTick(() => this.refreshChart())
		}
	},
	created() {
		this.initGoldPrice()
	},
	onShow() {
		this.loadBalance()
		this.initGoldPrice().start()

		if (!requireLogin('/pages/recycle/apply/index')) return
		this.scheduleTrial()
	},
	onHide() {
		if (this._goldPrice) this._goldPrice.stop()
	},
	onReady() {
		this.tickClock()
		this._clockTimer = setInterval(() => this.tickClock(), 1000)
		this.loadChart()
		this.loadConfig()
		this._refresh = setInterval(() => {
			this.loadChart()
		}, 30000)
	},
	onUnload() {
		this._unloaded = true
		clearInterval(this._refresh)
		clearInterval(this._clockTimer)
		clearTimeout(this._trialTimer)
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
		refreshChart() {
			const chart = this.$refs && this.$refs.chart
			if (chart && typeof chart.refresh === 'function') chart.refresh()
		},
		tickClock() {
			const now = new Date()
			const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
			this.clock = `${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
			// 横轴刻度只由 utils/gold-chart.js 的 todayAxis 按真实时间生成，页面不再改写 xLabels
		},
		async loadConfig() {
			try {
				const cfg = await getRecycleConfig()
				if (this._unloaded) return
				this.config = cfg
			} catch (e) {
				// getRecycleConfig 内部已兜底，这里只防御
			}
		},
		async loadBalance() {
			try {
				const balance = await fetchBalance()
				this.balance = balance
			} catch (e) {
				this.balance = 0
			}
		},
		// 金价实时变动，试算做 300ms 防抖，避免连续点加减号时打一串请求
		scheduleTrial() {
			clearTimeout(this._trialTimer)
			this._trialTimer = setTimeout(() => this.refreshTrial(), 300)
		},
		async refreshTrial() {
			const product = this.product
			const num = this.quantity
			if (!product || !product.productId) {
				this.trial = null
				return
			}
			try {
				const trial = await confirmRecycle({ productId: product.productId, skuId: product.skuId, num })
				if (this._unloaded) return
				// 期间用户换了商品/改了件数就丢弃这次结果，避免旧价格覆盖新选择
				if (!this.product || this.product.skuId !== product.skuId || this.quantity !== num) return
				this.trial = trial
			} catch (error) {
				if (this._unloaded) return
				console.warn('[recycle] 试算失败，回退本地估算：', error && error.message)
				this.trial = null
			}
		},
		async loadChart() {
			const range = this.period
			try {
				const trend = await getGoldTrend(range)
				if (this._unloaded || this.period !== range) return
				this.trend = trend
				this.chartError = false
				const list = (trend && trend.points) || []
				if (!list.length) {
					this.chart = emptyChart(range, true)
					this.chartHint = trend ? '该周期暂无历史行情数据' : '正在加载历史金价...'
					return
				}
				this.chart = buildChartData(trend, range)
				this.chartHint = ''
				this.$nextTick(() => this.refreshChart())
			} catch (error) {
				console.warn('[recycle] 走势加载失败：', error && error.message)
				if (this._unloaded || this.period !== range) return
				this.chartError = true
				const hasChart = this.chart && this.chart.points && this.chart.points.length
				if (!hasChart) {
					this.chart = { points: [], xLabels: [], labelRatios: null, labelPointIndex: null, pointTimes: [], ratios: [] }
				}
				this.$nextTick(() => this.refreshChart())
			}
		},
		retryTrend() {
			if (!this.chartError) return
			this.chartError = false
			this.chartHint = '正在加载历史金价...'
			this.loadChart()
		},
		selectPeriod(key) {
			if (this.period === key) return
			this.period = key
			this.chart = { points: [], xLabels: [], labelRatios: null, labelPointIndex: null, pointTimes: [], ratios: [] }
			this.chartError = false
			this.chartHint = '正在加载历史金价...'
			this.loadChart()
		},
		async openPicker() {
			this.pickerVisible = true
			this.pickSkuId = this.product ? this.product.skuId : null
			this.customGram = this.product && this.product.isCustom ? String(this.product.weight) : ''
			if (!this.productsLoaded) await this.loadProducts()
		},
		async loadProducts() {
			try {
				const list = await getRecycleProducts()
				this.products = list
				this.productsLoaded = true
				if (!this.product && list.length) this.product = list[0]
				if (this.pickSkuId === null && this.product) this.pickSkuId = this.product.skuId
			} catch (error) {
				console.warn('[recycle] 可选回收商品加载失败：', error && error.message)
			}
		},
		closePicker() {
			this.pickerVisible = false
		},
		confirmProduct() {
			if (this.pickSkuId === 'custom') {
				const weight = Number(this.customGram)
				if (!weight || weight <= 0) {
					return uni.showToast({ title: '请输入克重', icon: 'none' })
				}
				this.product = {
					skuId: 'custom',
					name: '自定义克重',
					skuName: `${weight}g`,
					weight,
					image: '/pages/recycle/static/recycle-30g.png',
					depositAmount: 0,
					isCustom: true
				}
				this.pickerVisible = false
				return
			}
			const picked = this.products.find((item) => item.skuId === this.pickSkuId)
			if (!picked) {
				return uni.showToast({ title: '请选择回收商品', icon: 'none' })
			}
			this.product = picked
			this.pickerVisible = false
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		pickerDeposit(item) {
			if (this.unitPrice > 0) return this.unitPrice * item.weight * this.depositRatio
			return item.depositAmount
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
			if (!SKIP_REALNAME && !hasRealname()) {
				return uni.showModal({
					title: '需要实名认证',
					content: '完成实名认证后才可发起回收',
					confirmText: '去实名',
					success: (res) => {
						if (res.confirm) uni.navigateTo({ url: '/pages/recycle/realname/index' })
					}
				})
			}
			if (!this.agreed) return uni.showToast({ title: '请先阅读并签署回收合同', icon: 'none' })
			if (this.product.isCustom) {
				return uni.showToast({ title: '自定义克重暂不支持在线试算，请选择规格商品', icon: 'none' })
			}
			// 直接创建回收单（不再试算弹窗），随后进入独立支付密码页缴纳保证金
			this.submitting = true
			try {
				const created = await createRecycleOrder({
					productId: this.product.productId,
					skuId: this.product.skuId,
					num: this.quantity
				})
				const orderId = (created && created.orderId) || ''
				if (!orderId) throw new Error('回收单创建失败：接口未返回单号')
				const amount = Number((created && created.depositAmount) || (this.trial && this.trial.depositAmount) || 0)
				const balance = await fetchBalance()
				if (amount > balance) {
					uni.redirectTo({ url: '/pages/fund/wallet/recharge/index' })
					return
				}
				uni.navigateTo({
					url: `/pages/trade/pay-password/index?orderId=${encodeURIComponent(orderId)}&amount=${amount.toFixed(2)}&balance=${balance.toFixed(2)}`
				})
			} catch (error) {
				uni.showToast({ title: (error && error.message) || '创建回收单失败，请稍后重试', icon: 'none' })
			} finally {
				this.submitting = false
			}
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
	padding: 0 24rpx calc(240rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.steps {
	margin-top: 18rpx;
	display: flex;
	align-items: flex-start;
	padding: 20rpx 8rpx;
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
		width: 50rpx;
		height: 50rpx;
	}

	&__label {
		margin-top: 8rpx;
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
		border: 1rpx solid #F4F4F4;
		background: #F4F4F4;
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
			background: linear-gradient(180deg, #F3CB5A 0%, #E6B73A 100%);
			border-color: transparent;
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
		margin: 28rpx 0 8rpx;
	}

	&__time {
		font-size: 28rpx;
		color: #6B6B6B;
	}

	&__price {
		font-size: 32rpx;
		font-weight: 700;
		color: #333333;
	}

}

.chart-wrap {
	position: relative;
	height: 420rpx;
}

.chart-state {
	position: absolute;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	background: #FFFFFF;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
}

.chart-state__icon {
	width: 56rpx;
	height: 56rpx;
	margin-bottom: 18rpx;
}

.chart-state__text {
	font-size: 26rpx;
	color: #6F6B64;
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
	min-height: 86rpx;
	border-bottom: 1rpx solid #F2F1ED;

	&:last-child {
		border-bottom: 0;
	}

	&--stack {
		display: block;
		padding: 14rpx 0;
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
		margin-top: 4rpx;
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
		display: flex;
		align-items: center;
		justify-content: center;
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

	&__tick {
		font-size: 22rpx;
		line-height: 1;
		font-weight: 700;
		color: #FFFFFF;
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

		&::-webkit-scrollbar {
			display: none;
			width: 0;
			height: 0;
		}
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
