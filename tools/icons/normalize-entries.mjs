// Normalizes the 8 order/recycle entry icons so they all render at the same
// visual size and colour: alpha is trimmed to the ink box, recoloured with a
// single gold, alpha peak unified, scaled to a common max side and centred on
// a square canvas. Keeps each icon's original shape.
import sharp from 'sharp'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '../..')
const PNG_DIR = path.join(ROOT, 'static/icons')
// 设计稿色 #F3CA7B：图标放在白色卡片上，笔画峰值 alpha 为 ALPHA_PEAK，
// 因此存储色要比目标色深一些，合成到白底后才是 #F3CA7B。
const TARGET = { r: 0xf3, g: 0xca, b: 0x7b }
const ALPHA_PEAK = 255
const A = ALPHA_PEAK / 255
const R = Math.round((TARGET.r - 255 * (1 - A)) / A)
const G = Math.round((TARGET.g - 255 * (1 - A)) / A)
const B = Math.round((TARGET.b - 255 * (1 - A)) / A)
const CANVAS = 96
const INK = 89

const names = ['ord-pay', 'ord-pickup', 'ord-ship', 'ord-receive',
  'rec-deliver', 'rec-accept', 'rec-done', 'rec-breach']

for (const name of names) {
  const file = path.join(PNG_DIR, `${name}.png`)

  const trimmed = await sharp(file)
    .ensureAlpha()
    .trim({ threshold: 8 })
    .png()
    .toBuffer({ resolveWithObject: true })

  const { width: tw, height: th } = trimmed.info
  const scale = INK / Math.max(tw, th)
  const w = Math.max(1, Math.round(tw * scale))
  const h = Math.max(1, Math.round(th * scale))

  const { data, info } = await sharp(trimmed.data)
    .resize(w, h, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true })

  let peak = 1
  for (let i = 3; i < data.length; i += 4) if (data[i] > peak) peak = data[i]
  const k = ALPHA_PEAK / peak

  // raw RGBA is treated as premultiplied by sharp when encoding, so the colour
  // has to be premultiplied by the final alpha to land on the target pixel value
  for (let i = 0; i < data.length; i += 4) {
    const a = Math.min(255, Math.round(data[i + 3] * k))
    data[i] = Math.round((R * a) / 255)
    data[i + 1] = Math.round((G * a) / 255)
    data[i + 2] = Math.round((B * a) / 255)
    data[i + 3] = a
  }

  const left = Math.round((CANVAS - w) / 2)
  const top = Math.round((CANVAS - h) / 2)

  await sharp({
    create: { width: CANVAS, height: CANVAS, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
  })
    .composite([{ input: await sharp(data, { raw: info }).png().toBuffer(), left, top }])
    .png({ compressionLevel: 9 })
    .toFile(file)

  console.log(`${name}: ink ${tw}x${th} -> ${w}x${h}, alpha peak ${peak} -> ${ALPHA_PEAK}`)
}
