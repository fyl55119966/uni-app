// 数据缝总开关：true 全站走 api/ 内的 mock；false 走后端。
// 后端联调时把 USE_MOCK 改为 false，并把 BASE_URL 指向网关（含 /api 前缀）。
export const USE_MOCK = false
// 本地模拟充值：true 时充值不发起真实支付，直接给账户加余额（联调用）
export const MOCK_RECHARGE = true
export const BASE_URL = 'https://pai1.zxyj18.xyz/api'
// H5 站点地址：邀请二维码/分享链接指向这里，扫码后落到注册页
export const H5_BASE = 'https://pay.shangjinhuangjin.com'
export const TOKEN_KEY = 'gold_token'
export const USER_KEY = 'gold_user'
// 休市校验总开关（仅测试/开发环境生效；正式版一律强制校验）
// false = 按交易时段校验；true = 全局跳过休市校验（前后端休市提示都不再拦截）
export const SKIP_MARKET_CHECK = false

export const SHARE_INVITE_IMAGE = '/pages/invite/static/share-invite-home.jpg'
