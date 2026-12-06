"""Exercise both Windows Forms export paths, including the native Open and Save dialogs."""
import ctypes
from ctypes import wintypes
from pathlib import Path
import subprocess
import tempfile
import time
import zipfile

from reportlab.pdfgen.canvas import Canvas

user = ctypes.windll.user32
callback = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
user.SendMessageW.argtypes = [wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM]
user.PostMessageW.argtypes = user.SendMessageW.argtypes


def windows(parent=None):
    found = []
    visit = callback(lambda handle, _: found.append(handle) or True)
    if parent:
        user.EnumChildWindows(parent, visit, 0)
    else:
        user.EnumWindows(visit, 0)
    return found


def caption(handle):
    buf = ctypes.create_unicode_buffer(2048)
    user.SendMessageW(handle, 0x000D, len(buf), ctypes.addressof(buf))
    return buf.value


def class_name(handle):
    buf = ctypes.create_unicode_buffer(256)
    user.GetClassNameW(handle, buf, len(buf))
    return buf.value


def wait_for(read, description):
    until = time.monotonic() + 30
    while time.monotonic() < until:
        value = read()
        if value:
            return value
        time.sleep(0.1)
    raise AssertionError("Timed out waiting for " + description)


def run(exe, root):
    source = root / "drawing.pdf"
    pdf = Canvas(str(source))
    pdf.line(10, 20, 200, 80)
    pdf.drawString(30, 90, "Drawing")
    pdf.save()
    process = subprocess.Popen([exe])

    def own_window(kind):
        for handle in windows():
            pid = wintypes.DWORD()
            user.GetWindowThreadProcessId(handle, ctypes.byref(pid))
            if pid.value == process.pid and user.IsWindowVisible(handle) and kind(handle):
                return handle

    def choose_file(path):
        dialog = wait_for(lambda: own_window(lambda h: class_name(h) == "#32770"), "file dialog")
        def filename_field():
            for h in windows(dialog):
                if user.GetDlgCtrlID(h) == 1148:
                    for control in [h] + windows(h):
                        if class_name(control) == "Edit":
                            return control
            return next((h for h in windows(dialog) if class_name(h) == "Edit" and user.GetDlgCtrlID(h) == 1001), None)
        try:
            field = wait_for(filename_field, "filename field")
        except AssertionError:
            print("Dialog", caption(dialog), [(class_name(h),user.GetDlgCtrlID(h),caption(h)[:100]) for h in windows(dialog) if user.IsWindowVisible(h)], flush=True)
            raise
        if path is not None:
            value = ctypes.create_unicode_buffer(str(path))
            user.SendMessageW(field, 0x000C, 0, ctypes.addressof(value))
        button = next(h for h in windows(dialog) if class_name(h) == "Button" and user.GetDlgCtrlID(h) == 1)
        user.PostMessageW(button, 0x00F5, 0, 0)
        wait_for(lambda: not user.IsWindow(dialog), "dialog acceptance")

    try:
        main = wait_for(lambda: own_window(lambda h: caption(h).startswith("VectorCAD")), "main window")

        def click(text):
            handle = wait_for(lambda: next((h for h in windows(main) if caption(h) == text and user.IsWindowEnabled(h)), None), text)
            user.PostMessageW(handle, 0x00F5, 0, 0)

        for mode in ("PDF", "DWG"):
            if mode == "DWG":
                click("DWG to DWG")
            click("Choose " + mode + "…")
            choose_file(source)
            click("Export DWG…")
            output = root / (source.stem + "-2018.dwg")
            choose_file(None)
            try:
                wait_for(lambda: output.exists(), "saved drawing")
            except AssertionError:
                print([p.name for p in root.iterdir()], [caption(h) for h in windows(main)], flush=True)
                raise
            assert output.read_bytes()[:6] == b"AC1032"
            print(mode, "GUI export passed", flush=True)
            source = output
    finally:
        process.terminate()
        process.wait()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        with zipfile.ZipFile(Path(__file__).with_name("VectorCAD-Windows.zip")) as archive:
            archive.extract("VectorCAD.exe", root)
        run(root / "VectorCAD.exe", root)






