<template>
	
	<view class="page-root">
		<nav-bar title="我的银行卡" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
			hairline-color="#EFE6D3" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view v-if="!cards.length" class="empty">
			<image class="empty__icon" src="/static/icons/ic-bank.png" mode="aspectFit" />
			<text class="empty__title">暂无银行卡</text>
			<text class="empty__desc">添加银行卡用于接收提现资金</text>
		</view>

		<view v-for="card in cards" :key="card.id" class="card">
			<view class="card__top">
				<text class="card__bank">{{ card.bank }}</text>
				<text v-if="card.isDefault" class="card__tag">默认</text>
			</view>
			<text class="card__num">**** **** **** {{ card.tail }}</text>
			<view class="card__bottom">
				<text class="card__name">{{ card.name }}</text>
				<view class="card__actions">
					<text v-if="!card.isDefault" class="card__link" @click="setDefault(card)">设为默认</text>
					<text class="card__link is-danger" @click="unbind(card)">解绑</text>
				</view>
			</view>
		</view>

		
	</view>
		</scroll-view>
		<view class="bar">
			<view class="bar__btn" @click="add">
				<text class="bar__plus">＋</text>
				<text class="bar__text">添加银行卡</text>
			</view>
		</view>
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getCards, removeCard, setDefaultCard } from '@/api/bank.js'

export default {
	components: { navBar },
	data() {
		return { cards: [] }
	},
	onShow() {
		this.cards = getCards()
	},
	methods: {
		add() {
			uni.navigateTo({ url: '/pages/fund/bank/add/index' })
		},
		setDefault(card) {
			setDefaultCard(card.id)
			this.cards = getCards()
			uni.showToast({ title: '已设为默认', icon: 'none' })
		},
		unbind(card) {
			uni.showModal({
				title: '解绑银行卡',
				content: `确认解绑尾号 ${card.tail} 的银行卡？`,
				success: (res) => {
					if (!res.confirm) return
					this.cards = removeCard(card.id)
					uni.showToast({ title: '已解绑', icon: 'none' })
				}
			})
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding: 0 26rpx calc(180rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding-top: 372rpx;

	&__icon {
		width: 150rpx;
		height: 150rpx;
	}

	&__title {
		margin-top: 40rpx;
		font-size: 28rpx;
		color: #6F6A62;
	}

	&__desc {
		margin-top: 12rpx;
		font-size: 22rpx;
		color: #A9A49C;
	}
}

.card {
	margin-top: 20rpx;
	padding: 26rpx;
	background: #fff;
	border: 1rpx solid #F0ECE1;
	border-radius: 18rpx;

	&__top {
		display: flex;
		align-items: center;
	}

	&__bank {
		font-size: 30rpx;
		font-weight: 600;
		color: #2B2B2B;
	}

	&__tag {
		margin-left: 12rpx;
		padding: 4rpx 14rpx;
		background: #FBF3E2;
		border: 1rpx solid #E3C88F;
		border-radius: 999rpx;
		font-size: 20rpx;
		color: #B8862B;
	}

	&__num {
		display: block;
		margin-top: 16rpx;
		font-size: 32rpx;
		letter-spacing: 2rpx;
		color: #4D4841;
	}

	&__bottom {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 20rpx;
		padding-top: 18rpx;
		border-top: 1rpx solid #F3EFE9;
	}

	&__name {
		font-size: 24rpx;
		color: #8A857D;
	}

	&__actions {
		display: flex;
	}

	&__link {
		margin-left: 24rpx;
		font-size: 24rpx;
		color: #B8862B;

		&.is-danger {
			color: #C0504D;
		}
	}
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 14rpx 26rpx calc(20rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;

	&__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 88rpx;
		background: $gold-gradient;
		border-radius: 14rpx;
	}

	&__plus {
		margin-right: 8rpx;
		font-size: 32rpx;
		color: #352811;
	}

	&__text {
		font-size: 30rpx;
		font-weight: 600;
		color: #352811;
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
