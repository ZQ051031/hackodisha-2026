import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { extractTextFromFile } from './extractors'

const namespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'

async function docxFile(xml?: string) {
  const zip = new JSZip()
  if (xml !== undefined) zip.file('word/document.xml', xml)
  return new File([await zip.generateAsync({ type: 'arraybuffer' })], 'agreement.docx')
}

test.each(['terms.TXT', 'terms.md'])('reads %s without destroying source spacing or offsets', async (filename) => {
  const content = '\n Agreement terms: ₹500. \r\n'
  await expect(extractTextFromFile(new File([content], filename))).resolves.toBe(content)
})

test('reads Word XML runs, entities, line breaks, and table paragraphs in order', async () => {
  const file = await docxFile(`<doc:document xmlns:doc="${namespace}"><doc:body>
    <doc:p><doc:r><doc:t>Rent &amp; </doc:t><doc:t>deposit</doc:t><doc:tab/><doc:t>₹500</doc:t><doc:br/><doc:t>Due on signing</doc:t></doc:r></doc:p>
    <doc:tbl><doc:tr><doc:tc><doc:p><doc:r><doc:t>Signature</doc:t></doc:r></doc:p></doc:tc></doc:tr></doc:tbl>
    </doc:body></doc:document>`)
  await expect(extractTextFromFile(file)).resolves.toBe('Rent & deposit\t₹500\nDue on signing\n\nSignature')
})

test('rejects unsupported files, empty text, and malformed or empty DOCX', async () => {
  await expect(extractTextFromFile(new File(['content'], 'txt'))).rejects.toThrow('Unsupported file type')
  await expect(extractTextFromFile(new File(['\n\t'], 'empty.txt'))).rejects.toThrow('no readable text')
  await expect(extractTextFromFile(await docxFile())).rejects.toThrow('Could not read this DOCX')
  await expect(extractTextFromFile(await docxFile('<doc:broken'))).rejects.toThrow('Could not read this DOCX')
  await expect(extractTextFromFile(await docxFile(`<w:document xmlns:w="${namespace}"><w:body/></w:document>`))).rejects.toThrow('no readable text')
})
