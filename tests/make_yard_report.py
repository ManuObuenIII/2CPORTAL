# Writes a made-up yard report in the layout of the Tala yard's Excel file ("OCL Operational Reports"): four sheets (Pending, Available Loaded,
# Available Empty, Incomplete), each with title lines, summary tables and then the detail table whose heading row holds "CONTAINER NO.".
# Every container number, name and date in it is invented. It is what the board test uploads on the Shipments screen, and a file to try the
# screen with on the test copy.
#   python3 make_yard_report.py            → sample/Tala_yard_report_SAMPLE.xlsx and sample/Tala_yard_report_SAMPLE_next_day.xlsx
import os, datetime
from openpyxl import Workbook
from openpyxl.styles import Font

LCT_FORMAT = r'mm/dd/yyyy\ hh:mm\ AM/PM'

def cno(prefix, n):          # a container number with a right check digit (ISO 6346)
    t = prefix + str(n).zfill(6)
    m, v = {}, 10
    for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
        m[ch] = v; v += 1
        if v % 11 == 0: v += 1
    total = sum((int(c) if c.isdigit() else m[c]) * 2 ** i for i, c in enumerate(t))
    return t + str(total % 11 % 10)

def titles(ws, name, n, generated):
    ws["A2"] = "TALA YARD (SAMPLE)"; ws["A2"].font = Font(bold=True, size=14)
    ws["A6"] = name; ws["A7"] = "Customer: 81 - OCL"; ws["A8"] = "Current state - generated " + generated; ws["A9"] = "TOTAL RECORDS: %d" % n

def table(ws, row, head, rows):
    for c, h in enumerate(head, 1):
        ws.cell(row=row, column=c, value=h).font = Font(bold=True)
    for r, vals in enumerate(rows, row + 1):
        for c, v in enumerate(vals, 1):
            cell = ws.cell(row=r, column=c, value=v)
            if isinstance(v, datetime.datetime): cell.number_format = LCT_FORMAT

def summary(ws, row, left, right, rows):
    table(ws, row, [left, "20", "40", "45", "TOTAL", "", right, "20", "40", "45", "TOTAL"], [])
    for i, r in enumerate(rows, 1):
        for c, v in enumerate(r, 1): ws.cell(row=row + i, column=c, value=v)

def build(path, day, empties, loaded):
    generated = day.strftime("%m/%d/%Y") + " 04:09:34 PM"
    wb = Workbook()
    ws = wb.active; ws.title = "Pending"
    pend = [["81", "OCL", "SAMPLE CONSIGNEE ONE", "SAMPLE LINE A", cno("XPDU", 500001), "40", day - datetime.timedelta(days=3), "LOADED", "", ""],
            ["81", "OCL", "SAMPLE CONSIGNEE TWO", "SAMPLE LINE B", cno("XPDU", 500002), "20", day - datetime.timedelta(days=2), "LOADED", "", ""]]
    titles(ws, "Pending (No Preadvise)", len(pend), generated)
    summary(ws, 13, "SHIPPING LINE", "Consignee", [["SAMPLE LINE A", 0, 1, 0, 1], ["SAMPLE LINE B", 1, 0, 0, 1], ["TOTAL", 1, 1, 0, 2]])
    table(ws, 26, ["CUSTOMER CODE", "PRINCIPAL", "Consignee", "SHIPPING LINE", "CONTAINER NO.", "SIZE", "DATE IN", "CONDITION", "Description", "QUEUE"], pend)

    ws = wb.create_sheet("Available Loaded")
    titles(ws, "Available Loaded", len(loaded), generated)
    summary(ws, 13, "Consignee", "DESTINATION", [["TOTAL", 0, len(loaded), 0, len(loaded)]])
    table(ws, 17, ["Client", "Consignee", "SHIPPING LINE", "CONTAINER NO.", "SIZE", "DAYS STORED", "PRE-ADVISE DESTINATION", "LCT", "DRIVER"], loaded)
    if not loaded: ws["A16"] = "No eligible records for the selected customer."

    ws = wb.create_sheet("Available Empty")
    titles(ws, "Available Empty", len(empties), generated)
    ws["E13"] = "TOTAL"; ws["A16"] = "TOTAL"
    table(ws, 19, ["Client", "SHIPPING LINE", "CONTAINER NO.", "SIZE", "DESTINATION", "LCT", "DRIVER"], empties)

    ws = wb.create_sheet("Incomplete")
    inc = [["OCL", "SAMPLE CONSIGNEE ONE", cno("XNCU", 700001), "40", "EMPTY", "ATI", "", day - datetime.timedelta(days=1, hours=5), "", "", "FOR BOOKING", ""]]
    titles(ws, "Incomplete", len(inc), generated)
    table(ws, 12, ["PRINCIPAL", "Consignee", "CONTAINER NO.", "SIZE", "CONDITION", "DESTINATION", "DRIVER", "DATE OUT AND TIMESTAMP", "BOOKING DATE", "BOOKING TIME", "STATUS", "COMMENTS"], inc)
    wb.save(path)

def share_strings(path):          # the yard's own file keeps its texts in one shared list (xl/sharedStrings.xml); this gives the sample the same form
    import zipfile, re, shutil
    from xml.sax.saxutils import escape
    src = zipfile.ZipFile(path); parts = {n: src.read(n) for n in src.namelist()}; src.close()
    texts, index = [], {}
    def swap(m):
        t = m.group(3)
        if t not in index: index[t] = len(texts); texts.append(t)
        return '<c r="%s"%s t="s"><v>%d</v></c>' % (m.group(1), m.group(2) or "", index[t])
    for n in list(parts):
        if re.match(r"xl/worksheets/sheet\d+\.xml$", n):
            parts[n] = re.sub(r'<c r="([A-Z]+\d+)"( s="\d+")? t="inlineStr"><is><t(?: xml:space="preserve")?>(.*?)</t></is></c>', swap, parts[n].decode("utf-8")).encode("utf-8")
    parts["xl/sharedStrings.xml"] = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="%d" uniqueCount="%d">' % (len(texts), len(texts)) +
        "".join("<si><t>%s</t></si>" % t for t in texts) + "</sst>").encode("utf-8")
    ct = parts["[Content_Types].xml"].decode("utf-8")
    parts["[Content_Types].xml"] = ct.replace("</Types>", '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>').encode("utf-8")
    rl = parts["xl/_rels/workbook.xml.rels"].decode("utf-8")
    parts["xl/_rels/workbook.xml.rels"] = rl.replace("</Relationships>", '<Relationship Id="rIdStrings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>').encode("utf-8")
    out = zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED)
    for n, data in parts.items(): out.writestr(n, data)
    out.close()

def rows(day):
    at = lambda d, h, m=0: datetime.datetime(day.year, day.month, day.day, h, m) + datetime.timedelta(days=d)
    E = lambda n, size, dest, lct, line="SAMPLE LINE A": ["81", line, cno("XMPU", n), size, dest, lct, ""]
    L = lambda n, size, cons, lct, line="SAMPLE LINE B": ["81", cons, line, cno("XLDU", n), size, 2, "TALA", lct, ""]
    empties = [E(100001, "20", "MIP", at(1, 17)), E(100002, "20", "MIP", at(1, 17)), E(100003, "40", "MIP", at(2, 12)), E(100004, "40", "ATI", at(2, 12), "SAMPLE LINE B"),
               E(100005, "40", "ESAFE", at(3, 8)), E(100006, "45", "MIP", at(-1, 17))]
    loaded = [L(300001, "40", "SAMPLE CONSIGNEE ONE", at(2, 17)), L(300002, "20", "SAMPLE CONSIGNEE TWO", at(3, 17)), L(300003, "40", "SAMPLE CONSIGNEE ONE", at(4, 9))]
    return empties, loaded, E, L, at

if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, "sample")
    os.makedirs(out, exist_ok=True)
    # the same clock as the test pages: Manila time, moved back to Saturday 4 PM on a Sunday (see brd.js), or by TEST_CLOCK_BACK_H
    mnl = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) + datetime.timedelta(hours=8)
    back = float(os.environ["TEST_CLOCK_BACK_H"] or 0) if "TEST_CLOCK_BACK_H" in os.environ else (mnl.hour + mnl.minute / 60 + 8 if mnl.weekday() == 6 else 0)
    day = (mnl - datetime.timedelta(hours=back)).replace(hour=12, minute=0, second=0, microsecond=0)
    empties, loaded, E, L, at = rows(day)
    build(os.path.join(out, "Tala_yard_report_SAMPLE.xlsx"), day, empties, loaded)
    share_strings(os.path.join(out, "Tala_yard_report_SAMPLE.xlsx"))          # the next-day file keeps its texts inside the cells, the other form an Excel file can have
    # the report of the next day: one empty and one loaded container have left the yard, one empty is new
    nxt = [r for r in empties if r[2] != cno("XMPU", 100003)] + [E(100007, "40", "MIP", at(4, 12))]
    build(os.path.join(out, "Tala_yard_report_SAMPLE_next_day.xlsx"), day + datetime.timedelta(days=1), nxt, [r for r in loaded if r[3] != cno("XLDU", 300003)])
    print("wrote", out)
