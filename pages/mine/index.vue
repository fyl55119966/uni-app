<template>
	<view class="page">
		<view class="top">
			<view class="top__bar">
				<text class="top__title">我的</text>
			</view>
		</view>
		<view class="top__sub">
			<view class="top__left">
				<image class="top__ico" src="/static/icons/mine-gear.png" mode="aspectFit" @click="goSettings" />
				<image class="top__ico" src="/static/icons/mine-bell.png" mode="aspectFit" @click="goMessages" />
			</view>
			<view class="top__kf" @click="openKf">
				<image class="top__kf-ico" src="/static/icons/mine-headset.png" mode="aspectFit" />
				<text>联系客服</text>
			</view>
		</view>

		<!-- 未登录直接跳登录页，这里不再渲染登录引导卡 -->

		<template>
		<view class="profile" @click="openProfile">
			<image class="profile__avatar" :src="mine.user.avatar" mode="aspectFill" />
			<view class="profile__info">
				<view class="profile__name-row">
					<text class="profile__name">{{ mine.user.name }}</text>
					<image class="profile__badge" src="/static/icons/mine-badge.png" mode="aspectFit" />
				</view>
				<view class="profile__member" @click.stop="copyMember">
					<text class="profile__member-text">会员号 {{ mine.user.member }}</text>
					<image class="profile__copy" src="/static/icons/mine-copy.png" mode="aspectFit" />
				</view>
			</view>
			<view class="profile__qr" @click.stop="goInvite">
				<image class="profile__qr-img" src="/static/icons/mine-qr.png" mode="aspectFit" />
				<text class="profile__qr-text">邀请有礼 ›</text>
			</view>
		</view>

		<view class="assets">
			<view class="assets__cell" @click="goWallet">
				<text class="assets__num">¥{{ money(mine.user.balance) }}</text>
				<text class="assets__label">余额</text>
			</view>
			<view class="assets__divider"></view>
			<view class="assets__cell" @click="goFans">
				<text class="assets__num">{{ mine.user.fans }}</text>
				<text class="assets__label">粉丝</text>
			</view>
		</view>

		<view class="subsidy">
			<view class="subsidy__body">
				<view class="subsidy__row">
					<text class="subsidy__title">补贴额度</text>
					<text class="subsidy__tag">{{ mine.user.subsidyStatus }}</text>
					<text class="subsidy__amount">¥{{ money(mine.user.subsidy) }}</text>
				</view>
				<text class="subsidy__tip">抵扣预定金10%，提货抵扣工费</text>
			</view>
			<view class="subsidy__btn" @click="openMenu({ key: 'subsidy', label: '平台补贴' })">去领取</view>
		</view>

		<!-- 粉丝收益 / 邀请有礼 轮播，3 秒自动切换 -->
		<swiper class="promo-swiper" :autoplay="true" :interval="3000" :duration="300" circular>
			<swiper-item>
				<view class="fans-card" @click="goFans">
					<image class="fans-card__icon" src="/static/images/gold/fans-envelope.png" mode="aspectFit" />
					<view class="fans-card__body">
						<view class="fans-card__title-row">
							<text class="fans-card__title">粉丝收益</text>
							<text class="fans-card__tag">黄金合伙人</text>
						</view>
						<text class="fans-card__desc">粉丝下单您即享收益，不限次数！</text>
						<text class="fans-card__desc fans-card__desc--gold">限时福利：邀请1位好友即可加入。</text>
					</view>
					<view class="fans-card__arrow" />
				</view>
			</swiper-item>
			<swiper-item>
				<view class="fans-card" @click="goInvite">
					<image class="fans-card__icon fans-card__icon--gift" src="/static/images/gold/invite-gift.png" mode="aspectFit" />
					<view class="fans-card__body">
						<view class="fans-card__title-row">
							<text class="fans-card__title">邀请有礼</text>
							<text class="fans-card__tag">黄金合伙人</text>
						</view>
						<text class="fans-card__desc">邀请好友双方都得奖励</text>
					</view>
					<text class="fans-card__reward">自己得¥10，好友得¥5!</text>
				</view>
			</swiper-item>
		</swiper>

		<view class="block">
			<view class="block__head">
				<text class="block__title">我的订购</text>
				<text class="block__more" @click="goOrders">全部订购 ›</text>
			</view>
			<view class="block__grid">
				<view v-for="item in mine.orders" :key="item.key" class="entry" @click="openOrderEntry(item)">
					<view class="entry__ico-wrap">
						<image class="entry__icon" :src="item.icon" mode="aspectFit" />
						<text v-if="orderCounts[item.key]" class="entry__badge">{{ orderCounts[item.key] }}</text>
					</view>
					<text class="entry__label">{{ item.label }}</text>
				</view>
			</view>
		</view>

		<view class="block">
			<view class="block__head">
				<text class="block__title">我的回收</text>
				<text class="block__more" @click="openRecycle()">全部回收 ›</text>
			</view>
			<view class="block__grid">
				<view v-for="item in mine.recycles" :key="item.key" class="entry" @click="openRecycle()">
					<image class="entry__icon" :src="item.icon" mode="aspectFit" />
					<text class="entry__label">{{ item.label }}</text>
				</view>
			</view>
		</view>

		<view class="menu">
			<view v-for="item in mine.menus" :key="item.key" class="menu__row" @click="openMenu(item)">
				<image class="menu__icon" :src="item.icon" mode="aspectFit" />
				<text class="menu__label">{{ item.label }}</text>
				<text class="menu__arrow">›</text>
			</view>
			<view class="logout" @click="logout">退出登录</view>
		</view>
		</template>

		<view class="fab" @click="openKf">
			<image class="fab__img" src="/static/icons/fab-headset.png" mode="aspectFit" />
			<text class="fab__text">客服</text>
		</view>

		<view v-if="kfVisible" class="kf-mask" @click="closeKf"></view>
		<view v-if="kfVisible" class="kf-sheet">
			<text class="kf-sheet__title">联系客服</text>
			<text class="kf-sheet__phone">客服热线 400-006-1661</text>
			<text class="kf-sheet__time">工作时间 9:00 - 21:00</text>
			<view class="kf-sheet__qr">
				<image class="kf-sheet__qr-img" src="/static/images/gold/kf-qr.png" mode="aspectFit" />
			</view>
			<text class="kf-sheet__tip">长按二维码加客服企业微信</text>
			<view class="kf-sheet__call" @click="callKf">
				<image class="kf-sheet__call-ico" src="/static/icons/mine-headset.png" mode="aspectFit" />
				<text>拨打电话</text>
			</view>
			<view class="kf-sheet__online" @click="onlineKf">在线客服</view>
			<text class="kf-sheet__cancel" @click="closeKf">取消</text>
		</view>

		<page-footer active="mine" />
	</view>
</template>

<script>
import pageFooter from '@/components/page-footer/index.vue'
import { getMine } from '@/api/mine.js'
import { getOrders } from '@/api/order.js'
import { logout as logoutApi } from '@/api/auth.js'
import { isLoggedIn } from '@/utils/guard.js'

export default {
	components: { pageFooter },
	data() {
		return {
			logged: false,
			gateRedirected: false,
			kfVisible: false,
			orderCounts: {},
			mine: {
				user: { name: '', member: '', avatar: '', balance: 0, fans: 0, subsidy: 0, subsidyStatus: '' },
				orders: [],
				recycles: [],
				menus: []
			}
		}
	},
	onLoad() {
		this.ensureLogin()
	},
	onShow() {
		// 从登录页返回时也走一遍：已登录则加载，未登录则送回登录页
		if (this.ensureLogin()) this.load()

	},
	methods: {
		// 未登录直接送登录页（只在首次触发，避免重复 reLaunch）
		ensureLogin() {
			this.logged = isLoggedIn()
			if (this.logged) return true
			if (!this.gateRedirected) {
				this.gateRedirected = true
				uni.reLaunch({ url: '/pages/user/login/index?redirect=' + encodeURIComponent('/pages/mine/index') })
			}
			return false
		},
		async load() {
			const [mine, orders] = await Promise.all([getMine(), getOrders()])
			this.mine = mine
			this.orderCounts = {
				pay: orders.filter((o) => o.status === 'pending_deposit').length,
				pickup: orders.filter((o) => o.status === 'pending_pickup' && !o.balancePaid).length,
				ship: orders.filter((o) => o.status === 'pending_pickup' && o.balancePaid && o.mode === 'logistics').length,
				receive: orders.filter((o) => o.status === 'pending_pickup' && o.balancePaid && o.mode === 'pickup').length
			}
		},
		goFans() {
			uni.navigateTo({ url: '/pages/user/fans/index' })
		},
		goInvite() {
			uni.navigateTo({ url: '/pages/invite/index' })
		},
		placeholder(title, desc) {
			uni.navigateTo({ url: `/pages/content/placeholder/index?title=${encodeURIComponent(title)}&desc=${encodeURIComponent(desc || '')}` })
		},
		openOrderEntry(item) {
			uni.navigateTo({ url: `/pages/trade/orders/index` })
		},
		goWallet() {
			uni.navigateTo({ url: '/pages/fund/wallet/index' })
		},
		goSettings() {
			uni.navigateTo({ url: '/pages/user/settings/index' })
		},
		openKf() {
			this.kfVisible = true
		},
		closeKf() {
			this.kfVisible = false
		},
		callKf() {
			uni.makePhoneCall({ phoneNumber: '4000061661', fail: () => {} })
		},
		onlineKf() {
			this.closeKf()
			uni.navigateTo({ url: '/pages/content/service/index' })
		},
		goMessages() {
			uni.navigateTo({ url: '/pages/user/messages/index' })
		},
		openProfile() {
			uni.navigateTo({ url: '/pages/user/profile/index' })
		},
		openRecycle() {
			uni.navigateTo({ url: '/pages/recycle/list/index' })
		},
		openMenu(item) {
			if (item.key === 'sell') {
				uni.navigateTo({ url: '/pages/recycle/apply/index' })
				return
			}
			if (item.key === 'recycle') {
				this.openRecycle()
				return
			}
			if (item.key === 'service') {
				uni.navigateTo({ url: '/pages/content/service/index' })
				return
			}
			if (item.key === 'guide') {
				uni.navigateTo({ url: '/pages/content/guide/index' })
				return
			}
			const routes = {
				coupon: '/pages/user/coupon/index',
				bank: '/pages/fund/bank/list/index',
				invoice: '/pages/trade/invoice/list/index',
				subsidy: '/pages/fund/subsidy/index'
			}
			if (routes[item.key]) {
				uni.navigateTo({ url: routes[item.key] })
				return
			}
			const map = {
				coupon: '优惠券在票 16 实现',
				bank: '银行卡在票 15 实现',
				invoice: '发票在票 16 实现',
				subsidy: '补贴在票 16 实现',
				sell: '出售/回收在票 09 实现',
				guide: ''
			}
			this.placeholder(item.label, map[item.key] || '')
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		copyMember() {
			uni.setClipboardData({ data: this.mine.user.member })
		},
		logout() {
			uni.showModal({
				title: '退出登录',
				content: '确定退出当前账号？',
				success: (res) => {
					if (res.confirm) {
						logoutApi()
						uni.reLaunch({ url: '/pages/user/login/index' })
					}
				}
			})
		},
		goOrders() {
			uni.navigateTo({ url: '/pages/trade/orders/index' })
		},
		todo(name) {
			this.placeholder(name, '在后续票据实现')
		}
	}
}
</script>

<style lang="scss" scoped>
.kf-mask {
	position: fixed;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	z-index: 199;
	background: rgba(0, 0, 0, 0.45);
}

.kf-sheet {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 200;
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 40rpx 48rpx calc(24rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	border-radius: 24rpx 24rpx 0 0;

	&__title {
		font-size: 36rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__phone {
		margin-top: 28rpx;
		font-size: 30rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__time {
		margin-top: 12rpx;
		font-size: 24rpx;
		color: #9A9A9A;
	}

	&__qr {
		margin-top: 28rpx;
		padding: 24rpx;
		background: #FFFFFF;
		border: 1rpx solid #EFE7D6;
		border-radius: 12rpx;
	}

	&__qr-img {
		width: 300rpx;
		height: 300rpx;
	}

	&__tip {
		margin-top: 20rpx;
		font-size: 24rpx;
		color: #9A9A9A;
	}

	&__call {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 92rpx;
		margin-top: 32rpx;
		font-size: 30rpx;
		font-weight: 600;
		color: #2B2B2B;
		background: $gold-gradient;
		border-radius: 999rpx;
	}

	&__call-ico {
		width: 36rpx;
		height: 36rpx;
		margin-right: 12rpx;
	}

	&__online {
		width: 100%;
		height: 92rpx;
		margin-top: 20rpx;
		line-height: 92rpx;
		text-align: center;
		font-size: 30rpx;
		font-weight: 600;
		color: #2B2B2B;
		background: #F5F4F1;
		border-radius: 999rpx;
	}

	&__cancel {
		margin-top: 24rpx;
		font-size: 28rpx;
		color: #9A9A9A;
	}
}

.entry {
	position: relative;

	&__ico-wrap {
		position: relative;
		width: 48rpx;
		height: 48rpx;
		line-height: 0;
	}

	&__badge {
		position: absolute;
		top: -14rpx;
		right: -18rpx;
		min-width: 32rpx;
		height: 32rpx;
		padding: 0 8rpx;
		background: #E8453C;
		border: 2rpx solid #FFFFFF;
		border-radius: 18rpx;
		font-size: 20rpx;
		line-height: 30rpx;
		color: #FFFFFF;
		text-align: center;
	}
}

.page {
	min-height: 100vh;
	padding-top: calc(var(--status-bar-height) + 88rpx);
	padding-bottom: calc(168rpx + env(safe-area-inset-bottom));
	background-color: #F3F1EB;
	// 背景图按 398 号原图取色生成（顶部暖金渐变到冷白），锚定在导航栏下沿，状态栏高度变化时色差不明显
	background-image: url('data:image/png;base64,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');
	background-size: 750rpx 640rpx;
	background-position: 0 calc(var(--status-bar-height) + 88rpx);
	background-repeat: no-repeat;
}

.top {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	z-index: 30;
	padding-top: var(--status-bar-height);
	background: #FFF6E1;

	&__bar {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 88rpx;
	}

	&__title {
		font-size: 38rpx;
		font-weight: 700;
		color: $gold-ink-900;
	}
}

.top__sub {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 96rpx;
	padding: 0 28rpx 0 46rpx;
}

.top__left {
	display: flex;
	align-items: center;
}

.top__ico {
	width: 48rpx;
	height: 48rpx;

	& + & {
		margin-left: 40rpx;
	}
}

.top__kf {
	display: flex;
	align-items: center;
	height: 78rpx;
	padding: 0 20rpx;
	background: #FFFEFB;
	border: 1rpx solid #F1E5CB;
	border-radius: $gold-radius-pill;
	font-size: 22rpx;
	color: #746E64;
}

.top__kf-ico {
	width: 28rpx;
	height: 28rpx;
	margin-right: 8rpx;
}

.profile {
	display: flex;
	align-items: flex-start;
	padding: 20rpx 30rpx 19rpx;

	&__avatar {
		width: 100rpx;
		height: 100rpx;
		margin-top: 19rpx;
		border-radius: 50%;
		background: #ECEEEF;
	}

	&__info {
		flex: 1;
		margin-left: 22rpx;
		margin-top: 8rpx;
	}

	&__name-row {
		display: flex;
		align-items: center;
	}

	&__name {
		font-size: 34rpx;
		font-weight: 700;
		color: $gold-ink-900;
	}

	&__badge {
		width: 26rpx;
		height: 26rpx;
		margin-left: 10rpx;
	}

	&__member {
		display: flex;
		align-items: center;
		margin-top: 24rpx;
	}

	&__member-text {
		font-size: 22rpx;
		color: $gold-ink-400;
	}

	&__copy {
		width: 29rpx;
		height: 29rpx;
		margin-left: 8rpx;
	}

	&__qr {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-top: 21rpx;
	}

	&__qr-img {
		width: 62rpx;
		height: 62rpx;
	}

	&__qr-text {
		margin-top: 6rpx;
		font-size: 20rpx;
		color: $gold-600;
	}
}

.assets {
	display: flex;
	align-items: center;
	height: 148rpx;
	margin: 22rpx 30rpx 0;
	background: #fff;
	border: 1rpx solid #ECE5D8;
	border-radius: $gold-radius-lg;

	&__cell {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	&__divider {
		flex: none;
		width: 1rpx;
		height: 54rpx;
		background: #ECE5D8;
	}

	&__num {
		font-size: 36rpx;
		font-weight: 600;
		color: $gold-ink-900;
	}

	&__label {
		margin-top: 4rpx;
		font-size: 26rpx;
		color: $gold-ink-400;
	}
}

.subsidy {
	display: flex;
	align-items: center;
	height: 136rpx;
	margin: 20rpx 30rpx 0;
	padding: 22rpx 26rpx;
	background: linear-gradient(90deg, #FFF7E5 0%, #FFEDC1 100%);
	border: 1rpx solid #F7E6C0;
	border-radius: $gold-radius-lg;

	&__body {
		flex: 1;
	}

	&__row {
		display: flex;
		align-items: baseline;
	}

	&__title {
		font-size: 28rpx;
		font-weight: 700;
		color: #373635;
	}

	&__tag {
		margin-left: 10rpx;
		padding: 3rpx 12rpx;
		background: #F5D9A2;
		border-radius: $gold-radius-pill;
		font-size: 20rpx;
		color: #8E641B;
	}

	&__amount {
		margin-left: 8rpx;
		font-size: 36rpx;
		font-weight: 800;
		color: #C0392B;
	}

	&__tip {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		color: #A0763A;
	}

	&__btn {
		padding: 14rpx 24rpx;
		background: $gold-gradient;
		border-radius: $gold-radius-pill;
		font-size: 24rpx;
		font-weight: 600;
		color: #fff;
	}
}

.promo-swiper {
	height: 148rpx;
	margin: 20rpx 30rpx 0;
}

.fans-card {
	display: flex;
	align-items: center;
	height: 148rpx;
	padding: 16rpx 24rpx;
	background: #fff;
	border: 1rpx solid $gold-line;
	border-radius: $gold-radius-lg;

	&__icon {
		width: 96rpx;
		height: 100rpx;
		margin-left: 28rpx;
		margin-top: 10rpx;
	}

	&__icon--gift {
		width: 100rpx;
		height: 100rpx;
		margin-top: 0;
	}

	&__reward {
		margin-left: 12rpx;
		margin-right: 8rpx;
		font-size: 22rpx;
		font-weight: 600;
		color: #E04B3F;
		white-space: nowrap;
	}

	&__body {
		flex: 1;
		margin-left: 10rpx;
	}

	&__title-row {
		display: flex;
		align-items: center;
	}

	&__title {
		font-size: 30rpx;
		font-weight: 700;
		color: $gold-ink-900;
	}

	&__tag {
		margin-left: 10rpx;
		padding: 2rpx 10rpx;
		background: #F5D9A2;
		border-radius: 8rpx;
		font-size: 20rpx;
		color: #8E641B;
	}

	&__desc {
		display: block;
		margin-top: 6rpx;
		font-size: 22rpx;
		color: $gold-ink-300;
	}

	&__desc--gold {
		color: #B29A76;
	}

	&__arrow {
		width: 21rpx;
		height: 21rpx;
		margin-right: 3rpx;
		border-top: 3.6rpx solid #F3CA7B;
		border-right: 3.6rpx solid #F3CA7B;
		border-radius: 3rpx;
		transform: rotate(45deg);
	}
}

.block {
	height: 237rpx;
	margin: 20rpx 30rpx 0;
	padding: 26rpx;
	background: #fff;
	border-radius: $gold-radius-lg;

	&__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	&__title {
		font-size: 30rpx;
		font-weight: 700;
		color: $gold-ink-900;
	}

	&__more {
		font-size: 22rpx;
		color: $gold-ink-400;
	}

	&__grid {
		display: flex;
		margin-top: 53rpx;
	}
}

.entry {
	flex: 1;
	display: flex;
	flex-direction: column;
	align-items: center;

	&__icon {
		width: 48rpx;
		height: 48rpx;
	}

	&__label {
		margin-top: 10rpx;
		font-size: 22rpx;
		color: $gold-ink-500;
	}
}

.menu {
	margin: 20rpx 30rpx 0;
	padding: 0 24rpx 26rpx;
	background: #fff;
	border: 1rpx solid #ECE5D8;
	border-radius: $gold-radius-lg;

	&__row {
		display: flex;
		align-items: center;
		height: 87rpx;
		border-bottom: 1rpx solid #ECE5D8;
	}

	&__icon {
		width: 34rpx;
		height: 34rpx;
		margin-right: 14rpx;
	}

	&__label {
		flex: 1;
		font-size: 26rpx;
		line-height: 1.2;
		color: #292722;
	}

	&__arrow {
		font-size: 26rpx;
		color: #A6A6A6;
		line-height: 1;
	}
}

.logout {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 76rpx;
	margin-top: 25rpx;
	background: #FFF6E1;
	border-radius: 12rpx;
	font-size: 26rpx;
	color: #8E641B;
}

.fab {
	position: fixed;
	right: 24rpx;
	bottom: calc(336rpx + env(safe-area-inset-bottom));
	z-index: 99;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	width: 94rpx;
	height: 94rpx;
	background: #5F5F5F;
	border-radius: 50%;
	box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.18);

	&__img {
		width: 36rpx;
		height: 36rpx;
	}

	&__text {
		margin-top: 5rpx;
		font-size: 17rpx;
		font-weight: 500;
		line-height: 1.2;
		color: #FBFBFB;
	}
}
</style>
