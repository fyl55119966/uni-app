<template>
	<view class="page">
		<nav-bar title="订购合同" bg="#FEFAEF" color="#2D2920" back-icon="/static/icons/ic-back-dark.png"
			:title-size="36" :fixed="true" :hairline="false" />

		<view class="doc">
			<text class="doc__h1">黄金订购电子合同</text>

			<text class="doc__p">本合同为《黄金订购合同》，旨在约定甲方向乙方购买黄金实物产品。本合同项下所有交易均以实物交割为最终目的，不涉及任何形式的标准化合约、保证金交易或杠杆交易。</text>
			<text class="doc__p">甲方：已实名认证信息 证件类型及号码：已注册会员号</text>
			<text class="doc__p">乙方：上金(河南)科技有限公司 统一社会信用代码：91410100MAKKQKD869 法定代表人：李永强 注册地址：河南省郑州市郑东新区金光路街道圃田泽路与美秀路北侧商业楼2层26266号</text>
			<text class="doc__p">鉴于：甲方通过乙方运营的"黄金销售"商城订购黄金，乙方同意按本合同约定进行销售。双方依据《中华人民共和国民法典》等相关法律，本着自愿、平等原则，达成以下协议：</text>

			<text class="doc__h2">第一条 商品信息与价格</text>
			<text class="doc__p">1.1 商品信息：</text>
			<text class="doc__p">1.1.1 商品名称：黄金。</text>
			<text class="doc__p">1.1.2 商品质量：黄金含金量≥99.9%。</text>
			<text class="doc__p">1.1.3 商品规格（单位克/g）：1、5、15、30、100。</text>
			<text class="doc__p">1.2 商品价格：以甲方在商城成功提交"立即订购"订单时的实时金价为准，确定为订购金价。</text>
			<text class="doc__p">1.3 订购数量：以甲方在商城成功提交"立即订购"订单时的数量为准，确定为订购数量。</text>
			<text class="doc__p">1.4 定金支付：甲方支付合同总价款10%的款项作为定金，用于锁定当前产品。特别提示：若甲方在提交"立即订购"订单后7个工作日（开市时间）内未支付尾款，视为违约，乙方有权没收定金；若金价波动导致定金不足以覆盖价差，乙方有权按第三条3.3约定缩短尾款支付时间，甲方逾期未支付的，视为违约，乙方有权解除合同并没收定金。</text>

			<text class="doc__h2">第二条 合同生效</text>
			<text class="doc__p">本合同自甲方在乙方商城点击确认"立即订购"订单并成功支付定金之日起生效。</text>

			<text class="doc__h2">第三条 尾款支付与履约选择</text>
			<text class="doc__p">3.1 支付尾款：甲方需在本合同生效之日起7个工作日（开市时间）内支付尾款提货，尾款 = 订购金价 × 总克重 × 税费 + 总工费 − 定金。</text>
			<text class="doc__p">3.2 支付尾款后生成待提货订单，甲方可通过以下方式提货：</text>
			<text class="doc__p">3.2.1 物流快递：商城将在3个工作日内发货，运费到付、由甲方自行承担；默认普通包装（免费），部分规格商品可选礼盒包装，需额外支付礼盒包装费。特别提示：甲方应保证收货信息真实准确，因收货信息错误或变更未及时告知乙方产生的问题，由甲方自行承担。</text>
			<text class="doc__p">3.2.2 门店自提：甲方可到支持自提的线下门店提货，建议提前电话预约提货时间；包装约定同上。</text>
			<text class="doc__p">3.2.3 寄存金币：甲方可选择将黄金按克重寄存至商城金币账户，随时可申请提取。</text>
			<text class="doc__p">3.3 重要风险提示（风控锁定，请特别关注）：如遇金价波动较大，导致甲方订单浮动损失 ≥ 已付定金的90%时，系统将自动对订单进行风控锁定并通过短信通知甲方：</text>
			<text class="doc__p">3.3.1 时间调整：若订单剩余付款时间 &gt; 24小时，自动缩短为24小时；若剩余时间≤24小时，保持原倒计时；</text>
			<text class="doc__p">3.3.2 风控锁定期间甲方申请退订的，仅退还定金的10%，其余90%不予退还；</text>
			<text class="doc__p">3.3.3 锁定后甲方逾期仍未付清尾款的，视为违约，定金全额不予退还。</text>
			<text class="doc__p">3.4 特别提示：基于金价实时变动，本商城商品一经售出（提货后），不支持退换货；除产品质量问题外（凭国家认可的检测机构出具的检测报告），不接受任何形式的退换货要求。</text>
			<text class="doc__p"><text class="doc__strong">3.4.1 质量问题处理：</text>3.4.1.1 有开箱视频：请在收货24小时内提供开箱视频，换货运费由商城承担（包邮）；3.4.1.2 无开箱视频：请在收货24小时内联系客服协商处理，如仍需换货，运费由甲方自行承担。</text>
			<text class="doc__p">3.5 特别提示：商品贵重，请务必本人签收，因非本人签收产生的相关问题乙方概不承担。</text>

			<text class="doc__h2">第四条 退订与退款</text>
			<text class="doc__p">4.1 退订：甲方未提货前（待付款、待付尾款、全款待提货）可提交退订。订单提交后10分钟冷却期内不可发起退订；乙方风控可根据因频繁交易触发交易风险检验可顺延办理，累计顺延最长120分钟。市场休市期间暂停受理退订，休市期间金价波动风险由甲方承担。甲方异常交易，乙方有权驳回退订申请。</text>
			<text class="doc__p">4.2 未付定金的订单，甲方可免费取消，不产生任何费用。</text>
			<text class="doc__p">4.3 已付款订单退订，退款金额 = 已付金额 + 金价盈亏 − 退订违约金（最低为零），退款实时退回甲方账户余额：</text>
			<text class="doc__p">4.3.1 金价盈亏：按申请退订时的实时回购价与甲方锁定订购价的差额 × 总克重计算，金价上涨为甲方收益、下跌为甲方损失；</text>
			<text class="doc__p">4.3.2 退订违约金：订单成立24小时内退订，每克收取0.5元 + 锁定金价的千分之一（约每克1.4~1.5元）；超过24小时后，每克每天再加收0.2元（不足一天按一天计）。举例：以当前金价900元/克为例，每克违约金 = 0.5 + 900 × 0.1% = 0.5 + 0.9 = 1.40 元/克；订购1000克则违约金为1.40 × 1000 = 1400 元。金价越高，每克违约金相应略增（如金价1000元/克时为1.50元/克）。超过24小时后，每克每天再加收0.2元（不足一天按一天计）。举例：第3天退订，每克违约金 = 1.40 + 0.2 × 2</text>
			<text class="doc__p">4.4 风控锁定订单的退订按第三条3.3.2执行。</text>

			<text class="doc__h2">第五条 违约责任</text>
			<text class="doc__p">5.1 乙方承诺，本合同项下所有黄金产品均为实物黄金，且已入库或可随时提取。甲方支付尾款后，有权在指定仓库或指定地点提取实物。若甲方未在约定时间提取实物，乙方有权按日收取仓储费（订单总额的0.05%/天，每日最高10元），但不得将未提取的实物进行对冲或平仓操作。</text>
			<text class="doc__p">5.2 甲方确认知晓黄金价格存在波动风险。甲方支付的定金仅用于锁定产品，不代表甲方即刻获得所购黄金的所有权。特别提示：若金价下跌导致甲方放弃支付尾款或逾期未支付尾款，甲方构成违约，乙方有权依据《民法典》第五百八十七条规定没收定金。</text>

			<text class="doc__h2">第六条 不可抗力</text>
			<text class="doc__p">6.1 因不可抗力（包括但不限于自然灾害如台风、地震、洪水、瘟疫，政府行为如征收、征用，社会异常事件如战争、罢工、武装冲突，或特定行业风险事件如上海黄金交易所或相关国家级黄金交易市场因前述原因导致的全天停市、交易暂停、系统瘫痪超过24小时等）不能预见、不能避免的客观情况导致一方不能履行本合同的，双方均不承担违约责任。</text>

			<text class="doc__h2">第七条 争议解决</text>
			<text class="doc__p">7.1 特别提示：因本合同引起的或与本合同有关的任何争议，双方应友好协商解决；协商不成的，任何一方均可向乙方所在地有管辖权的人民法院提起诉讼。</text>

			<text class="doc__h2">第八条 其他约定</text>
			<text class="doc__p">8.1 本合同通过乙方商城电子系统订立，一式两份，双方各执一份，具有同等法律效力。</text>
			<text class="doc__p">8.2 乙方通过甲方注册时预留的联系方式（手机短信、电子邮箱或App站内信）发出的通知，一经发出即视为送达。</text>

			<text class="doc__foot">— 本合同最终解释权归乙方所有 —</text>
		</view>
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
	background: #FFFFFF;
	padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
}

.doc {
	padding: 30rpx 34rpx 0;
}

.doc__h1 {
	display: block;
	margin: 4rpx 0 22rpx;
	font-size: 30rpx;
	font-weight: 700;
	line-height: 1.45;
	color: #2E2A21;
}

.doc__h2 {
	display: block;
	margin: 42rpx 0 2rpx;
	font-size: 28rpx;
	font-weight: 700;
	line-height: 1.63;
	color: #2E2A21;
}

.doc__p {
	display: block;
	margin-bottom: 12rpx;
	font-size: 28rpx;
	line-height: 1.63;
	color: #404040;
	word-break: break-all;
}

.doc__strong {
	font-weight: 700;
	color: #2E2A21;
}

.doc__foot {
	display: block;
	margin: 56rpx 0 16rpx;
	text-align: center;
	font-size: 24rpx;
	line-height: 1.6;
	color: #A49C90;
}
</style>
