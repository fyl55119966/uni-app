// 数据缝总开关：true 全站走 api/ 内的 mock；false 走后端。
// 后端联调时把 USE_MOCK 改为 false，并把 BASE_URL 指向网关（含 /api 前缀）。
export const USE_MOCK = false
export const BASE_URL = 'http://pai1.zxyj18.xyz/api'
export const TOKEN_KEY = 'gold_token'
export const USER_KEY = 'gold_user'
