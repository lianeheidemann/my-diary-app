package com.mydiary.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Shows the interface (assets/index.html) full screen and passes the system's answers back to the helpers:
    PageChromeClient (file picker, camera, microphone), TextFiles ("Save as"), AutoBackup, Biometric, Reminders,
    Clipboard. EditorWebView hides the system text-selection menu.
    WebBridge is what the page calls (window.AndroidApp); PageEvents replies to it. */
public class MainActivity extends Activity {
    private static final String HOME = "file:///android_asset/index.html";
    static final String PREFS = "app";
    private static final String PREF_SECURE = "secure";

    private WebView webView;
    private FrameLayout root;
    private PageEvents events;
    private PageChromeClient chrome;
    private TextFiles files;
    private AutoBackup autoBackup;
    private Reminders reminders;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // With the PIN lock on, hide the content from the recents list and block screenshots from the start.
        applySecure(prefs().getBoolean(PREF_SECURE, false));
        // The WebView ignores padding on its content, so it sits inside a
        // container that receives the system bar insets.
        root = new FrameLayout(this);
        webView = new EditorWebView(this);
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        // Needed for the page to read files and photos chosen in the system picker (content://).
        s.setAllowContentAccess(true);

        events = new PageEvents(webView);
        files = new TextFiles(this, events);
        autoBackup = new AutoBackup(this, events);
        reminders = new Reminders(this, events);
        webView.addJavascriptInterface(new WebBridge(this, files, autoBackup, new Biometric(this, events), reminders, new Clipboard(this)), "AndroidApp");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("file".equals(uri.getScheme())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) { }
                return true;
            }
        });
        chrome = new PageChromeClient(this);
        webView.setWebChromeClient(chrome);

        // Android 15+ draws behind the system bars: apply the insets as padding.
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                android.graphics.Insets i = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            return insets;
        });
        applySystemBars(true); // dark theme is the default; index.html corrects it if the user chose light

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(HOME);
        }
    }

    private SharedPreferences prefs() {
        return getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Remembers content protection for the next launch (any thread). */
    void rememberSecure(boolean on) {
        prefs().edit().putBoolean(PREF_SECURE, on).apply();
    }

    /** Content protection (FLAG_SECURE): no screenshots, hidden in the recents list. */
    void applySecure(boolean on) {
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }

    /** Tells the page the app went to the background / came back (the PIN lock uses it). */
    @Override
    protected void onPause() {
        if (webView != null) {
            events.send("onAndroidPause");
            events.send("onAndroidBackground");
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            events.send("onAndroidResume");
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        boolean ok = resultCode == RESULT_OK;
        if (requestCode == PageChromeClient.REQ_CHOOSE_FILE) chrome.onFileChosen(ok, resultCode, data);
        else if (requestCode == PageChromeClient.REQ_CAMERA) chrome.onPhotoTaken(ok);
        else if (requestCode == TextFiles.REQ_SAVE_FILE) files.onSaveResult(ok, data);
        else if (requestCode == AutoBackup.REQ_AUTO_BACKUP) autoBackup.onChosen(ok, data);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        boolean allowed = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (requestCode == PageChromeClient.REQ_AUDIO) chrome.onAudioPermission(allowed);
        else if (requestCode == Reminders.REQ_NOTIFICATIONS) reminders.onPermission(allowed);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) webView.destroy();
        super.onDestroy();
    }

    /** Colors of the window and the system bars for the app's theme. */
    @SuppressWarnings("deprecation")
    void applySystemBars(boolean dark) {
        int bg = getColor(dark ? R.color.bg_dark : R.color.bg);
        webView.setBackgroundColor(bg);
        root.setBackgroundColor(bg);
        getWindow().getDecorView().setBackgroundColor(bg);
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(dark ? 0 : mask, mask);
            }
        } else {
            View d = getWindow().getDecorView();
            int flags = d.getSystemUiVisibility();
            int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            d.setSystemUiVisibility(dark ? (flags & ~light) : (flags | light));
        }
    }
}
