# VectorCAD for Windows — 6 December 2026

This portable release converts vector PDFs into editable DWG drawings and saves existing DWGs in older or newer AutoCAD formats. It runs offline on Windows with .NET Framework 4.8. AutoCAD is optional.

## Changes in this build

- A new VectorCAD icon identifies the executable in File Explorer and the running app in its window. The ZIP includes the same icon as a separate file for shortcuts.
- The executable includes its PDF and DWG libraries. Copying the EXE on its own now carries the converters with it.
- The export dialog suggests a new filename if a previous export exists. After a successful export, **Open export folder** selects the drawing in Explorer. If conversion fails, the app displays the error.

## Conversion options

| Choose | Input and result |
| --- | --- |
| **PDF to DWG** | Imports vector paths and text. Places multiple pages side by side in model space. |
| **DWG to DWG** | Reads a drawing and saves a separate copy in the selected DWG format family. |

Both modes support **2000, 2004, 2007, 2010, 2013 and 2018** as target formats. Select a file, choose the target year and click **Export DWG**. The app reopens the new drawing to check its version and model-space entity count before saving it to the destination.

## Compatibility and verification

PDF coordinates use paper points. Curves become line segments, fills become outlines and text imports as individual characters. Image-only scans require tracing before conversion. Check drawing scale and review complex or custom DWG objects in the target CAD application.

Release checks use generated drawings. They cover PDF import, DWG upgrades and downgrades across all six target families, source-file overwrite protection and export through both Windows interface modes. Visual fidelity on customer drawings still requires review.
