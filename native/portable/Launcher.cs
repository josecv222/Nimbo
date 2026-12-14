using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

[assembly: AssemblyTitle("Nimbo · Dale espacio a tus ideas")]
[assembly: AssemblyDescription("Nimbo portátil: abre este archivo directamente")]
[assembly: AssemblyCompany("Nimbo")]
[assembly: AssemblyVersion(PayloadInfo.Version + ".0")]
[assembly: AssemblyFileVersion(PayloadInfo.Version + ".0")]

internal static class PortableProgram
{
    [STAThread]
    private static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool qa = Array.IndexOf(args, "--qa") >= 0;
        try
        {
            if (!Environment.Is64BitOperatingSystem || Environment.OSVersion.Version.Major < 6)
                throw new InvalidOperationException("Esta edición de Nimbo requiere Windows 10 u 11 de 64 bits.");
            string testRoot = qa ? Environment.GetEnvironmentVariable("NIMBO_PORTABLE_TEST_ROOT") : null;
            string root = !String.IsNullOrWhiteSpace(testRoot) ? Path.GetFullPath(testRoot) :
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "NimboPortable");
            Directory.CreateDirectory(root);
            using (var form = new WelcomeForm(root, qa)) Application.Run(form);
            return WelcomeForm.Result;
        }
        catch (Exception ex)
        {
            if (!qa) MessageBox.Show("No se pudo abrir Nimbo.\n\n" + ex.Message, "Nimbo", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}

internal sealed class WelcomeForm : Form
{
    internal static int Result;
    private readonly string root;
    private readonly bool qa;
    private readonly Label status;
    private readonly ProgressBar progress;
    private bool started;

    internal WelcomeForm(string directory, bool test)
    {
        root = directory; qa = test;
        Text = "Nimbo · Dale espacio a tus ideas";
        ClientSize = new Size(470, 210); StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.FixedDialog; MaximizeBox = false; MinimizeBox = false;
        AutoScaleMode = AutoScaleMode.Dpi;
        BackColor = Color.FromArgb(245, 243, 249); ForeColor = Color.FromArgb(52, 50, 62);
        Font = new Font("Segoe UI", 11);
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        var title = new Label { Text = "Dale espacio a tus ideas.", Location = new Point(28, 26), Size = new Size(420, 45), Font = new Font("Segoe UI", 19, FontStyle.Bold) };
        status = new Label { Text = "Preparando tu espacio…", Location = new Point(30, 86), Size = new Size(405, 45), ForeColor = Color.FromArgb(112, 106, 128) };
        progress = new ProgressBar { Location = new Point(30, 144), Size = new Size(410, 12), Style = ProgressBarStyle.Continuous };
        Controls.AddRange(new Control[] { title, status, progress });
        if (qa) { Opacity = 0; ShowInTaskbar = false; }
        Shown += async delegate { await OpenNimbo(); };
        FormClosing += delegate(object sender, FormClosingEventArgs e) { if (!started) e.Cancel = true; };
    }
    private void Report(string message, int percent)
    {
        if (IsDisposed) return;
        BeginInvoke((Action)delegate { status.Text = message; progress.Value = Math.Max(0, Math.Min(100, percent)); });
    }
    private static bool Ready(string directory)
    {
        try
        {
            if (File.ReadAllText(Path.Combine(directory, ".listo")) != PayloadInfo.Hash) return false;
            foreach (string line in File.ReadAllLines(Path.Combine(directory, "contenido.txt"), Encoding.UTF8))
            {
                int split = line.IndexOf(' ');
                long size = Int64.Parse(line.Substring(0, split));
                string relative = line.Substring(split + 1);
                var file = new FileInfo(Path.Combine(directory, relative.Replace('/', Path.DirectorySeparatorChar)));
                if (!file.Exists || file.Length != size) return false;
            }
            return true;
        }
        catch { return false; }
    }
    private static void GrantRuntimeAccess(string motor)
    {
        // AppContainer read access is needed by fixed WebView2 on Windows 10.
        var start = new ProcessStartInfo(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "icacls.exe"),
            "\"" + motor + "\" /grant *S-1-15-2-2:(OI)(CI)(RX) *S-1-15-2-1:(OI)(CI)(RX) /T /Q");
        start.UseShellExecute = false; start.CreateNoWindow = true;
        start.RedirectStandardOutput = true; start.RedirectStandardError = true;
        using (var process = Process.Start(start))
        {
            Task<string> output = process.StandardOutput.ReadToEndAsync();
            Task<string> error = process.StandardError.ReadToEndAsync();
            process.WaitForExit(); Task.WaitAll(output, error);
            if (process.ExitCode != 0) throw new IOException("Windows no pudo preparar el acceso al motor del pizarrón. " + error.Result);
        }
    }
    private string Prepare()
    {
        string directory = Path.Combine(root, "Aplicacion-" + PayloadInfo.Version + "-" + PayloadInfo.Hash.Substring(0, 12));
        string lockName;
        using (var sha = SHA256.Create()) lockName = BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(root))).Replace("-", "").Substring(0, 24);
        using (var mutex = new Mutex(false, "Local\\NimboPortable-" + lockName))
        {
            bool held = false;
            try
            {
                try { held = mutex.WaitOne(TimeSpan.FromMinutes(2)); } catch (AbandonedMutexException) { held = true; }
                if (!held) throw new IOException("Otra apertura de Nimbo sigue preparando los archivos. Espera unos segundos y vuelve a abrirlo.");
                if (Ready(directory)) { Report("Abriendo tu pizarrón…", 100); return directory; }
                string temporary = Path.Combine(root, ".preparando-" + Guid.NewGuid().ToString("N"));
                Directory.CreateDirectory(temporary);
                try
                {
                    using (Stream payload = Assembly.GetExecutingAssembly().GetManifestResourceStream("NimboPayload"))
                    {
                        if (payload == null) throw new IOException("El archivo de Nimbo está incompleto. Vuelve a copiar el EXE original.");
                        Report("Comprobando el archivo…", 3);
                        string hash;
                        using (var sha = SHA256.Create()) hash = BitConverter.ToString(sha.ComputeHash(payload)).Replace("-", "");
                        if (hash != PayloadInfo.Hash) throw new IOException("El archivo de Nimbo cambió o se copió incompleto. Vuelve a enviar el EXE original.");
                        payload.Position = 0;
                        using (var zip = new ZipArchive(payload, ZipArchiveMode.Read, true))
                        {
                            int count = 0;
                            string prefix = Path.GetFullPath(temporary) + Path.DirectorySeparatorChar;
                            foreach (var entry in zip.Entries)
                            {
                                string target = Path.GetFullPath(Path.Combine(temporary, entry.FullName.Replace('/', Path.DirectorySeparatorChar)));
                                if (!target.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) throw new IOException("El paquete contiene una ruta inválida.");
                                Directory.CreateDirectory(Path.GetDirectoryName(target));
                                using (var source = entry.Open()) using (var dest = File.Create(target)) source.CopyTo(dest);
                                count++;
                                if (count % 10 == 0) Report("Preparando Nimbo. Solo tarda la primera vez…", 6 + count * 84 / zip.Entries.Count);
                            }
                        }
                    }
                    Report("Preparando el motor del pizarrón…", 93);
                    GrantRuntimeAccess(Path.Combine(temporary, "Motor"));
                    File.WriteAllText(Path.Combine(temporary, ".listo"), PayloadInfo.Hash, Encoding.UTF8);
                    if (!Ready(temporary)) throw new IOException("No se pudieron preparar todos los archivos de Nimbo.");
                    if (Directory.Exists(directory))
                    {
                        // Keep an incomplete previous extraction recoverable, including QA data.
                        Directory.Move(directory, directory + ".anterior-" + Guid.NewGuid().ToString("N"));
                    }
                    Directory.Move(temporary, directory);
                    Report("Abriendo tu pizarrón…", 100);
                    return directory;
                }
                catch
                {
                    // The unique incomplete extraction is retained for diagnosis; no user data is deleted.
                    throw;
                }
            }
            finally { if (held) mutex.ReleaseMutex(); }
        }
    }
    private async Task OpenNimbo()
    {
        try
        {
            string directory = await Task.Run((Func<string>)Prepare);
            var start = new ProcessStartInfo(Path.Combine(directory, "Nimbo.exe"), qa ? "--qa" : "");
            start.WorkingDirectory = directory; start.UseShellExecute = false;
            start.EnvironmentVariables.Remove("WEBVIEW2_BROWSER_EXECUTABLE_FOLDER");
            start.EnvironmentVariables.Remove("WEBVIEW2_USER_DATA_FOLDER");
            using (var process = Process.Start(start))
            {
                if (qa) { await Task.Run((Action)delegate { process.WaitForExit(); }); Result = process.ExitCode; }
            }
        }
        catch (Exception ex)
        {
            Result = 1;
            string log = Path.Combine(root, "inicio-portable-error.txt");
            try { File.WriteAllText(log, ex.ToString(), Encoding.UTF8); } catch { }
            if (!qa) MessageBox.Show(this, "No se pudo abrir Nimbo.\n\n" + ex.Message + "\n\nDetalles: " + log, "Nimbo", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally { started = true; Close(); }
    }
}
