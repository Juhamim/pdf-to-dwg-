$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$release = "portable"
New-Item -ItemType Directory -Force $release | Out-Null
$libraries = foreach ($spec in @("ACadSharp.3.8.67/net48","PdfPig.0.1.16/net471","Microsoft.Bcl.HashCode.6.0.0/net462","System.Memory.4.6.3/net462","System.Buffers.4.6.1/net462","System.Numerics.Vectors.4.6.1/net462","System.Runtime.CompilerServices.Unsafe.6.1.2/net462")) {
    $package,$framework = $spec.Split("/")
    Get-ChildItem "tools/packages/$package/lib/$framework/*.dll"
}
$refs = $libraries | ForEach-Object { "/r:" + $_.FullName }
$resources = $libraries | ForEach-Object { "/resource:" + $_.FullName + ",VectorCAD.Lib." + $_.Name }
& "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /target:winexe /win32icon:VectorCAD.ico "/out:$release/VectorCAD.exe" /r:System.Windows.Forms.dll /r:System.Drawing.dll $refs $resources Program.cs Converter.cs ConverterWindow.cs
if ($LASTEXITCODE) { throw "Compile failed" }
Copy-Item RELEASE_NOTES.md,VectorCAD.ico,README.md,Apache-2.0.txt,MIT.txt $release
Compress-Archive -Path "$release/VectorCAD.exe","$release/RELEASE_NOTES.md","$release/VectorCAD.ico","$release/README.md","$release/Apache-2.0.txt","$release/MIT.txt" -DestinationPath VectorCAD-Windows.zip -Force



