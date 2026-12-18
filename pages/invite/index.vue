<template>
	
	<view class="page-root">
		<nav-bar title="邀请有礼" bg="#FFFAF0" :hairline="true" hairline-color="#EDE2CD"
			back-icon="/static/icons/ic-back-dark.png" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view class="body">
			<!-- 头图卡 -->
			<view class="hero">
				<image class="hero__art" src="/pages/invite/static/invite-coin.png" mode="aspectFill" />
				<view class="hero__main">
					<text class="hero__eyebrow">好友注册绑定即享奖励</text>
					<text class="hero__title">邀请有礼</text>
					<text class="hero__desc">仅计算一级直接邀请关系，奖励以后端配置为准</text>
				</view>
				<view class="hero__rule" @click="showRules">
					<text class="hero__rule-char">规</text>
					<text class="hero__rule-char">则</text>
				</view>
			</view>

			<!-- 邀请码 -->
			<view class="code">
				<view class="code__qr">
					<!-- 后端若返回微信小程序码，优先用它（只有小程序码才能真正「扫码打开小程序」） -->
					<image v-if="qrImage" class="code__qr-canvas" :src="qrImage" mode="aspectFit" show-menu-by-longpress />
					<image v-else-if="qrSrc" class="code__qr-canvas" :src="qrSrc" mode="aspectFit" />
					<canvas v-else type="2d" id="inviteQr" class="code__qr-canvas"></canvas>
				</view>
				<view class="code__main">
					<text class="code__label">我的邀请码</text>
					<text class="code__value" selectable>{{ inviteCode }}</text>
					<view class="code__copy" hover-class="code__copy--hover" @click="copyCode">一键复制</view>
					<text class="code__hint">点击一键复制，长按邀请码也可选中复制</text>
				</view>
			</view>

			<!-- 玩法说明 -->
			<view class="howto">
				<view class="howto__head" @click="collapsed = !collapsed">
					<text class="sec-title">不知道怎么玩?</text>
					<view class="howto__toggle">
						<text class="howto__toggle-text">{{ collapsed ? '展开' : '收起' }}</text>
						<image class="howto__chev"
							:class="{ 'is-collapsed': collapsed }" src="/static/icons/ic-chevron.png" mode="aspectFit" />
					</view>
				</view>

				<view v-if="!collapsed" class="howto__body">
					<view class="howto__lead">
						<text class="howto__text">{{ ruleText }}</text>
					</view>

					<view v-for="(step, index) in steps" :key="step.title" class="step">
						<text class="step__no">{{ index + 1 }}</text>
						<view class="step__main">
							<text class="step__title">{{ step.title }}</text>
							<text class="step__desc">{{ step.desc }}</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 邀请奖励 -->
			<view class="reward">
				<view class="reward__head">
					<image class="reward__icon" src="/static/icons/inv-rings.png" mode="aspectFit" />
					<view class="reward__head-text">
						<text class="sec-title">邀请奖励</text>
						<text class="reward__sub">绑定奖励与一级粉丝订单返佣</text>
					</view>
				</view>

				<view class="reward__grid">
					<view class="reward__cell">
						<text class="reward__who">自己</text>
						<view class="reward__amount">
							<text class="reward__cur">¥</text>
							<text class="reward__num">{{ inviterAmount }}</text>
						</view>
						<text class="reward__note">{{ inviterNote }}</text>
					</view>
					<view class="reward__cell">
						<text class="reward__who">好友</text>
						<view class="reward__amount">
							<text class="reward__cur">¥</text>
							<text class="reward__num">{{ inviteeAmount }}</text>
						</view>
						<text class="reward__note">{{ inviteeNote }}</text>
					</view>
				</view>

				<text class="reward__tip">奖励金额和比例以后端活动配置为准</text>
			</view>

			<!-- 邀请流程 -->
			<view class="flow">
				<text class="sec-title">邀请流程</text>
				<view class="flow__row">
					<view v-for="(item, index) in flow" :key="item.title" class="flow__item">
						<view class="flow__tile">
							<image class="flow__icon" :src="item.icon" mode="aspectFit" />
						</view>
						<text class="flow__title">{{ index + 1 }}. {{ item.title }}</text>
						<text class="flow__desc">{{ item.desc }}</text>
						<view v-if="index < flow.length - 1" class="flow__sep"></view>
					</view>
				</view>
			</view>

			<!-- 排行榜 -->
			<view class="rank">
				<view class="rank__head">
					<text class="sec-title">邀请合伙人榜</text>
					<text class="rank__data">奖励数据</text>
				</view>

				<view class="rank__tabs">
					<view v-for="tab in tabs" :key="tab.key" class="rank__tab" @click="switchTab(tab.key)">
						<text class="rank__tab-text" :class="{ 'is-active': activeTab === tab.key }">{{ tab.label }}</text>
						<view v-if="activeTab === tab.key" class="rank__tab-line"></view>
					</view>
				</view>

				<view class="rank__stats">
					<view class="rank__stat">
						<text class="rank__stat-num">{{ activeTab === 'mine' ? mine.invited : rankStat.invited }}</text>
						<text class="rank__stat-label">邀请人数</text>
					</view>
					<view class="rank__stat">
						<text class="rank__stat-num">{{ activeTab === 'mine' ? mine.orders : rankStat.orders }}</text>
						<text class="rank__stat-label">下单次数</text>
					</view>
					<view class="rank__stat">
						<text class="rank__stat-num"><text class="rank__stat-cur">¥</text>{{ activeTab === 'mine' ? mine.amount : rankStat.amount }}</text>
						<text class="rank__stat-label">已领奖金</text>
					</view>
				</view>

				<view v-if="activeTab === 'mine' && mine.list.length" class="rank__list">
					<view v-for="item in mine.list" :key="item.memberNo" class="rank__row">
						<view class="rank__row-left">
							<text class="rank__row-name">{{ item.name }}</text>
							<text class="rank__row-no">{{ item.memberNo }}</text>
						</view>
						<view class="rank__row-right">
							<text class="rank__row-reward">奖励 ¥{{ item.reward }}</text>
							<text class="rank__row-consume">消费 ¥{{ item.consume }}</text>
						</view>
					</view>
				</view>
				<view v-else-if="activeTab === 'rank' && rankList.length" class="rank__list rank__board">
					<view v-for="(item, index) in rankList" :key="item.uid || index" class="rank__board-row">
						<text class="rank__board-rank" :class="{ 'is-top': index < 3 }">{{ index + 1 }}</text>
						<image class="rank__board-avatar" :src="item.avatar || '/static/images/gold/avatar.png'" mode="aspectFill" />
						<text class="rank__board-name">{{ item.nickname || '未命名用户' }}</text>
						<text class="rank__board-count">{{ item.count }}人</text>
					</view>
				</view>
				<view v-else class="rank__empty">
					<image class="rank__empty-icon" src="/static/icons/inv-empty-ticket.png" mode="aspectFit" />
					<text class="rank__empty-text">{{ activeTab === 'mine' ? '暂无邀请数据' : (rankError ? '排行榜加载失败，请稍后重试' : '暂无排行数据') }}</text>
				</view>
			</view>
		</view>

		<!-- 底栏 -->
		
		
	</view>
		</scroll-view>
		<view class="bar">
			<view class="bar__btn bar__btn--ghost" hover-class="bar__btn--hover" @click="savePoster">保存邀请海报</view>
			<!-- #ifdef MP-WEIXIN -->
			<button class="bar__btn bar__btn--solid" open-type="share" hover-class="bar__btn--hover">立即邀请</button>
			<!-- #endif -->
			<!-- #ifndef MP-WEIXIN -->
			<view class="bar__btn bar__btn--solid" hover-class="bar__btn--hover" @click="inviteNow">立即邀请</view>
			<!-- #endif -->
		</view>
		<app-toast />
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import qrcode from '@/utils/qrcode.js'
import { getInviteIndex, getInviteRanking } from '@/api/invite.js'
import { getFans } from '@/api/fans.js'
import { H5_BASE, SHARE_INVITE_IMAGE } from '@/api/config.js'

import AppToast from '@/components/app-toast/index.vue'
import { showTextToast } from '@/utils/success-toast.js'

export default {
	components: {
		AppToast, navBar },
	data() {
		return {
			inviteCode: '',
			qrSrc: '',
			qrImage: '',
			loading: false,
			collapsed: true,
			activeTab: 'mine',
			tabs: [
				{ key: 'mine', label: '我的邀请' },
				{ key: 'rank', label: '邀请排行榜' }
			],
			trigger: 1,
			ruleText: '好友通过您的邀请码注册并绑定后，双方各得奖励：您得10元、好友得5元。奖励在好友注册成功后发放，仅发放一次。',
			inviterRaw: '10',
			inviteeRaw: '5',
			rewardSuffix: '奖励在好友注册成功后发放，仅发放一次。',
			inviterAmount: '10.0',
			inviteeAmount: '5.0',
			inviterNote: '好友注册成功后发放',
			inviteeNote: '注册成功后发放',
			mine: {
				invited: 0,
				orders: 0,
				amount: '0.00',
				list: []
			},
			rankStat: { invited: 0, orders: 0, amount: '0.00' },
			rankList: [],
			myRank: 0,
			rankError: false,
			steps: [
				{ title: '注册填写邀请码', desc: '将邀请链接分享给好友，好友注册时填写您的邀请码并完成绑定。' },
				{ title: '好友完成注册', desc: '好友完成注册并绑定邀请关系后，即获得5元绑定奖励。' },
				{ title: '好友首次订购', desc: '好友完成有效订单后，邀请人按订单金额获得0.15%返佣。' }
			],
			flow: [
				{ icon: '/static/icons/inv-link.png', title: '注册填写邀请码', desc: '分享链接给好友' },
				{ icon: '/static/icons/inv-user-plus.png', title: '好友完成注册', desc: '填写邀请码注册' },
				{ icon: '/static/icons/inv-ticket.png', title: '好友首次订购', desc: '邀请人获得返佣' }
			]
		}
	},
	computed: {
		// 扫码/分享都落到注册页，邀请码自动带过去
		shareUrl() {
			return `${H5_BASE}/#/pages/user/register/index?invite_code=${this.inviteCode}`
		}
	},
	onLoad() {
		this.load()
	},
	onShareAppMessage() {
			const code = this.inviteCode || ''
			return {
				title: '邀请你加入招金金店，注册领新人礼包',
				path: '/pages/home/index' + (code ? '?invite_code=' + encodeURIComponent(code) : ''),
				imageUrl: SHARE_INVITE_IMAGE
			}
		},
		onShareTimeline() {
			const code = this.inviteCode || ''
			return {
				title: '邀请你加入招金金店，注册领新人礼包',
				query: code ? 'invite_code=' + encodeURIComponent(code) : '',
				imageUrl: SHARE_INVITE_IMAGE
			}
		},
	methods: {
		async load() {
			try {
				const data = await getInviteIndex()
				if (!data) return
				this.inviteCode = data.invite_code || ''
				const cfg = data.config || {}
				this.trigger = Number(cfg.trigger) || 1
				this.inviterAmount = this.amountText(cfg.inviter_amount, '10.00')
				this.inviteeAmount = this.amountText(cfg.invitee_amount, '5.00')
				const triggerText = cfg.trigger_text || (this.trigger === 2 ? '好友首单支付后发放' : '好友注册成功后发放')
				this.inviterNote = triggerText
				this.inviteeNote = this.trigger === 2 ? '首单支付后发放' : '注册成功后发放'
				const inviteeRaw = String(Number(cfg.invitee_amount) || 5)
				this.inviterRaw = String(Number(cfg.inviter_amount) || 10)
				this.inviteeRaw = inviteeRaw
				this.rewardSuffix = this.trigger === 2
					? '奖励在好友完成首单支付后发放，仅发放一次。'
					: '奖励在好友注册成功后发放，仅发放一次。'
				this.steps[1].desc = this.trigger === 2
					? '好友完成注册并绑定邀请关系后，完成首单支付，即获得' + inviteeRaw + '元绑定奖励。'
					: '好友完成注册并绑定邀请关系后，即获得' + inviteeRaw + '元绑定奖励。'
				this.flow[1].desc = this.trigger === 2 ? '填写邀请码注册' : '填写邀请码注册'
				if (data.rule) this.ruleText = data.rule
				this.qrImage =
					data.scan_qrcode || data.qr_code || data.wxacode || data.qrcode || ''
				if (!this.qrImage) this.$nextTick(() => this.drawQr(this.shareUrl))
				if (this.activeTab === 'rank') this.loadRanking()
				if (this.activeTab === 'mine') this.loadMineList()
			} catch (e) {
				this.toast(e.message || '邀请数据加载失败')
			}
		},
		amountText(value, fallback) {
			const num = Number(value)
			if (!num) return Number(fallback).toFixed(1)
			return num.toFixed(1)
		},
		async loadRanking() {
			this.rankError = false
			try {
				const data = await getInviteRanking('week')
				const rawList = data && Array.isArray(data.rank) ? data.rank : []
				const list = rawList.map((item) => ({
					uid: item.uid || '',
					avatar: item.avatar || '',
					nickname: item.nickname || '',
					count: Number(item.count) || 0,
					order_count: Number(item.order_count) || 0,
					reward_amount: Number(item.reward_amount) || 0
				}))
				this.rankList = list
				this.myRank = Number(data && data.my_rank) || 0
				this.rankStat.invited = Number(data && data.my_invite_count) || 0
				this.rankStat.orders = list.reduce((sum, item) => sum + item.order_count, 0)
				const amount = list.reduce((sum, item) => sum + item.reward_amount, 0)
				this.rankStat.amount = amount.toFixed(2)
			} catch (e) {
				this.rankList = []
				this.rankError = true
			}
		},
		switchTab(key) {
			this.activeTab = key
			if (key === 'rank') this.loadRanking()
			if (key === 'mine') this.loadMineList()
		},
		async loadMineList() {
			try {
				const data = await getFans({ tab: 'all', sort: 'time', order: 'desc', page: 1, limit: 20 })
				const list = data && Array.isArray(data.list) ? data.list : []
				const summary = (data && data.summary) || {}
				this.mine.invited = Number(summary.invite_count) || 0
				this.mine.orders = Number(summary.order_user_count) || 0
				this.mine.amount = this.moneyText(summary.fixed_reward)
				this.mine.list = list.map((item) => ({
					uid: item.uid || item.id || '',
					name: item.nickname || item.name || '',
					memberNo: item.member_no || item.memberNo || '',
					reward: this.moneyText(item.income_amount !== undefined ? item.income_amount : item.reward),
					consume: this.moneyText(item.consume_amount !== undefined ? item.consume_amount : item.consume)
				}))
			} catch (e) {
				this.mine.list = []
			}
		},
		moneyText(value) {
			const num = Number(value)
			return Number.isFinite(num) ? num.toFixed(2) : '0.00'
		},
		drawQr(code) {
			if (!code) return
			let qr = null
			try {
				qr = qrcode(0, 'M')
				qr.addData(code)
				qr.make()
			} catch (e) {
				return
			}
			// #ifdef H5
			this.renderQrImage(qr)
			return
			// #endif
			const query = uni.createSelectorQuery().in(this)
			query
				.select('#inviteQr')
				.fields({ node: true, size: true })
				.exec((res) => {
					const item = res && res[0]
					if (!item || !item.node) return
					const canvas = item.node
					const count = qr.getModuleCount()
					const quiet = 2
					const cell = 8
					const size = (count + quiet * 2) * cell
					canvas.width = size
					canvas.height = size
					// 不写行内 px 尺寸：交给 wxss 的 rpx 尺寸控制，避免滚动时原生 canvas 按行内尺寸重算导致抖动
					const ctx = canvas.getContext('2d')
					// uni 在 H5 会给 context 预置 dpr 缩放；按实际变换反算逻辑坐标
					let scale = 1
					try {
						const t = ctx.getTransform ? ctx.getTransform() : null
						if (t && t.a > 0) scale = t.a
					} catch (e) {}
					const logical = size / scale
					const step = Math.max(1, Math.floor(logical / (count + quiet * 2)))
					const offset = (logical - step * count) / 2
					if (typeof window !== 'undefined') {
						window.__qrDebug = { count, size, scale, step, offset, logical, ctxW: ctx.canvas && ctx.canvas.width, elW: canvas.width }
					}
					ctx.fillStyle = '#FFFFFF'
					ctx.fillRect(0, 0, logical, logical)
					ctx.fillStyle = '#141210'
					for (let r = 0; r < count; r++) {
						for (let c = 0; c < count; c++) {
							if (qr.isDark(r, c)) {
								ctx.fillRect(offset + c * step, offset + r * step, step, step)
							}
						}
					}
					// 画完立即转成图片：原生 canvas 在滚动时会被单独合成，容易和页面错位抖动
					// #ifdef MP
					uni.canvasToTempFilePath({
						canvas,
						success: (file) => {
							if (file && file.tempFilePath) this.qrSrc = file.tempFilePath
						}
					})
					// #endif
				})
		},
		// #ifdef H5
		renderQrImage(qr) {
			try {
				const quiet = 2
				const cell = 8
				const count = qr.getModuleCount()
				const size = (count + quiet * 2) * cell
				const off = document.createElement('canvas')
				off.width = size
				off.height = size
				const ctx = off.getContext('2d')
				ctx.fillStyle = '#FFFFFF'
				ctx.fillRect(0, 0, size, size)
				ctx.fillStyle = '#141210'
				for (let r = 0; r < count; r++) {
					for (let c = 0; c < count; c++) {
						if (qr.isDark(r, c)) {
							ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell)
						}
					}
				}
				this.qrSrc = off.toDataURL('image/png')
			} catch (e) {}
		},
		// #endif

		toast(title) {
			uni.showToast({ title, icon: 'none' })
		},
		copyCode() {
			const done = () => showTextToast(`邀请码 ${this.inviteCode} 已复制`)
			// #ifdef H5
			if (navigator.clipboard && navigator.clipboard.writeText) {
				navigator.clipboard.writeText(this.inviteCode).then(done).catch(() => this.copyByTextarea(done))
				return
			}
			this.copyByTextarea(done)
			// #endif
			// #ifndef H5
			uni.setClipboardData({
				data: this.inviteCode,
				success: () => {
					// 微信剪贴板会自动弹「内容已复制」，延时关掉再显示自定义提示
					setTimeout(() => {
						uni.hideToast()
						done()
					}, 100)
				}
			})
			// #endif
		},
		copyByTextarea(done) {
			// #ifdef H5
			const el = document.createElement('textarea')
			el.value = this.inviteCode
			el.style.position = 'fixed'
			el.style.opacity = '0'
			document.body.appendChild(el)
			el.select()
			try {
				document.execCommand('copy')
			} catch (error) {}
			document.body.removeChild(el)
			// #endif
			done()
		},
		showRules() {
		uni.navigateTo({ url: '/pages/invite/rules' })
	},
		savePoster() {
			uni.navigateTo({ url: '/pages/invite/poster' })
		},
		inviteNow() {
			const link = `https://pay.shangjinhuangjin.com/invite/${this.inviteCode}`
			uni.setClipboardData({
				data: link,
				success: () => {
					this.toast('邀请链接已复制，去分享给好友吧')
				}
			})
		}
	}
}
</script>

<style lang="scss" scoped>
$serif: Georgia, "Times New Roman", "Songti SC", "STSong", serif;

.page {
	min-height: 100vh;
	padding-bottom: calc(200rpx + env(safe-area-inset-bottom));
	background: #F5F4F0;
}

/* 各分块统一描边（原图卡片有一圈极浅的边线） */
.hero,
.code,
.howto,
.reward,
.flow,
.rank {
	border: 2rpx solid #EEE9E1;
}

.body {
	padding: 40rpx 32rpx 0;
}

.sec-title {
	font-size: 34rpx;
	font-weight: 700;
	line-height: 46rpx;
	color: #2C2620;
}

/* 头图卡 */
.hero {
	position: relative;
	overflow: hidden;
	display: flex;
	padding: 14rpx;
	border-radius: 13rpx;
	background: #FFFFFF;

	&__art {
		flex: none;
		width: 280rpx;
		height: 290rpx;
		border-radius: 12rpx;
	}

	&__main {
		flex: 1;
		min-width: 0;
		padding: 20rpx 20rpx 0 24rpx;
	}

	&__eyebrow {
		display: block;
		font-size: 26rpx;
		font-weight: 600;
		line-height: 34rpx;
		color: #8A6136;
	}

	&__title {
		display: block;
		margin-top: 18rpx;
		font-size: 54rpx;
		font-weight: 700;
		line-height: 68rpx;
		letter-spacing: 2rpx;
		color: #6D4B18;
	}

	&__desc {
		display: block;
		margin-top: 10rpx;
		font-size: 22rpx;
		line-height: 32rpx;
		color: #8C8377;
	}

	&__rule {
		position: absolute;
		top: 16rpx;
		right: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 40rpx;
		padding: 16rpx 0;
		border-radius: 8rpx 0 0 8rpx;
		background: #D6A43A;
	}

	&__rule-char {
		font-size: 22rpx;
		line-height: 28rpx;
		color: #FFFFFF;
	}
}

/* 邀请码 */
.code {
	display: flex;
	margin-top: 16rpx;
	padding: 16rpx;
	border-radius: 13rpx;
	background: #FFFFFF;

	&__qr {
		flex: none;
		width: 232rpx;
		height: 232rpx;
		padding: 6rpx;
		overflow: hidden;
		transform: translateZ(0);
		border: 2rpx solid #F2E7D2;
		border-radius: 12rpx;
		background: #FFFAF0;
	}

	&__qr-canvas {
		display: block;
		width: 216rpx;
		height: 216rpx;
	}

	&__main {
		flex: 1;
		min-width: 0;
		padding: 10rpx 6rpx 0 24rpx;
	}

	&__label {
		display: block;
		font-size: 26rpx;
		line-height: 34rpx;
		color: #8C8377;
	}

	&__value {
		display: block;
		margin-top: 8rpx;
		font-size: 34rpx;
		font-weight: 700;
		line-height: 46rpx;
		letter-spacing: 0;
		white-space: nowrap;
		color: #A87820;
	}

	&__copy {
		margin-top: 18rpx;
		height: 62rpx;
		line-height: 60rpx;
		text-align: center;
		border: 2rpx solid #E6CF95;
		border-radius: 8rpx;
		font-size: 26rpx;
		color: #A87820;
		background: #FFFAF0;

		&--hover {
			background: #FFF7E6;
		}
	}

	&__hint {
		display: block;
		margin-top: 12rpx;
		font-size: 20rpx;
		line-height: 28rpx;
		color: #B4A897;
		text-align: center;
	}
}

/* 玩法说明 */
.howto {
	margin-top: 16rpx;
	padding: 22rpx 26rpx 22rpx;
	border-radius: 13rpx;
	background: #FFFFFF;

	&__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-bottom: 18rpx;
		border-bottom: 2rpx solid #F4EEE2;
	}

	&__toggle {
		display: flex;
		align-items: center;
	}

	&__toggle-text {
		font-size: 24rpx;
		color: #A08D75;
	}

	&__chev {
		width: 24rpx;
		height: 24rpx;
		margin-left: 6rpx;
		margin-top: -6rpx;
		transform: rotate(-90deg);
		transition: transform .2s;

		&.is-collapsed {
			margin-top: 8rpx;
			transform: rotate(90deg);
		}
	}

	&__body {
		margin-top: 16rpx;
	}

	&__lead {
		font-size: 26rpx;
		line-height: 34rpx;
		color: #6B6257;
	}

	&__text {
		font-size: 26rpx;
		line-height: 34rpx;
		color: #6B6257;
	}

	&__num {
		font-size: 26rpx;
		line-height: 34rpx;
		font-weight: 500;
		color: #6B6257;
	}
}

.step {
	display: flex;
	margin-top: 16rpx;

	&__no {
		flex: none;
		width: 46rpx;
		font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
		font-size: 48rpx;
		font-weight: 700;
		line-height: 50rpx;
		color: #E8B44F;
	}

	&__main {
		flex: 1;
		min-width: 0;
		padding-left: 6rpx;
	}

	&__title {
		display: block;
		font-size: 28rpx;
		font-weight: 700;
		line-height: 40rpx;
		color: #2C2620;
	}

	&__desc {
		display: block;
		margin-top: 2rpx;
		font-size: 24rpx;
		line-height: 34rpx;
		color: #8C8377;
	}
}

/* 邀请奖励 */
.reward {
	margin-top: 20rpx;
	padding: 26rpx 26rpx 22rpx;
	border-radius: 13rpx;
	background: #FFFFFF;

	&__head {
		display: flex;
		align-items: center;
	}

	&__icon {
		flex: none;
		width: 46rpx;
		height: 46rpx;
		margin: 0 10rpx 0 -6rpx;
	}

	&__head-text {
		flex: 1;
		min-width: 0;
	}

	&__sub {
		display: block;
		margin-top: 2rpx;
		font-size: 24rpx;
		line-height: 32rpx;
		color: #8C8377;
	}

	&__grid {
		display: flex;
		margin-top: 20rpx;
	}

	&__cell {
		flex: 1;
		padding: 24rpx 0 26rpx;
		border: 2rpx solid #F5E7C9;
		border-radius: 12rpx;
		background: #FFF8EF;
		text-align: center;

		& + & {
			margin-left: 16rpx;
		}
	}

	&__who {
		display: block;
		font-size: 26rpx;
		line-height: 36rpx;
		color: #6B6257;
	}

	&__amount {
		display: flex;
		align-items: baseline;
		justify-content: center;
		margin-top: 6rpx;
	}

	&__cur {
		font-size: 26rpx;
		font-weight: 400;
		color: #A87820;
	}

	&__num {
		margin-left: 4rpx;
		font-family: -apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif;
		font-size: 64rpx;
		font-weight: 600;
		line-height: 74rpx;
		letter-spacing: -3rpx;
		color: #A87820;
	}

	&__note {
		display: block;
		margin-top: 4rpx;
		font-size: 22rpx;
		line-height: 30rpx;
		color: #B8860B;
	}

	&__tip {
		display: block;
		margin-top: 18rpx;
		font-size: 22rpx;
		line-height: 30rpx;
		color: #B4A897;
		text-align: center;
	}
}

/* 邀请流程 */
.flow {
	margin-top: 20rpx;
	padding: 22rpx 26rpx 24rpx;
	border-radius: 13rpx;
	background: #FFFFFF;

	&__row {
		display: flex;
		margin-top: 26rpx;
	}

	&__item {
		position: relative;
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	&__tile {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 72rpx;
		height: 72rpx;
		border-radius: 14rpx;
		background: #FDF3E3;
	}

	&__icon {
		width: 40rpx;
		height: 40rpx;
	}

	&__title {
		margin-top: 12rpx;
		font-size: 22rpx;
		font-weight: 700;
		line-height: 30rpx;
		color: #2C2620;
	}

	&__desc {
		margin-top: 2rpx;
		font-size: 20rpx;
		line-height: 28rpx;
		color: #A08D75;
	}

	&__sep {
		position: absolute;
		top: 12rpx;
		right: 0;
		width: 2rpx;
		height: 92rpx;
		background: #F1E7D6;
	}
}

/* 排行榜 */
.rank {
	margin-top: 20rpx;
	padding: 24rpx 0 0;
	border-radius: 13rpx;
	background: #FFFFFF;

	&__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 26rpx;
	}

	&__data {
		font-size: 24rpx;
		color: #A08D75;
	}

	&__tabs {
		display: flex;
		margin-top: 18rpx;
		padding: 0 26rpx;
	}

	&__tab {
		position: relative;
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-bottom: 12rpx;
	}

	&__tab-text {
		font-size: 28rpx;
		line-height: 40rpx;
		color: #A08D75;

		&.is-active {
			font-weight: 700;
			color: #A87820;
		}
	}

	&__tab-line {
		position: absolute;
		bottom: 0;
		left: 0;
		right: 0;
		height: 4rpx;
		border-radius: 2rpx;
		background: #D9A133;
	}

	&__stats {
		display: flex;
		margin: 20rpx 26rpx 0;
		padding: 14rpx 0;
		border-radius: 12rpx;
		background: #FFF8EF;
	}

	&__stat {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	&__stat-num {
		font-family: -apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif;
		font-size: 34rpx;
		font-weight: 400;
		line-height: 48rpx;
		color: #2C2620;
	}

	&__stat-cur {
		font-size: 24rpx;
	}

	&__stat-label {
		margin-top: 4rpx;
		font-size: 22rpx;
		line-height: 30rpx;
		color: #A08D75;
	}

	&__list {
		margin: 6rpx 26rpx 0;
	}

	&__row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 22rpx 0;
		border-bottom: 2rpx solid #F4EEE2;

		&:last-child {
			border-bottom: 0;
			padding-bottom: 28rpx;
		}
	}

	&__row-left {
		flex: 1;
		min-width: 0;
	}

	&__row-name {
		display: block;
		font-size: 30rpx;
		line-height: 40rpx;
		color: #2C2620;
	}

	&__row-no {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		line-height: 30rpx;
		color: #A08D75;
	}

	&__row-right {
		flex: none;
		margin-left: 20rpx;
		text-align: right;
	}

	&__row-reward {
		display: block;
		font-size: 22rpx;
		line-height: 30rpx;
		color: #C08A2A;
	}

	&__row-consume {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		line-height: 30rpx;
		color: #A08D75;
	}

	&__board {
		margin-top: 6rpx;
	}

	&__board-row {
		display: flex;
		align-items: center;
		padding: 18rpx 0;
		border-bottom: 2rpx solid #F4EEE2;

		&:last-child {
			border-bottom: 0;
			padding-bottom: 28rpx;
		}
	}

	&__board-rank {
		flex: none;
		width: 44rpx;
		font-size: 26rpx;
		font-weight: 700;
		color: #A08D75;

		&.is-top {
			color: #C08A2A;
		}
	}

	&__board-avatar {
		flex: none;
		width: 56rpx;
		height: 56rpx;
		border-radius: 50%;
		background: #F7F1E5;
	}

	&__board-name {
		flex: 1;
		min-width: 0;
		margin-left: 16rpx;
		overflow: hidden;
		font-size: 28rpx;
		line-height: 38rpx;
		color: #2C2620;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	&__board-count {
		flex: none;
		margin-left: 16rpx;
		font-size: 24rpx;
		line-height: 34rpx;
		color: #C08A2A;
	}

	&__empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 76rpx 0 88rpx;
	}

	&__empty-icon {
		width: 104rpx;
		height: 104rpx;
	}

	&__empty-text {
		margin-top: 16rpx;
		font-size: 24rpx;
		color: #B4A897;
	}
}

/* 底栏 */
.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 20;
	display: flex;
	padding: 14rpx 30rpx calc(14rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	box-shadow: 0 -2rpx 12rpx rgba(120, 96, 60, .06);

	&__btn {
		flex: 1;
		height: 84rpx;
		line-height: 82rpx;
		text-align: center;
		border-radius: 12rpx;
		font-size: 30rpx;
		font-weight: 700;

		&--ghost {
			border: 2rpx solid #E6CF95;
			color: #A87820;
			background: #FFFDF8;
		}

		/* 小程序里「立即邀请」是 <button open-type=share>，需要抹掉原生样式 */
	&[open-type] {
		width: auto;
		height: 84rpx;
		padding: 0;
		margin: 0;
		border: 0;
		border-radius: 12rpx;
		line-height: 84rpx;
		font-size: 30rpx;
		font-weight: 700;
		background: transparent;
		box-sizing: border-box;

		&::after {
			border: 0;
		}
	}

	&--solid {
			margin-left: 18rpx;
			color: #3A2A10;
			background: linear-gradient(90deg, #F0C25A 0%, #DDAF3F 100%);

			/* 覆盖上面 [open-type] 的 transparent，保证小程序里按钮仍是金色渐变 */
			&[open-type] {
				margin-left: 18rpx;
				color: #3A2A10;
				font-size: 30rpx;
				font-weight: 700;
				background: linear-gradient(90deg, #F0C25A 0%, #DDAF3F 100%);
			}
		}

		&--hover {
			opacity: .86;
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
