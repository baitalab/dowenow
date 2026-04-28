const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageBreak, PageNumber, LevelFormat
} = require("docx");

// Load content from JSON
const C = JSON.parse(fs.readFileSync("/Users/yaoyi/Documents/vibecoding/dowenow/doc_content.json", "utf8"));

const COLOR = {
  primary: "1A5276", accent: "2E86C1", light: "D6EAF8", dark: "0B3D5B",
  text: "2C3E50", gray: "7F8C8D", white: "FFFFFF", tableBorder: "BDC3C7",
  tableHeader: "1A5276", tableStripe: "EBF5FB",
};

const border = { style: BorderStyle.SINGLE, size: 1, color: COLOR.tableBorder };
const borders = { top: border, bottom: border, left: border, right: border };
const cellMargins = { top: 60, bottom: 60, left: 100, right: 100 };

function h1(text) {
  return new Paragraph({ spacing: { before: 360, after: 200 }, children: [
    new TextRun({ text, bold: true, size: 32, font: "Microsoft YaHei", color: COLOR.primary })
  ]});
}
function h2(text) {
  return new Paragraph({ spacing: { before: 280, after: 160 }, children: [
    new TextRun({ text, bold: true, size: 26, font: "Microsoft YaHei", color: COLOR.accent })
  ]});
}
function h3(text) {
  return new Paragraph({ spacing: { before: 200, after: 120 }, children: [
    new TextRun({ text, bold: true, size: 24, font: "Microsoft YaHei", color: COLOR.dark })
  ]});
}
function p(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 120, line: 360 },
    indent: opts.noIndent ? undefined : { firstLine: 480 },
    alignment: opts.center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
    children: [ new TextRun({ text, size: 22, font: "Microsoft YaHei", color: COLOR.text, ...(opts.run || {}) }) ]
  });
}
function boldP(parts) {
  return new Paragraph({
    spacing: { after: 120, line: 360 }, indent: { firstLine: 480 },
    alignment: AlignmentType.JUSTIFIED,
    children: parts.map(r => new TextRun({ size: 22, font: "Microsoft YaHei", color: COLOR.text, ...r }))
  });
}
function bullet(text, level = 0) {
  return new Paragraph({
    numbering: { reference: "bullets", level },
    spacing: { after: 80, line: 340 },
    children: [ new TextRun({ text, size: 22, font: "Microsoft YaHei", color: COLOR.text }) ]
  });
}
function hCell(text, w) {
  return new TableCell({
    borders, width: { size: w, type: WidthType.DXA },
    shading: { fill: COLOR.tableHeader, type: ShadingType.CLEAR }, margins: cellMargins,
    verticalAlign: "center",
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
      new TextRun({ text, bold: true, size: 20, font: "Microsoft YaHei", color: COLOR.white })
    ]})]
  });
}
function dCell(text, w, stripe = false) {
  return new TableCell({
    borders, width: { size: w, type: WidthType.DXA },
    shading: stripe ? { fill: COLOR.tableStripe, type: ShadingType.CLEAR } : undefined,
    margins: cellMargins, verticalAlign: "center",
    children: [new Paragraph({ spacing: { after: 0 }, children: [
      new TextRun({ text, size: 20, font: "Microsoft YaHei", color: COLOR.text })
    ]})]
  });
}
function empty() { return new Paragraph({ spacing: { after: 80 }, children: [] }); }
function divider() {
  return new Paragraph({
    spacing: { before: 200, after: 200 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: COLOR.light, space: 1 } },
    children: []
  });
}
function makeTable(headers, rows, widths) {
  const totalW = widths.reduce((a,b) => a+b, 0);
  return new Table({
    width: { size: totalW, type: WidthType.DXA }, columnWidths: widths,
    rows: [
      new TableRow({ children: headers.map((h, i) => hCell(h, widths[i])) }),
      ...rows.map((row, ri) => new TableRow({
        children: row.map((cell, ci) => dCell(cell, widths[ci], ri % 2 === 1))
      }))
    ]
  });
}

// Build sections from JSON content
const coverChildren = [
  empty(), empty(), empty(), empty(), empty(), empty(), empty(), empty(),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [
    new TextRun({ text: "P2AP", size: 72, bold: true, font: "Microsoft YaHei", color: COLOR.primary })
  ]}),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [
    new TextRun({ text: C.cover.subtitle, size: 36, font: "Microsoft YaHei", color: COLOR.dark })
  ]}),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR.accent, space: 8 } },
    children: [ new TextRun({ text: C.cover.type, size: 30, font: "Microsoft YaHei", color: COLOR.accent }) ]
  }),
  empty(), empty(), empty(),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [
    new TextRun({ text: "Person  -  AI Agent  -  AI Agent  -  Person", size: 24, font: "Microsoft YaHei", color: COLOR.gray, italics: true })
  ]}),
  empty(), empty(), empty(), empty(),
  p(C.cover.app, { center: true, noIndent: true }),
  empty(),
  p(C.cover.date, { center: true, noIndent: true, run: { color: COLOR.gray } }),
];

const headerDef = new Header({ children: [new Paragraph({
  alignment: AlignmentType.RIGHT,
  children: [new TextRun({ text: "P2AP | \u9879\u76EE\u7B56\u5212\u4E66", size: 18, font: "Microsoft YaHei", color: COLOR.gray, italics: true })]
})]});
const footerDef = new Footer({ children: [new Paragraph({
  alignment: AlignmentType.CENTER,
  children: [
    new TextRun({ text: "- ", size: 18, color: COLOR.gray }),
    new TextRun({ children: [PageNumber.CURRENT], size: 18, color: COLOR.gray }),
    new TextRun({ text: " -", size: 18, color: COLOR.gray })
  ]
})]});

const pageProps = {
  page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } }
};

// Build body content from JSON
const body = [];
for (const section of C.sections) {
  body.push(h1(section.title));
  for (const block of section.content) {
    if (block.type === "h2") body.push(h2(block.text));
    else if (block.type === "h3") body.push(h3(block.text));
    else if (block.type === "p") body.push(p(block.text));
    else if (block.type === "p_noindent") body.push(p(block.text, { noIndent: true }));
    else if (block.type === "bold_p") {
      body.push(boldP(block.parts.map(pt => ({ text: pt.text, bold: pt.bold || false }))));
    }
    else if (block.type === "bullet") body.push(bullet(block.text, block.level || 0));
    else if (block.type === "table") {
      body.push(empty());
      body.push(makeTable(block.headers, block.rows, block.widths));
      body.push(empty());
    }
    else if (block.type === "divider") body.push(divider());
    else if (block.type === "empty") body.push(empty());
    else if (block.type === "center_italic") {
      body.push(new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { before: block.spaceBefore || 0 },
        children: [new TextRun({ text: block.text, size: block.size || 22, font: "Microsoft YaHei",
          color: block.color || COLOR.gray, italics: true, bold: block.bold || false })]
      }));
    }
  }
}

const doc = new Document({
  numbering: { config: [{
    reference: "bullets",
    levels: [
      { level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
      { level: 1, format: LevelFormat.BULLET, text: "\u25E6", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 1080, hanging: 360 } } } },
    ]
  }]},
  styles: { default: { document: { run: { font: "Microsoft YaHei", size: 22, color: COLOR.text } } } },
  sections: [
    { properties: { ...pageProps }, children: coverChildren },
    { properties: { ...pageProps }, headers: { default: headerDef }, footers: { default: footerDef }, children: body },
  ]
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync("/Users/yaoyi/Documents/vibecoding/dowenow/P2AP\u9879\u76EE\u7B56\u5212\u4E66.docx", buf);
  console.log("Done!");
});
