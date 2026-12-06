using System;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;

internal static class Program {
    [STAThread]
    static int Main(string[] args) {
        AppDomain.CurrentDomain.AssemblyResolve += LoadBundledAssembly;
        return Run(args);
    }

    [MethodImpl(MethodImplOptions.NoInlining)]
    static int Run(string[] args) {
        return Converter.Run(args);
    }

    static Assembly LoadBundledAssembly(object sender, ResolveEventArgs args) {
        var name = new AssemblyName(args.Name);
        var host = typeof(Program).Assembly;
        using (var stream = host.GetManifestResourceStream("VectorCAD.Lib." + name.Name + ".dll")) {
            if (stream == null) return null;
            using (var data = new MemoryStream()) {
                stream.CopyTo(data);
                return Assembly.Load(data.ToArray());
            }
        }
    }
}
