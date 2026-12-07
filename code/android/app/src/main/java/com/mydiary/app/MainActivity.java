package com.mydiary.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.view.View;
import android.view.WindowManager;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final String HOME = "file:///android_asset/index.html";
    private static final int REQ_SAVE_FILE = 1;
    private static final int REQ_CHOOSE_FILE = 2;
    private static final int REQ_CAMERA = 3;
    private static final int REQ_NOTIFICATIONS = 4;
    private static final int REQ_AUTO_BACKUP = 5;
    private static final int REQ_AUDIO = 6;
    private static final String PREFS = "app";
    private static final String PREF_SECURE = "secure";
    /** File chosen for the automatic backup (content:// URI with a persisted permission). */
    private static final String PREF_AUTO_BACKUP = "autoBackupUri";

    private WebView webView;
    private FrameLayout root;
    /** File/photo the page asked for (<input type="file">); it must get an answer, even an empty one. */
    private ValueCallback<Uri[]> fileCallback;
    /** The page's request for the microphone, waiting for the Android permission. */
    private PermissionRequest audioRequest;
    /** Camera photo in progress (temporary file served by CameraPhotoProvider). */
    private Uri cameraUri;
    /** Backup content waiting for "Save as". */
    private String pendingSaveContent;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // With the PIN lock on, hide the content from the recents list and block screenshots from the start.
        applySecure(prefs().getBoolean(PREF_SECURE, false));
        // The WebView ignores padding on its content, so it sits inside a
        // container that receives the system bar insets.
        root = new FrameLayout(this);
        webView = new WebView(this);
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        // Needed for the page to read files and photos chosen in the system picker (content://).
        s.setAllowContentAccess(true);

        webView.addJavascriptInterface(new Bridge(), "AndroidApp");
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

        // File picker and camera for <input type="file"> (backup and page photos).
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                if (params.isCaptureEnabled() && openCamera()) return true;
                try {
                    startActivityForResult(params.createIntent(), REQ_CHOOSE_FILE);
                } catch (Exception e) {
                    finishFileChooser(null);
                }
                return true;
            }

            // Microphone for voice recordings (getUserMedia): only for the app's own page, after the Android permission.
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                boolean audio = false;
                for (String r : request.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) audio = true;
                if (!audio || !request.getOrigin().toString().startsWith("file:")) { request.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                    return;
                }
                if (audioRequest != null) audioRequest.deny();
                audioRequest = request;
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_AUDIO);
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (request == audioRequest) audioRequest = null;
            }
        });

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

    private void applySecure(boolean on) {
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }

    /** Tells the page the app went to the background / came back (the PIN lock uses it). */
    @Override
    protected void onPause() {
        if (webView != null) {
            webView.evaluateJavascript("window.onAndroidPause && window.onAndroidPause()", null);
            webView.evaluateJavascript("window.onAndroidBackground && window.onAndroidBackground()", null);
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            webView.evaluateJavascript("window.onAndroidResume && window.onAndroidResume()", null);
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

    /** Opens the system camera app, writing the photo to a temporary file. */
    private boolean openCamera() {
        try {
            File photo = CameraPhotoProvider.newPhotoFile(this);
            cameraUri = CameraPhotoProvider.uriFor(this, photo);
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(intent, REQ_CAMERA);
            return true;
        } catch (Exception e) {
            cameraUri = null;
            return false; // no camera app: falls back to the file picker
        }
    }

    /** Files chosen in the picker. With <input multiple> gallery apps answer with ClipData
        (even for a single photo), which FileChooserParams.parseResult ignores. */
    private static Uri[] pickedUris(int resultCode, Intent data) {
        ClipData clip = data != null ? data.getClipData() : null;
        if (clip != null && clip.getItemCount() > 0) {
            Uri[] uris = new Uri[clip.getItemCount()];
            for (int i = 0; i < uris.length; i++) uris[i] = clip.getItemAt(i).getUri();
            return uris;
        }
        return WebChromeClient.FileChooserParams.parseResult(resultCode, data);
    }

    private void finishFileChooser(Uri[] result) {
        if (fileCallback != null) fileCallback.onReceiveValue(result);
        fileCallback = null;
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        boolean ok = resultCode == RESULT_OK;
        if (requestCode == REQ_CHOOSE_FILE) {
            finishFileChooser(ok ? pickedUris(resultCode, data) : null);
        } else if (requestCode == REQ_CAMERA) {
            finishFileChooser(ok && cameraUri != null ? new Uri[]{cameraUri} : null);
            cameraUri = null;
        } else if (requestCode == REQ_SAVE_FILE) {
            String content = pendingSaveContent;
            pendingSaveContent = null;
            if (!ok || data == null || data.getData() == null || content == null) {
                notifySaved(false);
                return;
            }
            writeInBackground(data.getData(), content, result -> notifySaved("saved".equals(result)));
        } else if (requestCode == REQ_AUTO_BACKUP) {
            Uri target = ok && data != null ? data.getData() : null;
            if (target == null) {
                replyAutoBackup("cancelled");
                return;
            }
            try {
                getContentResolver().takePersistableUriPermission(target,
                        Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            } catch (SecurityException e) {
                replyAutoBackup("failed");   // this storage cannot keep the permission
                return;
            }
            if (!target.equals(autoBackupUri())) releaseAutoBackup();   // a different file: give the old one back
            prefs().edit().putString(PREF_AUTO_BACKUP, target.toString()).apply();
            replyAutoBackup("chosen");
        }
    }

    private interface WriteResult { void done(String result); }

    /** Writes the text to the file (replacing it) off the UI thread; answers 'saved', 'failed' or 'lost' (file gone or no permission). */
    private void writeInBackground(Uri target, String content, WriteResult callback) {
        new Thread(() -> {
            String result = "failed";
            try (OutputStream out = getContentResolver().openOutputStream(target, "wt")) {
                if (out != null) {
                    out.write(content.getBytes(StandardCharsets.UTF_8));
                    result = "saved";
                }
            } catch (SecurityException | FileNotFoundException e) {
                result = "lost";
            } catch (Exception ignored) { }
            final String r = result;
            runOnUiThread(() -> callback.done(r));
        }).start();
    }

    private Uri autoBackupUri() {
        String s = prefs().getString(PREF_AUTO_BACKUP, null);
        return s == null ? null : Uri.parse(s);
    }

    /** Forgets the automatic backup file and gives its permission back. */
    private void releaseAutoBackup() {
        Uri uri = autoBackupUri();
        if (uri == null) return;
        try {
            getContentResolver().releasePersistableUriPermission(uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception ignored) { }
        prefs().edit().remove(PREF_AUTO_BACKUP).apply();
    }

    /** Name of the automatic backup file as the storage shows it (e.g. on Google Drive). */
    private String autoBackupName(Uri uri) {
        try (Cursor c = getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) { }
        return "";
    }

    private void replyAutoBackup(String result) {
        webView.evaluateJavascript("window.onAndroidAutoBackup && window.onAndroidAutoBackup('" + result + "')", null);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        boolean allowed = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (requestCode == REQ_AUDIO) {
            if (audioRequest != null) {
                if (allowed) audioRequest.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                else audioRequest.deny();
                audioRequest = null;
            }
            return;
        }
        if (requestCode != REQ_NOTIFICATIONS) return;
        boolean granted = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (!granted) ReminderReceiver.disable(this);   // no notifications allowed: the reminder stays off
        replyReminder(granted ? "ok" : "denied");
    }

    private void replyReminder(String result) {
        webView.evaluateJavascript("window.onAndroidReminder && window.onAndroidReminder('" + result + "')", null);
    }

    private void notifySaved(boolean ok) {
        webView.evaluateJavascript("window.onAndroidFileSaved && window.onAndroidFileSaved(" + ok + ")", null);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) webView.destroy();
        super.onDestroy();
    }

    /** True when the phone can unlock with a fingerprint or face (Android 9+, something enrolled). */
    @SuppressWarnings("deprecation")
    private boolean biometricAvailable() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            BiometricManager bm = getSystemService(BiometricManager.class);
            return bm != null && bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            BiometricManager bm = getSystemService(BiometricManager.class);
            return bm != null && bm.canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
        }
        return getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
    }

    /** Shows the system fingerprint/face prompt; replies via window.onAndroidBiometric('ok' | 'cancel' | 'error'). */
    private void showBiometric(String title, String subtitle, String cancelLabel) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P || !biometricAvailable()) {
            replyBiometric("error");
            return;
        }
        BiometricPrompt.Builder builder = new BiometricPrompt.Builder(this).setTitle(title).setSubtitle(subtitle);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            builder.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK);
        }
        builder.setNegativeButton(cancelLabel, getMainExecutor(), (dialog, which) -> replyBiometric("cancel"));
        builder.build().authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
            @Override
            public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                replyBiometric("ok");
            }

            @Override
            public void onAuthenticationError(int code, CharSequence message) {
                boolean cancelled = code == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED
                        || code == BiometricPrompt.BIOMETRIC_ERROR_CANCELED;
                replyBiometric(cancelled ? "cancel" : "error");
            }
        });
    }

    private void replyBiometric(String result) {
        webView.evaluateJavascript("window.onAndroidBiometric && window.onAndroidBiometric('" + result + "')", null);
    }

    /** Bridge called by the page (window.AndroidApp): bar theme, saving a file, automatic backup, content protection, fingerprint/face, daily reminder. */
    private class Bridge {
        /** Content protection (FLAG_SECURE) while the PIN lock is on; remembered for the next launch. */
        @JavascriptInterface
        public void setSecure(final boolean on) {
            prefs().edit().putBoolean(PREF_SECURE, on).apply();
            runOnUiThread(() -> applySecure(on));
        }

        /** Daily reminder at hour:minute; texts in the app's language. Replies via window.onAndroidReminder('ok' | 'denied'). */
        @JavascriptInterface
        public void setReminder(final int hour, final int minute, final String title, final String text, final String channelName) {
            runOnUiThread(() -> {
                ReminderReceiver.enable(MainActivity.this, hour, minute, title, text, channelName);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFICATIONS);
                } else {
                    replyReminder("ok");
                }
            });
        }

        @JavascriptInterface
        public void cancelReminder() {
            ReminderReceiver.disable(MainActivity.this);
        }

        /** {"enabled":…,"hour":…,"minute":…} */
        @JavascriptInterface
        public String getReminder() {
            return ReminderReceiver.stateJson(MainActivity.this);
        }

        @JavascriptInterface
        public boolean canUseBiometric() {
            return biometricAvailable();
        }

        @JavascriptInterface
        public void biometric(final String title, final String subtitle, final String cancelLabel) {
            runOnUiThread(() -> showBiometric(title, subtitle, cancelLabel));
        }

        @JavascriptInterface
        public void setTheme(final String theme) {
            runOnUiThread(() -> applySystemBars("dark".equals(theme)));
        }

        /** Opens the system "Save as" and writes the content (backup). Replies via window.onAndroidFileSaved(ok). */
        @JavascriptInterface
        public void saveFile(final String name, final String mime, final String content) {
            runOnUiThread(() -> {
                pendingSaveContent = content;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType(mime);
                intent.putExtra(Intent.EXTRA_TITLE, name);
                try {
                    startActivityForResult(intent, REQ_SAVE_FILE);
                } catch (Exception e) {
                    pendingSaveContent = null;
                    notifySaved(false);
                }
            });
        }

        /** Asks where to keep the automatic backup (system "Save as", e.g. Google Drive) and keeps the permission.
         *  Replies via window.onAndroidAutoBackup('chosen' | 'cancelled' | 'failed'). */
        @JavascriptInterface
        public void chooseAutoBackup(final String name) {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("application/json");
                intent.putExtra(Intent.EXTRA_TITLE, name);
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                        | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                try {
                    startActivityForResult(intent, REQ_AUTO_BACKUP);
                } catch (Exception e) {
                    replyAutoBackup("failed");
                }
            });
        }

        /** Replaces the automatic backup file with the content. Replies via window.onAndroidAutoBackup('saved' | 'failed' | 'lost'). */
        @JavascriptInterface
        public void writeAutoBackup(final String content) {
            runOnUiThread(() -> {
                Uri target = autoBackupUri();
                if (target == null) {
                    replyAutoBackup("lost");
                    return;
                }
                writeInBackground(target, content, result -> {
                    if ("lost".equals(result)) releaseAutoBackup();
                    replyAutoBackup(result);
                });
            });
        }

        /** {"on": true|false, "name": "file name"} */
        @JavascriptInterface
        public String getAutoBackup() {
            Uri uri = autoBackupUri();
            JSONObject o = new JSONObject();
            try {
                o.put("on", uri != null);
                o.put("name", uri == null ? "" : autoBackupName(uri));
            } catch (Exception ignored) { }
            return o.toString();
        }

        @JavascriptInterface
        public void stopAutoBackup() {
            runOnUiThread(MainActivity.this::releaseAutoBackup);
        }
    }

    @SuppressWarnings("deprecation")
    private void applySystemBars(boolean dark) {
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
