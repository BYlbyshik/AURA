using System;
using System.IO;
using System.Text;
using System.Diagnostics;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Threading;

// A GUI-subsystem executable: no console or PowerShell environment is required.
internal static class AuraUpdateHelper {
    static readonly UTF8Encoding Utf8 = new UTF8Encoding(false);
    static string statusFile, download;
    static string Escape(string value) { return value.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", " ").Replace("\n", " "); }
    static void Status(string phase, string message = "") {
        string tmp = statusFile + ".tmp";
        File.WriteAllText(tmp, "{\"phase\":\"" + phase + "\",\"message\":\"" + Escape(message) + "\"}", Utf8);
        if (File.Exists(statusFile)) File.Delete(statusFile);
        File.Move(tmp, statusFile);
    }
    static string Hash(string file) { using (var stream = File.OpenRead(file)) using (var sha = SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-", "").ToLowerInvariant(); }
    static bool VersionMatches(string file, string expected) {
        Version wanted, actual;
        return Version.TryParse(expected, out wanted) && Version.TryParse(FileVersionInfo.GetVersionInfo(file).ProductVersion, out actual) && actual.Major == wanted.Major && actual.Minor == wanted.Minor && actual.Build == wanted.Build;
    }
    static void WaitForParent(int id) {
        try { using (var parent = Process.GetProcessById(id)) if (!parent.WaitForExit(120000)) throw new IOException("Application did not exit within two minutes"); }
        catch (ArgumentException) { }
    }
    static void ReplacePortable(string target, string expectedHash, string expectedVersion) {
        if (!Path.IsPathRooted(target) || !String.Equals(Path.GetExtension(target), ".exe", StringComparison.OrdinalIgnoreCase)) throw new IOException("Invalid portable target");
        string stage = target + ".update-" + Guid.NewGuid().ToString("N") + ".exe", backup = target + ".previous.exe";
        try {
            File.Copy(download, stage, false);
            if (Hash(stage) != expectedHash || !VersionMatches(stage, expectedVersion)) throw new IOException("Staged update verification failed");
            DateTime deadline = DateTime.UtcNow.AddSeconds(60);
            while (true) {
                try { File.Replace(stage, target, backup); break; }
                catch (IOException) { if (DateTime.UtcNow >= deadline) throw; Thread.Sleep(300); }
                catch (UnauthorizedAccessException) { if (DateTime.UtcNow >= deadline) throw; Thread.Sleep(300); }
            }
            if (Hash(target) != expectedHash || !VersionMatches(target, expectedVersion)) { File.Replace(backup, target, null); throw new IOException("Installed update verification failed; original restored"); }
            try { File.Delete(backup); } catch { }
        } finally { try { File.Delete(stage); } catch { } }
    }
    static int Main(string[] args) {
        try {
            var options = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            for (int i = 0; i < args.Length; i++) { if (args[i] == "-Relaunch") options[args[i]] = "true"; else { if (++i >= args.Length) throw new ArgumentException("Missing argument value"); options[args[i - 1]] = args[i]; } }
            statusFile = options["-StatusFile"]; download = options["-Download"];
            string hash = options["-ExpectedHash"], version = options["-ExpectedVersion"], app = options["-AppExe"];
            if (Hash(download) != hash) throw new IOException("Update checksum mismatch");
            Status("waiting");
            WaitForParent(Int32.Parse(options["-ParentId"]));
            Status("installing");
            string portable;
            if (options.TryGetValue("-PortableTarget", out portable)) { ReplacePortable(portable, hash, version); app = portable; }
            else {
                // NSIS /D must be the final argument; its path is deliberately unquoted.
                var start = new ProcessStartInfo(download, "/S /D=" + Path.GetDirectoryName(app)) { UseShellExecute = false, CreateNoWindow = true };
                using (var installer = Process.Start(start)) { if (installer == null) throw new IOException("Installer did not start"); installer.WaitForExit(); if (installer.ExitCode != 0) throw new IOException("Installer failed: " + installer.ExitCode); }
                if (!VersionMatches(app, version)) throw new IOException("Installer did not update the application at its current location");
            }
            if (options.ContainsKey("-Relaunch")) using (var started = Process.Start(new ProcessStartInfo(app) { UseShellExecute = false, CreateNoWindow = true })) { if (started == null) throw new IOException("Updated application did not start"); }
            Status("complete"); return 0;
        } catch (Exception error) {
            try { if (download != null) File.WriteAllText(Path.Combine(Path.GetDirectoryName(download), "install-error.txt"), error.Message, Utf8); if (statusFile != null) Status("error", error.Message); } catch { }
            return 1;
        }
    }
}
