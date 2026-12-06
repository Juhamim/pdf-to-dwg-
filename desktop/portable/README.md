# VectorCAD for Windows

Extract the complete release ZIP to a folder. Run VectorCAD.exe on Windows with .NET Framework 4.8. The executable embeds its conversion libraries and can also be copied on its own. Conversion runs locally without a network connection or AutoCAD installation.

Select **PDF to DWG** for vector PDFs or **DWG to DWG** to upgrade or downgrade a drawing. Drop a source file onto the white file panel or use the Choose button. Select the target format, click **Export DWG**, and choose a new filename. After conversion, click **Open export folder** to locate the saved drawing. The year names the file format family. For example, choose 2018 for software that accepts AC1032. The application refuses existing filenames.

## Code and supported content

desktop/ConverterWindow.cs implements the two Windows Forms workflows. desktop/Converter.cs holds the entry point, three-argument command line and conversion engine. Convert reads a DWG through ACadSharp or sends a PDF to ImportPdf. The PDF importer lays pages side by side in model space with a 36-point gap. Coordinates use PDF points (72 per inch of paper). Straight paths become CAD lines, curves become 32 line segments, and text becomes individual editable characters. Filled areas become outlines. Images, scan tracing, font fidelity and inferred engineering scales are outside this release.

DWG input uses the library's drawing model, including its supported tables, blocks and entities. Complex or custom objects can lose information. Each save writes a temporary file, reopens it, checks the target version and model-space entity count, then moves the verified file to its destination. This check cannot establish visual equivalence. Review a converted copy before using it for production.

From PowerShell, use Start-Process with -Wait, or invoke the executable through a script that waits for its exit status. The arguments in order are input path, new output path and target year. Supported years are 2000, 2004, 2007, 2010, 2013 and 2018. Exit codes are 0 for success and 1 for error.

## Build and SDLC

1. Requirements cover offline vector PDF import and bidirectional DWG version conversion with source preservation.
2. The native desktop entry point uses PdfPig 0.1.16 and ACadSharp 3.8.67. It operates independently of the original TypeScript browser extension. Keeping the engines local removes the extension's cloud conversion dependency.
3. For a clean dependency restore, place nuget.exe in desktop/tools. From desktop run the following two commands. The checked-out desktop/tools/packages cache permits offline rebuilds on this machine.

       tools/nuget.exe install ACadSharp -Version 3.8.67 -Framework net48 -OutputDirectory tools/packages -Source https://api.nuget.org/v3/index.json
       tools/nuget.exe install PdfPig -Version 0.1.16 -Framework net48 -OutputDirectory tools/packages -Source https://api.nuget.org/v3/index.json

4. Run desktop/build.ps1 from PowerShell. It compiles with the Windows Framework64 C# compiler, embeds the pinned assemblies into VectorCAD.exe. Program.cs resolves them at runtime. The release ZIP contains the executable, user guide and licenses.
5. Run python desktop/test_build.py with ReportLab installed. The test generates a two-page vector and text PDF, invokes the shipped executable, converts through every target family, checks each binary signature and verifies overwrite rejection. The application reopens every result during the test.
6. After changing either engine, rerun the test and compare representative customer drawings in the target AutoCAD release. Include layouts, proxy objects, dimensions, fonts and external references in acceptance testing. Keep the previous release directory for rollback.

The automated verification used generated drawings. Native AutoCAD visual acceptance and customer-drawing fidelity remain unverified.

PdfPig is distributed under the included Apache 2.0 license. ACadSharp and the Microsoft support assemblies use the included MIT license.

