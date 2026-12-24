# As mãos e os olhos da prova do pop-up "Anotar lendo" (R15h), no Windows: quem a conduz é scripts/prova-do-pop-up.mjs.
# Põe uma janela inteira cor-de-rosa embaixo, que faz as vezes do leitor de PDF e conta os cliques que chegam nela; mexe no mouse de
# verdade; e grava a tela quadro a quadro. O que não é cor-de-rosa na gravação é o pop-up.
# Lê uma ordem por linha e responde com uma linha.
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -ReferencedAssemblies System.Windows.Forms, System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

public static class Prova {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern int GetWindowRgnBox(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int ChangeDisplaySettings(ref DEVMODE d, int f);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool EnumDisplaySettings(string n, int m, ref DEVMODE d);
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct DEVMODE {
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string nome; public short spec, driver, size, extra; public int fields;
    public int px, py, orient, fixo; public short cor, duplex, yres, tt, collate; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string form;
    public short logpix; public int bpp, largura, altura, flags, freq, a, b, c, d, e, f, g, h;
  }

  static Form leitor; static int cliques;
  public static void Abrir() {
    SetProcessDPIAware();
    var m = new DEVMODE(); m.size = (short)Marshal.SizeOf(typeof(DEVMODE));
    if (EnumDisplaySettings(null, -1, ref m)) { m.largura = 1920; m.altura = 1080; m.fields = 0x80000 | 0x100000; ChangeDisplaySettings(ref m, 0); }
    var pronto = new ManualResetEvent(false);
    var fio = new Thread(() => {
      leitor = new Form { Text = "leitor de mentira", FormBorderStyle = FormBorderStyle.None, BackColor = Color.Magenta, StartPosition = FormStartPosition.Manual, Bounds = Screen.PrimaryScreen.Bounds };
      leitor.MouseDown += (o, e) => Interlocked.Increment(ref cliques);
      leitor.Shown += (o, e) => { leitor.Activate(); pronto.Set(); };
      Application.Run(leitor);
    });
    fio.SetApartmentState(ApartmentState.STA); fio.IsBackground = true; fio.Start(); pronto.WaitOne();
  }
  // Em dois passos: uma mão de verdade nunca chega num salto só, e o pop-up não abre para um mouse que não andou.
  static void Levar(int x, int y) { SetCursorPos(x - 6, y); Thread.Sleep(40); SetCursorPos(x, y); }
  static void Botao(bool aperta) { mouse_event(aperta ? 2u : 4u, 0, 0, 0, UIntPtr.Zero); }
  static void Clicar() { Botao(true); Thread.Sleep(15); Botao(false); }

  /// Grava a área por `ms`, e faz a ação depois de 60 ms. Devolve, de cada quadro, a caixa do que não é cor-de-rosa e o que há de escuro nela.
  static string Gravar(string pasta, int ms, Rectangle a, string acao) {
    var quadros = new List<Bitmap>(); var tempos = new List<double>();
    var t = Stopwatch.StartNew(); double feita = -1; bool fez = false;
    while (t.Elapsed.TotalMilliseconds < ms) {
      if (!fez && t.Elapsed.TotalMilliseconds >= 60) { fez = true; Agir(acao); feita = t.Elapsed.TotalMilliseconds; }
      double agora = t.Elapsed.TotalMilliseconds;
      var b = new Bitmap(a.Width, a.Height, PixelFormat.Format32bppRgb);
      using (var g = Graphics.FromImage(b)) g.CopyFromScreen(a.Location, Point.Empty, a.Size);
      quadros.Add(b); tempos.Add(agora); Thread.Sleep(4);
    }
    var s = new StringBuilder("{\"acao\":" + N(feita) + ",\"quadros\":[");
    string antes = null; int guardados = 0;
    for (int i = 0; i < quadros.Count; i++) {
      string c = Medir(quadros[i]);
      s.Append(i > 0 ? "," : "").Append("[" + N(tempos[i]) + "," + c + "]");
      if (c != antes && guardados < 40) { System.IO.Directory.CreateDirectory(pasta); quadros[i].Save(System.IO.Path.Combine(pasta, ((int)tempos[i]).ToString("0000") + ".png")); guardados++; }
      antes = c; quadros[i].Dispose();
    }
    return s.Append("]}").ToString();
  }
  static string N(double d) { return d.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture); }
  static string Medir(Bitmap b) {
    var d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppRgb);
    var p = new byte[d.Stride * b.Height]; Marshal.Copy(d.Scan0, p, 0, p.Length); b.UnlockBits(d);
    int x0 = b.Width, y0 = b.Height, x1 = -1, y1 = -1, escuros = 0;
    for (int y = 0; y < b.Height; y++) for (int x = 0; x < b.Width; x++) {
      int i = y * d.Stride + 4 * x; int az = p[i], ve = p[i + 1], ve2 = p[i + 2];
      if (ve <= 60 && az >= 195 && ve2 >= 195) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (az < 140 && ve < 140 && ve2 < 140) escuros++;
    }
    return x0 + "," + y0 + "," + (x1 + 1) + "," + (y1 + 1) + "," + escuros;
  }
  static void Agir(string acao) {
    var p = acao.Split(' ');
    if (p[0] == "clicar") Clicar();
    else if (p[0] == "soltar") Botao(false);
    else if (p[0] == "mouse") Levar(int.Parse(p[1]), int.Parse(p[2]));
    else if (p[0] == "tecla") leitor.Invoke(new Action(() => SendKeys.SendWait(p[1])));
  }

  delegate bool Cada(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Cada c, IntPtr l);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point p);
  [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint f);
  static IntPtr Principal() {
    IntPtr achada = IntPtr.Zero; var ps = Process.GetProcessesByName("apud"); if (ps.Length == 0) return achada; uint meu = (uint)ps[0].Id;
    EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); var s = new StringBuilder(200); GetWindowText(h, s, 200); if (p == meu && IsWindowVisible(h) && s.Length > 0 && s.ToString() != "Anotar lendo") { achada = h; return false; } return true; }, IntPtr.Zero);
    return achada;
  }
  static string Titulo(IntPtr h) { var s = new StringBuilder(300); GetWindowText(h, s, 300); return "\"" + s.ToString().Replace("\\", "/").Replace("\"", "'") + "\""; }
  public static string Fazer(string linha) {
    var p = linha.Split(' ');
    switch (p[0]) {
      case "minimizar": ShowWindow(Principal(), 6); Thread.Sleep(600); return IsIconic(Principal()) ? "true" : "false";
      case "fechar-principal": PostMessage(Principal(), 0x10, IntPtr.Zero, IntPtr.Zero); return "1";
      case "soltarja": Botao(false); return "1";
      case "vivo": return Process.GetProcessesByName("apud").Length.ToString();
      case "esconder-leitor": leitor.Invoke(new Action(() => leitor.Hide())); return "1";
      case "tecla-la": SendKeys.SendWait(p[1]); Thread.Sleep(500); return "1";
      case "de-quem": return Titulo(GetAncestor(WindowFromPoint(new Point(int.Parse(p[1]), int.Parse(p[2]))), 2));
      case "foto": { var t = Screen.PrimaryScreen.Bounds; using (var b = new Bitmap(t.Width, t.Height, PixelFormat.Format24bppRgb)) { using (var g = Graphics.FromImage(b)) g.CopyFromScreen(Point.Empty, Point.Empty, t.Size); b.Save(p[1]); } return "1"; }
      case "tela": return "[" + Screen.PrimaryScreen.Bounds.Width + "," + Screen.PrimaryScreen.Bounds.Height + "]";
      case "mouse": Levar(int.Parse(p[1]), int.Parse(p[2])); return "1";
      case "pular": SetCursorPos(int.Parse(p[1]), int.Parse(p[2])); return "1";
      case "clicar": SetCursorPos(int.Parse(p[1]), int.Parse(p[2])); Thread.Sleep(int.Parse(p[3])); Clicar(); Thread.Sleep(120); return cliques.ToString();
      case "apertar": Botao(true); return "1";
      case "cliques": return cliques.ToString();
      case "leitor": leitor.Invoke(new Action(() => leitor.Activate())); Thread.Sleep(100); return "1";
      case "frente": { var s = new StringBuilder(200); GetWindowText(GetForegroundWindow(), s, 200); return "\"" + s + "\""; }
      case "copiar": leitor.Invoke(new Action(() => Clipboard.SetText(linha.Substring(7)))); return "1";
      case "janela": { RECT r, g; var h = FindWindow(null, "Anotar lendo"); if (h == IntPtr.Zero || !GetWindowRect(h, out r)) return "null"; GetWindowRgnBox(h, out g);
        return "[" + r.Left + "," + r.Top + "," + r.Right + "," + r.Bottom + "," + g.Left + "," + g.Top + "," + g.Right + "," + g.Bottom + "]"; }
      case "gravar": return Gravar(p[1], int.Parse(p[2]), new Rectangle(int.Parse(p[3]), int.Parse(p[4]), int.Parse(p[5]), int.Parse(p[6])), string.Join(" ", p, 7, p.Length - 7));
    }
    return "null";
  }
}
'@
[Prova]::Abrir()
[Console]::Out.WriteLine("pronto")
while ($null -ne ($linha = [Console]::In.ReadLine())) {
  try { [Console]::Out.WriteLine([Prova]::Fazer($linha)) } catch { [Console]::Out.WriteLine('{"erro":' + (ConvertTo-Json ("" + $_)) + '}') }
}
