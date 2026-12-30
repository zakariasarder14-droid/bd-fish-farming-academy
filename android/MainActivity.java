package io.github.zakariasarder14droid.fishacademy;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.DocumentsContract;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

/** Shows the web app that is packed in assets/. Nothing is loaded from the internet. */
public class MainActivity extends Activity {
    /** Google reserves this name for apps that serve their own files, so it never reaches a real site.
        Farm records belong to this address. Changing it would hide them. */
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/index.html";
    /** The web app needs the language features of this WebView version. */
    private static final int OLDEST_WEBVIEW = 97;
    private static final int PICK = 1, SAVE = 2;

    private WebView web;
    private ValueCallback<Uri[]> picked;
    private String unsaved;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(11, 74, 69));
        // Only the test build is debuggable. In the real app this stays off.
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web = new WebView(this);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new Files());
        web.setWebChromeClient(new Picker());
        web.addJavascriptInterface(new Phone(), "AndroidApp");
        if (webViewVersion() < OLDEST_WEBVIEW) askForUpdate();
        else if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    private int webViewVersion() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        try {
            return p == null ? 0 : Integer.parseInt(p.versionName.split("\\.")[0]);
        } catch (NumberFormatException e) {
            return OLDEST_WEBVIEW; // an unusual version name: try to open the app
        }
    }

    private void askForUpdate() {
        new AlertDialog.Builder(this)
            .setMessage("অ্যাপটি চালাতে Play Store থেকে “Android System WebView” ও “Chrome” হালনাগাদ করুন, তারপর আবার খুলুন।")
            .setPositiveButton("ঠিক আছে", (d, w) -> finish())
            .setOnCancelListener(d -> finish())
            .show();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == PICK && picked != null) {
            picked.onReceiveValue(uri == null ? null : new Uri[] {uri});
            picked = null;
        } else if (request == SAVE) {
            boolean ok = uri != null && unsaved != null && write(uri, unsaved);
            // Never leave an empty file that looks like a backup
            if (uri != null && !ok) {
                try { DocumentsContract.deleteDocument(getContentResolver(), uri); } catch (Exception e) { /* the place does not allow deleting */ }
            }
            tellSaved(ok);
        }
    }

    private boolean write(Uri uri, String text) {
        try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
            if (out == null) return false;
            out.write(text.getBytes(StandardCharsets.UTF_8));
            return true;
        } catch (IOException | SecurityException e) {
            return false;
        }
    }

    private void tellSaved(boolean ok) {
        unsaved = null;
        web.evaluateJavascript("window.androidSaved && androidSaved(" + ok + ")", null);
    }

    /** Called by app/js/ui.js. Methods run on a background thread. */
    private class Phone {
        @JavascriptInterface
        public void save(String name, String type, String text) {
            runOnUiThread(() -> {
                unsaved = text;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, SAVE); } catch (ActivityNotFoundException e) { tellSaved(false); }
            });
        }

        @JavascriptInterface
        public void print(String title) {
            runOnUiThread(() -> getSystemService(PrintManager.class).print(title, web.createPrintDocumentAdapter(title), new PrintAttributes.Builder().build()));
        }
    }

    private class Picker extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (picked != null) picked.onReceiveValue(null);
            picked = callback;
            // Many phones do not know the type of a .json file, so a backup is picked from all files
            boolean image = String.join(",", params.getAcceptTypes()).contains("image");
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(image ? "image/*" : "*/*");
            try {
                startActivityForResult(i, PICK);
                return true;
            } catch (ActivityNotFoundException e) {
                picked = null;
                return false;
            }
        }
    }

    private class Files extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri u = request.getUrl();
            if (HOST.equals(u.getHost())) return false;
            // Source links open in the phone's browser, never inside the app
            if ("https".equals(u.getScheme())) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* no browser */ }
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri u = request.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath() == null ? "" : u.getPath().substring(1);
            try {
                InputStream file = getAssets().open(path.isEmpty() ? "index.html" : path);
                String type = typeOf(path);
                return new WebResourceResponse(type, type.startsWith("image/png") ? null : "utf-8", 200, "OK", Collections.singletonMap("Cache-Control", "no-cache"), file);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        }

        private String typeOf(String path) {
            if (path.endsWith(".js")) return "text/javascript";
            if (path.endsWith(".css")) return "text/css";
            if (path.endsWith(".svg")) return "image/svg+xml";
            if (path.endsWith(".png")) return "image/png";
            if (path.endsWith(".webmanifest")) return "application/manifest+json";
            return "text/html";
        }
    }
}
