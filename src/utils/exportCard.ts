import { toBlob, toPng } from 'html-to-image'

export interface ExportCardResult {
  filename: string
  usedCorsFallback: boolean
  replacedImagesCount: number
  width: number
  height: number
}

export interface CopyCardResult {
  usedCorsFallback: boolean
  replacedImagesCount: number
}

export class ClipboardCopyError extends Error {
  public readonly reason: 'UNSUPPORTED' | 'DENIED' | 'RENDER_FAILED'

  constructor(
    reason: 'UNSUPPORTED' | 'DENIED' | 'RENDER_FAILED',
    message: string,
  ) {
    super(message)
    this.name = 'ClipboardCopyError'
    this.reason = reason
  }
}

export function sanitizeFilename(rawName: string): string {
  const cleaned = rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)

  return `dotafolio-${cleaned || 'player'}.png`
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function createInitialsBadgeDataUrl(
  initials: string,
  width: number,
  height: number,
): string {
  const safeW = Math.max(40, Math.round(width || 80))
  const safeH = Math.max(40, Math.round(height || 44))
  const fontSize = Math.round(Math.min(safeW, safeH) * 0.4)
  const label = escapeXml((initials || 'D2').slice(0, 3).toUpperCase())

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${safeW}" height="${safeH}" viewBox="0 0 ${safeW} ${safeH}">`,
    '<defs>',
    '<linearGradient id="dota-badge-bg" x1="0" y1="0" x2="0" y2="1">',
    '<stop offset="0%" stop-color="#1b2029"/>',
    '<stop offset="100%" stop-color="#0f1218"/>',
    '</linearGradient>',
    '</defs>',
    `<rect width="${safeW}" height="${safeH}" fill="url(#dota-badge-bg)"/>`,
    `<rect x="1.5" y="1.5" width="${safeW - 3}" height="${safeH - 3}" rx="3" fill="none" stroke="#c8a45d" stroke-opacity="0.5" stroke-width="2"/>`,
    `<text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" fill="#e5c57f" font-family="Cinzel, Georgia, serif" font-weight="700" font-size="${fontSize}">${label}</text>`,
    '</svg>',
  ].join('')

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Failed to read image blob as Data URL'))
      }
    }
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'))
    reader.readAsDataURL(blob)
  })
}

async function fetchImageAsDataUrl(url: string): Promise<string | null> {
  if (!url) return null
  if (url.startsWith('data:')) return url

  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 5000)

  try {
    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    })
    if (!response.ok) return null
    const blob = await response.blob()
    if (!blob.type.startsWith('image/')) return null
    return await blobToDataUrl(blob)
  } catch {
    return null
  } finally {
    window.clearTimeout(timeout)
  }
}

async function waitForImageReady(img: HTMLImageElement): Promise<void> {
  if (img.complete && img.naturalWidth > 0) {
    if (typeof img.decode === 'function') {
      await img.decode().catch(() => {})
    }
    return
  }
  await new Promise<void>((resolve) => {
    const done = () => {
      img.removeEventListener('load', done)
      img.removeEventListener('error', done)
      resolve()
    }
    img.addEventListener('load', done, { once: true })
    img.addEventListener('error', done, { once: true })
    window.setTimeout(done, 1500)
  })
}

function triggerDownload(dataUrl: string, filename: string): void {
  const link = document.createElement('a')
  link.download = filename
  link.href = dataUrl
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

interface PreparedCapture {
  exportWidth: number
  exportHeight: number
  exportOptions: {
    width: number
    height: number
    pixelRatio: number
    backgroundColor: string
    style: Record<string, string>
  }
  replacedImagesCount: number
  restore: () => void
}

async function prepareNodeForCapture(
  node: HTMLElement,
  backgroundColor: string,
): Promise<PreparedCapture> {
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {})
  }

  const images = Array.from(node.querySelectorAll('img'))
  const originals = images.map((img) => ({
    img,
    src: img.getAttribute('src'),
    crossOrigin: img.getAttribute('crossorigin'),
  }))

  let replacedImagesCount = 0

  await Promise.all(
    images.map(async (img) => {
      const activeSrc = img.currentSrc || img.getAttribute('src') || ''
      if (!activeSrc || activeSrc.startsWith('data:')) return

      const corsMirrorSrc = img.dataset.exportCorsSrc || ''
      let inlinedDataUrl = await fetchImageAsDataUrl(activeSrc)

      if (!inlinedDataUrl && corsMirrorSrc && corsMirrorSrc !== activeSrc) {
        inlinedDataUrl = await fetchImageAsDataUrl(corsMirrorSrc)
      }

      if (inlinedDataUrl) {
        img.removeAttribute('crossorigin')
        img.src = inlinedDataUrl
        await waitForImageReady(img)
      } else {
        const rect = img.getBoundingClientRect()
        const initials =
          img.dataset.exportFallback ||
          (img.alt ? img.alt.trim().slice(0, 2) : 'D2')
        img.removeAttribute('crossorigin')
        img.src = createInitialsBadgeDataUrl(initials, rect.width, rect.height)
        await waitForImageReady(img)
        replacedImagesCount += 1
      }
    }),
  )

  const rect = node.getBoundingClientRect()
  const exportWidth = Math.max(
    Math.ceil(node.scrollWidth),
    Math.ceil(rect.width),
  )
  const exportHeight = Math.max(
    Math.ceil(node.scrollHeight),
    Math.ceil(rect.height),
  )

  const restore = () => {
    for (const item of originals) {
      if (item.src !== null) {
        item.img.setAttribute('src', item.src)
      }
      if (item.crossOrigin !== null) {
        item.img.setAttribute('crossorigin', item.crossOrigin)
      } else {
        item.img.removeAttribute('crossorigin')
      }
    }
  }

  return {
    exportWidth,
    exportHeight,
    replacedImagesCount,
    restore,
    exportOptions: {
      width: exportWidth,
      height: exportHeight,
      pixelRatio: 2,
      backgroundColor,
      style: {
        margin: '0',
        transform: 'none',
        maxWidth: 'none',
        width: `${exportWidth}px`,
        height: `${exportHeight}px`,
        boxSizing: 'border-box',
      },
    },
  }
}

export async function exportCardToPng(
  node: HTMLElement,
  playerName: string,
  backgroundColor = '#0b0d11',
): Promise<ExportCardResult> {
  const filename = sanitizeFilename(playerName)
  const prepared = await prepareNodeForCapture(node, backgroundColor)

  try {
    let dataUrl: string
    try {
      dataUrl = await toPng(node, prepared.exportOptions)
    } catch {
      dataUrl = await toPng(node, {
        ...prepared.exportOptions,
        skipFonts: true,
      })
    }

    triggerDownload(dataUrl, filename)

    return {
      filename,
      usedCorsFallback: prepared.replacedImagesCount > 0,
      replacedImagesCount: prepared.replacedImagesCount,
      width: prepared.exportWidth,
      height: prepared.exportHeight,
    }
  } finally {
    prepared.restore()
  }
}

export async function copyCardImageToClipboard(
  node: HTMLElement,
  backgroundColor = '#0b0d11',
): Promise<CopyCardResult> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    throw new ClipboardCopyError(
      'UNSUPPORTED',
      'Clipboard image copy is not supported in this browser. Use Download DotaFolio (PNG) instead.',
    )
  }

  const prepared = await prepareNodeForCapture(node, backgroundColor)

  let blob: Blob | null = null
  try {
    try {
      blob = await toBlob(node, prepared.exportOptions)
    } catch {
      blob = await toBlob(node, {
        ...prepared.exportOptions,
        skipFonts: true,
      })
    }
  } finally {
    prepared.restore()
  }

  if (!blob) {
    throw new ClipboardCopyError(
      'RENDER_FAILED',
      'Unable to render the PNG image. Use Download DotaFolio (PNG) instead.',
    )
  }

  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
  } catch {
    throw new ClipboardCopyError(
      'DENIED',
      'Clipboard access was blocked by your browser. Use Download DotaFolio (PNG) instead.',
    )
  }

  return {
    usedCorsFallback: prepared.replacedImagesCount > 0,
    replacedImagesCount: prepared.replacedImagesCount,
  }
}
