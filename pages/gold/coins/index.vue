<template>
	<view class="page">
		<view class="top" :style="topStyle">
			<view v-if="isGold" class="top__price" :class="{ 'is-flash': flashing, 'is-tick': pricePulse }">
				<text class="top__price-sign" :style="{ color: priceColor }">¥</text>
				<text class="top__price-value" :style="{ color: priceColor }">{{ priceText }}</text>
				<text class="top__price-unit" :style="{ color: priceColor }">/g</text>
			</view>
			<view v-if="stale" class="top__tags">
				<text class="top__tag">行情延迟</text>
			</view>
			<text class="top__title">金币</text>
		</view>

		<view v-if="loading" class="loading">商品数据加载中…</view>

		<view v-else class="specs">
			<view v-for="gram in coin.specs" :key="gram" class="specs__item"
				:class="{ 'is-active': gram === activeGram }" @click="selectGram(gram)">
				{{ gram }}g
			</view>
		</view>

		<view class="hero-wrap">
			<swiper class="hero" :current="heroIndex" :autoplay="false" :circular="true" :duration="240"
				@change="onHeroChange">
				<swiper-item v-for="gram in coin.specs" :key="gram" class="hero__item">
					<image class="hero__img" :src="specImage(gram)" mode="aspectFill" @load="onHeroLoad" />
				</swiper-item>
			</swiper>
			<view class="hero__rule" @click="openRule">规则说明</view>
		</view>

		<text class="name">黄金首饰现货销售商城</text>

		<view class="quote">
			<view class="quote__hr quote__hr--top" />
			<view class="quote__hr quote__hr--bottom" />
			<view class="quote__cell">
				<text class="quote__label">定金</text>
				<text class="quote__sign">¥</text>
				<text class="quote__value">{{ quote.deposit }}</text>
			</view>
			<view class="quote__line" />
			<view class="quote__cell">
				<text class="quote__label">工费</text>
				<text class="quote__sign">¥</text>
				<text class="quote__value">{{ laborText }}/g</text>
			</view>
		</view>

		<view class="quote-gap" />

		<view class="periods">
			<view v-for="item in periods" :key="item" class="periods__item"
				:class="{ 'is-active': item === period }" @click="selectPeriod(item)">
				{{ item }}
			</view>
		</view>

		<view class="chart-head">
			<text class="chart-head__time">{{ chartTime }}</text>
			<view class="chart-head__right">
				<text class="chart-head__price" :style="{ color: priceColor }">¥{{ priceText }}</text>
			</view>
		</view>
		<view class="chart-wrap">
			<coin-chart ref="chart" v-show="!overlayOpen" :collapsed="false" :points="chart.points" :x-labels="chart.xLabels"
				:height="500" :interactive="true" :time-labels="chart.pointTimes" :x-ratios="chart.ratios"
				:label-ratios="chart.labelRatios" :label-points="chart.labelPointIndex"
				:free-pointer="rangeDays() === 1" :range="periodKey"
				:anchor-current="periodKey === 'today'" />
			<view v-if="chart.xLabels.length === 0" class="chart-state" @click="retryTrend">
				<image class="chart-state__icon" src="/static/icons/ic-clock-retry.png" mode="aspectFit" />
				<text class="chart-state__text">{{ chartError ? '走势加载失败，点击重试' : chartHint }}</text>
			</view>
		</view>

		<text class="section-title">商品详情</text>
		<view class="section-line" />
		<image v-for="(img, index) in detailList" :key="index" class="detail" :src="img" mode="widthFix" lazy-load />

		<view class="hold" />

		<view class="buy">
			<view class="buy__btn" @click="buy">
				<text class="buy__main">立即购买</text>
				<text class="buy__sub">Buy Now</text>
			</view>
		</view>

		<view v-if="showClosed" class="closed-mask">
			<view class="closed">
				<text class="closed__title">请在以下时间段订购，很抱歉，给您带来的不便敬请谅解</text>
				<view class="closed__card">
					<view class="closed__row">
						<text class="closed__label">开市时间：</text>
						<text class="closed__value">周一至周五开市</text>
						<text class="closed__tip">（周六、日休市）</text>
					</view>
					<view class="closed__row closed__row--time">
						<text class="closed__label">全天：</text>
						<text class="closed__time">09:30~23:30</text>
					</view>
					<view class="closed__hr" />
					<text class="closed__now">现在休市中</text>
				</view>
				<view class="closed__btn" @click="showClosed = false">我知道了</view>
			</view>
		</view>


		<view v-if="showRealnameTip" class="rn-mask">
			<view class="rn">
				<text class="rn__title">提示</text>
				<view class="rn__text">
					<text class="rn__text-line">系统检测到您尚未完成实名认证，</text>
					<text class="rn__text-line">请先完成认证!</text>
				</view>
				<view class="rn__actions">
					<view class="rn__btn rn__btn--ghost" @click="showRealnameTip = false">取消</view>
					<view class="rn__btn rn__btn--primary" @click="goRealname">去实名</view>
				</view>
			</view>
		</view>

		<view v-if="showRule" class="rule-mask" @click="closeRule" @touchmove.stop.prevent>
			<view class="rule-dialog" @click.stop @touchmove.stop.prevent>
				<text class="rule-dialog__title">金币订购规则</text>
				<text class="rule-dialog__body">选择金币克重后，订购金价、工费、定金及订单总额均以后端实时结算结果为准。</text>
				<view class="rule-dialog__line" />
				<view class="rule-dialog__btn" @click="closeRule">确定</view>
			</view>
		</view>

		<buy-sheet
			:visible="buyVisible"
			:coin="coin"
			:gram="activeGram"
			:image="specImage(activeGram)"
			@close="buyVisible = false"
			@gram-change="selectGram"
			@confirm="onBuyConfirm"
		/>

		<page-footer active="coins" />
	</view>
</template>

<script>
import pageFooter from '@/components/page-footer/index.vue'
import coinChart from '@/components/coin-chart/index.vue'
import buySheet from '@/components/buy-sheet/index.vue'
import { getCoin, getGoldPrice, getGoldTrend, coinQuote } from '@/api/coins.js'
import { buildChartData, emptyChart } from '@/utils/gold-chart.js'
import { requireLogin, canBuyNow } from '@/utils/guard.js'
import { isMarketAllowed, isMarketCheckSkipped } from '@/utils/market.js'
import { getRealname, REALNAME_STATUS } from '@/api/realname.js'
import { getStatusBarHeight, navBarStyle } from '@/utils/nav-metrics.js'

export default {
	components: { pageFooter, coinChart, buySheet },
	data() {
		return {
			coin: { price: 0, laborFee: 0, depositRatio: 0, specs: [], specMap: {}, detailImages: [], gold: null },
			activeGram: 30,
			periods: ['今日', '近5日', '近7日', '近30日'],
			period: '今日',
			loading: true,
			showRule: false,
			showClosed: false,
			showRealnameTip: false,
			buyVisible: false,
			realnameChecking: false,
			detailReady: false,
			gold: null,
			flashing: false,
			trend: null,
			trendRange: '',
			trendTs: 0,
			chart: { points: [], xLabels: [], pointTimes: [], ratios: [] },
			chartTime: '--',
			chartPrice: '--',
			displayPrice: 0,
			priceDir: 0,
			pricePulse: false,
			chartHint: '正在加载历史金价...',
			chartError: false,
			// 与 components/nav-bar 一致：状态栏高度取真机像素，小程序里 CSS 变量 --status-bar-height 不可用
			statusBarHeight: 0
		}
	},
	created() {
		this.statusBarHeight = getStatusBarHeight()
	},
	computed: {
		topStyle() {
			return navBarStyle(this.statusBarHeight)
		},
		overlayOpen() {
			return this.showClosed || this.showRealnameTip || this.showRule || this.buyVisible
		},
		heroIndex() {
			const list = (this.coin && this.coin.specs) || []
			const i = list.map(Number).indexOf(Number(this.activeGram))
			return i < 0 ? 0 : i
		},
		// 详情长图体积大（每张 ~1.2MB），等首图加载完再挂载，避免和首图抢带宽
		detailList() {
			return this.detailReady ? this.coin.detailImages : []
		},
		priceText() {
			if (Number(this.displayPrice) > 0) return Number(this.displayPrice).toFixed(2)
			if (this.gold && this.gold.priceStr) return this.gold.priceStr
			return Number(this.coin.price || 0).toFixed(2)
		},
		laborText() {
			return Number(this.quote.fee || 0).toFixed(2)
		},
		quote() {
			const q = coinQuote(this.activeGram, this.coin)
			if (this.isGold !== false && Number(this.displayPrice) > 0) {
				const total = (Number(this.displayPrice) + Number(q.fee || 0)) * Number(this.activeGram || 0)
				const deposit = Math.round(((total * Number(q.ratio || 0)) / 100) * 100) / 100
				return Object.assign({}, q, { total: Math.round(total * 100) / 100, deposit })
			}
			return q
		},
		periodKey() {
			const map = { 今日: 'today', 近5日: '5d', 近7日: '7d', 近30日: '30d' }
			return map[this.period] || 'today'
		},
		isToday() {
			return this.periodKey === 'today'
		},
		skipMarket() {
			return isMarketCheckSkipped()
		},
		isTrading() {
			if (this.skipMarket) return true
			if (!this.gold || typeof this.gold.isTrading !== 'boolean') return true
			return this.gold.isTrading
		},
		stale() {
			return !!(this.gold && this.gold.stale)
		},
		isGold() {
			return this.coin.isGold !== false
		},
		priceColor() {
			if (this.priceDir === 1) return '#D74842'
			if (this.priceDir === -1) return '#00A870'
			const change = this.gold ? Number(this.gold.change) : 0
			// 平盘（正好 0）用中性深色，涨红跌绿
			if (change === 0) return '#34342A'
			return change < 0 ? '#00A870' : '#D74842'
		}
	},
	onLoad() {
		uni.$on('coins:set-gram', this.onSheetGram)
	},
	onShow() {
		this.load()
		this.startClock()
		this.startPolling()
		this.startTrendTimer()
		// 从后台/别的页面回来时，画布可能被系统回收：补两次重绘（覆盖慢设备首帧）
		this._showTimers = this._showTimers || []
		this._showTimers.push(setTimeout(() => this.refreshChart(), 120))
		this._showTimers.push(setTimeout(() => this.refreshChart(), 800))
		if (this.gold && this.gold.isTrading === false && !this.skipMarket) this.startMarketRecovery()
	},
	onHide() {
		this.stopClock()
		this.stopPolling()
		this.stopTrendTimer()
		this.stopPriceRoll()
		this.clearShowTimers()
		this.stopMarketRecovery()
	},
	onUnload() {
		this.stopClock()
		this.stopPolling()
		this.stopTrendTimer()
		this.stopPriceRoll()
		this.clearShowTimers()
		this.stopMarketRecovery()
		clearTimeout(this.detailTimer)
		clearTimeout(this.detailFallback)
		uni.$off('coins:set-gram', this.onSheetGram)
	},
	watch: {
		overlayOpen(val) {
			// 弹窗关闭后图表重新显示，强制重绘一次，避免隐藏期间位图被系统丢弃
			if (!val) this.$nextTick(() => this.refreshChart())
		}
	},
	methods: {
		refreshChart() {
			const chart = this.$refs && this.$refs.chart
			if (chart && typeof chart.refresh === 'function') chart.refresh()
		},
		// 首图就绪后再加载详情长图（失败也兜底放行，别一直空着）
		onHeroLoad() {
			if (this.detailReady) return
			clearTimeout(this.detailTimer)
			clearTimeout(this.detailFallback)
			this.detailTimer = setTimeout(() => {
				this.detailReady = true
			}, 250)
		},
		async load() {
			try {
				this.loading = true
				this.coin = await getCoin()
				this.loading = false
				this.applyGold(this.coin.gold)
				// 首图正常会触发 onHeroLoad；异常时兜底 8 秒后也放行详情图
				clearTimeout(this.detailFallback)
				this.detailFallback = setTimeout(() => {
					this.detailReady = true
				}, 8000)
				this.loadTrend()
			} catch (e) {
				this.loading = false
				this.detailReady = true
				console.warn('[coins] 商品详情加载失败', e && (e.message || e.errMsg || e))
				uni.showToast({ title: '数据加载失败，请稍后重试', icon: 'none' })
			}
		},
		openRule() {
			this.showRule = true
		},
		closeRule() {
			this.showRule = false
		},
		specImage(gram) {
			const spec = this.coin.specMap && this.coin.specMap[gram]
			return (spec && spec.image) || (this.coin.images && this.coin.images[0]) || ''
		},
		applyGold(gold) {
			if (!gold) return
			const prev = this.gold || {}
			// 只挑出真正变化的字段，全部相同则不触发渲染
			const fields = [
				'price', 'priceStr', 'change', 'changeStr', 'changeRate', 'changeRateStr',
				'open', 'preClose', 'high', 'low', 'updatedAt', 'isTrading', 'stale', 'serverTime'
			]
			let dirty = false
			const next = Object.assign({}, prev)
			fields.forEach((key) => {
				if (gold[key] !== prev[key]) {
					next[key] = gold[key]
					dirty = true
				}
			})
			if (!dirty) return
			const closed = gold.isTrading === false && !this.skipMarket
			const priceChanged = gold.price !== prev.price
			this.gold = next
			if (closed) {
				// 休市：停实时金价轮询与走势定时器，金价改由「今日」走势最后一个点决定
				this.stopPolling()
				this.stopTrendTimer()
				this.loadClosedPrice()
				this.$nextTick(() => this.refreshChart())
				this.startMarketRecovery()
				return
			}
			if (!this.displayPrice && Number(gold.price) > 0) this.setPriceInstant(gold.price)
			if (priceChanged) {
				this.coin.price = Number(gold.price) || this.coin.price
				this.chartPrice = Number(gold.price || 0).toFixed(2)
				this.rollPrice(Number(gold.price) || 0)
				this.flashPrice()
			}
			// 今日走势 10 秒刷新一次，多日区间 60 秒一次（休市则完全不刷新）
			if (this.trendTs && Date.now() - this.trendTs > this.trendTtl()) {
				this.loadTrend(true)
			}
		},
		// 休市金价：「今日」走势最后一个点；今日没有数据则按 0 显示
		async loadClosedPrice() {
			if (this._closedLoading) return
			this._closedLoading = true
			try {
				let points = this.trendRange === 'today' && this.trend ? this.trend.points : null
				if (!points) {
					const raw = await getGoldTrend('today')
					points = (raw && raw.points) || []
				}
				const last = points && points.length ? Number(points[points.length - 1].price) || 0 : 0
				this.coin.price = last
				this.chartPrice = last.toFixed(2)
				this.setPriceInstant(last)
			} catch (e) {
				console.warn('[coins] 休市金价读取失败', e && (e.message || e.errMsg || e))
				this.coin.price = 0
				this.chartPrice = '0.00'
			} finally {
				this._closedLoading = false
			}
		},
		// 金价滚动动画：起点=当前显示值，终点=最新真实价；新目标到来时从当前显示值续滚
		rollPrice(target) {
			this.stopHeartbeat()
			const to = Number(target) || 0
			if (!to) return
			if (!this.displayPrice) {
				this.displayPrice = Number(to.toFixed(2))
				this.priceDir = 0
				return
			}
			const from = Number(this.displayPrice) || 0
			if (Math.abs(to - from) < 0.005) {
				this.displayPrice = Number(to.toFixed(2))
				return
			}
			this.priceDir = to > from ? 1 : -1
			this.animatePrice(from, to)
		},
		setPriceInstant(value) {
			this.stopPriceRoll()
			const v = Number(value) || 0
			this.displayPrice = Number(v.toFixed(2))
			this.priceDir = 0
		},
		animatePrice(from, to) {
			this.stopPriceRoll()
			// 跳动：按 0.01 逐格跳（差距大时按块跳），每格间隔 40~120ms，总时长约 1s
			const diff = Math.abs(Number(to) - Number(from))
			const stepSize = Math.max(0.01, Number((diff / 30).toFixed(2)))
			const ticks = Math.max(1, Math.ceil(diff / stepSize))
			const interval = Math.min(120, Math.max(40, Math.round(1000 / ticks)))
			const dir = Number(to) > Number(from) ? 1 : -1
			const base = Number(from)
			const target = Number(to)
			this.pulsePrice()
			let i = 0
			const step = () => {
				i += 1
				const value = i >= ticks ? target : base + dir * stepSize * i
				this.displayPrice = Number(value.toFixed(2))
				if (i < ticks) {
					this._priceRoll = { type: 'timer', id: setTimeout(step, interval) }
				} else {
					this.displayPrice = Number(target.toFixed(2))
					this._priceRoll = null
				}
			}
			this._priceRoll = { type: 'timer', id: setTimeout(step, interval) }
		},
		// 两次接口值相同也跳动：在真实值上下做 3 次小幅跳动后回位（真实价仍是基准）
		heartbeatPrice() {
			const base = Number(this.coin.price) || 0
			if (!base || this._priceRoll) return
			this._heartbeatDir = -(this._heartbeatDir || 1)
			const dir = this._heartbeatDir
			const seq = [
				Number((base + dir * 0.01).toFixed(2)),
				Number(base.toFixed(2)),
				Number((base - dir * 0.01).toFixed(2)),
				Number(base.toFixed(2))
			]
			clearTimeout(this._heartbeatTimer)
			this.pulsePrice()
			let i = 0
			const step = () => {
				if (this._priceRoll) return
				this.displayPrice = seq[i]
				i += 1
				if (i < seq.length) this._heartbeatTimer = setTimeout(step, 160)
				else this._heartbeatTimer = null
			}
			step()
		},
		stopHeartbeat() {
			clearTimeout(this._heartbeatTimer)
			this._heartbeatTimer = null
			this._heartbeatDir = 0
		},
		pulsePrice() {
			clearTimeout(this._pulseTimer)
			this.pricePulse = false
			this.$nextTick(() => {
				this.pricePulse = true
				this._pulseTimer = setTimeout(() => {
					this.pricePulse = false
				}, 280)
			})
		},
		schedulePriceFrame(fn) {
			// H5 用 rAF，小程序无 rAF 用 16ms 定时器兜底
			// #ifdef H5
			if (typeof requestAnimationFrame === 'function') {
				return { type: 'raf', id: requestAnimationFrame(fn) }
			}
			// #endif
			return { type: 'timer', id: setTimeout(fn, 16) }
		},
		stopPriceRoll() {
			this.stopHeartbeat()
			clearTimeout(this._pulseTimer)
			this.pricePulse = false
			const handle = this._priceRoll
			if (!handle) return
			if (handle.type === 'raf' && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(handle.id)
			else clearTimeout(handle.id)
			this._priceRoll = null
		},
		clearShowTimers() {
			(this._showTimers || []).forEach((id) => clearTimeout(id))
			this._showTimers = []
		},
		// 休市误判/跨时段：每 60 秒试探一次，恢复则重启轮询与走势
		startMarketRecovery() {
			if (this._marketTimer || this.skipMarket) return
			this._marketTimer = setTimeout(() => this.tryResumeMarket(), 60000)
		},
		stopMarketRecovery() {
			clearTimeout(this._marketTimer)
			this._marketTimer = null
		},
		async tryResumeMarket() {
			this._marketTimer = null
			try {
				const gold = await getGoldPrice()
				if (gold && gold.isTrading !== false) {
					this.applyGold(gold)
					this.startPolling()
					this.startTrendTimer()
					this.loadTrend(true)
					return
				}
			} catch (e) {
				console.warn('[coins] 休市恢复检测失败', e && (e.message || e.errMsg || e))
			}
			this.startMarketRecovery()
		},
		flashPrice() {
			clearTimeout(this._flashTimer)
			this.flashing = false
			this.$nextTick(() => {
				this.flashing = true
				this._flashTimer = setTimeout(() => {
					this.flashing = false
				}, 700)
			})
		},
		buildChart() {
			const list = (this.trend && this.trend.points) || []
			if (!list.length) {
				// 今日无数据时仍保留固定时刻的坐标系，避免整块空白
				this.chart = emptyChart(this.periodKey, true)
				this.chartHint = this.trend ? '该周期暂无历史行情数据' : '正在加载历史金价...'
				return
			}
			this.chart = buildChartData(this.trend, this.periodKey)
		},
		trendTtl() {
			return this.periodKey === 'today' ? 9000 : 60000
		},
		async loadTrend(force = false) {
			const range = this.periodKey
			const fresh = this.trendRange === range && Date.now() - this.trendTs < this.trendTtl()
			if (!force && fresh) return
			this.trendRange = range
			try {
				const data = await getGoldTrend(range)
				if (this.periodKey !== range) return
				this.trend = data
				this.trendTs = Date.now()
				this.chartError = false
				this.buildChart()
				// 休市时金价取「今日」走势最后一点；切到今日或刷新今日数据后同步一次
				if (!this.isTrading && range === 'today') this.loadClosedPrice()
			} catch (e) {
				console.warn('[coins] 走势加载失败', e && (e.message || e.errMsg || e))
				this.chartError = true
				// 有旧图就保留旧图（宁可短暂停留，也不要整块变空）；只有从未加载成功才显示错误态
				const hasChart = this.chart && this.chart.points && this.chart.points.length
				if (!hasChart) this.chart = { points: [], xLabels: [], pointTimes: [], ratios: [] }
				this.$nextTick(() => this.refreshChart())
			}
		},
		retryTrend() {
			if (!this.chartError) return
			this.chartError = false
			this.chartHint = '正在加载历史金价...'
			this.loadTrend(true)
		},
		async poll() {
			if (this._polling) return
			if (this.coin.isGold === false) {
				this.stopPolling()
				return
			}
			if (this.gold && this.gold.isTrading === false && !this.skipMarket) {
				this.stopPolling()
				return
			}
			this._polling = true
			try {
				const gold = await getGoldPrice()
				this._failCount = 0
				const nextPrice = Number(gold && gold.price) || 0
				const same = nextPrice > 0 && nextPrice === Number(this._lastPollPrice)
				this.applyGold(gold)
				if (same) this.heartbeatPrice()
				if (nextPrice > 0) this._lastPollPrice = nextPrice
				if (gold.isTrading === false && !this.skipMarket) {
					this.stopPolling()
					this.startMarketRecovery()
				} else {
					this.stopMarketRecovery()
				}
			} catch (e) {
				this._failCount = (this._failCount || 0) + 1
				console.warn('[coins] 行情轮询失败', this._failCount, e && (e.message || e.errMsg || e))
				if (this._failCount === 3) {
					uni.showToast({ title: '行情更新中', icon: 'none' })
					this.startPolling(10000)
				}
			} finally {
				this._polling = false
			}
		},
		formatPointTime(item) {
			const ts = Number(item && item.timestamp)
			const date = ts ? new Date(ts * 1000) : null
			const pad = (value) => (value < 10 ? `0${value}` : `${value}`)
			const granularity = Number(this.trend && this.trend.granularity) || 300
			if (date) {
				const day = `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
				if (granularity >= 86400) return day
				return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`
			}
			return (item && item.time) || ''
		},
		rangeDays() {
			const map = { today: 1, '5d': 5, '7d': 7, '30d': 30 }
			return map[this.periodKey] || 1
		},
		updateClock() {
			const date = new Date()
			const pad = (value) => (value < 10 ? `0${value}` : `${value}`)
			this.chartTime = `${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
			// 横轴刻度只由 utils/gold-chart.js 的 todayAxis 按真实时间生成，页面不再改写 xLabels
		},
		startClock() {
			this.stopClock()
			this.updateClock()
			this._clockTimer = setInterval(() => this.updateClock(), 1000)
		},
		stopClock() {
			if (this._clockTimer) {
				clearInterval(this._clockTimer)
				this._clockTimer = null
			}
		},
		selectPeriod(item) {
			if (item === this.period) return
			this.period = item
			this.chart = { points: [], xLabels: [], pointTimes: [], ratios: [] }
			this.chartHint = '正在加载历史金价...'
			this.loadTrend(true)
		},
		// 走势独立定时器：休市/停轮询时也能按 TTL 刷新（今日 10 秒、多日 60 秒）
		startTrendTimer() {
			this.stopTrendTimer()
			// 休市时走势不再刷新（首屏那次仍由 load() 负责）
			if (this.gold && this.gold.isTrading === false && !this.skipMarket) return
			this._trendTimer = setInterval(() => {
				if (this.loading) return
				if (this.gold && this.gold.isTrading === false) return
				this.loadTrend()
			}, 10000)
		},
		stopTrendTimer() {
			if (this._trendTimer) {
				clearInterval(this._trendTimer)
				this._trendTimer = null
			}
		},
		startPolling(interval = 2000) {
			this.stopPolling()
			this.poll()
			this._pollTimer = setInterval(() => this.poll(), interval)
		},
		stopPolling() {
			if (this._pollTimer) {
				clearInterval(this._pollTimer)
				this._pollTimer = null
			}
		},
		selectGram(gram) {
			this.activeGram = gram
		},
		onHeroChange(e) {
			const list = this.coin.specs || []
			const gram = list[e.detail.current]
			if (gram !== undefined && Number(gram) !== Number(this.activeGram)) this.activeGram = gram
		},
		// 订购抽屉里切换规格时，同步顶部 tab / 轮播
		onSheetGram(gram) {
			const next = Number(gram)
			if (!next) return
			const list = (this.coin.specs || []).map(Number)
			if (list.indexOf(next) < 0) return
			if (Number(this.activeGram) !== next) this.activeGram = next
		},
		async buy() {
			if (!requireLogin('/pages/gold/coins/index')) return
			const gold = this.gold
			const trading = this.skipMarket ? true : (gold && typeof gold.isTrading === 'boolean' ? gold.isTrading : isMarketAllowed())
			if (!trading) {
				this.showClosed = true
				return
			}
			if (!(await this.ensureRealname())) return
			this.buyVisible = true
		},
		onBuyConfirm(payload) {
			const gram = Number((payload && payload.gram) || this.activeGram) || 30
			const num = Math.max(1, Number((payload && payload.num) || 1))
			this.buyVisible = false
			uni.navigateTo({
				url: '/pages/trade/order_confirm/index?type=bar&gram=' + gram + '&num=' + num
			})
		},
		// 实名校验：仅「已通过(1)」放行；其余弹出与参考图一致的提示弹窗
		async ensureRealname() {
			if (this.realnameChecking) return false
			this.realnameChecking = true
			try {
				const info = await getRealname()
				const status = Number(info && info.status)
				if (status === REALNAME_STATUS.APPROVED) return true
				this.showRealnameTip = true
				return false
			} catch (e) {
				// 实名接口不可用（404/500/网络异常）时不阻断下单：仅记录日志，交给下单接口兜底校验。
				// 只有接口明确返回“未提交/待审核/已驳回”时才拦截。
				console.warn('[coins] 实名状态读取失败，放行进入订购抽屉：', e && (e.message || e))
				return true
			} finally {
				this.realnameChecking = false
			}
		},
		goRealname() {
			this.showRealnameTip = false
			uni.navigateTo({ url: '/pages/recycle/realname/index' })
		}
	}
}
</script>

<style lang="scss" scoped>
$serif: "Songti SC", "STSong", "SimSun", serif;
$num-sans: "PingFang SC", "Helvetica Neue", Arial, sans-serif;
$spec-serif: "Songti SC", "STSong", Georgia, serif;

.page {
	min-height: 100vh;
	padding-bottom: calc(300rpx + env(safe-area-inset-bottom));
	background: #fff;
}

.top {
	position: sticky;
	top: 0;
	z-index: 99;
	display: flex;
	align-items: center;
	justify-content: center;
	// height: calc(112rpx + var(--status-bar-height));
	// 高度/状态栏内边距由 topStyle 按真机状态栏像素注入，小程序里 --status-bar-height 不可用
	box-sizing: content-box;
	background: #FFD36A;

	&__price {
		position: absolute;
		left: 28rpx;
		bottom: 5rpx;
		display: flex;
		align-items: center;
		height: 62rpx;
		padding: 0 18rpx;
		background: #FFF9E9;
		border-radius: 5rpx;
	}

	&__price-sign {
		margin-right: 2rpx;
		font-family: $num-sans;
		font-size: 28rpx;
		font-weight: 400;
		line-height: 1;
		color: #D74842;
	}

	&__price.is-flash {
		animation: price-flash 700ms ease-out;
	}

	&.is-tick .top__price-value {
		animation: pricePulse 0.28s ease-out;
	}

	&__price-value {
		font-family: $num-sans;
		font-variant-numeric: tabular-nums;
		font-size: 36rpx;
		font-weight: 600;
		line-height: 1;
		color: #D74842;
	}

	&__price-unit {
		margin-left: 2rpx;
		font-family: $num-sans;
		font-size: 30rpx;
		font-weight: 400;
		line-height: 1;
		color: #D74842;
	}

	&__title {
		font-family: "PingFang SC", "Source Han Sans SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
		font-size: 38rpx;
		font-weight: 700;
		color: #1A1A1A;
	}
}

.specs {
	display: flex;
	margin: 14rpx 32rpx 0;

	&__item {
		position: relative;
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 70rpx;
		background: #FFF4D5;
		border-radius: 5rpx;
		font-family: $spec-serif;
		font-size: 30rpx;
		font-weight: 700;
		letter-spacing: 2rpx;
		color: #D9B763;

		& + & {
			margin-left: 10rpx;
		}

		&.is-active {
			background: #D9B33F;
			color: #fff;

			&::after {
				content: '';
				position: absolute;
				left: 50%;
				bottom: -12rpx;
				transform: translateX(-50%);
				border-left: 12rpx solid transparent;
				border-right: 12rpx solid transparent;
				border-top: 12rpx solid #D9B33F;
			}
		}
	}
}

.hero-wrap {
	position: relative;
	margin: 20rpx 32rpx 0;
}

.hero {
	position: relative;
	height: 508rpx;
	overflow: hidden;

	&__item {
		overflow: hidden;
	}

	&__img {
		display: block;
		width: 100%;
		height: 100%;
	}

	&__rule {
		position: absolute;
		right: 0;
		bottom: 0;
		padding: 10rpx 8rpx;
		background: #5F5854;
		font-size: 28rpx;
		line-height: 1;
		color: #fff;
	}
}

.name {
	display: block;
	margin-top: 24rpx;
	font-family: $num-sans;
	font-size: 32rpx;
	font-weight: 700;
	text-align: center;
	color: $gold-ink-900;
}

.quote {
	position: relative;
	display: flex;
	align-items: center;
	height: 80rpx;
	margin: 24rpx 0 0;
	padding: 0 32rpx;
	background: #fff;

	&__hr {
		position: absolute;
		left: 32rpx;
		width: calc(100% - 64rpx);
		height: 1rpx;

		&--top {
			top: 0;
			background: #E8E8E8;
		}

		&--bottom {
			bottom: 0;
			background: #E8E8E8;
		}
	}

	&__cell {
		flex: 1;
		display: flex;
		align-items: baseline;
		justify-content: center;
	}

	&__label {
		margin-right: 8rpx;
		font-family: $num-sans;
		font-size: 28rpx;
		color: #555555;
	}

	&__sign {
		margin-right: 2rpx;
		font-family: $num-sans;
		font-size: 28rpx;
		color: #555555;
	}

	&__value {
		font-family: "Helvetica Neue", Arial, "PingFang SC", sans-serif;
		font-variant-numeric: tabular-nums;
		font-size: 28rpx;
		font-weight: 400;
		color: #555555;
	}

	&__line {
		width: 1rpx;
		height: 46rpx;
		background: #F2F2F2;
	}
}

.quote-gap {
	height: 12rpx;
	margin-top: 18rpx;
	background: #F5F5F5;
}

.periods {
	position: relative;
	display: flex;
	align-items: stretch;
	height: 88rpx;
	margin: 0;
	padding: 0 32rpx;

	&::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 2rpx;
		background: #F2F2F2;
	}

	&__item {
		flex: 1;
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 34rpx;
		color: #1A1A1A;

		&.is-active {
			font-weight: 700;
			color: #000000;

			&::after {
				content: '';
				position: absolute;
				z-index: 1;
				left: 50%;
				bottom: 0;
				width: 92%;
				height: 4rpx;
				transform: translateX(-50%);
				background: #E2CB72;
				border-radius: 2rpx;
			}
		}
	}
}

.chart-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 64rpx;
	padding: 10rpx 32rpx 0;
	margin-top: 12rpx;

	&__time {
		font-size: 26rpx;
		color: #111111;
	}

	&__right {
		display: flex;
		align-items: center;
	}

	&__price {
		font-size: 34rpx;
		font-weight: 700;
		color: #DE4842;
	}
}

.rn-mask {
	position: fixed;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	z-index: 1000;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(0, 0, 0, 0.58);
}

.rn {
	width: 558rpx;
	padding: 38rpx 32rpx 26rpx;
	background: #23221E;
	border: 1rpx solid #50402D;
	border-radius: 20rpx;
	text-align: center;
	box-sizing: border-box;

	&__title {
		display: block;
		font-size: 32rpx;
		font-weight: 700;
		color: #F2D8AB;
		letter-spacing: 2rpx;
	}

	&__text {
		margin-top: 30rpx;
		font-size: 25rpx;
		line-height: 44rpx;
		color: #DCD4C4;

		&-line {
			display: block;
		}
	}

	&__actions {
		display: flex;
		justify-content: space-between;
		margin-top: 40rpx;
		gap: 24rpx;
	}

	&__btn {
		height: 76rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 38rpx;
		font-size: 26rpx;
		font-weight: 600;
		box-sizing: border-box;

		&--ghost {
			flex: 0 0 234rpx;
			color: #EDE0C0;
			border: 1rpx solid #7E7A66;
		}

		&--primary {
			flex: 1 1 auto;
			color: #2E1A08;
			background: #D8A64F;
		}
	}
}

.rule-mask {
	position: fixed;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	z-index: 300;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(0, 0, 0, 0.45);
}

.rule-dialog {
	display: flex;
	flex-direction: column;
	width: 560rpx;
	padding-top: 54rpx;
	background: #fff;
	border-radius: 18rpx;
	overflow: hidden;

	&__title {
		font-size: 34rpx;
		font-weight: 700;
		color: #2B2B2B;
		text-align: center;
	}

	&__body {
		margin-top: 30rpx;
		padding: 0 40rpx 56rpx;
		font-size: 30rpx;
		line-height: 52rpx;
		color: #4A4A4A;
		text-align: center;
	}

	&__line {
		height: 1rpx;
		background: #EDEDED;
	}

	&__btn {
		height: 108rpx;
		line-height: 108rpx;
		font-size: 34rpx;
		color: #C08A2E;
		text-align: center;
	}
}

.loading {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 120rpx;
	font-size: 24rpx;
	color: #A9A49C;
}

.top__tags {
	position: absolute;
	right: 24rpx;
	bottom: 14rpx;
	display: flex;
}

.top__tag {
	height: 34rpx;
	margin-left: 8rpx;
	padding: 0 12rpx;
	line-height: 34rpx;
	font-size: 20rpx;
	color: #8A857D;
	background: #F3F1EC;
	border-radius: 6rpx;
}

@keyframes price-flash {
	0% {
		background: #FFE4A6;
	}

	100% {
		background: #FFF9E9;
	}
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

.chart-empty {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 500rpx;
	font-size: 24rpx;
	color: #A9A49C;
}

/* 小程序原生 canvas 是原生层，会盖住底部固定按钮；给图表下方留出按钮高度，避免遮住点击 */
.chart-safe {
	height: 260rpx;
}

.chart-wrap {
	position: relative;
	height: 500rpx;
	margin: 0 32rpx;
}


.section-title {
	display: block;
	margin: 24rpx 32rpx 0;
	font-size: 36rpx;
	font-weight: 700;
	color: $gold-ink-900;
}

.section-line {
	height: 1rpx;
	margin: 20rpx 32rpx 24rpx;
	background: #F1F1F1;
}

.detail {
	display: block;
	width: calc(100% - 64rpx);
	margin: 0 32rpx 16rpx;
	border-radius: 12rpx;
}

.hold {
	height: 20rpx;
}

.buy {
	position: fixed;
	left: 0;
	right: 0;
	bottom: calc(136rpx + env(safe-area-inset-bottom));
	z-index: 98;
	padding: 0 44rpx;

	&__btn {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 108rpx;
		background: linear-gradient(90deg, #FF8A4C 0%, #FF5A2E 100%);
		border: 4rpx solid rgba(255, 255, 255, 0.92);
		border-radius: 16rpx;
		box-shadow: 0 8rpx 20rpx rgba(255, 90, 46, 0.28);
		color: #fff;
	}

	&__main {
		font-size: 32rpx;
		font-weight: 700;
		line-height: 40rpx;
	}

	&__sub {
		margin-top: 2rpx;
		font-family: $serif;
		font-size: 20rpx;
		line-height: 24rpx;
	}
}

.closed-mask {
	position: fixed;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	z-index: 300;
	display: flex;
	align-items: flex-end;
	background: rgba(0, 0, 0, 0.45);
}

.closed {
	width: 100%;
	box-sizing: border-box;
	padding: 56rpx 32rpx calc(40rpx + env(safe-area-inset-bottom));
	background: #fff;
	border-radius: 28rpx 28rpx 0 0;

	&__title {
		display: block;
		font-size: 34rpx;
		line-height: 1.6;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__card {
		margin-top: 32rpx;
		padding: 36rpx 28rpx 30rpx;
		background: #F6F2EA;
		border-radius: 16rpx;
	}

	&__row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
	}

	&__row--time {
		justify-content: space-between;
		margin-top: 26rpx;
	}

	&__label {
		font-size: 30rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__value {
		font-size: 30rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__tip {
		font-size: 24rpx;
		color: #A9A49C;
	}

	&__time {
		font-family: $spec-serif;
		font-size: 46rpx;
		font-weight: 700;
		letter-spacing: 2rpx;
		color: #1F1F1F;
	}

	&__hr {
		height: 1rpx;
		margin-top: 26rpx;
		background: #F0EBE2;
		transform: scaleY(0.6);
		transform-origin: center;
	}

	&__now {
		display: block;
		margin-top: 24rpx;
		font-size: 26rpx;
		color: #B3ADA3;
	}

	&__btn {
		height: 104rpx;
		margin-top: 40rpx;
		line-height: 104rpx;
		text-align: center;
		font-size: 34rpx;
		font-weight: 400;
		letter-spacing: 6rpx;
		color: #FFFFFF;
		background: #F1AA30;
		border-radius: 52rpx;
	}
}
@keyframes pricePulse {
	0% { transform: scale(1); }
	40% { transform: scale(1.09); }
	100% { transform: scale(1); }
}
</style>

