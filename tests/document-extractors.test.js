const { test } = require('node:test');
const assert = require('node:assert/strict');
const JSZip = require('jszip');
const { extractOfficeText } = require('../src/document-extractors');

async function createXlsxFixture() {
    const archive = new JSZip();
    archive.file('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
    archive.file('xl/workbook.xml', '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Dados" sheetId="1" r:id="rId1"/></sheets></workbook>');
    archive.file('xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
    archive.file('xl/worksheets/sheet1.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Nome</t></is></c><c r="B1" t="inlineStr"><is><t>Valor</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>População</t></is></c><c r="B2" t="inlineStr"><is><t>valor, com vírgula</t></is></c></row><row r="3"><c r="A3" t="inlineStr"><is><t>Citação</t></is></c><c r="B3" t="inlineStr"><is><t>diz "olá"</t></is></c></row></sheetData></worksheet>');
    return archive.generateAsync({ type: 'nodebuffer' });
}

test('extracts PowerPoint slide text in slide order and decodes XML entities', async () => {
    const archive = new JSZip();
    archive.file('ppt/slides/slide2.xml', '<p:sld><a:t>Segundo</a:t></p:sld>');
    archive.file('ppt/slides/slide1.xml', '<p:sld><a:t>Primeiro &amp; principal</a:t></p:sld>');
    const buffer = await archive.generateAsync({ type: 'nodebuffer' });

    const text = await extractOfficeText('materia.pptx', buffer);

    assert.equal(text, 'Diapositivo 1:\nPrimeiro & principal\n\nDiapositivo 2:\nSegundo');
});

test('extracts DOCX paragraphs as plain text', async () => {
    const archive = new JSZip();
    archive.file('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>');
    archive.file('word/document.xml', '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Texto do documento</w:t></w:r></w:p></w:body></w:document>');
    const buffer = await archive.generateAsync({ type: 'nodebuffer' });

    const text = await extractOfficeText('apontamentos.docx', buffer);

    assert.equal(text, 'Texto do documento');
});

test('extracts and escapes values from XLSX worksheets', async () => {
    const buffer = await createXlsxFixture();

    const text = await extractOfficeText('dados.xlsx', buffer);

    assert.match(text, /Folha: Dados/);
    assert.match(text, /População,"valor, com vírgula"/);
    assert.match(text, /Citação,"diz ""olá"""/);
});

test('rejects unsupported Office formats', async () => {
    await assert.rejects(
        extractOfficeText('apresentacao.ppt', Buffer.from('not a document')),
        /Formato Office não suportado/
    );
});
