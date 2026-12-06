using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;

internal sealed class ConverterWindow : Form {
    static readonly Color Ink = Color.FromArgb(23, 45, 57);
    static readonly Color Teal = Color.FromArgb(0, 100, 94);
    static readonly Color Muted = Color.FromArgb(68, 88, 98);
    readonly RadioButton pdf = ModeButton("PDF to DWG");
    readonly RadioButton dwg = ModeButton("DWG to DWG");
    readonly Button browse = ActionButton("Choose PDF…", false);
    readonly Button export = ActionButton("Export DWG…", true);
    readonly ComboBox years = new ComboBox();
    readonly Label heading = Caption("", 17, true);
    readonly Label fileName = Caption("", 11, true);
    readonly Label hint = Caption("", 9, false);
    readonly Label status = Caption("", 10, false);
    readonly LinkLabel folder = new LinkLabel();
    readonly Panel sourcePanel = new Panel();
    string source, lastExport;
    bool busy;

    static Label Caption(string text, float size, bool bold) {
        return new Label {Text=text, Font=new Font("Segoe UI", size, bold ? FontStyle.Bold : FontStyle.Regular),
            ForeColor=bold ? Ink : Muted, TextAlign=ContentAlignment.MiddleLeft, AutoEllipsis=true, UseMnemonic=false};
    }

    static RadioButton ModeButton(string name) {
        return new RadioButton { Text=name, Appearance=Appearance.Button, FlatStyle=FlatStyle.Flat,
            TextAlign=ContentAlignment.MiddleCenter, Cursor=Cursors.Hand, UseVisualStyleBackColor=false };
    }

    static Button ActionButton(string name, bool primary) {
        var b = new Button {Text=name, FlatStyle=FlatStyle.Flat, Cursor=Cursors.Hand,
            BackColor=primary ? Teal : Color.White, ForeColor=primary ? Color.White : Teal};
        b.FlatAppearance.BorderColor=Teal;
        return b;
    }

    static void Place(Control parent, Control child, int x, int y, int w, int h) {
        child.SetBounds(x,y,w,h);
        parent.Controls.Add(child);
    }

    internal ConverterWindow() {
        Text="VectorCAD | Drawing converter";
        Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        AutoScaleDimensions=new SizeF(96,96);
        AutoScaleMode=AutoScaleMode.Dpi;
        Font=new Font("Segoe UI", 10);
        BackColor=Color.FromArgb(244,247,246);
        ClientSize=new Size(680,522);
        FormBorderStyle=FormBorderStyle.FixedSingle;
        MaximizeBox=false;
        StartPosition=FormStartPosition.CenterScreen;

        var header=new Panel {BackColor=Ink};
        Place(this,header,0,0,680,90);
        header.Paint+=DrawBlueprint;
        var brand=Caption("VectorCAD",24,true);
        brand.ForeColor=Color.White;
        Place(header,brand,28,10,240,43);
        var subtitle=Caption("Offline drawing converter",10,false);
        subtitle.ForeColor=Color.FromArgb(175,216,209);
        Place(header,subtitle,30,52,240,25);

        var modes=new Panel();
        Place(this,modes,28,110,624,42);
        Place(modes,pdf,0,0,305,42);
        Place(modes,dwg,317,0,307,42);
        Place(this,heading,28,166,624,38);
        Place(this,sourcePanel,28,212,624,84);
        sourcePanel.BackColor=Color.White;
        sourcePanel.AllowDrop=true;
        Place(sourcePanel,fileName,16,12,410,30);
        Place(sourcePanel,hint,16,42,410,25);
        Place(sourcePanel,browse,452,21,154,41);
        Place(this,Caption("Target AutoCAD format",10,true),28,310,300,28);
        years.DropDownStyle=ComboBoxStyle.DropDownList;
        years.Items.AddRange(Converter.Years);
        years.SelectedIndex=years.Items.Count-1;
        Place(this,years,28,342,212,34);
        Place(this,export,452,332,200,46);
        var divider=new Panel {BackColor=Color.FromArgb(202,216,214)};
        Place(this,divider,28,399,624,1);
        Place(this,status,28,409,624,58);
        folder.Text="Open export folder";
        folder.LinkBehavior=LinkBehavior.HoverUnderline;
        folder.LinkColor=Teal;
        Place(this,folder,28,474,200,26);
        folder.LinkClicked+=delegate {
            try { System.Diagnostics.Process.Start("explorer.exe","/select,\""+lastExport+"\""); }
            catch(Exception ex) { status.Text=ex.Message; }
        };

        pdf.CheckedChanged+=delegate { if(pdf.Checked) ResetMode(); };
        dwg.CheckedChanged+=delegate { if(dwg.Checked) ResetMode(); };
        browse.Click+=delegate {
            using(var dialog=new OpenFileDialog {Filter=pdf.Checked ? "PDF drawings|*.pdf" : "DWG drawings|*.dwg"}) {
                if(dialog.ShowDialog(this)==DialogResult.OK) SelectSource(dialog.FileName);
            }
        };
        sourcePanel.DragEnter+=delegate(object sender,DragEventArgs e) {
            var paths=e.Data.GetData(DataFormats.FileDrop) as string[];
            e.Effect=!busy && paths!=null && paths.Length==1 && Accepts(paths[0]) ? DragDropEffects.Copy : DragDropEffects.None;
        };
        sourcePanel.DragDrop+=delegate(object sender,DragEventArgs e) {
            var paths=e.Data.GetData(DataFormats.FileDrop) as string[];
            if(!busy && paths!=null && paths.Length==1) SelectSource(paths[0]);
        };
        export.Click+=async delegate { await ExportDrawing(); };
        FormClosing+=delegate(object sender,FormClosingEventArgs e) { if(busy) e.Cancel=true; };
        pdf.Checked=true;
    }

    static void DrawBlueprint(object sender, PaintEventArgs e) {
        var g=e.Graphics;
        g.SmoothingMode=SmoothingMode.AntiAlias;
        var area=((Panel)sender).ClientRectangle;
        g.TranslateTransform(area.Width-215,area.Height/2f);
        using(var grid=new Pen(Color.FromArgb(44,69,80)))
        using(var outline=new Pen(Color.FromArgb(114,202,186),2)) {
            for(int x=0;x<220;x+=16) g.DrawLine(grid,x,-50,x,50);
            for(int y=-48;y<=48;y+=16) g.DrawLine(grid,0,y,220,y);
            g.DrawPolygon(outline,new Point[]{new Point(24,21),new Point(71,-25),new Point(139,-25),new Point(168,4),new Point(148,24),new Point(24,24)});
            g.DrawEllipse(outline,71,-12,24,24);
            g.DrawEllipse(outline,129,-9,18,18);
        }
    }

    void ResetMode() {
        foreach(var tab in new[]{pdf,dwg}) {
            tab.BackColor=tab.Checked ? Teal : Color.White;
            tab.ForeColor=tab.Checked ? Color.White : Ink;
            tab.FlatAppearance.CheckedBackColor=Teal;
            tab.FlatAppearance.BorderColor=tab.Checked ? Teal : Color.FromArgb(190,207,205);
        }
        source=null;
        fileName.Text=pdf.Checked ? "Select a PDF drawing" : "Select a DWG drawing";
        heading.Text=pdf.Checked ? "Convert PDF to DWG" : "Change DWG version";
        hint.Text=pdf.Checked ? "Drop a vector PDF here or choose a file." : "Drop a DWG here or choose a file.";
        browse.Text=pdf.Checked ? "Choose PDF…" : "Choose DWG…";
        status.Text=pdf.Checked ? "Vector paths and text become editable CAD entities. Image-only scans require tracing."
            : "Choose an older or newer target format, then export a copy.";
        folder.Visible=false;
        export.Enabled=false;
    }

    bool Accepts(string path) {
        return File.Exists(path) && String.Equals(Path.GetExtension(path),pdf.Checked ? ".pdf" : ".dwg",StringComparison.OrdinalIgnoreCase);
    }

    void SelectSource(string path) {
        if(!Accepts(path)) { status.Text="Choose a file matching the selected conversion."; return; }
        source=path;
        fileName.Text=Path.GetFileName(path);
        hint.Text=Path.GetDirectoryName(path);
        folder.Visible=false;
        export.Enabled=true;
        status.Text="Ready to export. Choose the AutoCAD format for your drawing.";
    }

    static string SuggestExportPath(string input, string year) {
        var stem = Path.Combine(Path.GetDirectoryName(input), Path.GetFileNameWithoutExtension(input) + "-" + year);
        var path = stem + ".dwg";
        for (int n = 2; File.Exists(path); n++)
            path = stem + " (" + n + ").dwg";
        return path;
    }

    async Task ExportDrawing() {
        if(busy || source==null) return;
        string year=(string)years.SelectedItem;
        using(var save=new SaveFileDialog {Filter="DWG drawing|*.dwg",DefaultExt="dwg",Title="Export a new DWG drawing",
            InitialDirectory=Path.GetDirectoryName(source), FileName=Path.GetFileName(SuggestExportPath(source,year)), OverwritePrompt=false}) {
            save.FileOk+=delegate(object sender,System.ComponentModel.CancelEventArgs e) {
                if (!File.Exists(save.FileName)) return;
                e.Cancel=true;
                MessageBox.Show(this,"That file already exists. Choose a new filename to keep both drawings.","Choose a new filename",MessageBoxButtons.OK,MessageBoxIcon.Information);
            };
            if(save.ShowDialog(this)!=DialogResult.OK) return;
            string input=source, output=save.FileName;
            busy=true;
            export.Enabled=browse.Enabled=pdf.Enabled=dwg.Enabled=years.Enabled=false;
            folder.Visible=false;
            UseWaitCursor=true;
            status.Text="Converting and verifying the drawing…";
            try {
                await Task.Run(()=>Converter.Convert(input,output,year));
                lastExport=output;
                status.Text="Saved "+output;
                folder.Visible=true;
            } catch(Exception ex) {
                status.Text="Export failed: "+ex.GetBaseException().Message;
                MessageBox.Show(this,status.Text,"DWG export",MessageBoxButtons.OK,MessageBoxIcon.Error);
            } finally {
                busy=false;
                UseWaitCursor=false;
                export.Enabled=browse.Enabled=pdf.Enabled=dwg.Enabled=years.Enabled=true;
            }
        }
    }
}

