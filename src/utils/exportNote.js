import DOMPurify from 'dompurify'
// Bundled font files (Vite emits them as assets and gives us their URL), so the
// print window renders in Inter even offline.
import interUrl from '@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2?url'
import interItalicUrl from '@fontsource-variable/inter/files/inter-latin-opsz-italic.woff2?url'
import monoUrl from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url'

// The print window is about:blank — give it absolute URLs to the app's assets.
const abs = (url) => new URL(url, window.location.href).href

function escapeHtmlAttr(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const SAFE_PROTOCOLS = ['http:', 'https:', 'mailto:', 'tel:']

function isSafeUrl(href) {
  try {
    return SAFE_PROTOCOLS.includes(new URL(href).protocol)
  } catch {
    // relative URLs are fine; non-parseable strings are not
    return !href.trim().toLowerCase().startsWith('javascript:')
  }
}

export function exportAsPDF(title, content) {
  const w = window.open('', '_blank')
  const safeTitle = escapeHtmlAttr(title || 'Note')
  const safeContent = DOMPurify.sanitize(content || '', {
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  })
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${safeTitle}</title><style>
    @font-face { font-family: 'Inter Variable'; font-style: normal; font-weight: 100 900; font-display: block; src: url('${abs(interUrl)}') format('woff2-variations'); }
    @font-face { font-family: 'Inter Variable'; font-style: italic; font-weight: 100 900; font-display: block; src: url('${abs(interItalicUrl)}') format('woff2-variations'); }
    @font-face { font-family: 'JetBrains Mono Variable'; font-style: normal; font-weight: 100 800; font-display: block; src: url('${abs(monoUrl)}') format('woff2-variations'); }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter Variable', Inter, 'Segoe UI', system-ui, sans-serif; font-optical-sizing: auto; font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11', 'kern', 'calt'; max-width: 700px; margin: 48px auto; padding: 0 32px; color: #1c1a17; line-height: 1.65; }
    h1 { font-size: 2em; font-weight: 650; margin-bottom: 8px; }
    h2 { font-size: 1.5em; font-weight: 600; margin: 28px 0 8px; }
    h3 { font-size: 1.2em; font-weight: 600; margin: 20px 0 6px; }
    p  { margin-bottom: 14px; }
    ul, ol { padding-left: 24px; margin-bottom: 14px; }
    li { margin-bottom: 4px; }
    strong { font-weight: 600; }
    em { font-style: italic; }
    code, pre { font-family: 'JetBrains Mono Variable', Consolas, monospace; font-feature-settings: normal; }
    code { background: #f6f5f2; padding: 2px 6px; border-radius: 4px; font-size: 0.85em; }
    pre  { background: #f4f4f4; padding: 16px; border-radius: 6px; overflow-x: auto; margin-bottom: 14px; }
    blockquote { border-left: 3px solid #ccc; padding-left: 16px; color: #555; font-style: italic; margin-bottom: 14px; }
    hr { border: none; border-top: 1px solid #ddd; margin: 24px 0; }
    a  { color: #1a0dab; }
    @media print { body { margin: 0; padding: 24px 32px; } }
  </style></head><body>
  <h1>${safeTitle}</h1>
  ${safeContent}
  </body></html>`)
  w.document.close()
  // Wait for the bundled fonts so the PDF isn't printed in a fallback face
  // (capped, so a font problem can never block printing).
  const fontsReady = w.document.fonts?.ready ?? Promise.resolve()
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 1500))])
    .then(() => setTimeout(() => w.print(), 50))
}

export function exportAsMarkdown(title, content) {
  let md = content
    .replace(/<h1[^>]*>(.*?)<\/h1>/gis,        '# $1\n\n')
    .replace(/<h2[^>]*>(.*?)<\/h2>/gis,        '## $1\n\n')
    .replace(/<h3[^>]*>(.*?)<\/h3>/gis,        '### $1\n\n')
    .replace(/<h4[^>]*>(.*?)<\/h4>/gis,        '#### $1\n\n')
    .replace(/<strong[^>]*>(.*?)<\/strong>/gis, '**$1**')
    .replace(/<b[^>]*>(.*?)<\/b>/gis,          '**$1**')
    .replace(/<em[^>]*>(.*?)<\/em>/gis,        '*$1*')
    .replace(/<i[^>]*>(.*?)<\/i>/gis,          '*$1*')
    .replace(/<s[^>]*>(.*?)<\/s>/gis,          '~~$1~~')
    .replace(/<code[^>]*>(.*?)<\/code>/gis,    '`$1`')
    .replace(/<pre[^>]*>(.*?)<\/pre>/gis,      '```\n$1\n```\n\n')
    .replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gis, '> $1\n\n')
    .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gis, (_, href, text) =>
      isSafeUrl(href) ? `[${text}](${href})` : text
    )
    .replace(/<li[^>]*>\s*(?:<[^>]+>)?(.*?)(?:<\/[^>]+>)?\s*<\/li>/gis, '- $1\n')
    .replace(/<\/ul>\s*|<\/ol>\s*/gi,          '\n')
    .replace(/<ul[^>]*>|<ol[^>]*>/gi,          '')
    .replace(/<p[^>]*>(.*?)<\/p>/gis,          '$1\n\n')
    .replace(/<hr[^>]*>/gi,                    '\n---\n\n')
    .replace(/<br[^>]*>/gi,                    '\n')
    .replace(/<[^>]+>/g,                       '')
    .replace(/&amp;/g,  '&')
    .replace(/&lt;/g,   '<')
    .replace(/&gt;/g,   '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  const blob = new Blob([`# ${title || 'Untitled'}\n\n${md}`], { type: 'text/markdown;charset=utf-8' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = `${(title || 'note').replace(/[^a-z0-9]/gi, '-').toLowerCase()}.md`
  a.click()
  URL.revokeObjectURL(url)
}
