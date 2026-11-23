// 编译守卫：模板 / 脚本 / 样式 三段都过一遍，避免"check 全绿但页面白屏"
// 用法：node tools/compile-check.mjs [--update-baseline]
import { readFile, writeFile, mkdtemp, rm, readdir } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const compiler = require('vue-template-compiler')
const sass = require('sass')

const ROOT = path.resolve(import.meta.dirname, '..')
const SCAN_DIRS = ['pages', 'components']
const SKIP_DIRS = new Set(['node_modules', 'unpackage', '.scratch', '.git', 'static', 'dist'])
const BASELINE = path.join(ROOT, 'tools', 'compile-baseline.json')
const run = promisify(execFile)

const errors = new Map()
const rel = (p) => path.relative(ROOT, p).replaceAll('\\', '/')

async function walk(dir) {
	const out = []
	let entries
	try {
		entries = await readdir(dir, { withFileTypes: true })
	} catch {
		return out
	}
	for (const entry of entries) {
		if (entry.isDirectory()) {
			if (SKIP_DIRS.has(entry.name)) continue
			out.push(...(await walk(path.join(dir, entry.name))))
		} else if (entry.name.endsWith('.vue')) {
			out.push(path.join(dir, entry.name))
		}
	}
	return out
}

// 深度感知地取顶层块，避免把 <template v-if> 当成结束标签
function topBlock(source, tag) {
	const openRe = new RegExp('<' + tag + '(\\s[^>]*)?>', 'g')
	const open = openRe.exec(source)
	if (!open) return null
	const bodyStart = open.index + open[0].length
	const tagRe = new RegExp('<(/?)' + tag + '(\\s[^>]*)?>', 'g')
	tagRe.lastIndex = bodyStart
	let depth = 1
	let m
	while ((m = tagRe.exec(source))) {
		if (m[1] === '/') {
			depth -= 1
			if (depth === 0) return { attrs: open[0], body: source.slice(bodyStart, m.index) }
		} else if (!/\/>$/.test(m[0])) {
			depth += 1
		}
	}
	return { attrs: open[0], body: source.slice(bodyStart) }
}

function addError(file, msg) {
	const key = rel(file)
	if (!errors.has(key)) errors.set(key, [])
	errors.get(key).push(msg)
}

function checkTemplate(file, body) {
	const res = compiler.compile(body, { comments: true })
	for (const e of res.errors) {
		// uni-app 条件编译指令（#ifdef 等）会被预处理器剔除，这里不算错误
		if (/between v-if and v-else/.test(e)) continue
		addError(file, `模板: ${e}`)
	}
}

async function checkScript(file, body, tmpDir) {
	const cleaned = body.replace(/^\s*import[\s\S]*?from\s+['"][^'"]+['"]\s*$/gm, '')
	const tmp = path.join(tmpDir, 'snippet.mjs')
	await writeFile(tmp, cleaned, 'utf8')
	try {
		await run(process.execPath, ['--check', tmp])
	} catch (error) {
		const msg = String(error.stderr || error.message).split('\n').filter(Boolean)[0] || ''
		addError(file, '脚本: ' + msg.replace(/\s+/g, ' ').slice(0, 160))
	}
}

function checkStyle(file, body, lang, uniScss) {
	if (lang && !/scss|sass/.test(lang)) return
	try {
		sass.compileString(uniScss + '\n' + body, { style: 'expanded', logger: sass.Logger.silent })
	} catch (error) {
		addError(file, '样式: ' + String(error.message).split('\n')[0])
	}
}

const uniScss = await readFile(path.join(ROOT, 'uni.scss'), 'utf8').catch(() => '')
const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'dsh-vue-'))

const files = (await Promise.all(SCAN_DIRS.map((d) => walk(path.join(ROOT, d))))).flat()
for (const file of files) {
	const src = await readFile(file, 'utf8')
	const template = topBlock(src, 'template')
	const script = topBlock(src, 'script')
	const style = topBlock(src, 'style')
	if (!template) addError(file, '缺少 <template>')
	else checkTemplate(file, template.body)
	if (script) await checkScript(file, script.body, tmpDir)
	if (style) {
		const lang = /lang=["']([^"']+)["']/.exec(style.attrs)?.[1] || ''
		checkStyle(file, style.body, lang, uniScss)
	}
}

await rm(tmpDir, { recursive: true, force: true })

// 基线：旧文件（CRMEB 遗留）的既有问题先记账，只拦截新增
let baseline = []
try {
	baseline = JSON.parse(await readFile(BASELINE, 'utf8')).files || []
} catch {
	baseline = []
}
const baselineSet = new Set(baseline)
const failing = [...errors.keys()].sort()

if (process.argv.includes('--update-baseline')) {
	await writeFile(BASELINE, JSON.stringify({ files: failing }, null, '\t') + '\n', 'utf8')
	console.log(`compile-check: 基线已更新，登记 ${failing.length} 个既有问题文件`)
	process.exit(0)
}

const fresh = failing.filter((f) => !baselineSet.has(f))
const fixed = baseline.filter((f) => !errors.has(f))

if (fixed.length) {
	console.log(`提示：${fixed.length} 个基线文件已修复，可运行 --update-baseline 收缩基线`)
}

if (fresh.length) {
	console.error(`compile-check 失败：${fresh.length} 个文件新增编译错误`)
	for (const f of fresh) {
		for (const msg of errors.get(f).slice(0, 4)) console.error(`  - ${f} ${msg}`)
	}
	process.exit(1)
}

console.log(`compile-check ok（${files.length} 个 .vue 全部通过；基线内既有问题 ${baseline.length} 个）`)
