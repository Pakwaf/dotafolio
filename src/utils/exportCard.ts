import { toPng } from 'html-to-image'

export interface ExportCardResult {
  filename: string
  usedCorsFallback: boolean
  replacedImagesCount: number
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
  const safeH = Math.max(40, Math.round(height || 80))
  const fontSize = Math.round(Math.min(safeW, safeH) * 0.38)
  const label = escapeXml((initials || 'D2').slice(0, 3).toUpperCase())

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${safeW}" height="${safeH}" viewBox="0 0 ${safeW} ${safeH}">`,
    '<defs>',
    '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">',
    '<stop offset="0%" stop-color="#132238"/>',
    '<stop offset="100%" stop-color="#0d1b2a"/>',
    '</linearGradient>',
    '</defs>',
    `<rect width="${safeW}" height="${safeH}" fill="url(#bg)"/>`,
    `<rect x="1.5" y="1.5" width="${safeW - 3}" height="${safeH - 3}" rx="10" fill="none" stroke="#22d3ee" stroke-opacity="0.35" stroke-width="2"/>`,
    `<text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#cffafe" font-family="Space Grotesk, Inter, system-ui, sans-serif" font-weight="700" font-size="${fontSize}">${label}</text>`,
    '</svg>',
  ].join('')

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

async function isCorsReadable(url: string): Promise<boolean> {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
    return true
  }
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 3500)
  try {
    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    })
    return response.ok
  } catch {
    return false
  } finally {
    window.clearTimeout(timeout)
  }
}

function triggerDownload(dataUrl: string, filename: string): void {
  const link = document.createElement('a')
  link.download = filename
  link.href = dataUrl
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export async function exportCardToPng(
  node: HTMLElement,
  playerName: string,
): Promise<ExportCardResult> {
  const filename = sanitizeFilename(playerName)

  const baseOptions = {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#090d16',
  }

  // First attempt: export directly with all original images
  try {
    const dataUrl = await toPng(node, baseOptions)
    triggerDownload(dataUrl, filename)
    return {
      filename,
      usedCorsFallback: false,
      replacedImagesCount: 0,
    }
  } catch {
    // Fall through to CORS-safe fallback export
  }

  // Second attempt: replace CORS-blocked external images with crisp initials badges
  const images = Array.from(node.querySelectorAll('img'))
  const externalImages = images.filter(
    (img) =>
      Boolean(img.src) &&
      !img.src.startsWith('data:') &&
      !img.src.startsWith('blob:'),
  )

  const corsChecks = await Promise.all(
    externalImages.map(async (img) => ({
      img,
      readable: await isCorsReadable(img.src),
    })),
  )

  let blockedImages = corsChecks
    .filter((entry) => !entry.readable)
    .map((entry) => entry.img)

  // If fetch checks passed but canvas still threw, swap all external images to stay safe
  if (blockedImages.length === 0 && externalImages.length > 0) {
    blockedImages = externalImages
  }

  const originals = blockedImages.map((img) => ({
    img,
    src: img.getAttribute('src'),
    crossOrigin: img.getAttribute('crossorigin'),
  }))

  try {
    for (const img of blockedImages) {
      const rect = img.getBoundingClientRect()
      const initials =
        img.dataset.exportFallback ||
        (img.alt ? img.alt.trim().slice(0, 2) : 'D2')
      img.removeAttribute('crossorigin')
      img.src = createInitialsBadgeDataUrl(initials, rect.width, rect.height)
    }

    let dataUrl: string
    try {
      dataUrl = await toPng(node, baseOptions)
    } catch {
      // Ultimate safety net if an external font stylesheet also triggers CORS rules
      dataUrl = await toPng(node, {
        ...baseOptions,
        skipFonts: true,
      })
    }

    triggerDownload(dataUrl, filename)
    return {
      filename,
      usedCorsFallback: true,
      replacedImagesCount: blockedImages.length,
    }
  } finally {
    for (const item of originals) {
      if (item.src !== null) {
        item.img.setAttribute('src', item.src)
      }
      if (item.crossOrigin !== null) {
        item.img.setAttribute('crossorigin', item.crossOrigin)
      }
    }
  }
}
