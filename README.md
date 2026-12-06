# VectorCAD for Windows

An offline Windows desktop utility for converting vector PDFs to DWG and upgrading or downgrading DWG drawings across format versions—no network connection or AutoCAD installation required.

---

## Quick Start

1. Extract the complete release ZIP to a local folder.
2. Run `VectorCAD.exe` on Windows with **.NET Framework 4.8** installed.

> **Portable executable:** `VectorCAD.exe` embeds its conversion libraries and can be copied and run on its own.

---

## Usage

### GUI Workflow
1. Select a mode:
   - **PDF to DWG** — Convert vector PDFs into CAD drawings.
   - **DWG to DWG** — Upgrade or downgrade an existing DWG file.
2. Drag and drop a source file onto the white file panel, or click **Choose**.
3. Select the target format year (the year corresponds to the DWG format family—for example, choose **2018** for software that accepts `AC1032`).
4. Click **Export DWG** and specify a **new** filename. *(The application refuses to overwrite existing files.)*
5. Click **Open export folder** to locate the saved drawing.

### Command-Line Interface (CLI)
Invoke `VectorCAD.exe` from PowerShell using `Start-Process -Wait`, or from a script that waits for the process exit status.

```powershell
Start-Process -FilePath ".\VectorCAD.exe" -ArgumentList '"input.pdf" "output.dwg" 2018' -Wait
```

- **Arguments (in order):** `<input_path>` `<new_output_path>` `<target_year>`
- **Supported target years:** `2000`, `2004`, `2007`, `2010`, `2013`, `2018`
- **Exit codes:** `0` (success), `1` (error)

---

## Architecture & Supported Content

### Codebase Overview
- `desktop/ConverterWindow.cs` — Implements the two Windows Forms GUI workflows.
- `desktop/Converter.cs` — Holds the application entry point, three-argument CLI handler, and conversion engine (`Convert` reads DWG via ACadSharp or routes PDFs to `ImportPdf`).

### PDF Import Behavior
- **Layout & Units:** Pages are placed side by side in model space with a 36-point gap. Coordinates use PDF points (72 points per inch).
- **Geometry & Text:**
  - Straight paths → CAD lines
  - Curves → 32 line segments
  - Filled areas → Outlines
  - Text → Individual editable characters
- **Not Supported in This Release:** Raster images, scan tracing, font fidelity, and inferred engineering scales.

### DWG Conversion & Save Verification
- **Drawing Model:** DWG input uses ACadSharp's drawing model (supported tables, blocks, and entities). Complex or custom objects may lose data during conversion.
- **Safe Save:** Each export writes to a temporary file, reopens it to verify the target version and model-space entity count, and then moves the verified file to the destination.
- **Production Caveat:** Structural verification does not guarantee visual equivalence. Always review converted drawings before using them in production.

---

## Build & Development (SDLC)

### Overview & Dependencies
- **Scope:** Offline vector PDF import and bidirectional DWG version conversion with source preservation.
- **Standalone Engine:** Built on **PdfPig 0.1.16** and **ACadSharp 3.8.67**. It operates independently of the original TypeScript browser extension, removing all cloud conversion dependencies.

### 1. Restore Dependencies
Place `nuget.exe` in `desktop/tools`. From the `desktop/` directory, run:

```powershell
tools/nuget.exe install ACadSharp -Version 3.8.67 -Framework net48 -OutputDirectory tools/packages -Source [https://api.nuget.org/v3/index.json](https://api.nuget.org/v3/index.json)
tools/nuget.exe install PdfPig -Version 0.1.16 -Framework net48 -OutputDirectory tools/packages -Source [https://api.nuget.org/v3/index.json](https://api.nuget.org/v3/index.json)
```

*(The checked-out `desktop/tools/packages` cache also allows offline rebuilds on configured machines.)*

### 2. Build the Release
Run `desktop/build.ps1` from PowerShell. The script compiles the project with the Windows Framework64 C# compiler and embeds the pinned assemblies into `VectorCAD.exe` (`Program.cs` resolves them at runtime). The release ZIP packages the executable, user guide, and licenses.

### 3. Automated Testing
With Python and **ReportLab** installed, run:

```bash
python desktop/test_build.py
```

The test suite generates a two-page vector-and-text PDF, invokes the shipped executable, converts through every supported target year, checks each binary signature, verifies overwrite rejection, and reopens every generated output.

### 4. Acceptance Testing & Rollback
- After modifying either engine, rerun `test_build.py` and visually compare representative customer drawings in the target AutoCAD release.
- Include **layouts, proxy objects, dimensions, fonts, and external references (Xrefs)** in acceptance testing.
- Retain the previous release directory for rollback.

> **Verification Notice:** Automated verification relies on generated drawings. Native AutoCAD visual acceptance and customer-drawing fidelity remain unverified.

---

## Licenses

- **PdfPig:** Distributed under the included **Apache 2.0** license.
- **ACadSharp & Microsoft support assemblies:** Distributed under the included **MIT** license.
