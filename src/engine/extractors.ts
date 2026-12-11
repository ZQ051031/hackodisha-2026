import type { TextItem } from 'pdfjs-dist/types/src/display/api'

const wordNamespaces = [
  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main',
]

function readParagraph(paragraph: Element, namespace: string): string {
  const parts: string[] = []

  function visit(element: Element) {
    if (element.namespaceURI === namespace) {
      switch (element.localName) {
        case 't':
          parts.push(element.textContent ?? '')
          return
        case 'tab':
          parts.push('\t')
          return
        case 'br':
        case 'cr':
          parts.push('\n')
          return
        case 'p':
        case 'del':
        case 'moveFrom':
          return
      }
    }
    for (const child of element.children) visit(child)
  }

  for (const child of paragraph.children) visit(child)
  return parts.join('')
}

async function readDocx(file: File): Promise<string> {
  try {
    const { default: JSZip } = await import('jszip')
    const archive = await JSZip.loadAsync(await file.arrayBuffer())
    const document = archive.file('word/document.xml')
    if (!document) throw new Error('Missing Word document body.')

    const xml = new DOMParser().parseFromString(await document.async('string'), 'application/xml')
    if (xml.getElementsByTagName('parsererror').length) throw new Error('Malformed Word document XML.')
    const namespace = xml.documentElement.namespaceURI
    if (!namespace || !wordNamespaces.includes(namespace) || xml.documentElement.localName !== 'document') {
      throw new Error('Not a Word document.')
    }
    const body = xml.getElementsByTagNameNS(namespace, 'body')[0]
    if (!body) throw new Error('Missing Word document body.')

    return Array.from(body.getElementsByTagNameNS(namespace, 'p'), (paragraph) =>
      readParagraph(paragraph, namespace),
    ).join('\n\n')
  } catch {
    throw new Error('Could not read this DOCX. Save a fresh .docx copy and try again.')
  }
}

function joinPdfItems(items: TextItem[]): string {
  const parts: string[] = []
  let previous: TextItem | undefined
  for (const item of items) {
    if (previous && !previous.hasEOL && item.str && previous.str) {
      const scale = Math.max(Math.abs(previous.height), Math.abs(item.height), 1)
      if (Math.abs(item.transform[5] - previous.transform[5]) > scale / 2) {
        parts.push('\n')
      } else if (!/\s$/.test(previous.str) && !/^\s/.test(item.str)) {
        const spacing = previous.dir === 'rtl'
          ? previous.transform[4] - item.transform[4] - item.width
          : item.transform[4] - previous.transform[4] - previous.width
        if (spacing > scale / 8) parts.push(' ')
      }
    }
    parts.push(item.str)
    if (item.hasEOL) parts.push('\n')
    previous = item
  }
  return parts.join('').trim()
}

async function readPdf(file: File): Promise<string> {
  try {
    const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
    GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
    const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), useWasm: false })
    try {
      const pdf = await task.promise
      const pages: string[] = []
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const { items } = await page.getTextContent()
        pages.push(joinPdfItems(items.filter((item): item is TextItem => 'str' in item)))
        page.cleanup()
      }
      return pages.join('\n\n')
    } finally {
      await task.destroy()
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') {
      throw new Error('This PDF is password-protected. Open it yourself and paste its text.')
    }
    throw new Error('Could not read this PDF. Try another file or paste its text.')
  }
}

export async function extractTextFromFile(file: File): Promise<string> {
  const extension = /\.([^.]+)$/.exec(file.name.toLowerCase())?.[1]
  let text: string
  switch (extension) {
    case 'txt':
    case 'md':
      text = await file.text()
      break
    case 'docx':
      text = await readDocx(file)
      break
    case 'pdf':
      text = await readPdf(file)
      if (!text.trim()) throw new Error('This PDF has no selectable text. For scanned documents, run OCR first or paste the text.')
      break
    default:
      throw new Error('Unsupported file type. Choose a .txt, .md, .docx, or .pdf file.')
  }
  if (!text.trim()) throw new Error('This file contains no readable text.')
  return text
}
