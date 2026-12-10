import { getPayPwdStatus } from '@/api/paypwd.js'

let pending = null

// 支付前统一检查支付密码是否已设置（金币定金 / 金币尾款 / 小店余额支付共用）
// - is_set=1：放行，进入 6 位密码键盘
// - is_set=0：弹窗引导去「设置支付密码」，本次支付中断
// - 状态接口异常：不阻塞支付，最终以后端支付接口的校验为准
export function ensurePayPwdSet() {
	if (pending) return pending
	pending = (async () => {
		let status = null
		try {
			status = await getPayPwdStatus()
		} catch (e) {
			return true
		}
		if (Number(status && status.is_set) === 1) return true
		return new Promise((resolve) => {
			uni.showModal({
				title: '请先设置支付密码',
				content: '支付定金、尾款或使用余额支付前，需要先设置 6 位支付密码',
				confirmText: '去设置',
				cancelText: '取消',
				success: (res) => {
					if (!res.confirm) {
						resolve(false)
						return
					}
					uni.navigateTo({
						url: '/pages/recycle/security/pay/index',
						complete: () => resolve(false)
					})
				},
				fail: () => resolve(false)
			})
		})
	})()
	pending.finally(() => {
		pending = null
	})
	return pending
}
