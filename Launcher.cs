using System;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;
using System.Reflection;

[assembly: AssemblyTitle("Code City")]
[assembly: AssemblyProduct("Code City")]
[assembly: AssemblyVersion("1.1.0.0")]

internal static class Launcher {
    static string FindHost() {
        var paths = (Environment.GetEnvironmentVariable("PATH") ?? "").Split(';');
        foreach (string file in new [] {"pyw.exe","py.exe","pythonw.exe","python.exe"}) {
            foreach (string raw in paths) {
                string dir = raw.Trim().Trim('"');
                if (!Path.IsPathRooted(dir) || dir.IndexOf("WindowsApps", StringComparison.OrdinalIgnoreCase) >= 0)
                    continue;
                string host = Path.Combine(dir, file);
                if (File.Exists(host)) return host;
            }
        }
        throw new FileNotFoundException("Code City needs Python 3.10 or later on PATH. You can open Preview Demo.html without Python.");
    }

    // The portable runtime has no Tk. Return only paths chosen in this dialog.
    static void Picker(string kind) {
        Application.EnableVisualStyles();
        string[] paths = new string[0];
        using(var owner = new Form()) {
            owner.ShowInTaskbar=false;
            owner.TopMost=true;
            owner.Opacity=0;
            owner.StartPosition=FormStartPosition.CenterScreen;
            owner.Show();
            if(kind=="project") {
                using(var dlg = new FolderBrowserDialog()) {
                    dlg.Description="Choose a Python project folder";
                    dlg.ShowNewFolderButton=false;
                    if(dlg.ShowDialog(owner)==DialogResult.OK) paths=new[]{dlg.SelectedPath};
                }
            } else {
                using(var dlg = new OpenFileDialog()) {
                    dlg.Multiselect=kind=="files";
                    dlg.Filter=kind=="files"?"Python files|*.py":kind=="report"?"Inspection reports|*.xml;*.sarif;*.json|All files|*.*":"PyCharm launcher|pycharm64.exe";
                    dlg.Title=kind=="files"?"Open Python files":kind=="report"?"Choose a report":"Choose PyCharm";
                    if(dlg.ShowDialog(owner)==DialogResult.OK) paths=dlg.FileNames;
                }
            }
        }
        using(var output = new StreamWriter(Console.OpenStandardOutput(), new System.Text.UTF8Encoding(false))) {
            foreach(string path in paths) output.WriteLine(path);
        }
    }

    [STAThread]
    static int Main(string[] args) {
        try {
            string dir = AppDomain.CurrentDomain.BaseDirectory;
            string script = Path.Combine(dir,"code_city.py");
            if (!File.Exists(script)) throw new FileNotFoundException("Extract the entire ZIP before launching Code City.");
            if(args.Length==2 && args[0]=="--picker") { Picker(args[1]);return 0; }
            string host = Path.Combine(dir,"runtime","pythonw.exe");
            if(!File.Exists(host)) host = FindHost();
            string name = Path.GetFileName(host).ToLowerInvariant();
            string flags = (name=="pyw.exe" || name=="py.exe") ? "-3 " : "";
            string arguments = flags + "-E -s -B \"" + script + "\" --desktop";
            if (args.Length > 1) arguments += " --files";
            foreach(string arg in args) {
                string path = Path.GetFullPath(arg);
                if (!Directory.Exists(path) && !File.Exists(path))
                    throw new FileNotFoundException("Choose an existing folder or Python file.");
                if (path.EndsWith("\\")) path += ".";
                arguments += " \"" + path + "\"";
            }
            var info = new ProcessStartInfo(host,arguments) {
                WorkingDirectory=dir, UseShellExecute=false, CreateNoWindow=true
            };
            info.EnvironmentVariables.Remove("PYLAUNCHER_ALLOW_INSTALL");
            info.EnvironmentVariables["PYTHON_MANAGER_AUTOMATIC_INSTALL"]="false";
            using (var child = Process.Start(info)) {
                if (child.WaitForExit(2500) && child.ExitCode!=0)
                    throw new InvalidOperationException("Python did not start Code City. Check your Python version or try Launch Code City.cmd.");
            }
            return 0;
        } catch (Exception ex) {
            MessageBox.Show(ex.Message, "Code City", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return 1;
        }
    }
}
