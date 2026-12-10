// 采样真实接口返回，落到 tests/fixtures/<name>.json（只存 data，可直接给 shot.mjs 当 stub）
// 用法：
//   node tools/api-sample.mjs --name recycle-list "/api/gold/recycle/list?tab=all"
//   node tools/api-sample.mjs --name products "/api/products" --public
// 选项：
//   --name   文件名（不带 .json）
//   --base   接口根地址，默认 https://pai1.zxyj18.xyz
//   --token  手动指定 token；不传则读微信开发者工具本地存储里的 gold_token
//   --public 不带鉴权头
//   --out    输出目录，默认 tests/fixtures
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'node:fs'
import { get } from 'node:https'
import path from 'node:path'

const argv = process.argv.slice(2)
const opt = { name: '', base: 'https://pai1.zxyj18.xyz', token: '', pub: false, out: 'tests/fixtures', path: '' }
const rest = []
for (let i = 0; i < argv.length; i++) {
	const a = argv[i]
	if (a === '--name') opt.name = argv[++i]
	else if (a === '--base') opt.base = argv[++i]
	else if (a === '--token') opt.token = argv[++i]
	else if (a === '--out') opt.out = argv[++i]
	else if (a === '--public') opt.pub = true
	else if (a === '--help' || a === '-h') {
		console.log('用法：node tools/api-sample.mjs --name <名字> "/api/xxx?y=z" [--public] [--token xxx]')
		process.exit(0)
	} else if (a.startsWith('--')) {
		console.error(`未知参数：${a}`)
		process.exit(2)
	} else rest.push(a)
}

opt.path = rest[0] || ''
if (!opt.name || !opt.path) {
	console.error('缺少 --name 或接口路径，例如：node tools/api-sample.mjs --name recycle-list "/api/gold/recycle/list?tab=all"')
	process.exit(2)
}

// 从微信开发者工具最近一次会话的 storage 里取 token
function tokenFromDevtools() {
	const dir = 'C:/Users/Administrator/AppData/Local/微信开发者工具/User Data'
	let best = ''
	let bestTime = 0
	try {
		for (const profile of readdirSync(dir)) {
			const storageDir = path.join(dir, profile, 'WeappSimulator/WeappStorage')
			if (!existsSync(storageDir)) continue
			for (const f of readdirSync(storageDir)) {
				if (!/^storage_.*\.json$/.test(f)) continue
				const full = path.join(storageDir, f)
				const t = statSync(full).mtimeMs
				if (t > bestTime) {
					bestTime = t
					best = full
				}
			}
		}
		if (!best) return ''
		const raw = JSON.parse(readFileSync(best, 'utf8'))
		const item = raw['0'] && raw['0'].gold_token
		return (item && item.data) || ''
	} catch {
		return ''
	}
}

const token = opt.token || (opt.pub ? '' : tokenFromDevtools())
if (!opt.pub && !token) {
	console.error('没有可用的 token：请先在小程序里登录，或加 --public，或用 --token 指定')
	process.exit(2)
}

const url = opt.base + opt.path
const headers = { Accept: 'application/json' }
if (token) headers['Authori-zation'] = 'Bearer ' + token

const body = await new Promise((resolve, reject) => {
	const req = get(url, { headers }, (res) => {
		let buf = ''
		res.on('data', (c) => (buf += c))
		res.on('end', () => resolve({ status: res.statusCode, body: buf }))
	})
	req.on('error', reject)
	req.setTimeout(30000, () => req.destroy(new Error('请求超时 30s')))
})

if (body.status !== 200) {
	console.error(`HTTP ${body.status}：${body.body.slice(0, 300)}`)
	process.exit(1)
}
let json
try {
	json = JSON.parse(body.body)
} catch {
	console.error('返回不是 JSON：' + body.body.slice(0, 300))
	process.exit(1)
}
if (json.status !== 200) {
	console.error(`接口 status=${json.status} msg=${json.msg || ''}`)
	process.exit(1)
}
const data = json.data
if (data === undefined) {
	console.error('返回里没有 data 字段')
	process.exit(1)
}

mkdirSync(opt.out, { recursive: true })
const file = path.join(opt.out, opt.name + '.json')
writeFileSync(file, JSON.stringify(data, null, '\t') + '\n')
const shape = Array.isArray(data) ? `数组(${data.length})` : `对象(${Object.keys(data).slice(0, 8).join(', ')})`
console.log(`已保存 ${file}`)
console.log(`data 形状：${shape}`)
console.log(`用法：node tools/shot.mjs --route /pages/xxx/index --stub-file "**/api/xxx=@${opt.name}"`)
