<template>
	<view class="page-root">
		<nav-bar title="退订规则" bg="#FFFAEF" color="#1F1F1F" hairline hairline-color="#F0ECE1"
		back-icon="/static/icons/ic-back-dark.png" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="doc">
		<text class="doc__h">一、退订时间要求</text>
		<text class="doc__p">支付定金后 10 分钟内为冷却期，冷却期内不可申请退订；支付定金后 7 天内可申请退订，超过 7 天系统自动收单并按违约处理。</text>
		<text class="doc__p">尾款支付完成后（已支付全款），订单不再支持退订。</text>
		<text class="doc__p">休市期间（周六、周日）暂停受理退订，开市后恢复申请。</text>

		<text class="doc__h">二、退订盈亏核算</text>
		<text class="doc__p">退订按提交试算时的实时金价与订购金价差额核算：</text>
		<text class="doc__p">整单盈亏 =（当前实时金价 - 订购金价）× 克重</text>
		<text class="doc__p">金价上涨：盈利部分全额随本金退还；</text>
		<text class="doc__p">金价下跌：亏损部分从本金中扣除，由客户自行承担。</text>

		<text class="doc__h">三、工费定金不退</text>
		<text class="doc__p">下单时收取的工费定金（订单总额的 10% 中属于工费的部分）在退订时不退还，仅退还货款对应的定金与盈亏。</text>

		<text class="doc__h">四、实际退款金额</text>
		<text class="doc__p">实际退款 = 已付定金 + 整单盈亏 - 不退工费定金</text>
		<text class="doc__p">页面上「预估退款」即按上述公式实时计算，最终以提交时的实时金价为准。</text>

		<text class="doc__h">五、风险兜底规则</text>
		<text class="doc__p">若退订时金价浮亏达到已付定金的 90%，按风险兜底处理，仅退还定金的 10%，其余款项不予退还；该规则不再触发订单锁定，历史风控锁定订单仍可正常申请退订。</text>

		<text class="doc__h">六、退款到账</text>
		<text class="doc__p">退订成功后订单状态变为「已退订」，退款实时退回账户余额，可随时提现。</text>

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
	padding: 8rpx 32rpx 40rpx;

	&__h {
		display: block;
		margin: 36rpx 0 16rpx;
		font-size: 32rpx;
		font-weight: 700;
		color: #1F1F1F;
	}

	&__p {
		display: block;
		margin-bottom: 14rpx;
		font-size: 28rpx;
		line-height: 46rpx;
		color: #4A4A4A;
	}

	&__foot {
		display: block;
		margin-top: 60rpx;
		font-size: 24rpx;
		color: #A8A196;
		text-align: center;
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
