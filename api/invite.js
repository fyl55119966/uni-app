import { request, withMock } from './request.js'

const MOCK_INDEX = {
	uid: 3002,
	nickname: '用户3002',
	avatar: '',
	invite_code: '3OSC7YSW4X5R',
	role: 0,
	role_text: '无',
	invite_path: '',
	invite_count: 0,
	order_count: 0,
	reward_amount: '0.00',
	config: {
		status: 1,
		trigger: 1,
		trigger_text: '好友注册成功后发放',
		inviter_amount: '10.00',
		invitee_amount: '5.00',
		level1_ratio: '0',
		dealer_ratio: '0',
		ops_ratio: '0'
	},
	rule: '好友通过你的邀请码注册成功后，你获得邀请奖励，好友获得新人奖励；好友每笔有效订单按比例返佣。'
}

const MOCK_RANKING = { rank: [], my_rank: 0, my_invite_count: 0 }

const MOCK_POSTER = {
	invite_code: '3OSC7YSW4X5R',
	invite_path: '',
	title: '邀请有礼',
	desc: '邀请好友注册，双方得奖励',
	posters: []
}

// 邀请有礼首页数据：邀请码、我的邀请统计、活动配置、规则文案
export function getInviteIndex() {
	return withMock(() => MOCK_INDEX, { url: '/invite/index', method: 'GET' })
}

// 排行榜：type = week | month
export function getInviteRanking(type = 'week') {
	return withMock(() => MOCK_RANKING, { url: '/invite/ranking', method: 'GET', data: { type } })
}

// 邀请海报：返回 title/desc/posters 底图
export function getInvitePoster() {
	return withMock(() => MOCK_POSTER, { url: '/invite/poster', method: 'GET' })
}

export { MOCK_INDEX, MOCK_RANKING, MOCK_POSTER }
