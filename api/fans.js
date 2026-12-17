import { request } from './request.js'

// 我的粉丝列表：GET /invite/fans
// 参数由页面传入（tab / start_time / end_time / keyword / sort / order / page / limit）
export function getFans(params = {}) {
	return request({
		url: '/invite/fans',
		method: 'GET',
		data: params
	})
}
