using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Timer = System.Windows.Forms.Timer;

namespace ReynaSetup
{
    public class LangEntry
    {
        public string Code;
        public string Flag;
        public string Native;
        public string Eng;
    }

    static class Data
    {
        public static List<LangEntry> Langs = new List<LangEntry>();
        static Dictionary<string, Dictionary<string, string>> strings = new Dictionary<string, Dictionary<string, string>>();
        static Dictionary<string, Image> flagCache = new Dictionary<string, Image>();
        public static Image Bg;
        public static Image AppIcon;
        public static string ThemeId = "ion";
        public static string ThemeLang = "";

        static byte[] ReadAll(string name)
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            using (Stream s = asm.GetManifestResourceStream(name))
            {
                if (s == null) return null;
                using (MemoryStream ms = new MemoryStream())
                {
                    s.CopyTo(ms);
                    return ms.ToArray();
                }
            }
        }

        public static Image ImageFromRes(string name)
        {
            byte[] b = ReadAll(name);
            if (b == null) return null;
            using (MemoryStream ms = new MemoryStream(b))
            using (Image temp = Image.FromStream(ms))
                return new Bitmap(temp);
        }

        public static string TextFromRes(string name)
        {
            byte[] b = ReadAll(name);
            if (b == null) return "";
            return Encoding.UTF8.GetString(b);
        }

        public static void Load()
        {
            string langsText = TextFromRes("langs.tsv");
            foreach (string raw in langsText.Split('\n'))
            {
                string ln = raw.TrimEnd('\r');
                if (ln.Length == 0) continue;
                string[] p = ln.Split('\t');
                if (p.Length < 4) continue;
                LangEntry e = new LangEntry();
                e.Code = p[0]; e.Flag = p[1]; e.Native = p[2]; e.Eng = p[3];
                Langs.Add(e);
            }
            string st = TextFromRes("strings.tsv");
            string[] rows = st.Split('\n');
            if (rows.Length > 0)
            {
                string[] hdr = rows[0].TrimEnd('\r').Split('\t');
                for (int i = 1; i < rows.Length; i++)
                {
                    string ln = rows[i].TrimEnd('\r');
                    if (ln.Length == 0) continue;
                    string[] p = ln.Split('\t');
                    if (p.Length < hdr.Length) continue;
                    Dictionary<string, string> d = new Dictionary<string, string>();
                    for (int k = 1; k < hdr.Length; k++) d[hdr[k]] = p[k];
                    strings[p[0]] = d;
                }
            }
            string theme = "ion";
            if (Program.PreviewTheme.Length > 0) theme = Program.PreviewTheme;
            else if (Program.UpdateMode || Program.PreviewPage == "update")
            {
                try
                {
                    string tf = Path.Combine(Path.GetTempPath(), "ReynaUpdateTheme.txt");
                    if (File.Exists(tf))
                    {
                        string[] lines = File.ReadAllText(tf).Split('\n');
                        if (lines.Length > 0 && lines[0].Trim().Length > 0) theme = lines[0].Trim();
                        if (lines.Length > 1) ThemeLang = lines[1].Trim();
                    }
                }
                catch { }
            }
            ThemeId = Draw.ApplyTheme(theme);
            Bg = ImageFromRes("setup_bg_" + ThemeId + ".png");
            if (Bg == null) Bg = ImageFromRes("setup_bg_ion.png");
            AppIcon = ImageFromRes("appicon_" + ThemeId + ".png");
            if (AppIcon == null) AppIcon = ImageFromRes("appicon.png");
        }

        public static string T(string lang, string key)
        {
            Dictionary<string, string> d;
            string v;
            if (strings.TryGetValue(lang, out d) && d.TryGetValue(key, out v) && v.Length > 0) return v;
            if (strings.TryGetValue("en", out d) && d.TryGetValue(key, out v)) return v;
            return key;
        }

        public static Image Flag(string file)
        {
            if (string.IsNullOrEmpty(file)) return null;
            Image im;
            if (flagCache.TryGetValue(file, out im)) return im;
            im = ImageFromRes("flag_" + file);
            if (im != null) flagCache[file] = im;
            return im;
        }

        public static bool HasCode(string code)
        {
            foreach (LangEntry l in Langs) if (l.Code == code) return true;
            return false;
        }
    }

    static class Program
    {
        public static string InstallerExe = "";
        public static string Version = "0.1.36";
        public static string PreviewPage = "";
        public static string PreviewLang = "";
        public static string PreviewSelect = "";
        public static string PreviewQuery = "";
        public static string PreviewTheme = "";
        public static bool UpdateMode = false;

        [DllImport("user32.dll")]
        static extern bool SetProcessDPIAware();

        [STAThread]
        static int Main(string[] args)
        {
            try { SetProcessDPIAware(); } catch { }
            for (int i = 0; i < args.Length; i++)
            {
                string a = args[i];
                if (a == "--version" && i + 1 < args.Length) Version = args[++i];
                else if (a == "--preview" && i + 1 < args.Length) PreviewPage = args[++i];
                else if (a == "--lang" && i + 1 < args.Length) PreviewLang = args[++i];
                else if (a == "--select" && i + 1 < args.Length) PreviewSelect = args[++i];
                else if (a == "--query" && i + 1 < args.Length) PreviewQuery = args[++i];
                else if (a == "--update") UpdateMode = true;
                else if (a == "--theme" && i + 1 < args.Length) PreviewTheme = args[++i];
                else if (InstallerExe.Length == 0 && File.Exists(a)) InstallerExe = a;
            }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new SetupForm());
            return 0;
        }
    }

    static class Draw
    {
        public static Color Bg = Color.FromArgb(7, 6, 19);
        public static Color Text = Color.FromArgb(245, 245, 247);
        public static Color Muted = Color.FromArgb(169, 169, 180);
        public static Color InkViolet = Color.FromArgb(7, 6, 19);
        public static Color Cyan = Color.FromArgb(93, 204, 255);
        public static Color Violet = Color.FromArgb(147, 144, 255);
        public static Color Pink = Color.FromArgb(255, 123, 203);
        public static Color ThemeT2 = Color.FromArgb(17, 16, 38);
        public static Color ThemeT3 = Color.FromArgb(27, 25, 60);

        static Color Hex(string h)
        {
            if (h == null || h.Length < 6) return Color.Black;
            return Color.FromArgb(Convert.ToInt32(h.Substring(0, 2), 16), Convert.ToInt32(h.Substring(2, 2), 16), Convert.ToInt32(h.Substring(4, 2), 16));
        }

        public static Color Mix(Color a, Color b, float t)
        {
            t = Math.Max(0f, Math.Min(1f, t));
            return Color.FromArgb((int)Math.Round(a.R + (b.R - a.R) * t), (int)Math.Round(a.G + (b.G - a.G) * t), (int)Math.Round(a.B + (b.B - a.B) * t));
        }

        public static Color Lighten(Color c, float t) { return Mix(c, Color.White, t); }

        public static string ApplyTheme(string id)
        {
            string k = (id ?? "ion").Trim().ToLowerInvariant();
            string[] p;
            if (k == "arc") p = new string[] { "0A0614", "130D22", "1D1533", "F7F3FF", "B9AFD0", "7F9BFF", "B882FF", "FF72C2" };
            else if (k == "cobalt") p = new string[] { "050B1A", "0B152A", "12213F", "F2F7FF", "A9BAD9", "56C8FF", "8A96FF", "E77FD8" };
            else if (k == "crimson") p = new string[] { "100407", "1B060B", "2C0A12", "FFF4F5", "D3A7AE", "FF8FA3", "E6395A", "9E1B3B" };
            else if (k == "cloudberry") p = new string[] { "1A0F04", "2E1907", "46270B", "FFF6EE", "D3B49C", "FFD166", "FF9F43", "FF6F61" };
            else if (k == "gold") p = new string[] { "181104", "2E2107", "46330B", "FFF9E8", "C7B58C", "FFE07A", "F5C84C", "FF9F43" };
            else if (k == "orchid") p = new string[] { "10060A", "1C0B13", "2E1220", "FFF5F8", "D1B0BE", "FFA3C7", "FF7BA8", "D98BFF" };
            else if (k == "emerald") p = new string[] { "04110B", "081A13", "0D2B1F", "F4FFF8", "A8CDB9", "34D399", "6EE7B7", "BEF264" };
            else if (k == "mint") p = new string[] { "04100C", "091C16", "0F2E23", "F2FFF9", "9EC9BB", "3DDC97", "5FE0D0", "7AD8FF" };
            else { k = "ion"; p = new string[] { "070613", "111026", "1B193C", "F5F5F7", "A9A9B4", "5DCCFF", "9390FF", "FF7BCB" }; }
            Bg = Hex(p[0]); ThemeT2 = Hex(p[1]); ThemeT3 = Hex(p[2]); Text = Hex(p[3]); Muted = Hex(p[4]);
            Cyan = Hex(p[5]); Violet = Hex(p[6]); Pink = Hex(p[7]); InkViolet = Hex(p[0]);
            return k;
        }

        public static GraphicsPath Round(RectangleF r, float rad)
        {
            GraphicsPath p = new GraphicsPath();
            float d = rad * 2f;
            if (d > r.Width) d = r.Width;
            if (d > r.Height) d = r.Height;
            if (d <= 0.1f) { p.AddRectangle(r); return p; }
            p.AddArc(r.X, r.Y, d, d, 180, 90);
            p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure();
            return p;
        }

        public static LinearGradientBrush PlayBrush(RectangleF r)
        {
            LinearGradientBrush b = new LinearGradientBrush(r, Cyan, Pink, 25f);
            ColorBlend cb = new ColorBlend(3);
            cb.Colors = new Color[] { Cyan, Violet, Pink };
            cb.Positions = new float[] { 0f, 0.5f, 1f };
            b.InterpolationColors = cb;
            return b;
        }

        public static void FillRound(Graphics g, RectangleF r, float rad, Color c)
        {
            using (GraphicsPath p = Round(r, rad))
            using (SolidBrush b = new SolidBrush(c)) g.FillPath(b, p);
        }

        public static void StrokeRound(Graphics g, RectangleF r, float rad, Color c, float w)
        {
            using (GraphicsPath p = Round(r, rad))
            using (Pen pen = new Pen(c, w)) g.DrawPath(pen, p);
        }

        public static void DrawFlag(Graphics g, RectangleF r, string flagFile)
        {
            Image im = Data.Flag(flagFile);
            using (GraphicsPath p = Round(r, 3f))
            {
                GraphicsState st = g.Save();
                g.SetClip(p, CombineMode.Intersect);
                if (im != null)
                {
                    float ia = im.Width / (float)im.Height;
                    float ra = r.Width / r.Height;
                    RectangleF src;
                    if (ia > ra) { float sw = im.Height * ra; src = new RectangleF((im.Width - sw) / 2f, 0, sw, im.Height); }
                    else { float sh = im.Width / ra; src = new RectangleF(0, (im.Height - sh) / 2f, im.Width, sh); }
                    g.DrawImage(im, r, src, GraphicsUnit.Pixel);
                }
                else
                {
                    using (SolidBrush b = new SolidBrush(Color.FromArgb(40, 255, 255, 255))) g.FillRectangle(b, r);
                }
                g.Restore(st);
                using (Pen pen = new Pen(Color.FromArgb(46, 255, 255, 255), 1f)) g.DrawPath(pen, p);
            }
        }
    }
    public class Hit
    {
        public RectangleF Rect;
        public string Action;
        public Hit(RectangleF r, string a) { Rect = r; Action = a; }
    }

    public enum Page { Language, Options, Progress, Finish, Error }

    public class Canvas : Control
    {
        SetupForm form;
        public Page page = Page.Language;
        string lang = "en";
        string selectedCode = "en";
        string query = "";
        string hoverAction = "";
        int listScroll = 0;
        bool searchFocused = true;
        bool desktopShortcut = true;
        bool launchAfter = true;
        bool installing = false;
        bool previewMode = false;
        bool updateMode = false;
        string installDir;
        double progress = 0;
        double animAngle = 0;
        string errorDetail = "";
        bool caretOn = true;
        List<Hit> hits = new List<Hit>();
        Timer animTimer;
        Timer caretTimer;
        Timer doneTimer;
        string installResultCode = "";

        Font fBrand = new Font("Segoe UI", 18f, FontStyle.Bold);
        Font fBrandSub = new Font("Segoe UI", 9.5f, FontStyle.Regular);
        Font fH1 = new Font("Segoe UI", 21f, FontStyle.Bold);
        Font fBody = new Font("Segoe UI", 10.5f, FontStyle.Regular);
        Font fBodyBold = new Font("Segoe UI", 10.5f, FontStyle.Bold);
        Font fSmall = new Font("Segoe UI", 9f, FontStyle.Regular);
        Font fSmallBold = new Font("Segoe UI", 9f, FontStyle.Bold);
        Font fButton = new Font("Segoe UI", 10f, FontStyle.Bold);

        public bool IsInstalling { get { return installing; } }

        public Canvas(SetupForm f)
        {
            form = f;
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw | ControlStyles.Selectable, true);
            TabStop = true;
            BackColor = Draw.Bg;
            installDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Reyna");

            string detected = DetectWindowsLanguage();
            if ((Program.UpdateMode || Program.PreviewPage == "update") && Data.ThemeLang.Length > 0 && Data.HasCode(Data.ThemeLang)) detected = Data.ThemeLang;
            selectedCode = detected;
            lang = detected;
            if (Program.PreviewSelect.Length > 0 && Data.HasCode(Program.PreviewSelect)) selectedCode = Program.PreviewSelect;
            if (Program.PreviewLang.Length > 0 && Data.HasCode(Program.PreviewLang)) { lang = Program.PreviewLang; if (Program.PreviewSelect.Length == 0) selectedCode = Program.PreviewLang; }
            if (Program.PreviewQuery.Length > 0) query = Program.PreviewQuery;
            if (Program.PreviewPage == "options") page = Page.Options;
            else if (Program.PreviewPage == "progress") { page = Page.Progress; progress = 58; previewMode = true; }
            else if (Program.PreviewPage == "update") { page = Page.Progress; progress = 64; previewMode = true; updateMode = true; }
            else if (Program.PreviewPage == "finish") { page = Page.Finish; previewMode = true; }
            else if (Program.PreviewPage == "error") { page = Page.Error; errorDetail = "Access denied"; previewMode = true; }
            if (Program.UpdateMode) { page = Page.Progress; progress = 2; updateMode = true; }
            if (page == Page.Language) EnsureSelectedVisible();

            animTimer = new Timer();
            animTimer.Interval = 40;
            animTimer.Tick += delegate { if (page == Page.Progress && installing) { progress += 0.85; if (progress > 90) progress = 90; animAngle += 9; if (animAngle >= 360) animAngle -= 360; Invalidate(); } };
            caretTimer = new Timer();
            caretTimer.Interval = 500;
            caretTimer.Tick += delegate { caretOn = !caretOn; if (page == Page.Language && searchFocused) Invalidate(); };
            caretTimer.Start();
            doneTimer = new Timer();
            doneTimer.Interval = 450;
            doneTimer.Tick += delegate { doneTimer.Stop(); if (page == Page.Progress && installResultCode == "ok") { installing = false; progress = 100; if (updateMode) { form.Close(); } else { page = Page.Finish; Invalidate(); } } };
        }

        string DetectWindowsLanguage()
        {
            try
            {
                string name = CultureInfo.InstalledUICulture.Name.ToLowerInvariant();
                if (name.Length == 0) name = CultureInfo.CurrentUICulture.Name.ToLowerInvariant();
                string[] parts = name.Split('-');
                string two = parts[0];
                if (two == "pt") { if (parts.Length > 1 && parts[1] == "br") return "pt-BR"; return "pt-PT"; }
                if (two == "zh") { if (parts.Length > 1 && (parts[1] == "tw" || parts[1] == "hk" || parts[1] == "mo")) return "zh-Hant"; return "zh-Hans"; }
                if (two == "no") two = "nb";
                if (two == "iw") two = "he";
                if (two == "tl") two = "fil";
                if (Data.HasCode(two)) return two;
            }
            catch { }
            return "en";
        }

        List<LangEntry> Filtered()
        {
            List<LangEntry> all = new List<LangEntry>();
            string q = query.Trim().ToLowerInvariant();
            foreach (LangEntry l in Data.Langs)
            {
                if (q.Length == 0 || l.Native.ToLowerInvariant().Contains(q) || l.Eng.ToLowerInvariant().Contains(q) || l.Code.ToLowerInvariant().Contains(q)) all.Add(l);
            }
            return all;
        }

        void EnsureSelectedVisible()
        {
            List<LangEntry> list = Filtered();
            int idx = 0;
            for (int i = 0; i < list.Count; i++) if (list[i].Code == selectedCode) { idx = i; break; }
            int rowH = 42;
            if (idx * rowH < listScroll) listScroll = idx * rowH;
            int visibleH = 310;
            if ((idx + 1) * rowH > listScroll + visibleH) listScroll = (idx + 1) * rowH - visibleH;
            if (listScroll < 0) listScroll = 0;
        }

        string T(string key) { return Data.T(lang, key); }

        void AddHit(RectangleF r, string action) { hits.Add(new Hit(r, action)); }

        string HitAt(Point pt)
        {
            for (int i = hits.Count - 1; i >= 0; i--) if (hits[i].Rect.Contains(pt)) return hits[i].Action;
            return null;
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
            hits.Clear();
            if (Data.Bg != null)
            {
                if (Data.Bg.Width == ClientSize.Width && Data.Bg.Height == ClientSize.Height) g.DrawImageUnscaled(Data.Bg, 0, 0);
                else g.DrawImage(Data.Bg, 0, 0, ClientSize.Width, ClientSize.Height);
            }
            else g.Clear(Draw.Bg);
            if (page == Page.Language) DrawLanguage(g);
            else if (page == Page.Options) DrawOptions(g);
            else if (page == Page.Progress) DrawProgress(g);
            else if (page == Page.Finish) DrawFinish(g);
            else DrawError(g);
        }

        void DrawBrand(Graphics g, float x, float y, float iconSize)
        {
            if (Data.AppIcon != null) g.DrawImage(Data.AppIcon, x, y, iconSize, iconSize);
            using (SolidBrush tb = new SolidBrush(Draw.Text)) g.DrawString("Reyna", fBrand, tb, x + iconSize + 14, y + 4);
        }

        void DrawLanguage(Graphics g)
        {
            DrawBrand(g, 32, 22, 50);
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString(Program.Version, fSmall, mb, 32 + 50 + 16, 58);

            using (SolidBrush tb = new SolidBrush(Draw.Text)) g.DrawString(T("lang_title"), fH1, tb, 32, 112);
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString(T("lang_sub"), fBody, mb, 32, 148);

            RectangleF search = new RectangleF(32, 188, 536, 42);
            Draw.FillRound(g, search, 10, Color.FromArgb(13, 12, 30));
            Draw.StrokeRound(g, search, 10, searchFocused ? Color.FromArgb(135, 128, 230) : Color.FromArgb(44, 41, 80), 1f);
            using (Pen p = new Pen(Draw.Muted, 1.6f))
            {
                g.DrawEllipse(p, search.X + 14, search.Y + 12, 11, 11);
                g.DrawLine(p, search.X + 23, search.Y + 21, search.X + 28, search.Y + 26);
            }
            RectangleF qr = new RectangleF(search.X + 38, search.Y + 10, search.Width - 52, search.Height - 16);
            StringFormat sfl = new StringFormat(); sfl.LineAlignment = StringAlignment.Center; sfl.FormatFlags = StringFormatFlags.NoWrap;
            if (query.Length == 0)
            {
                using (SolidBrush ph = new SolidBrush(Color.FromArgb(120, 120, 136))) g.DrawString(T("search_ph"), fBody, ph, qr, sfl);
            }
            else
            {
                using (SolidBrush tb = new SolidBrush(Draw.Text)) g.DrawString(query, fBody, tb, qr, sfl);
                if (searchFocused && caretOn)
                {
                    float tw = g.MeasureString(query, fBody).Width;
                    using (Pen cp = new Pen(Draw.Text, 1f)) g.DrawLine(cp, search.X + 38 + tw + 1, search.Y + 11, search.X + 38 + tw + 1, search.Y + 31);
                }
            }
            AddHit(search, "search");

            RectangleF list = new RectangleF(32, 244, 536, 314);
            Draw.FillRound(g, list, 12, Color.FromArgb(11, 10, 25));
            Draw.StrokeRound(g, list, 12, Color.FromArgb(37, 34, 68), 1f);
            List<LangEntry> items = Filtered();
            int rowH = 42;
            int contentH = items.Count * rowH;
            int maxScroll = Math.Max(0, contentH - (int)list.Height + 10);
            if (listScroll > maxScroll) listScroll = maxScroll;
            if (listScroll < 0) listScroll = 0;
            GraphicsState lst = g.Save();
            using (GraphicsPath clip = Draw.Round(list, 12)) g.SetClip(clip, CombineMode.Intersect);
            if (items.Count == 0)
            {
                StringFormat c = new StringFormat(); c.Alignment = StringAlignment.Center; c.LineAlignment = StringAlignment.Center;
                using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString(T("no_results"), fBody, mb, new RectangleF(list.X, list.Y, list.Width, list.Height), c);
            }
            else
            {
                for (int i = 0; i < items.Count; i++)
                {
                    float y = list.Y + 4 + i * rowH - listScroll;
                    if (y + rowH < list.Y || y > list.Bottom) continue;
                    LangEntry it = items[i];
                    RectangleF row = new RectangleF(list.X + 6, y + 2, list.Width - 12, rowH - 4);
                    bool sel = it.Code == selectedCode;
                    string ra = "row:" + it.Code;
                    if (sel)
                    {
                        using (GraphicsPath gp = Draw.Round(row, 10))
                        using (LinearGradientBrush gb = Draw.PlayBrush(row)) g.FillPath(gb, gp);
                    }
                    else if (hoverAction == ra)
                    {
                        Draw.FillRound(g, row, 10, Color.FromArgb(33, 30, 66));
                    }
                    Draw.DrawFlag(g, new RectangleF(row.X + 12, row.Y + (row.Height - 17) / 2f, 26, 17), it.Flag);
                    Color nativeCol = sel ? Draw.InkViolet : Draw.Text;
                    Color engCol = sel ? Color.FromArgb(190, 7, 6, 19) : Draw.Muted;
                    using (SolidBrush nb = new SolidBrush(nativeCol)) g.DrawString(it.Native, sel ? fBodyBold : fBody, nb, row.X + 50, row.Y + (row.Height - 18) / 2f - 1);
                    StringFormat rsf = new StringFormat(); rsf.Alignment = StringAlignment.Far; rsf.LineAlignment = StringAlignment.Center; rsf.FormatFlags = StringFormatFlags.NoWrap; rsf.Trimming = StringTrimming.EllipsisCharacter;
                    RectangleF er = new RectangleF(row.X + 250, row.Y, row.Width - 250 - (sel ? 34 : 12), row.Height);
                    using (SolidBrush eb = new SolidBrush(engCol)) g.DrawString(it.Eng, fSmall, eb, er, rsf);
                    if (sel)
                    {
                        using (Pen cp = new Pen(Draw.InkViolet, 2.2f))
                        {
                            cp.StartCap = LineCap.Round; cp.EndCap = LineCap.Round;
                            float cx = row.Right - 24, cy = row.Y + row.Height / 2f;
                            g.DrawLines(cp, new PointF[] { new PointF(cx - 6, cy), new PointF(cx - 1, cy + 5), new PointF(cx + 7, cy - 5) });
                        }
                    }
                    AddHit(row, ra);
                }
                if (maxScroll > 0)
                {
                    float thumbH = Math.Max(30f, (list.Height - 8) * (list.Height / (float)contentH));
                    float trackH = list.Height - 8;
                    float thumbY = list.Y + 4 + (trackH - thumbH) * (listScroll / (float)maxScroll);
                    Draw.FillRound(g, new RectangleF(list.Right - 9, list.Y + 4, 4, trackH), 2, Color.FromArgb(28, 25, 52));
                    Draw.FillRound(g, new RectangleF(list.Right - 9, thumbY, 4, thumbH), 2, Color.FromArgb(120, 112, 205));
                }
            }
            g.Restore(lst);

            RectangleF next = new RectangleF(428, 578, 140, 40);
            DrawButton(g, next, T("continue_btn"), true, "continue");
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString("Reyna " + Program.Version, fSmall, mb, 32, 591);
        }

        void DrawButton(Graphics g, RectangleF r, string label, bool primary, string action)
        {
            bool hov = hoverAction == action;
            using (GraphicsPath p = Draw.Round(r, 10))
            {
                if (primary)
                {
                    using (LinearGradientBrush b = Draw.PlayBrush(r)) g.FillPath(b, p);
                    if (hov) { using (SolidBrush sh = new SolidBrush(Color.FromArgb(26, 255, 255, 255))) g.FillPath(sh, p); }
                    using (Pen pen = new Pen(Color.FromArgb(90, 255, 255, 255), 1f)) g.DrawPath(pen, p);
                }
                else
                {
                    using (SolidBrush b = new SolidBrush(hov ? Color.FromArgb(34, 31, 68) : Color.FromArgb(22, 20, 48))) g.FillPath(b, p);
                    using (Pen pen = new Pen(hov ? Color.FromArgb(94, 88, 156) : Color.FromArgb(52, 48, 94), 1f)) g.DrawPath(pen, p);
                }
            }
            StringFormat sf = new StringFormat(); sf.Alignment = StringAlignment.Center; sf.LineAlignment = StringAlignment.Center; sf.FormatFlags = StringFormatFlags.NoWrap;
            using (SolidBrush tb = new SolidBrush(primary ? Draw.InkViolet : Draw.Text)) g.DrawString(label, fButton, tb, r, sf);
            AddHit(r, action);
        }

        void DrawOptions(Graphics g)
        {
            DrawBrand(g, 32, 22, 46);
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString(Program.Version, fSmall, mb, 32 + 46 + 16, 56);
            using (SolidBrush tb = new SolidBrush(Draw.Text)) g.DrawString(T("welcome_title"), fH1, tb, 32, 110);
            RectangleF subR = new RectangleF(32, 148, 536, 44);
            StringFormat wrap = new StringFormat(); wrap.Trimming = StringTrimming.EllipsisWord;
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString(T("welcome_sub"), fBody, mb, subR, wrap);

            using (SolidBrush lb = new SolidBrush(Color.FromArgb(201, 199, 222))) g.DrawString(T("install_dir"), fSmallBold, lb, 32, 236);
            RectangleF dirBox = new RectangleF(32, 260, 536, 48);
            Draw.FillRound(g, dirBox, 11, Color.FromArgb(13, 12, 30));
            Draw.StrokeRound(g, dirBox, 11, Color.FromArgb(43, 40, 80), 1f);
            RectangleF pathR = new RectangleF(dirBox.X + 14, dirBox.Y + 13, dirBox.Width - 120, 22);
            StringFormat pth = new StringFormat(); pth.LineAlignment = StringAlignment.Center; pth.FormatFlags = StringFormatFlags.NoWrap; pth.Trimming = StringTrimming.EllipsisPath;
            using (SolidBrush pb = new SolidBrush(Draw.Text)) g.DrawString(installDir, fBody, pb, pathR, pth);
            RectangleF browse = new RectangleF(dirBox.Right - 94, dirBox.Y + 6, 84, 36);
            DrawButton(g, browse, T("browse"), false, "browse");
            AddHit(dirBox, "browse");

            RectangleF chk = new RectangleF(32, 340, 22, 22);
            DrawCheck(g, chk, desktopShortcut);
            using (SolidBrush tb = new SolidBrush(Draw.Text)) g.DrawString(T("desktop"), fBody, tb, 66, 341);
            AddHit(new RectangleF(32, 332, 536, 38), "toggle_desktop");

            RectangleF back = new RectangleF(32, 578, 108, 40);
            RectangleF install = new RectangleF(442, 578, 126, 40);
            DrawButton(g, back, T("back"), false, "back");
            DrawButton(g, install, T("install_btn"), true, "install");
        }

        void DrawCheck(Graphics g, RectangleF r, bool on)
        {
            if (on)
            {
                using (GraphicsPath p = Draw.Round(r, 6))
                using (LinearGradientBrush b = Draw.PlayBrush(r)) g.FillPath(b, p);
                using (Pen cp = new Pen(Draw.InkViolet, 2.4f))
                {
                    cp.StartCap = LineCap.Round; cp.EndCap = LineCap.Round;
                    float cx = r.X + r.Width / 2f, cy = r.Y + r.Height / 2f;
                    g.DrawLines(cp, new PointF[] { new PointF(cx - 6, cy), new PointF(cx - 1.5f, cy + 4.5f), new PointF(cx + 6.5f, cy - 5) });
                }
            }
            else
            {
                Draw.FillRound(g, r, 6, Color.FromArgb(14, 13, 30));
                Draw.StrokeRound(g, r, 6, Color.FromArgb(80, 75, 140), 1.2f);
            }
        }

        void DrawProgress(Graphics g)
        {
            float ix = (ClientSize.Width - 78) / 2f;
            DrawIconRing(g, ix, 142, 78);
            StringFormat c = new StringFormat(); c.Alignment = StringAlignment.Center; c.LineAlignment = StringAlignment.Center;
            using (SolidBrush tb = new SolidBrush(Draw.Text)) g.DrawString(T(updateMode ? "update_title" : "installing_title"), fH1, tb, new RectangleF(0, 252, ClientSize.Width, 34), c);
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString(T(updateMode ? "update_sub" : "installing_sub"), fBody, mb, new RectangleF(0, 302, ClientSize.Width, 26), c);
            RectangleF bar = new RectangleF(64, 364, 472, 10);
            Draw.FillRound(g, bar, 5, Draw.ThemeT2);
            Draw.StrokeRound(g, bar, 5, Draw.Lighten(Draw.ThemeT3, 0.08f), 1f);
            float frac = (float)(Math.Max(0, Math.Min(100, progress)) / 100.0);
            if (frac > 0.01f)
            {
                RectangleF fill = new RectangleF(bar.X, bar.Y, Math.Max(10f, bar.Width * frac), bar.Height);
                using (GraphicsPath gp = Draw.Round(fill, 5))
                using (LinearGradientBrush gb = Draw.PlayBrush(fill)) g.FillPath(gb, gp);
            }
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString(((int)Math.Round(progress)).ToString() + "%", fBodyBold, mb, new RectangleF(0, 386, ClientSize.Width, 22), c);
            using (SolidBrush mb = new SolidBrush(Color.FromArgb(150, Draw.Muted.R, Draw.Muted.G, Draw.Muted.B))) g.DrawString("Reyna " + Program.Version, fSmall, mb, new RectangleF(0, 592, ClientSize.Width, 20), c);
        }

        void DrawIconRing(Graphics g, float x, float y, float size)
        {
            if (Data.AppIcon != null) g.DrawImage(Data.AppIcon, x, y, size, size);
            if (installing)
            {
                using (Pen p = new Pen(Draw.Violet, 2.2f)) { p.StartCap = LineCap.Round; p.EndCap = LineCap.Round; g.DrawArc(p, x - 10, y - 10, size + 20, size + 20, (float)animAngle, 100f); }
            }
        }

        void DrawFinish(Graphics g)
        {
            float ix = (ClientSize.Width - 78) / 2f;
            if (Data.AppIcon != null) g.DrawImage(Data.AppIcon, ix, 124, 78, 78);
            StringFormat c = new StringFormat(); c.Alignment = StringAlignment.Center; c.LineAlignment = StringAlignment.Center;
            using (SolidBrush tb = new SolidBrush(Draw.Text)) g.DrawString(T("finish_title"), fH1, tb, new RectangleF(0, 224, ClientSize.Width, 34), c);
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString("Reyna " + Program.Version, fBody, mb, new RectangleF(0, 266, ClientSize.Width, 22), c);

            RectangleF card = new RectangleF(64, 320, 472, 62);
            bool cardHover = hoverAction == "openfolder";
            Draw.FillRound(g, card, 12, cardHover ? Color.FromArgb(21, 20, 44) : Color.FromArgb(15, 14, 32));
            Draw.StrokeRound(g, card, 12, cardHover ? Color.FromArgb(110, 147, 144, 255) : Color.FromArgb(42, 39, 76), 1f);
            RectangleF fold = new RectangleF(card.X + 17, card.Y + 19, 28, 23);
            using (GraphicsPath fp = new GraphicsPath())
            {
                fp.AddLines(new PointF[] {
                    new PointF(fold.X, fold.Y + 22),
                    new PointF(fold.X, fold.Y + 7),
                    new PointF(fold.X + 9, fold.Y + 7),
                    new PointF(fold.X + 12, fold.Y + 4),
                    new PointF(fold.X + 24, fold.Y + 4),
                    new PointF(fold.X + 28, fold.Y + 7),
                    new PointF(fold.X + 28, fold.Y + 22)
                });
                fp.CloseFigure();
                using (SolidBrush fb = new SolidBrush(Color.FromArgb(24, 147, 144, 255))) g.FillPath(fb, fp);
                using (Pen fpen = new Pen(Color.FromArgb(170, 147, 144, 255), 1.6f)) { fpen.LineJoin = LineJoin.Round; g.DrawPath(fpen, fp); }
            }
            using (Pen gp = new Pen(Color.FromArgb(95, 224, 122), 1.8f))
            {
                gp.StartCap = LineCap.Round; gp.EndCap = LineCap.Round;
                float cx = fold.Right - 2, cy = fold.Bottom - 4;
                g.DrawLines(gp, new PointF[] { new PointF(cx - 5, cy), new PointF(cx - 1.5f, cy + 3), new PointF(cx + 4, cy - 4) });
            }
            StringFormat pth = new StringFormat(); pth.LineAlignment = StringAlignment.Center; pth.FormatFlags = StringFormatFlags.NoWrap; pth.Trimming = StringTrimming.EllipsisPath;
            RectangleF tr = new RectangleF(card.X + 58, card.Y + 12, card.Width - 100, 22);
            using (SolidBrush tb = new SolidBrush(Draw.Text)) g.DrawString(installDir, fBodyBold, tb, tr, pth);
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString("Reyna " + Program.Version, fSmall, mb, card.X + 58, card.Y + 35);
            using (Pen chp = new Pen(cardHover ? Draw.Cyan : Color.FromArgb(125, 169, 169, 180), 1.8f))
            {
                chp.StartCap = LineCap.Round; chp.EndCap = LineCap.Round;
                float cx = card.Right - 28, cy = card.Y + 31;
                g.DrawLines(chp, new PointF[] { new PointF(cx - 3, cy - 6), new PointF(cx + 3, cy), new PointF(cx - 3, cy + 6) });
            }
            AddHit(card, "openfolder");

            RectangleF chk = new RectangleF(72, 420, 22, 22);
            DrawCheck(g, chk, launchAfter);
            using (SolidBrush tb = new SolidBrush(Draw.Text)) g.DrawString(T("launch_now"), fBody, tb, 106, 421);
            AddHit(new RectangleF(64, 410, 300, 40), "toggle_launch");

            RectangleF close = new RectangleF(338, 578, 112, 40);
            RectangleF finish = new RectangleF(462, 578, 106, 40);
            DrawButton(g, close, T("close_btn"), false, "close");
            DrawButton(g, finish, T("finish_btn"), true, "finish");
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString("Reyna " + Program.Version, fSmall, mb, 32, 591);
        }

        void DrawError(Graphics g)
        {
            float ix = (ClientSize.Width - 78) / 2f;
            if (Data.AppIcon != null) g.DrawImage(Data.AppIcon, ix, 132, 78, 78);
            StringFormat c = new StringFormat(); c.Alignment = StringAlignment.Center; c.LineAlignment = StringAlignment.Center;
            using (SolidBrush tb = new SolidBrush(Draw.Text)) g.DrawString(T("error_title"), fH1, tb, new RectangleF(0, 246, ClientSize.Width, 34), c);
            StringFormat wrap = new StringFormat(); wrap.Alignment = StringAlignment.Center;
            using (SolidBrush mb = new SolidBrush(Draw.Muted)) g.DrawString(T("error_sub"), fBody, mb, new RectangleF(66, 304, 468, 80), wrap);
            if (errorDetail.Length > 0)
            {
                using (SolidBrush eb = new SolidBrush(Color.FromArgb(130, 110, 120))) g.DrawString(errorDetail, fSmall, eb, new RectangleF(66, 376, 468, 60), wrap);
            }
            RectangleF close = new RectangleF(456, 578, 112, 40);
            DrawButton(g, close, T("close_btn"), true, "close");
        }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            base.OnMouseMove(e);
            string h = HitAt(e.Location);
            if (h == null) h = "";
            if (h != hoverAction) { hoverAction = h; Invalidate(); }
            Cursor = h.Length > 0 ? Cursors.Hand : (page == Page.Language && searchFocused ? Cursors.IBeam : Cursors.Default);
        }

        protected override void OnMouseLeave(EventArgs e)
        {
            base.OnMouseLeave(e);
            if (hoverAction.Length > 0) { hoverAction = ""; Invalidate(); }
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            base.OnMouseDown(e);
            Focus();
            if (e.Button != MouseButtons.Left) return;
            string a = HitAt(e.Location);
            if (a == null) { if (page == Page.Language) { searchFocused = false; Invalidate(); } return; }
            if (a == "search") { searchFocused = true; Invalidate(); return; }
            if (a.StartsWith("row:"))
            {
                string code = a.Substring(4);
                if (Data.HasCode(code)) { selectedCode = code; lang = code; Invalidate(); }
                return;
            }
            if (a == "cancel" || a == "close") { form.Close(); return; }
            if (a == "continue") { page = Page.Options; searchFocused = false; hoverAction = ""; Invalidate(); return; }
            if (a == "back") { page = Page.Language; searchFocused = true; hoverAction = ""; EnsureSelectedVisible(); Invalidate(); return; }
            if (a == "browse") { BrowseFolder(); return; }
            if (a == "openfolder") { OpenInstallFolder(); return; }
            if (a == "toggle_desktop") { desktopShortcut = !desktopShortcut; Invalidate(); return; }
            if (a == "toggle_launch") { launchAfter = !launchAfter; Invalidate(); return; }
            if (a == "install") { StartInstall(); return; }
            if (a == "finish") { DoFinish(); return; }
        }

        void BrowseFolder()
        {
            using (FolderBrowserDialog dlg = new FolderBrowserDialog())
            {
                dlg.Description = T("folder_dialog");
                dlg.SelectedPath = installDir;
                dlg.ShowNewFolderButton = true;
                if (dlg.ShowDialog(form) == DialogResult.OK && dlg.SelectedPath.Length > 0)
                {
                    installDir = dlg.SelectedPath;
                    Invalidate();
                }
            }
        }

        protected override void OnMouseWheel(MouseEventArgs e)
        {
            base.OnMouseWheel(e);
            if (page != Page.Language) return;
            List<LangEntry> items = Filtered();
            int maxScroll = Math.Max(0, items.Count * 42 - 314 + 10);
            int delta = (e.Delta > 0 ? -1 : 1) * 42 * 3;
            listScroll = Math.Max(0, Math.Min(maxScroll, listScroll + delta));
            Invalidate();
        }

        protected override bool IsInputKey(Keys keyData)
        {
            if (keyData == Keys.Up || keyData == Keys.Down || keyData == Keys.PageUp || keyData == Keys.PageDown || keyData == Keys.Enter || keyData == Keys.Escape || keyData == Keys.Back) return true;
            return base.IsInputKey(keyData);
        }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            base.OnKeyDown(e);
            if (page != Page.Language) return;
            List<LangEntry> items = Filtered();
            int idx = 0;
            for (int i = 0; i < items.Count; i++) if (items[i].Code == selectedCode) { idx = i; break; }
            if (e.KeyCode == Keys.Down && items.Count > 0) { idx = Math.Min(items.Count - 1, idx + 1); selectedCode = items[idx].Code; lang = selectedCode; EnsureSelectedVisible(); Invalidate(); e.Handled = true; }
            else if (e.KeyCode == Keys.Up && items.Count > 0) { idx = Math.Max(0, idx - 1); selectedCode = items[idx].Code; lang = selectedCode; EnsureSelectedVisible(); Invalidate(); e.Handled = true; }
            else if (e.KeyCode == Keys.PageDown) { List<LangEntry> it = Filtered(); int maxScroll = Math.Max(0, it.Count * 42 - 314 + 10); listScroll = Math.Min(maxScroll, listScroll + 42 * 6); Invalidate(); e.Handled = true; }
            else if (e.KeyCode == Keys.PageUp) { listScroll = Math.Max(0, listScroll - 42 * 6); Invalidate(); e.Handled = true; }
            else if (e.KeyCode == Keys.Enter) { page = Page.Options; searchFocused = false; Invalidate(); e.Handled = true; }
            else if (e.KeyCode == Keys.Escape) { if (query.Length > 0) { query = ""; listScroll = 0; Invalidate(); } else form.Close(); e.Handled = true; }
            else if (e.KeyCode == Keys.Back) { if (query.Length > 0) { query = query.Substring(0, query.Length - 1); listScroll = 0; EnsureSelectedVisible(); Invalidate(); } e.Handled = true; }
        }

        protected override void OnKeyPress(KeyPressEventArgs e)
        {
            base.OnKeyPress(e);
            if (page != Page.Language) return;
            if (char.IsControl(e.KeyChar)) return;
            query += e.KeyChar;
            listScroll = 0;
            List<LangEntry> items = Filtered();
            if (items.Count > 0)
            {
                bool selVisible = false;
                for (int i = 0; i < items.Count; i++) if (items[i].Code == selectedCode) { selVisible = true; break; }
                if (!selVisible) { selectedCode = items[0].Code; lang = selectedCode; }
            }
            searchFocused = true;
            EnsureSelectedVisible();
            Invalidate();
            e.Handled = true;
        }

        void OpenInstallFolder()
        {
            if (previewMode) return;
            try
            {
                if (Directory.Exists(installDir)) Process.Start("explorer.exe", "\"" + installDir + "\"");
            }
            catch { }
        }

        void StartInstall()
        {
            page = Page.Progress;
            progress = 2;
            installing = true;
            animAngle = 0;
            installResultCode = "";
            Invalidate();
            animTimer.Start();
            string dir = installDir;
            bool desk = desktopShortcut;
            string exe = Program.InstallerExe;
            bool preview = previewMode || exe.Length == 0;
            Thread th = new Thread(delegate()
            {
                int code = -1;
                string detail = "";
                if (preview)
                {
                    Thread.Sleep(1800);
                    code = 0;
                }
                else
                {
                    try
                    {
                        ProcessStartInfo psi = new ProcessStartInfo();
                        psi.FileName = exe;
                        string args = "/S /REYNA_DESKTOP=" + (desk ? "1" : "0") + " /D=" + dir.TrimEnd('\\');
                        psi.Arguments = args;
                        psi.UseShellExecute = false;
                        psi.CreateNoWindow = true;
                        psi.WorkingDirectory = Path.GetDirectoryName(exe);
                        Process p = Process.Start(psi);
                        if (p == null) { code = -1; detail = "Could not start installer"; }
                        else { p.WaitForExit(); code = p.ExitCode; if (code != 0) detail = "Exit code " + code; }
                    }
                    catch (Exception ex) { code = -1; detail = ex.Message; }
                }
                string res = code == 0 ? "ok" : "err";
                try { BeginInvoke((MethodInvoker)delegate { InstallFinished(res, detail); }); } catch { }
            });
            th.IsBackground = true;
            th.Start();
        }

        public void AutoStartUpdate()
        {
            if (Program.UpdateMode && !previewMode) StartUpdate();
        }

        void StartUpdate()
        {
            page = Page.Progress;
            updateMode = true;
            progress = 2;
            installing = true;
            animAngle = 0;
            installResultCode = "";
            Invalidate();
            animTimer.Start();
            string exe = Program.InstallerExe;
            string args = "/S /UPDATE /R";
            try
            {
                string rawPath = Path.Combine(Path.GetTempPath(), "ReynaUpdateArgs.txt");
                if (File.Exists(rawPath))
                {
                    string raw = File.ReadAllText(rawPath).Trim();
                    try { File.Delete(rawPath); } catch { }
                    if (raw.Length > 0)
                    {
                        string converted = System.Text.RegularExpressions.Regex.Replace(raw, @"(^|\s)/P(?=\s|$)", "$1/S");
                        if (!System.Text.RegularExpressions.Regex.IsMatch(converted, @"(^|\s)/S(?=\s|$)")) converted = "/S " + converted;
                        args = converted;
                    }
                }
            }
            catch { }
            Thread th = new Thread(delegate()
            {
                int code = -1;
                string detail = "";
                try
                {
                    ProcessStartInfo psi = new ProcessStartInfo();
                    psi.FileName = exe;
                    psi.Arguments = args;
                    psi.UseShellExecute = false;
                    psi.CreateNoWindow = true;
                    psi.WorkingDirectory = Path.GetDirectoryName(exe);
                    Process p = Process.Start(psi);
                    if (p == null) { code = -1; detail = "Could not start installer"; }
                    else { p.WaitForExit(); code = p.ExitCode; if (code != 0) detail = "Exit code " + code; }
                }
                catch (Exception ex) { code = -1; detail = ex.Message; }
                string res = code == 0 ? "ok" : "err";
                try { BeginInvoke((MethodInvoker)delegate { InstallFinished(res, detail); }); } catch { }
            });
            th.IsBackground = true;
            th.Start();
        }

        void InstallFinished(string res, string detail)
        {
            animTimer.Stop();
            if (res == "ok")
            {
                progress = 100;
                installResultCode = "ok";
                installing = false;
                Invalidate();
                doneTimer.Stop();
                doneTimer.Start();
            }
            else
            {
                installing = false;
                installResultCode = "err";
                errorDetail = detail;
                page = Page.Error;
                Invalidate();
            }
        }

        void DoFinish()
        {
            if (launchAfter)
            {
                try
                {
                    string target = Path.Combine(installDir, "reyna.exe");
                    if (File.Exists(target)) Process.Start(target);
                }
                catch { }
            }
            form.Close();
        }
    }

    public class SetupForm : Form
    {
        Canvas canvas;

        [DllImport("dwmapi.dll")]
        static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int val, int size);

        public SetupForm()
        {
            Data.Load();
            Text = "Reyna";
            ClientSize = new Size(600, 640);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            MinimizeBox = true;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Draw.Bg;
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            canvas = new Canvas(this);
            canvas.Dock = DockStyle.Fill;
            Controls.Add(canvas);
            Shown += delegate { canvas.Focus(); canvas.AutoStartUpdate(); };
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            try
            {
                int one = 1;
                DwmSetWindowAttribute(Handle, 20, ref one, 4);
                DwmSetWindowAttribute(Handle, 19, ref one, 4);
                int caption = Draw.ThemeT2.R | (Draw.ThemeT2.G << 8) | (Draw.ThemeT2.B << 16);
                DwmSetWindowAttribute(Handle, 35, ref caption, 4);
                int border = caption;
                DwmSetWindowAttribute(Handle, 34, ref border, 4);
            }
            catch { }
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (canvas != null && canvas.IsInstalling && e.CloseReason != CloseReason.WindowsShutDown)
            {
                e.Cancel = true;
                return;
            }
            base.OnFormClosing(e);
        }
    }
}
