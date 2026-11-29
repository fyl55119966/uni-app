<template>
	<view class="page">
		<view class="top">
			<view v-if="isGold" class="top__price" :class="{ 'is-flash': flashing }">
				<text class="top__price-sign" :style="{ color: priceColor }">¥</text>
				<text class="top__price-value" :style="{ color: priceColor }">{{ priceText }}</text>
				<text class="top__price-unit" :style="{ color: priceColor }">/g</text>
				<text v-if="arrowGlyph" :key="arrowKey" class="top__price-arrow"
					:class="arrowGlyph === '↑' ? 'is-up' : 'is-down'" :style="{ color: priceColor }">{{ arrowGlyph }}</text>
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

		<view class="hero" @touchstart="onTouchStart" @touchend="onTouchEnd">
			<image :key="activeGram" class="hero__img" :src="specImage(activeGram)" mode="aspectFill" />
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
				<text class="chart-head__price" :style="{ color: priceColor }">¥{{ chartPrice }}</text>
				<text v-if="arrowGlyph" :key="'h' + arrowKey" class="chart-head__arrow"
					:class="arrowGlyph === '↑' ? 'is-up' : 'is-down'" :style="{ color: priceColor }">{{ arrowGlyph }}</text>
			</view>
		</view>
		<view class="chart-wrap">
			<coin-chart :collapsed="chart.xLabels.length === 0" :points="chart.points" :x-labels="chart.xLabels"
				:height="500" :interactive="true" :time-labels="chart.pointTimes" :x-ratios="chart.ratios"
				:label-ratios="chart.labelRatios" :label-points="chart.labelPointIndex"
				:free-pointer="rangeDays() === 1" />
			<view v-if="chart.xLabels.length === 0" class="chart-state" @click="retryTrend">
				<image class="chart-state__icon" src="/static/icons/ic-clock-retry.png" mode="aspectFit" />
				<text class="chart-state__text">{{ chartError ? '走势加载失败，点击重试' : chartHint }}</text>
			</view>
		</view>

		<text class="section-title">商品详情</text>
		<view class="section-line" />
		<image v-for="(img, index) in coin.detailImages" :key="index" class="detail" :src="img" mode="widthFix" />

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

		<view v-if="showRule" class="rule-mask" @click="closeRule">
			<view class="rule-dialog" @click.stop>
				<text class="rule-dialog__title">金币订购规则</text>
				<text class="rule-dialog__body">选择金币克重后，订购金价、工费、定金及订单总额均以后端实时结算结果为准。</text>
				<view class="rule-dialog__line" />
				<view class="rule-dialog__btn" @click="closeRule">确定</view>
			</view>
		</view>

		<page-footer active="coins" />
	</view>
</template>

<script>
import pageFooter from '@/components/page-footer/index.vue'
import coinChart from '@/components/coin-chart/index.vue'
import { getCoin, getGoldPrice, getGoldTrend, coinQuote } from '@/api/coins.js'
import { requireLogin, canBuyNow } from '@/utils/guard.js'

export default {
	components: { pageFooter, coinChart },
	data() {
		return {
			coin: { price: 0, laborFee: 0, depositRatio: 0, specs: [], specMap: {}, detailImages: [], gold: null },
			activeGram: 30,
			periods: ['今日', '近5日', '近7日', '近30日'],
			period: '今日',
			loading: true,
			showRule: false,
			showClosed: false,
			gold: null,
			flashing: false,
			arrowGlyph: '',
			arrowKey: 0,
			trend: null,
			trendRange: '',
			trendTs: 0,
			chart: { points: [], xLabels: [], pointTimes: [], ratios: [] },
			chartTime: '--',
			chartPrice: '--',
			chartHint: '正在加载历史金价...',
			chartError: false
		}
	},
	computed: {
		priceText() {
			if (this.gold && this.gold.priceStr) return this.gold.priceStr
			return Number(this.coin.price || 0).toFixed(2)
		},
		laborText() {
			return Number(this.quote.fee || 0).toFixed(2)
		},
		quote() {
			return coinQuote(this.activeGram, this.coin)
		},
		periodKey() {
			const map = { 今日: 'today', 近5日: '5d', 近7日: '7d', 近30日: '30d' }
			return map[this.period] || 'today'
		},
		isToday() {
			return this.periodKey === 'today'
		},
		isTrading() {
			if (!this.gold || typeof this.gold.isTrading !== 'boolean') return true
			return this.gold.isTrading
		},
		stale() {
			return !!(this.gold && this.gold.stale)
		},
		isGold() {
			return this.coin.isGold !== false
		},
		changeArrow() {
			const change = this.gold ? Number(this.gold.change) : 0
			if (change > 0) return '↑'
			if (change < 0) return '↓'
			return ''
		},
		priceColor() {
			const change = this.gold ? Number(this.gold.change) : 0
			return change < 0 ? '#00A870' : '#D74842'
		}
	},
	onShow() {
		this.load()
		this.startClock()
		this.startPolling()
		this.startTrendTimer()
	},
	onHide() {
		this.stopClock()
		this.stopPolling()
		this.stopTrendTimer()
	},
	onUnload() {
		this.stopClock()
		this.stopPolling()
		this.stopTrendTimer()
	},
	methods: {
		async load() {
			try {
				this.loading = true
				this.coin = await getCoin()
				this.loading = false
				this.applyGold(this.coin.gold)
				this.loadTrend()
			} catch (e) {
				this.loading = false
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
			const priceChanged = gold.price !== prev.price
			this.gold = next
			if (priceChanged) {
				const delta = Number(gold.price) - Number(prev.price)
				this.coin.price = Number(gold.price) || this.coin.price
				this.chartPrice = Number(gold.price || 0).toFixed(2)
				this.flashPrice()
				if (delta !== 0) this.flashArrow(delta > 0)
			}
			// 今日走势 10 秒刷新一次，多日区间 60 秒一次（休市则完全不刷新）
			if (gold && gold.isTrading === false) {
				this.stopTrendTimer()
			} else if (this.trendTs && Date.now() - this.trendTs > this.trendTtl()) {
				this.loadTrend(true)
			}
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
		flashArrow(up) {
			clearTimeout(this._arrowTimer)
			this.arrowGlyph = up ? '↑' : '↓'
			this.arrowKey += 1
			this._arrowTimer = setTimeout(() => {
				this.arrowGlyph = ''
			}, 1400)
		},
		buildChart() {
			const list = (this.trend && this.trend.points) || []
			if (!list.length) {
				// 今日无数据时仍保留 4 个固定时刻的坐标系，避免整块空白
				const emptyLabels = this.rangeDays() === 1 ? ['00:00', '06:00', '12:00', '18:00'] : this.rangeLabels()
				this.chart = {
					points: [],
					xLabels: this.trend ? emptyLabels : [],
					labelRatios: null,
					labelPointIndex: null,
					pointTimes: [],
					ratios: []
				}
				this.chartHint = this.trend ? '该周期暂无历史行情数据' : '正在加载历史金价...'
				return
			}
			const points = list.map((item) => item.price)
			const days = this.rangeDays()
			// 今日休市时后端返回的是 source_date 那天的数据（is_fallback=true），
			// 横轴窗口也要跟着锚到那一天，否则曲线和刻度对不上。
			const fallbackDate = days === 1 && this.trend && this.trend.isFallback ? this.trend.sourceDate : ''
			const anchor = fallbackDate ? new Date(`${fallbackDate}T00:00:00`) : null
			const anchorOk = anchor && !Number.isNaN(anchor.getTime())
			const lastTs = list.reduce((max, item) => Math.max(max, Number(item.timestamp) || 0), 0)
			let endTs = Date.now() / 1000
			let startTs = 0
			if (days === 1) {
				const start = anchorOk ? new Date(anchor.getTime()) : new Date()
				start.setHours(0, 0, 0, 0)
				startTs = start.getTime() / 1000
				if (anchorOk && lastTs > startTs) endTs = lastTs
			} else {
				startTs = endTs - days * 86400
			}
			const span = endTs - startTs
			const ratios = list.map((item) => {
				const ts = Number(item.timestamp) || 0
				if (!span || !ts) return 0
				return Math.max(0, Math.min(1, (ts - startTs) / span))
			})
			// 刻度保持固定（按窗口等分时间生成本地日期），数据点按「日期锚点」插值落位：
			// 同一天的点正好落在该日期刻度中心，刻度本身不随数据多少变化。
			let xLabels = this.rangeLabels()
			let labelRatios = null
			let labelPointIndex = null
			if (days === 1 && anchorOk) {
				const hhmm = (ts) => {
					const d = new Date(ts * 1000)
					const pad = (v) => (v < 10 ? `0${v}` : `${v}`)
					return `${pad(d.getHours())}:${pad(d.getMinutes())}`
				}
				const span = endTs - startTs
				const marks = [0, 6 * 3600, 12 * 3600, 18 * 3600]
				xLabels = marks.map((offset) => hhmm(startTs + offset))
				xLabels.push(hhmm(endTs))
				labelRatios = span > 0
					? xLabels.map((_, index) => (index < 4 ? marks[index] / span : 1))
					: null
			}
			if (days > 1 && xLabels.length > 1 && ratios.length) {
				const dayOfTs = (ts) => {
					const d = ts ? new Date(ts * 1000) : new Date()
					return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
				}
				const anchors = xLabels.map((label, index) => {
					const parts = String(label).split('-')
					const now = new Date()
					const month = Number(parts[0]) - 1
					const day = Number(parts[1])
					const year = month > now.getMonth() ? now.getFullYear() - 1 : now.getFullYear()
					return {
						day: Math.floor(Date.UTC(year, month, day) / 86400000),
						ratio: index / (xLabels.length - 1)
					}
				})
				const first = anchors[0]
				const last = anchors[anchors.length - 1]
				const mapped = list.map((item) => {
					const day = dayOfTs(Number(item.timestamp))
					if (day <= first.day) return 0
					if (day >= last.day) return 1
					for (let i = 0; i < anchors.length - 1; i++) {
						const a = anchors[i]
						const b = anchors[i + 1]
						if (day >= a.day && day <= b.day) {
							const span2 = b.day - a.day || 1
							return a.ratio + ((day - a.day) / span2) * (b.ratio - a.ratio)
						}
					}
					return 1
				})
				ratios.splice(0, ratios.length, ...mapped)
				// 只认「该刻度日期当天」的点；没有数据的刻度记 null（悬停不显示任何信息）
				labelPointIndex = anchors.map((anchor) => {
					let hit = null
					list.forEach((item, index) => {
						const day = dayOfTs(Number(item.timestamp))
						if (day === anchor.day) hit = index
					})
					return hit
				})
			}
			this.chart = {
				points,
				xLabels,
				labelRatios,
				labelPointIndex,
				pointTimes: list.map((item) => this.formatPointTime(item)),
				ratios
			}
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
			} catch (e) {
				console.warn('[coins] 走势加载失败', e && (e.message || e.errMsg || e))
				this.chartError = true
				this.chart = { points: [], xLabels: [], pointTimes: [], ratios: [] }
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
			if (this.gold && this.gold.isTrading === false) {
				this.stopPolling()
				return
			}
			this._polling = true
			try {
				const gold = await getGoldPrice()
				this._failCount = 0
				this.applyGold(gold)
				if (gold.isTrading === false) this.stopPolling()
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
		rangeLabels() {
			const pad = (value) => (value < 10 ? `0${value}` : `${value}`)
			const date = new Date()
			const dayText = (offset) => {
				const d = new Date(date.getTime())
				d.setDate(d.getDate() - offset)
				return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
			}
			const days = this.rangeDays()
			if (days === 1) {
				const now = `${pad(date.getHours())}:${pad(date.getMinutes())}`
				return ['00:00', '06:00', '12:00', '18:00', now]
			}
			// 近5/7/30日：固定 6 档，按窗口比例取日期（最后一档=今天）
			const count = 6
			const endTs = date.getTime() / 1000
			const startTs = endTs - days * 86400
			const labels = []
			for (let i = 0; i < count; i++) {
				const ts = startTs + ((endTs - startTs) * i) / (count - 1)
				const d = new Date(ts * 1000)
				labels.push(`${pad(d.getMonth() + 1)}-${pad(d.getDate())}`)
			}
			return labels
		},
		updateClock() {
			const date = new Date()
			const pad = (value) => (value < 10 ? `0${value}` : `${value}`)
			this.chartTime = `${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
			// 今日横轴最后一档跟随当前时间，每分钟更新一次
			const fallback = !!(this.trend && this.trend.isFallback)
			if (this.periodKey === 'today' && !fallback && this.chart.points.length > 1) {
				const now = `${pad(date.getHours())}:${pad(date.getMinutes())}`
				const labels = this.chart.xLabels || []
				if (labels.length === 5 && labels[4] !== now) {
					this.chart.xLabels = ['00:00', '06:00', '12:00', '18:00', now]
				}
			}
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
			if (this.gold && this.gold.isTrading === false) return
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
		onTouchStart(e) {
			const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0])
			this._touchX = t ? t.clientX : 0
		},
		onTouchEnd(e) {
			const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0])
			const start = this._touchX
			this._touchX = 0
			if (!t || !start) return
			const dx = t.clientX - start
			if (Math.abs(dx) < 40) return
			const list = this.coin.specs || []
			const i = list.map(Number).indexOf(Number(this.activeGram))
			if (i < 0) return
			const next = dx < 0 ? i + 1 : i - 1
			if (next < 0 || next >= list.length) return
			this.activeGram = list[next]
		},
		buy() {
			if (!requireLogin('/pages/coins/index')) return
			const gold = this.gold
			const trading = gold && typeof gold.isTrading === 'boolean' ? gold.isTrading : canBuyNow()
			if (!trading) {
				this.showClosed = true
				return
			}
			uni.navigateTo({ url: `/pages/goods_detail/index?type=bar&gram=${this.activeGram}` })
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
	height: calc(88rpx + var(--status-bar-height));
	padding-top: var(--status-bar-height);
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

	&__price-arrow {
		margin-left: 6rpx;
		font-size: 26rpx;
		font-weight: 600;
		line-height: 1;
		display: inline-block;

		&.is-up {
			animation: arrow-rise 1.2s ease-in-out;
		}

		&.is-down {
			animation: arrow-drop 1.2s ease-in-out;
		}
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

	&__price-value {
		font-family: $num-sans;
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

.hero {
	position: relative;
	height: 508rpx;
	margin: 20rpx 32rpx 0;
	overflow: hidden;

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
		font-size: 30rpx;
		color: #555555;
	}

	&__value {
		font-family: "Helvetica Neue", Arial, "PingFang SC", sans-serif;
		font-size: 36rpx;
		font-weight: 500;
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

	&__arrow {
		margin-left: 6rpx;
		font-size: 26rpx;
		font-weight: 600;
		line-height: 1;
		display: inline-block;

		&.is-up {
			animation: arrow-rise 1.2s ease-in-out;
		}

		&.is-down {
			animation: arrow-drop 1.2s ease-in-out;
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

@keyframes arrow-rise {
	0% { transform: translateY(0); opacity: 0; }
	10% { opacity: 1; }
	25% { transform: translateY(-10rpx); }
	40% { transform: translateY(0); }
	55% { transform: translateY(-10rpx); }
	70% { transform: translateY(0); }
	100% { transform: translateY(0); opacity: 0; }
}

@keyframes arrow-drop {
	0% { transform: translateY(0); opacity: 0; }
	10% { opacity: 1; }
	25% { transform: translateY(10rpx); }
	40% { transform: translateY(0); }
	55% { transform: translateY(10rpx); }
	70% { transform: translateY(0); }
	100% { transform: translateY(0); opacity: 0; }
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
		background: linear-gradient(180deg, #FF7343 0%, #FF6B3D 100%);
		border: 4rpx solid rgba(255, 255, 255, 0.92);
		border-radius: 16rpx;
		box-shadow: 0 8rpx 20rpx rgba(255, 107, 61, 0.25);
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
</style>
