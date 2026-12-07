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
			<coin-chart :collapsed="chart.points.length === 0" :points="chart.points" :x-labels="chart.xLabels"
				:height="420" :interactive="true" :snap-to-labels="period !== 'today'"
				:time-labels="chart.pointTimes" :x-ratios="chart.ratios" :label-ratios="chart.labelRatios"
				:label-points="chart.labelPointIndex" :free-pointer="period === 'today'" />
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
				<text class="row__sub">{{ priceHint }}</text>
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
					<text class="row__label">保证金（{{ depositPercent }}%）:</text>
					<text class="row__strong">¥{{ deposit.toFixed(2) }}</text>
				</view>
				<text class="row__sub">结算总额 × {{ depositPercent }}%，寄货前缴纳</text>
			</view>
			<view v-if="trial" class="row row--stack">
				<view class="row__top">
					<text class="row__label">预估服务费:</text>
					<text class="row__strong">¥{{ serviceFee.toFixed(2) }}</text>
				</view>
				<text class="row__sub">仅展示，完成时按验收克重计收</text>
			</view>
		</view>

		<view v-if="receiverInfo" class="form">
			<view class="row row--stack">
				<view class="row__top">
					<text class="row__label">寄回地址:</text>
					<text class="row__strong">{{ receiverInfo.name }} {{ receiverInfo.phone }}</text>
				</view>
				<text class="row__sub">{{ receiverInfo.address }}</text>
			</view>
		</view>

		<text class="note">{{ noteText }}</text>

		<view class="footbar">
			<view v-if="shortfall > 0" class="footbar__tip">
				<text>余额不足，还需充值 ¥{{ shortfall.toFixed(2) }}（当前余额 ¥{{ displayBalance.toFixed(2) }}）</text>
			</view>
			<view class="agree" @click="agreed = !agreed">
				<view class="agree__box" :class="{ 'is-on': agreed }" />
				<text class="agree__text">阅读并签署</text>
				<text class="agree__link" @click.stop="openContract">《{{ contractTitle }}》</text>
			</view>
			<view class="submit" @click="submit">{{ shortfall > 0 ? '余额不足，去充值' : '立即预约' }}</view>
		</view>
		<view v-if="pickerVisible" class="picker-mask" @click="closePicker" />

		<view v-if="pickerVisible" class="picker">
			<view class="picker__handle" />
			<text class="picker__title">选择回收商品</text>
			<text class="picker__sub">选择常用商品，或在列表底部手动输入克重</text>
			<scroll-view scroll-y class="picker__list">
				<view v-for="item in products" :key="item.skuId" class="picker__row" @click="pickSkuId = item.skuId">
					<view class="picker__radio" :class="{ 'is-on': pickSkuId === item.skuId }" />
					<image class="picker__thumb" :src="item.image" mode="aspectFill" />
					<view class="picker__body">
						<text class="picker__name">{{ item.name }}</text>
						<text class="picker__gram">克重：<text class="picker__gram-num">{{ item.weight }}g</text></text>
					</view>
					<text class="picker__dep">10%定金：<text class="picker__dep-num">¥{{ money(item.depositAmount || unitPrice * item.weight * depositRatio) }}</text></text>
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

		<view v-if="quoteVisible" class="qmask" @click="closeQuote" />

		<view v-if="quoteVisible && quote" class="qsheet">
			<view class="qsheet__bar" />
			<text class="qsheet__title">回收试算结果</text>
			<text class="qsheet__sub">POST /gold/recycle/confirm</text>
			<scroll-view scroll-y class="qsheet__body">
				<view class="qsheet__row"><text class="qsheet__k">商品</text><text class="qsheet__v">{{ quote.productName || '—' }}</text></view>
				<view class="qsheet__row"><text class="qsheet__k">规格</text><text class="qsheet__v">{{ quote.skuName || '—' }}</text></view>
				<view class="qsheet__row"><text class="qsheet__k">件数</text><text class="qsheet__v">{{ quote.num }}</text></view>
				<view class="qsheet__row"><text class="qsheet__k">申报克重</text><text class="qsheet__v">{{ quote.weight }}g</text></view>
				<view class="qsheet__row"><text class="qsheet__k">约定回收价</text><text class="qsheet__v">¥{{ money(quote.recyclePrice) }}/克</text></view>
				<view class="qsheet__row"><text class="qsheet__k">结算总额</text><text class="qsheet__v">¥{{ money(quote.settleTotal) }}</text></view>
				<view class="qsheet__row"><text class="qsheet__k">保证金比例</text><text class="qsheet__v">{{ quote.depositRatio }}%</text></view>
				<view class="qsheet__row"><text class="qsheet__k">保证金</text><text class="qsheet__v">¥{{ money(quote.depositAmount) }}</text></view>
				<view class="qsheet__row"><text class="qsheet__k">服务费率</text><text class="qsheet__v">{{ quote.serviceFeeRate }}%</text></view>
				<view class="qsheet__row"><text class="qsheet__k">预估服务费</text><text class="qsheet__v">¥{{ money(quote.serviceFeeEstimate) }}</text></view>
				<view class="qsheet__row"><text class="qsheet__k">当前余额</text><text class="qsheet__v">¥{{ money(quote.balance) }}</text></view>
				<view class="qsheet__row"><text class="qsheet__k">还需充值</text><text class="qsheet__v">¥{{ money(quote.needRecharge) }}</text></view>
				<view class="qsheet__row qsheet__row--stack">
					<text class="qsheet__k">寄送信息</text>
					<text class="qsheet__v">{{ quote.receiverName }} {{ quote.receiverPhone }}</text>
					<text class="qsheet__v qsheet__v--sub">{{ quote.receiverAddress }}</text>
				</view>
				<view class="qsheet__row"><text class="qsheet__k">合同名称</text><text class="qsheet__v">{{ quote.contractTitle || '—' }}</text></view>
			</scroll-view>
			<view v-if="submitError" class="qsheet__error">{{ submitError }}</view>
			<view class="qsheet__actions">
				<view v-if="quote.needRecharge > 0" class="qsheet__btn is-ghost" @click="goRecharge">去充值</view>
				<view class="qsheet__btn is-main" :class="{ 'is-disabled': submitting }" @click="submitOrder">
					{{ submitting ? '提交中…' : '确认提交' }}
				</view>
			</view>
		</view>

		<view v-if="pwdVisible" class="psheet">
			<view class="psheet__mask" @click="closePwd" />
			<view class="psheet__panel">
				<text class="psheet__title">请输入支付密码</text>
				<text class="psheet__label">支付保证金</text>
				<text class="psheet__amount">¥{{ money(payAmount) }}</text>
				<text v-if="pwdError" class="psheet__error">{{ pwdError }}</text>
				<view class="psheet__dots">
					<view v-for="n in dotIndexes" :key="n" class="psheet__dot" :class="{ 'is-on': pwd.length >= n }" />
				</view>
				<text class="psheet__hint">演示密码 123456（设置页可改）</text>
				<view class="psheet__keys">
					<view v-for="k in pwdKeys" :key="k.v" class="psheet__key" :class="{ 'is-blank': k.v === '' }" @click="pressKey(k.v)">{{ k.t }}</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { requireLogin, hasRealname } from '@/utils/guard.js'
import { getRecycleProducts, confirmRecycle, createRecycleOrder, payRecycleOrder, getRecycleConfig, getRecyclePrice } from '@/api/recycle.js'
import coinChart from '@/components/coin-chart/index.vue'
import { getGoldTrend } from '@/api/coins.js'
import { buildChartData, emptyChart } from '@/utils/gold-chart.js'
import { getMine } from '@/api/mine.js'

// 临时开关：为 true 时「立即预约」跳过实名认证校验（用户要求先放行，恢复时改回 false）
const SKIP_REALNAME = true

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
			chart: { points: [], xLabels: [], labelRatios: null, labelPointIndex: null, pointTimes: [], ratios: [] },
			trend: null,
			clock: '',
			live: 781.37,
			// 3.2 当前回收价（后台实时金价，无点差）
			recyclePrice: 0,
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
			// 点击「立即预约」后展示的接口返回弹窗
			quote: null,
			quoteVisible: false,
			submitting: false,
			// 确认提交（4.2 create → 密码 → 4.3 pay）
			submitError: '',
			orderId: '',
			pwdVisible: false,
			pwd: '',
			pwdError: '',
			payAmount: 0,
			dotIndexes: [1, 2, 3, 4, 5, 6],
			pwdKeys: [
				{ v: '1', t: '1' }, { v: '2', t: '2' }, { v: '3', t: '3' },
				{ v: '4', t: '4' }, { v: '5', t: '5' }, { v: '6', t: '6' },
				{ v: '7', t: '7' }, { v: '8', t: '8' }, { v: '9', t: '9' },
				{ v: '', t: '' }, { v: '0', t: '0' }, { v: 'del', t: '⌫' }
			],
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
			if (this.trial) return Number(this.trial.needRecharge || 0)
			const need = Number(this.deposit || 0)
			const rest = Number(this.displayBalance || 0)
			return need > rest ? need - rest : 0
		},
		unitPrice() {
			if (this.trial) return Number(this.trial.recyclePrice || 0)
			if (this.recyclePrice > 0) return this.recyclePrice
			return Math.max(0, this.live)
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
			if (this.trial) return Number(this.trial.weight || 0)
			if (!this.product) return 0
			return this.product.weight * this.quantity
		},
		total() {
			if (this.trial) return Number(this.trial.settleTotal || 0)
			return this.unitPrice * this.weight
		},
		deposit() {
			if (this.trial) return Number(this.trial.depositAmount || 0)
			return this.total * this.depositRatio
		},
		serviceFee() {
			return this.trial ? Number(this.trial.serviceFeeEstimate || 0) : 0
		},
		displayBalance() {
			if (this.trial) return Number(this.trial.balance || 0)
			return Number(this.balance || 0)
		},
		contractTitle() {
			return (this.trial && this.trial.contractTitle) || this.config.contractTitle || '投资金条回收电子合同'
		},
		// 有试算结果时界面价一律以接口 P0 为准，文案不再写死「实时金价 − 0.5」以免和接口值打架
		priceHint() {
			if (this.trial) return '约定回收价，随金价实时变化'
			if (this.recyclePrice > 0) return '当前回收价，随金价实时变化'
			return '当前回收价加载中…'
		},
		receiverInfo() {
			const t = this.trial || {}
			const c = this.config || {}
			const address = t.receiverAddress || c.receiverAddress
			if (!address) return null
			return {
				name: t.receiverName || c.receiverName,
				phone: t.receiverPhone || c.receiverPhone,
				address
			}
		},
		noteText() {
			if (this.trial) return '回收价按提交时的实时金价约定，随金价实时变化；预约后按约定价结算。'
			return '回收价按后台实时金价计算（无点差），随金价实时变化；预约后按约定价结算。'
		}
	},
	watch: {
		product() {
			this.scheduleTrial()
		},
		quantity() {
			this.scheduleTrial()
		}
	},
	onShow() {
			this.loadBalance()

		if (!requireLogin('/pages/recycle/apply/index')) return
		this.scheduleTrial()
	},
	onReady() {
		this.tickClock()
		this._clockTimer = setInterval(() => this.tickClock(), 1000)
		this.loadChart()
		this.loadConfig()
		this.loadPrice()
		this._refresh = setInterval(() => {
			this.loadChart()
			this.loadPrice()
		}, 30000)
	},
	onUnload() {
		this._unloaded = true
		clearInterval(this._refresh)
		clearInterval(this._clockTimer)
		clearTimeout(this._trialTimer)
	},
	methods: {
		tickClock() {
			const now = new Date()
			const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
			this.clock = `${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
			// 横轴 5 个刻度只由 utils/gold-chart.js 的 todayAxis 生成，页面不再改写 xLabels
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
		async loadPrice() {
			const price = await getRecyclePrice()
			if (this._unloaded) return
			if (price > 0) this.recyclePrice = price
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
			try {
				const trend = await getGoldTrend(this.period)
				if (this._unloaded) return
				this.trend = trend
				this.chart = buildChartData(trend, this.period)
				const list = (trend && trend.points) || []
				const last = list.length ? list[list.length - 1] : null
				// 只有「今日」的末点才代表实时金价；多日末点是当日收盘价，不能用来改回收价
				if (this.period === 'today' && last && Number(last.price) > 0) this.live = Number(last.price)
			} catch (error) {
				console.warn('[recycle] 走势加载失败：', error && error.message)
				this.chart = emptyChart(this.period)
			}
		},
		selectPeriod(key) {
			if (this.period === key) return
			this.period = key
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
		goRecharge() {
			this.quoteVisible = false
			uni.navigateTo({ url: '/pages/wallet/recharge/index' })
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
					image: '/static/images/gold/recycle-30g.png',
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
						if (res.confirm) uni.navigateTo({ url: '/pages/realname/index' })
					}
				})
			}
			if (!this.agreed) return uni.showToast({ title: '请先阅读并签署回收合同', icon: 'none' })
			if (this.product.isCustom) {
				return uni.showToast({ title: '自定义克重暂不支持在线试算，请选择规格商品', icon: 'none' })
			}
			// 点击「立即预约」调用 4.1 回收试算，并把返回结果弹窗展示
			this.submitting = true
			try {
				const quote = await confirmRecycle({
					productId: this.product.productId,
					skuId: this.product.skuId,
					num: this.quantity
				})
				if (!quote) {
					return uni.showToast({ title: '试算失败，请稍后重试', icon: 'none' })
				}
				this.trial = quote
				this.quote = quote
				this.quoteVisible = true
			} catch (error) {
				uni.showToast({ title: (error && error.message) || '试算失败，请稍后重试', icon: 'none' })
			} finally {
				this.submitting = false
			}
		},
		closeQuote() {
			if (this.submitting) return
			this.quoteVisible = false
		},
		// 确认提交：4.2 创建回收单 → 输入支付密码 → 4.3 缴纳保证金
		async submitOrder() {
			if (this.submitting || !this.quote) return
			if (this.submitError) this.submitError = ''
			this.submitting = true
			try {
				const created = await createRecycleOrder({
					productId: this.quote.productId || (this.product && this.product.productId),
					skuId: this.quote.skuId,
					num: this.quote.num || this.quantity
				})
				this.orderId = (created && created.orderId) || ''
				if (!this.orderId) throw new Error('回收单创建失败：接口未返回单号')
				this.payAmount = Number((created && created.depositAmount) || this.quote.depositAmount || 0)
				this.openPwd()
			} catch (error) {
				this.submitError = (error && error.message) || '创建回收单失败，请稍后重试'
			} finally {
				this.submitting = false
			}
		},
		openPwd() {
			this.pwd = ''
			this.pwdError = ''
			this.pwdVisible = true
		},
		closePwd() {
			if (this.submitting) return
			this.pwdVisible = false
			this.pwd = ''
			this.pwdError = ''
		},
		pressKey(key) {
			if (this.submitting) return
			if (key === '') return
			if (key === 'del') {
				this.pwd = this.pwd.slice(0, -1)
				this.pwdError = ''
				return
			}
			if (this.pwd.length >= 6) return
			this.pwd += key
			this.pwdError = ''
			if (this.pwd.length === 6) this.submitPay()
		},
		async submitPay() {
			if (!this.orderId) return
			// 支付密码当前为本地校验，后端接入 /user/pay_pwd/check 后可替换
			const saved = uni.getStorageSync('gold_pay_pwd') || '123456'
			if (this.pwd !== String(saved)) {
				this.pwdError = '支付密码错误，请重新输入'
				this.pwd = ''
				return
			}
			this.submitting = true
			try {
				const paid = await payRecycleOrder({ orderId: this.orderId, password: this.pwd })
				this.pwdVisible = false
				this.quoteVisible = false
				this.pwd = ''
				this.pwdError = ''
				uni.showToast({ title: '预约成功，单号 ' + ((paid && paid.orderId) || this.orderId), icon: 'none', duration: 2500 })
			} catch (error) {
				const message = (error && error.message) || '缴纳保证金失败'
				this.pwdVisible = false
				this.pwd = ''
				this.submitError = message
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



/* 回收试算结果弹窗（点击「立即预约」后展示接口返回） */
 .qmask {
	position: fixed;
	left: 0;
	top: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.45);
	z-index: 310;
}

.qsheet {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 311;
	display: flex;
	flex-direction: column;
	max-height: 86vh;
	padding: 16rpx 28rpx calc(24rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	border-radius: 28rpx 28rpx 0 0;
	animation: qsheet-in 0.24s ease-out;

	&__bar {
		width: 72rpx;
		height: 8rpx;
		margin: 0 auto 14rpx;
		border-radius: 4rpx;
		background: #EDE7DA;
	}

	&__title {
		display: block;
		text-align: center;
		font-size: 34rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__sub {
		display: block;
		margin-top: 6rpx;
		text-align: center;
		font-size: 22rpx;
		color: #B0A99C;
	}

	&__body {
		flex: 1 1 auto;
		min-height: 0;
		max-height: 62vh;
		margin-top: 16rpx;
	}

	&__row {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		padding: 14rpx 0;
		border-bottom: 1rpx solid #F5F1E9;

		&--stack {
			flex-direction: column;
		}
	}

	&__k {
		font-size: 26rpx;
		color: #8B8378;
	}

	&__v {
		margin-left: 24rpx;
		font-size: 26rpx;
		color: #2B2B2B;
		text-align: right;

		&--sub {
			margin-left: 0;
			margin-top: 6rpx;
			font-size: 24rpx;
			color: #8B8378;
			text-align: left;
		}
	}

	&__error {
		margin-top: 16rpx;
		padding: 16rpx 20rpx;
		border-radius: 12rpx;
		background: #FDECEA;
		font-size: 24rpx;
		line-height: 1.5;
		color: #C0392B;
	}

	&__actions {
		display: flex;
		align-items: center;
		margin-top: 20rpx;
	}

	&__btn {
		flex: 1;
		height: 88rpx;
		line-height: 88rpx;
		text-align: center;
		border-radius: 44rpx;
		font-size: 30rpx;

		& + & {
			margin-left: 20rpx;
		}

		&.is-ghost {
			border: 1rpx solid #E8DEC8;
			background: #FFFFFF;
			color: #4A443B;
		}

		&.is-main {
			background: linear-gradient(180deg, #F8D27E 0%, #E9AB17 100%);
			color: #2A1A08;
			font-weight: 600;
		}

		&.is-disabled {
			opacity: 0.6;
		}
	}
}

.psheet {
	position: fixed;
	left: 0;
	top: 0;
	right: 0;
	bottom: 0;
	z-index: 320;
	display: flex;
	align-items: flex-end;

	&__mask {
		position: absolute;
		left: 0;
		top: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.45);
	}

	&__panel {
		position: relative;
		width: 100%;
		padding: 36rpx 28rpx calc(24rpx + env(safe-area-inset-bottom));
		background: #FFFFFF;
		border-radius: 28rpx 28rpx 0 0;
		animation: qsheet-in 0.24s ease-out;
	}

	&__title {
		display: block;
		text-align: center;
		font-size: 34rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__label {
		display: block;
		margin-top: 20rpx;
		text-align: center;
		font-size: 24rpx;
		color: #8B8378;
	}

	&__amount {
		display: block;
		margin-top: 6rpx;
		text-align: center;
		font-size: 56rpx;
		font-weight: 700;
		letter-spacing: 1rpx;
		color: #2B2B2B;
	}

	&__error {
		display: block;
		margin-top: 10rpx;
		text-align: center;
		font-size: 24rpx;
		color: #C0392B;
	}

	&__dots {
		display: flex;
		justify-content: space-between;
		width: 560rpx;
		margin: 24rpx auto 0;
	}

	&__dot {
		position: relative;
		width: 80rpx;
		height: 88rpx;
		border: 1rpx solid #EDE7DA;
		border-radius: 12rpx;
		background: #FFFCF5;

		&.is-on::after {
			content: '';
			position: absolute;
			left: 50%;
			top: 50%;
			width: 16rpx;
			height: 16rpx;
			margin: -8rpx 0 0 -8rpx;
			border-radius: 50%;
			background: #2B2B2B;
		}
	}

	&__hint {
		display: block;
		margin-top: 14rpx;
		text-align: center;
		font-size: 22rpx;
		color: #B0A99C;
	}

	&__keys {
		display: flex;
		flex-wrap: wrap;
		overflow: hidden;
		margin-top: 20rpx;
		border-radius: 16rpx;
		background: #F6F5F2;
	}

	&__key {
		width: 33.3333%;
		height: 100rpx;
		line-height: 100rpx;
		text-align: center;
		font-size: 40rpx;
		color: #2B2B2B;
		background: #FFFFFF;
		border-top: 1rpx solid #EFE9DC;
		border-right: 1rpx solid #EFE9DC;

		&:nth-child(3n) {
			border-right: 0;
		}

		&:nth-child(-n + 3) {
			border-top: 0;
		}

		&.is-blank {
			background: #F6F5F2;
		}
	}
}

@keyframes qsheet-in {
	from {
		transform: translateY(100%);
	}

	to {
		transform: translateY(0);
	}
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