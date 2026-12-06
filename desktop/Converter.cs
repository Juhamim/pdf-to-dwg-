using System;
using System.IO;
using System.Linq;
using System.Windows.Forms;
using System.Threading.Tasks;
using ACadSharp;
using ACadSharp.IO;
using ACadSharp.Entities;
using CSMath;
using UglyToad.PdfPig;
using UglyToad.PdfPig.Core;

class Converter {
    internal static readonly string[] Years = {"2000","2004","2007","2010","2013","2018"};
    static readonly string[] Codes = {"AC1015","AC1018","AC1021","AC1024","AC1027","AC1032"};

    static void Segment(CadDocument doc, PdfPoint a, PdfPoint b, double offset) {
        if (!a.Equals(b))
            doc.Entities.Add(new Line(new XYZ(a.X + offset,a.Y,0),new XYZ(b.X + offset,b.Y,0)));
    }

    static CadDocument ImportPdf(string input) {
        var doc = new CadDocument();
        double offset = 0;
        using (var pdf = PdfDocument.Open(input)) {
            foreach (var page in pdf.GetPages()) {
                foreach (var path in page.Paths.Where(p => p.IsStroked || p.IsFilled)) {
                    foreach (var sub in path) {
                        var start = new PdfPoint();
                        var end = start;
                        foreach (var cmd in sub.Commands) {
                            var move = cmd as PdfSubpath.Move;
                            var line = cmd as PdfSubpath.Line;
                            var curve = cmd as PdfSubpath.BezierCurve;
                            if (move != null) start = end = move.Location;
                            else if (line != null) { Segment(doc,line.From,line.To,offset); end=line.To; }
                            else if (curve != null) {
                                foreach (var edge in curve.ToLines(32)) Segment(doc,edge.From,edge.To,offset);
                                end=curve.EndPoint;
                            } else if (cmd is PdfSubpath.Close) { Segment(doc,end,start,offset); end=start; }
                        }
                    }
                }
                foreach (var letter in page.Letters.Where(l => !String.IsNullOrWhiteSpace(l.Value))) {
                    var p = letter.StartBaseLine;
                    var q = letter.EndBaseLine;
                    doc.Entities.Add(new TextEntity { Value=letter.Value, Height=Math.Max(0.01,letter.PointSize),
                        InsertPoint=new XYZ(p.X+offset,p.Y,0), Rotation=Math.Atan2(q.Y-p.Y,q.X-p.X) });
                }
                offset += page.Width + 36;
            }
        }
        if (!doc.Entities.Any()) throw new InvalidDataException("No editable paths or text were found. Image-only scans require tracing.");
        return doc;
    }

    internal static void Convert(string input,string output,string year) {
        var index=Array.IndexOf(Years,year);
        if(index<0) throw new ArgumentException("Unknown DWG year.");
        if(!String.Equals(Path.GetExtension(output),".dwg",StringComparison.OrdinalIgnoreCase)) throw new ArgumentException("Choose a .dwg output.");
        if(File.Exists(output)) throw new IOException("Choose a new output filename.");
        CadDocument doc;
        switch(Path.GetExtension(input).ToLowerInvariant()) {
            case ".pdf": doc=ImportPdf(input); break;
            case ".dwg": doc=DwgReader.Read(input); break;
            default: throw new ArgumentException("Choose a PDF or DWG input.");
        }
        doc.Header.Version=(ACadVersion)Enum.Parse(typeof(ACadVersion),Codes[index]);
        string temp=Path.Combine(Path.GetDirectoryName(Path.GetFullPath(output)),Guid.NewGuid()+".dwg");
        try {
            DwgWriter.Write(temp,doc);
            var check=DwgReader.Read(temp);
            if(check.Header.Version!=doc.Header.Version || check.Entities.Count()!=doc.Entities.Count())
                throw new InvalidDataException("DWG verification failed.");
            File.Move(temp,output);
        } finally { if(File.Exists(temp)) File.Delete(temp); }
    }

    internal static int Run(string[] args) {
        if(args.Length>0) {
            try { if(args.Length!=3) throw new ArgumentException("Expected input, output and target year.");
                Convert(args[0],args[1],args[2]); return 0;
            } catch(Exception e) { Console.Error.WriteLine(e); return 1; }
        }
        Application.EnableVisualStyles();
        Application.Run(new ConverterWindow());
        return 0;
    }
}
