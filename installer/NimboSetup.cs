// Instalador de Nimbo (Nimbo-Setup-<versión>.exe).
// Se compila con el csc de .NET Framework 4.x que trae Windows (C# 5), así el instalador funciona sin instalar nada antes.
// Lleva dentro «payload.zip» con Nimbo autocontenido (incluye .NET), lo copia a %LOCALAPPDATA%\Programs\Nimbo sin permisos
// de administrador, crea los accesos, registra la desinstalación en Configuración y conserva los tableros (%LOCALAPPDATA%\NimboPortable).
// Uso silencioso (pruebas): Nimbo-Setup.exe /silencioso [/destino=RUTA] [/sinaccesos] [/sinescritorio] [/noabrir]
// Códigos de salida: 0 bien · 1 error · 2 falta WebView2 · 3 Nimbo está abierto.
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Instalador de Nimbo")]
[assembly: AssemblyProduct("Nimbo")]
[assembly: AssemblyCompany("Nimbo")]
[assembly: AssemblyDescription("Instala Nimbo · Dale espacio a tus ideas")]

namespace NimboSetup {
 static class Setup {
  public static readonly string DefaultDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Nimbo");
  public static readonly string DataDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "NimboPortable", "Datos");
  static readonly string[] Keep = { "Datos", "Datos-pruebas", "Datos-desarrollo", "WebViewProfile", "WebViewProfile-pruebas", "WebViewProfile-desarrollo", "Exportaciones-pruebas" };
  const string WebViewKey = @"Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
  const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Nimbo";

  [STAThread]
  static int Main(string[] args) {
   bool silent = false, shortcuts = true, desktop = true, open = true; string dir = DefaultDir;
   foreach (string a in args) {
    string l = a.ToLowerInvariant();
    if (l == "/silencioso" || l == "/s" || l == "/quiet") silent = true;
    else if (l.StartsWith("/destino=")) dir = a.Substring(9).Trim('"');
    else if (l == "/sinaccesos") shortcuts = false;
    else if (l == "/sinescritorio") desktop = false;
    else if (l == "/noabrir") open = false;
   }
   if (silent) {
    try {
     if (!HasWebView()) return 2;
     if (IsRunning(dir)) return 3;
     Install(dir, shortcuts, desktop, null);
     if (open) Launch(dir);
     return 0;
    } catch (Exception ex) { Console.Error.WriteLine(ex.Message); return 1; }
   }
   Application.EnableVisualStyles();
   Application.SetCompatibleTextRenderingDefault(false);
   Application.Run(new SetupForm());
   return 0;
  }

  public static bool HasWebView() {
   foreach (RegistryHive hive in new[] { RegistryHive.LocalMachine, RegistryHive.CurrentUser })
    foreach (RegistryView view in new[] { RegistryView.Registry64, RegistryView.Registry32 }) {
     try {
      using (RegistryKey root = RegistryKey.OpenBaseKey(hive, view))
      using (RegistryKey k = root.OpenSubKey((hive == RegistryHive.LocalMachine ? @"SOFTWARE\" : @"Software\") + WebViewKey)) {
       string pv = k == null ? null : k.GetValue("pv") as string;
       if (!string.IsNullOrEmpty(pv) && pv != "0.0.0.0") return true;
      }
     } catch { }
    }
   return false;
  }

  public static bool IsRunning(string dir) {
   string exe = Path.GetFullPath(Path.Combine(dir, "Nimbo.exe"));
   foreach (Process p in Process.GetProcessesByName("Nimbo")) {
    try { if (string.Equals(Path.GetFullPath(p.MainModule.FileName), exe, StringComparison.OrdinalIgnoreCase)) return true; } catch { }
   }
   return false;
  }

  public static string PayloadVersion() { return BuildInfo.Version; }

  public static string InstalledVersion(string dir) {
   string exe = Path.Combine(dir, "Nimbo.exe");
   try { return File.Exists(exe) ? FileVersionInfo.GetVersionInfo(exe).ProductVersion : null; } catch { return null; }
  }

  // progress: (0..100, texto)
  public static void Install(string dir, bool shortcuts, bool desktop, Action<int, string> progress) {
   dir = Path.GetFullPath(dir);
   Action<int, string> report = progress ?? new Action<int, string>((p, t) => { });
   report(2, "Preparando la carpeta…");
   Directory.CreateDirectory(dir);
   // Quita la versión anterior, pero nunca los tableros ni los perfiles.
   foreach (string d in Directory.GetDirectories(dir)) {
    string name = Path.GetFileName(d);
    if (Array.Exists(Keep, k => string.Equals(k, name, StringComparison.OrdinalIgnoreCase))) continue;
    Directory.Delete(d, true);
   }
   foreach (string f in Directory.GetFiles(dir)) File.Delete(f);
   using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
   using (ZipArchive zip = new ZipArchive(s, ZipArchiveMode.Read)) {
    long total = 0, done = 0;
    foreach (ZipArchiveEntry e in zip.Entries) total += e.Length;
    foreach (ZipArchiveEntry e in zip.Entries) {
     string target = Path.GetFullPath(Path.Combine(dir, e.FullName));
     if (!target.StartsWith(dir + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("El paquete contiene una ruta no válida.");
     if (e.FullName.EndsWith("/") || e.FullName.EndsWith("\\")) { Directory.CreateDirectory(target); continue; }
     Directory.CreateDirectory(Path.GetDirectoryName(target));
     using (Stream from = e.Open()) using (FileStream to = File.Create(target)) {
      byte[] buffer = new byte[1 << 16]; int n;
      while ((n = from.Read(buffer, 0, buffer.Length)) > 0) { to.Write(buffer, 0, n); done += n; report(5 + (int)(85 * done / Math.Max(1, total)), "Copiando Nimbo…"); }
     }
    }
   }
   File.WriteAllText(Path.Combine(dir, "portable.marker"), "Datos en %LOCALAPPDATA%\\NimboPortable");
   report(92, "Creando accesos…");
   string exe = Path.Combine(dir, "Nimbo.exe"), icon = Path.Combine(dir, "nimbo.ico");
   List<string> links = new List<string>();
   if (shortcuts) {
    links.Add(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Nimbo.lnk"));
    if (desktop) links.Add(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Nimbo.lnk"));
    foreach (string l in links) Shortcut(l, exe, dir, icon);
   }
   report(96, "Registrando Nimbo en Windows…");
   string uninstaller = Path.Combine(dir, "Desinstalar-Nimbo.ps1");
   File.WriteAllText(uninstaller, UninstallScript(dir), new System.Text.UTF8Encoding(true));
   if (shortcuts) {
    using (RegistryKey k = Registry.CurrentUser.CreateSubKey(UninstallKey)) {
     k.SetValue("DisplayName", "Nimbo");
     k.SetValue("DisplayVersion", BuildInfo.Version);
     k.SetValue("Publisher", "Nimbo");
     k.SetValue("DisplayIcon", icon);
     k.SetValue("InstallLocation", dir);
     k.SetValue("UninstallString", "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \"" + uninstaller + "\"");
     k.SetValue("NoModify", 1, RegistryValueKind.DWord);
     k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
     k.SetValue("URLInfoAbout", "https://github.com/josecv222/Nimbo");
     try { k.SetValue("EstimatedSize", (int)(DirSize(new DirectoryInfo(dir)) / 1024), RegistryValueKind.DWord); } catch { }
    }
   }
   report(100, "Listo");
  }

  static long DirSize(DirectoryInfo d) {
   long n = 0;
   foreach (FileInfo f in d.GetFiles("*", SearchOption.AllDirectories)) n += f.Length;
   return n;
  }

  static void Shortcut(string path, string target, string workDir, string icon) {
   Type t = Type.GetTypeFromProgID("WScript.Shell");
   object shell = Activator.CreateInstance(t);
   object link = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { path });
   Type lt = link.GetType();
   lt.InvokeMember("TargetPath", BindingFlags.SetProperty, null, link, new object[] { target });
   lt.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, link, new object[] { workDir });
   lt.InvokeMember("IconLocation", BindingFlags.SetProperty, null, link, new object[] { icon + ",0" });
   lt.InvokeMember("Description", BindingFlags.SetProperty, null, link, new object[] { "Nimbo - Dale espacio a tus ideas" });
   lt.InvokeMember("Save", BindingFlags.InvokeMethod, null, link, null);
  }

  static string UninstallScript(string dir) {
   return
"# Desinstala Nimbo (lo usa Configuración > Aplicaciones). Los tableros de %LOCALAPPDATA%\\NimboPortable se conservan.\r\n" +
"Add-Type -AssemblyName System.Windows.Forms\r\n" +
"$dir='" + dir.Replace("'", "''") + "'\r\n" +
"if([System.Windows.Forms.MessageBox]::Show('¿Desinstalar Nimbo? Tus tableros se conservan en '+$env:LOCALAPPDATA+'\\NimboPortable.','Desinstalar Nimbo','YesNo','Question') -ne 'Yes'){exit 0}\r\n" +
"if(Get-Process Nimbo -ErrorAction SilentlyContinue|Where-Object{$_.Path -and $_.Path -ieq (Join-Path $dir 'Nimbo.exe')}){[System.Windows.Forms.MessageBox]::Show('Nimbo está abierto. Ciérralo y vuelve a intentarlo.','Desinstalar Nimbo')|Out-Null;exit 1}\r\n" +
"foreach($l in (Join-Path ([Environment]::GetFolderPath('Programs')) 'Nimbo.lnk'),(Join-Path ([Environment]::GetFolderPath('Desktop')) 'Nimbo.lnk')){if(Test-Path -LiteralPath $l){$s=(New-Object -ComObject WScript.Shell).CreateShortcut($l);if($s.TargetPath -ieq (Join-Path $dir 'Nimbo.exe')){Remove-Item -LiteralPath $l -Force}}}\r\n" +
"Remove-Item -LiteralPath 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Nimbo' -Recurse -Force -ErrorAction SilentlyContinue\r\n" +
"$keep='Datos','Datos-pruebas','Datos-desarrollo','WebViewProfile','WebViewProfile-pruebas','WebViewProfile-desarrollo','Exportaciones-pruebas'\r\n" +
"Get-ChildItem -LiteralPath $dir -Force|Where-Object{$keep -notcontains $_.Name}|Remove-Item -Recurse -Force -ErrorAction SilentlyContinue\r\n" +
"if(!(Get-ChildItem -LiteralPath $dir -Force)){Remove-Item -LiteralPath $dir -Force}\r\n" +
"[System.Windows.Forms.MessageBox]::Show('Nimbo se desinstaló. Tus tableros siguen en '+$env:LOCALAPPDATA+'\\NimboPortable.','Desinstalar Nimbo')|Out-Null\r\n";
  }

  public static void Launch(string dir) {
   Process.Start(new ProcessStartInfo(Path.Combine(dir, "Nimbo.exe")) { WorkingDirectory = dir, UseShellExecute = true });
  }
 }

 class SetupForm : Form {
  static readonly Color Accent = Color.FromArgb(109, 91, 208), Ink = Color.FromArgb(54, 51, 66), Muted = Color.FromArgb(112, 108, 128), Soft = Color.FromArgb(244, 241, 255);
  readonly TextBox dirBox = new TextBox();
  readonly Button change = new Button(), install = new Button(), cancel = new Button();
  readonly CheckBox desktop = new CheckBox(), open = new CheckBox();
  readonly ProgressBar bar = new ProgressBar();
  readonly Label status = new Label(), intro = new Label();
  bool finished;

  public SetupForm() {
   Text = "Instalar Nimbo " + BuildInfo.Version;
   Font = new Font("Segoe UI", 9.75f);
   AutoScaleMode = AutoScaleMode.Dpi;
   AutoScaleDimensions = new SizeF(96f, 96f);
   ClientSize = new Size(540, 400);
   FormBorderStyle = FormBorderStyle.FixedDialog; MaximizeBox = false; MinimizeBox = true;
   StartPosition = FormStartPosition.CenterScreen; BackColor = Color.White;
   try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

   Panel header = new Panel { Dock = DockStyle.Top, Height = 104, BackColor = Soft };
   header.Paint += (s, e) => {
    e.Graphics.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
    if (Icon != null) e.Graphics.DrawIcon(new Icon(Icon, 56, 56), 28, 24);
    using (Font big = new Font("Segoe UI Semibold", 20f)) using (Brush b = new SolidBrush(Ink)) e.Graphics.DrawString("Nimbo", big, b, 96, 22);
    using (Brush m = new SolidBrush(Muted)) e.Graphics.DrawString("Dale espacio a tus ideas · versión " + BuildInfo.Version, Font, m, 99, 62);
    using (Pen p = new Pen(Color.FromArgb(226, 220, 250))) e.Graphics.DrawLine(p, 0, header.Height - 1, header.Width, header.Height - 1);
   };
   Controls.Add(header);

   string previous = Setup.InstalledVersion(Setup.DefaultDir);
   intro.Text = previous == null
    ? "Se instalará Nimbo solo para tu usuario, sin permisos de administrador. Todo lo que necesita (incluido .NET) va dentro del instalador."
    : "Se actualizará Nimbo " + previous + " a la versión " + BuildInfo.Version + ". Tus tableros, preferencias y copias de seguridad se conservan.";
   intro.SetBounds(28, 122, 484, 44); intro.ForeColor = Ink;
   Controls.Add(intro);

   Label where = new Label { Text = "Carpeta de instalación", ForeColor = Muted, AutoSize = true, Location = new Point(28, 176) };
   Controls.Add(where);
   dirBox.Text = Setup.DefaultDir; dirBox.ReadOnly = true; dirBox.SetBounds(28, 198, 380, 26); dirBox.BackColor = Color.White;
   Controls.Add(dirBox);
   change.Text = "Cambiar…"; change.SetBounds(416, 196, 96, 30); change.FlatStyle = FlatStyle.System;
   change.Click += (s, e) => { using (FolderBrowserDialog d = new FolderBrowserDialog { Description = "Elige dónde instalar Nimbo", SelectedPath = Path.GetDirectoryName(dirBox.Text) }) if (d.ShowDialog(this) == DialogResult.OK) dirBox.Text = Path.Combine(d.SelectedPath, "Nimbo"); };
   Controls.Add(change);

   desktop.Text = "Crear un acceso directo en el escritorio"; desktop.Checked = true; desktop.AutoSize = true; desktop.Location = new Point(28, 240); desktop.ForeColor = Ink;
   open.Text = "Abrir Nimbo al terminar"; open.Checked = true; open.AutoSize = true; open.Location = new Point(28, 266); open.ForeColor = Ink;
   Controls.Add(desktop); Controls.Add(open);

   bar.SetBounds(28, 302, 484, 8); bar.Visible = false; Controls.Add(bar);
   status.SetBounds(28, 316, 484, 20); status.ForeColor = Muted; status.Text = "Tus tableros se guardan en " + Setup.DataDir; Controls.Add(status);

   install.Text = previous == null ? "Instalar" : "Actualizar"; install.SetBounds(392, 348, 120, 36);
   install.FlatStyle = FlatStyle.Flat; install.FlatAppearance.BorderSize = 0; install.BackColor = Accent; install.ForeColor = Color.White;
   install.Font = new Font("Segoe UI Semibold", 10f); install.Cursor = Cursors.Hand;
   install.Click += OnInstall;
   cancel.Text = "Cancelar"; cancel.SetBounds(280, 348, 104, 36); cancel.FlatStyle = FlatStyle.System;
   cancel.Click += (s, e) => Close();
   Controls.Add(install); Controls.Add(cancel);
   AcceptButton = install; CancelButton = cancel;
   Shown += (s, e) => { ActiveControl = install; dirBox.SelectionLength = 0; };
  }

  void OnInstall(object sender, EventArgs e) {
   if (finished) { Close(); return; }
   string dir = dirBox.Text;
   if (!Setup.HasWebView()) {
    if (MessageBox.Show(this, "Falta Microsoft Edge WebView2 Runtime, el componente de Windows con el que Nimbo dibuja su ventana (Windows 11 ya lo trae).\n\n¿Abrir la página oficial de Microsoft para instalarlo? Después vuelve a ejecutar este instalador.", "Falta WebView2", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) == DialogResult.Yes)
     Process.Start(new ProcessStartInfo("https://developer.microsoft.com/microsoft-edge/webview2/") { UseShellExecute = true });
    return;
   }
   while (Setup.IsRunning(dir)) {
    if (MessageBox.Show(this, "Nimbo está abierto. Guarda tu trabajo, ciérralo y pulsa Reintentar.", "Nimbo está abierto", MessageBoxButtons.RetryCancel, MessageBoxIcon.Information) != DialogResult.Retry) return;
   }
   install.Enabled = cancel.Enabled = change.Enabled = desktop.Enabled = open.Enabled = false;
   bar.Visible = true;
   BackgroundWorker w = new BackgroundWorker { WorkerReportsProgress = true };
   bool withDesktop = desktop.Checked;
   w.DoWork += (s, a) => Setup.Install(dir, true, withDesktop, (p, t) => w.ReportProgress(p, t));
   w.ProgressChanged += (s, a) => { bar.Value = Math.Min(100, Math.Max(0, a.ProgressPercentage)); status.Text = (string)a.UserState; };
   w.RunWorkerCompleted += (s, a) => {
    if (a.Error != null) {
     status.Text = "No se pudo instalar: " + a.Error.Message; status.ForeColor = Color.FromArgb(180, 40, 40);
     install.Enabled = cancel.Enabled = change.Enabled = desktop.Enabled = open.Enabled = true; bar.Visible = false;
     return;
    }
    finished = true;
    status.Text = "Listo: Nimbo " + BuildInfo.Version + " está instalado."; status.ForeColor = Color.FromArgb(40, 130, 80);
    install.Text = "Cerrar"; install.Enabled = true;
    if (open.Checked) { try { Setup.Launch(dir); } catch { } Close(); }
   };
   w.RunWorkerAsync();
  }
 }
}
