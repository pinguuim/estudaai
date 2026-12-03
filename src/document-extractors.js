const path = require('node:path');
const JSZip = require('jszip');
const mammoth = require('mammoth');
const readXlsxFile = require('read-excel-file/node');
const he = require('he');

const MAX_EXTRACTED_TEXT_LENGTH = 500_000;

function limitText(text) {
    const normalized = text.trim();
    if (normalized.length <= MAX_EXTRACTED_TEXT_LENGTH) return normalized;
    return `${normalized.slice(0, MAX_EXTRACTED_TEXT_LENGTH)}\n[Conteúdo truncado por exceder o limite de extração.]`;
}

function extractSlideText(xml) {
    return Array.from(xml.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g), match => he.decode(match[1]))
        .join(' ')
        .trim();
}

async function extractPowerPoint(buffer) {
    const archive = await JSZip.loadAsync(buffer);
    const slideNames = Object.keys(archive.files)
        .filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name))
        .sort((left, right) => {
            const leftNumber = Number(left.match(/slide(\d+)\.xml$/)[1]);
            const rightNumber = Number(right.match(/slide(\d+)\.xml$/)[1]);
            return leftNumber - rightNumber;
        });

    if (slideNames.length === 0) {
        throw new Error('A apresentação não contém diapositivos legíveis.');
    }

    const slides = [];
    for (let index = 0; index < slideNames.length; index += 1) {
        const xml = await archive.file(slideNames[index]).async('string');
        const text = extractSlideText(xml);
        if (text) slides.push(`Diapositivo ${index + 1}:\n${text}`);
    }
    return slides.join('\n\n');
}

async function extractWordDocument(buffer) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
}

function csvEscape(value) {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

async function extractSpreadsheet(buffer) {
    const sheets = await readXlsxFile(buffer);
    return sheets.map(({ sheet, data }) => {
        const csv = data.map(row => row.map(csvEscape).join(',')).join('\n');
        return `Folha: ${sheet}\n${csv}`;
    }).join('\n\n');
}

async function extractOfficeText(fileName, buffer) {
    const extension = path.extname(fileName).toLowerCase();
    let text;

    if (extension === '.pptx') {
        text = await extractPowerPoint(buffer);
    } else if (extension === '.docx') {
        text = await extractWordDocument(buffer);
    } else if (extension === '.xlsx') {
        text = await extractSpreadsheet(buffer);
    } else {
        throw new Error('Formato Office não suportado. Usa PPTX, DOCX ou XLSX.');
    }

    const limitedText = limitText(text);
    if (!limitedText) {
        throw new Error('Não foi encontrado texto legível neste documento.');
    }
    return limitedText;
}

module.exports = { extractOfficeText };
