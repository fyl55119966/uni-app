<template>
	<view class="page-root">
		<nav-bar title="小店规则" bg="#FFFAEF" color="#1F1F1F" hairline hairline-color="#F0ECE1"
		back-icon="/static/icons/ic-back-dark.png" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="doc">
		<text class="doc__h">一、黄金计价、付款、提货规则</text>
		<text class="doc__p">货款结算：黄金货款按下单实时大盘金价计算，货款 = 克重 × 实时金价，下单时一次性付清全款，订单变为待提货。</text>
		<text class="doc__p">工费结算：工费为固定单价 × 克重，下单不用付工费，仅提货时一次性结清工费，不提货不产生工费。</text>
		<text class="doc__p">例：10g、金价 1000 元/g、工费 80 元/g：下单付货款 10000 元，提货再补工费 800 元。</text>
		<text class="doc__p">提货：待提货订单可任意时间申请提货，补齐全额工费即可提货。</text>

		<text class="doc__h">二、黄金退订盈亏规则</text>
		<text class="doc__p">退订按下单金价、退订当日实时金价差额核算盈亏：</text>
		<text class="doc__p">金价上涨：盈利全额退还给客户；</text>
		<text class="doc__p">金价下跌：亏损金额从本金里扣除，亏损由客户自行承担。</text>

		<text class="doc__h">三、黄金退订违约金（必扣，按订单克重计费）</text>
		<text class="doc__p">退订 ≤24 小时：单笔违约金 0.5 元 + 订单原始全款 × 1‰手续费</text>
		<text class="doc__p">退订 &gt; 24 小时：在 24 小时计费标准之上，每多滞留 1 天，单克再加收 0.2 元，按实际滞留天数累加</text>

		<text class="doc__h">四、黄金最终退款计算公式</text>
		<text class="doc__p">最终退款 = （退订当日金价-下单金价）× 克重 + 原始实付货款 - 退订违约金</text>
		<text class="doc__p">备注：未提货订单无工费，退订不用结算工费。</text>

		<text class="doc__h">五、银饰 &amp; 翡翠特殊约定</text>
		<text class="doc__p">银饰、翡翠为一口价商品，下单成交后一律不支持退款、退订，下单前请知悉。</text>

		<text class="doc__foot">— 以上规则最终解释权归本平台所有 —</text>
	</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'

export default {
	components: { navBar }
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
}

.doc {
	padding: 30rpx 34rpx 60rpx;

	&__h {
		display: block;
		margin-top: 30rpx;
		font-size: 32rpx;
		font-weight: 700;
		line-height: 48rpx;
		color: #1F1F1F;

		&:first-child {
			margin-top: 6rpx;
		}
	}

	&__p {
		display: block;
		margin-top: 16rpx;
		font-size: 28rpx;
		line-height: 46rpx;
		color: #3F3B38;
	}

	&__foot {
		display: block;
		margin-top: 60rpx;
		font-size: 24rpx;
		text-align: center;
		color: #B3AEA6;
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
