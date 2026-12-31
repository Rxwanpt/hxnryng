import os
import subprocess
import tempfile
import xml.etree.ElementTree as ET
import zipfile

from pathlib import Path
BASE_DIR = str(Path(__file__).resolve().parent.parent)
LOCAL_NODE = str(Path(__file__).resolve().parent.parent.parent / "hotline-crm/.tools/node/bin/node")
NODE_BIN = LOCAL_NODE if os.path.exists(LOCAL_NODE) else "node"

JS_EXPORT_SNIPPET = f"""
import {{ Format }} from '{BASE_DIR}/src/core/format.js';
import {{ Ledger }} from '{BASE_DIR}/src/core/ledger.js';
import {{ Store }} from '{BASE_DIR}/src/core/store.js';
import {{ Excel }} from '{BASE_DIR}/src/services/excel.js';

const state = Store.normalizeState({{
  warehouses: [{{ id: 'wh1', code: 'KHO-01', name: 'Kho Chính' }}],
  products: [
    {{ id: 'p1', sku: 'P3175000030', name: 'Lọc nhiên liệu tinh DL08K', altName: 'Lọc dầu tinh', unit: 'Cái', defaultWarehouseId: 'wh1' }}
  ],
  partners: [],
  documents: [
    {{
      id: 'd1', type: 'DK', docNo: 'DK-KHO-01', docDate: '2026-12-01', warehouseId: 'wh1', status: 'APPROVED',
      lines: [{{ id: 'l1', productId: 'p1', qty: 10, unitPrice: 180000, total: 1800000, warehouseId: 'wh1' }}]
    }},
    {{
      id: 'd2', type: 'PN', docNo: 'PN-001', docDate: '2026-12-05', warehouseId: 'wh1', status: 'APPROVED',
      lines: [{{ id: 'l2', productId: 'p1', qty: 5, unitPrice: 210000, total: 1050000, warehouseId: 'wh1' }}]
    }},
    {{
      id: 'd3', type: 'PX', docNo: 'PX-001', docDate: '2026-12-10', warehouseId: 'wh1', status: 'APPROVED',
      lines: [{{ id: 'l3', productId: 'p1', qty: 3, unitPrice: 190000, costBasisPrice: 190000, total: 570000 }}]
    }}
  ],
}});
const nxt = Ledger.computeNXTReport(state, {{
  fromDate: '2026-12-01',
  toDate: '2026-12-31',
  warehouseId: 'ALL',
  includeTransfers: true,
}});
const bytes = Excel.buildNXTWorkbookBytes(nxt, {{ warehouseName: 'Tất cả các kho' }});
process.stdout.write(Buffer.from(bytes).toString('hex'));
"""

with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as f:
    f.write(JS_EXPORT_SNIPPET)
    js_path = f.name

try:
    res = subprocess.run([NODE_BIN, js_path], check=True, capture_output=True, text=True)
    raw_bytes = bytes.fromhex(res.stdout.strip())
    xlsx_path = "/tmp/test_nxt_report.xlsx"
    with open(xlsx_path, "wb") as xf:
        xf.write(raw_bytes)

    with zipfile.ZipFile(xlsx_path, "r") as zf:
        bad = zf.testzip()
        assert bad is None, f"CRC error in {bad}"
        names = zf.namelist()
        for name in names:
            if name.endswith(".xml") or name.endswith(".rels"):
                ET.fromstring(zf.read(name))
        sheet_xml = ET.fromstring(zf.read("xl/worksheets/sheet1.xml"))
        ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
        merges = [m.attrib["ref"] for m in sheet_xml.findall(".//m:mergeCell", ns)]
        expected = {"A5:A6", "B5:B6", "C5:C6", "D5:D6", "E5:E6", "F5:G5", "H5:I5", "J5:K5", "L5:N5"}
        assert expected.issubset(set(merges)), f"Missing 2-tier merges: {expected - set(merges)}"

        row6_texts = [
            t.text or ""
            for t in sheet_xml.findall(".//m:row[@r='6']//m:t", ns)
        ]
        price_headers = [row6_texts[6], row6_texts[8], row6_texts[10], row6_texts[12]]
        assert price_headers == ["Đơn giá", "Đơn giá", "Đơn giá", "Đơn giá"], (
            f"Expected unified 'Đơn giá' headers, got {price_headers}"
        )

    test_shared = "/tmp/test_shared_strings.xlsx"
    with zipfile.ZipFile(test_shared, "w", compression=zipfile.ZIP_STORED) as sz:
        sz.writestr(
            "[Content_Types].xml",
            '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/></Types>',
        )
        sz.writestr(
            "_rels/.rels",
            '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        )
        sz.writestr(
            "xl/workbook.xml",
            '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="S1" sheetId="1" r:id="rId1"/></sheets></workbook>',
        )
        sz.writestr(
            "xl/_rels/workbook.xml.rels",
            '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
        )
        sz.writestr(
            "xl/sharedStrings.xml",
            '<?xml version="1.0" encoding="UTF-8"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Mã hàng</t></si><si><r><t>Tên </t></r><r><t>hàng</t></r></si><si><t>VT-NEW-99</t></si><si><t>Bạc đạn SKF</t></si></sst>',
        )
        sz.writestr(
            "xl/worksheets/sheet1.xml",
            '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="inlineStr"><is><t>ĐVT</t></is></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2" t="s"><v>3</v></c><c r="C2" t="inlineStr"><is><t>Cái</t></is></c><c r="D2"/></row></sheetData></worksheet>',
        )

    with open(test_shared, "rb") as tf:
        shared_hex = tf.read().hex()

    with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as jf:
        jf.write(
            f"""
import {{ Excel }} from '{BASE_DIR}/src/services/excel.js';
const buf = Buffer.from('{shared_hex}', 'hex');
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const rows = await Excel.parseXlsxBuffer(ab);
if (rows.length !== 2) throw new Error('Expected 2 rows, got ' + rows.length);
if (rows[0][0] !== 'Mã hàng' || rows[0][1] !== 'Tên hàng' || rows[0][2] !== 'ĐVT') throw new Error('Bad headers');
if (rows[1][0] !== 'VT-NEW-99' || rows[1][1] !== 'Bạc đạn SKF') throw new Error('Bad data row');
process.stdout.write('SHARED STRINGS + INLINE STR + SELF-CLOSING CELL PARSE PASSED!\\n');
"""
        )
        js_shared_path = jf.name

    res2 = subprocess.run([NODE_BIN, js_shared_path], check=True, capture_output=True, text=True)
    print(res2.stdout.strip())
    os.unlink(js_shared_path)
    print("XLSX OOXML + UNIFIED 'Đơn giá' HEADER VERIFICATION PASSED!")
finally:
    if os.path.exists(js_path):
        os.unlink(js_path)
