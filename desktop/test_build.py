import shutil, subprocess, tempfile
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas

exe = Path(__file__).resolve().parent / "portable" / "VectorCAD.exe"
with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    exe = Path(shutil.copy2(exe, root))  # Exercise the portable build without adjacent DLLs.
    source = root / "two pages.pdf"
    pdf = Canvas(str(source))
    pdf.line(10, 20, 90, 80)
    pdf.drawString(20, 100, "VectorCAD")
    pdf.showPage()
    pdf.circle(80, 80, 20)
    pdf.save()
    for year, code in [("2018","AC1032"),("2000","AC1015"),("2004","AC1018"),("2007","AC1021"),("2010","AC1024"),("2013","AC1027"),("2018","AC1032")]:
        output = root / (source.stem + "-" + year + ".dwg")
        result = subprocess.run([exe, source, output, year], capture_output=True)
        assert result.returncode == 0, result.stderr.decode(errors="replace")
        assert output.read_bytes()[:6] == code.encode()
        print(year, output.stat().st_size)
        source = output
    before = source.read_bytes()
    assert subprocess.run([exe, source, source, "2000"]).returncode != 0
    assert source.read_bytes() == before


