// Windows app: one file that holds the whole web app, serves it to this computer only,
// and opens it in its own window. Build with: python tools/build_windows.py
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

static class FishAcademy
{
    // Farm records belong to this address in the browser. Changing the port would hide them.
    const int Port = 8080;
    static readonly string Url = "http://localhost:" + Port + "/";
    const string Title = "মৎস্য চাষ একাডেমি";

    [STAThread]
    static int Main(string[] args)
    {
        bool quiet = Array.IndexOf(args, "--no-window") >= 0;
        bool first;
        using (var one = new Mutex(true, "BdFishFarmingAcademy", out first))
        {
            if (!first) { if (!quiet) OpenWindow(); return 0; }
            var server = new HttpListener();
            server.Prefixes.Add(Url);
            try { server.Start(); }
            catch (HttpListenerException)
            {
                if (IsOurs()) { if (!quiet) OpenWindow(); return 0; }
                if (!quiet) MessageBox.Show("অন্য একটি প্রোগ্রাম " + Port + " নম্বর পোর্ট ব্যবহার করছে। সেটি বন্ধ করে আবার চালু করুন।", Title, MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return 1;
            }
            var worker = new Thread(() => Serve(server));
            worker.IsBackground = true;
            worker.Start();
            if (!quiet) OpenWindow();

            var menu = new ContextMenuStrip();
            menu.Items.Add("অ্যাপ খুলুন", null, (s, e) => OpenWindow());
            menu.Items.Add("বন্ধ করুন", null, (s, e) => Application.Exit());
            using (var tray = new NotifyIcon())
            {
                tray.Icon = Icon.ExtractAssociatedIcon(Assembly.GetExecutingAssembly().Location);
                tray.Text = Title;
                tray.ContextMenuStrip = menu;
                tray.DoubleClick += (s, e) => OpenWindow();
                tray.Visible = true;
                Application.Run();
                tray.Visible = false;
            }
            server.Close();
            return 0;
        }
    }

    /// <summary>True when the program on the port is this same app, started from the zip copy.</summary>
    static bool IsOurs()
    {
        try
        {
            var request = (HttpWebRequest)WebRequest.Create(Url + "js/library.js");
            request.Timeout = 3000;
            request.Proxy = null;
            using (var response = (HttpWebResponse)request.GetResponse()) return response.StatusCode == HttpStatusCode.OK;
        }
        catch (WebException) { return false; }
    }

    static void OpenWindow()
    {
        try { Process.Start("msedge.exe", "--app=" + Url); }
        catch (Exception) { Process.Start(Url); } // no Edge: use the default browser
    }

    static void Serve(HttpListener server)
    {
        while (server.IsListening)
        {
            HttpListenerContext c;
            try { c = server.GetContext(); } catch (Exception) { return; }
            ThreadPool.QueueUserWorkItem(x => Answer(c));
        }
    }

    static void Answer(HttpListenerContext c)
    {
        try
        {
            if (!c.Request.IsLocal) { c.Response.StatusCode = 403; return; } // this computer only
            string path = Uri.UnescapeDataString(c.Request.Url.AbsolutePath).TrimStart('/');
            if (path == "") path = "index.html";
            // Only files packed into this program exist here. The disk is never read.
            using (Stream file = Assembly.GetExecutingAssembly().GetManifestResourceStream("app/" + path))
            {
                c.Response.Headers.Add("Cache-Control", "no-cache");
                if (file == null) { c.Response.StatusCode = 404; return; }
                c.Response.ContentType = TypeOf(path);
                c.Response.ContentLength64 = file.Length;
                if (c.Request.HttpMethod != "HEAD") file.CopyTo(c.Response.OutputStream);
            }
        }
        catch (Exception) { } // the browser closed the connection
        finally { try { c.Response.Close(); } catch (Exception) { } }
    }

    static string TypeOf(string path)
    {
        switch (Path.GetExtension(path).ToLowerInvariant())
        {
            case ".html": return "text/html; charset=utf-8";
            case ".js": return "text/javascript; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".svg": return "image/svg+xml";
            case ".png": return "image/png";
            case ".webmanifest": return "application/manifest+json; charset=utf-8";
            default: return "application/octet-stream";
        }
    }
}
