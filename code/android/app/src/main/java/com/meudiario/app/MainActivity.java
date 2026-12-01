package com.meudiario.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.File;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final String HOME = "file:///android_asset/index.html";
    private static final int REQ_SAVE_FILE = 1;
    private static final int REQ_CHOOSE_FILE = 2;
    private static final int REQ_CAMERA = 3;

    private WebView webView;
    private FrameLayout root;
    /** Arquivo/foto que a página pediu (<input type="file">); precisa receber resposta, mesmo vazia. */
    private ValueCallback<Uri[]> fileCallback;
    /** Foto da câmera em andamento (arquivo temporário servido pelo CameraPhotoProvider). */
    private Uri cameraUri;
    /** Conteúdo do backup aguardando o "Salvar como". */
    private String pendingSaveContent;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // O WebView ignora padding no conteúdo; por isso ele fica dentro de um
        // contêiner que recebe os recuos das barras do sistema.
        root = new FrameLayout(this);
        webView = new WebView(this);
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        // Necessário para a página ler arquivos e fotos escolhidos no seletor do sistema (content://).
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

        // Seletor de arquivos e câmera para <input type="file"> (backup e fotos dos registros).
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
        });

        // Android 15+ desenha atrás das barras do sistema: aplica os recuos como padding.
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                android.graphics.Insets i = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            return insets;
        });
        applySystemBars(true); // tema escuro é o padrão; o index.html corrige se o usuário escolheu o claro

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(HOME);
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

    /** Abre o app de câmera do sistema, gravando a foto num arquivo temporário. */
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
            return false; // sem app de câmera: cai no seletor de arquivos
        }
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
            Uri[] result = ok ? WebChromeClient.FileChooserParams.parseResult(resultCode, data) : null;
            finishFileChooser(result);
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
            Uri target = data.getData();
            new Thread(() -> {
                boolean saved = false;
                try (OutputStream out = getContentResolver().openOutputStream(target, "wt")) {
                    if (out != null) {
                        out.write(content.getBytes(StandardCharsets.UTF_8));
                        saved = true;
                    }
                } catch (Exception ignored) { }
                final boolean result = saved;
                runOnUiThread(() -> notifySaved(result));
            }).start();
        }
    }

    private void notifySaved(boolean ok) {
        webView.evaluateJavascript("window.onAndroidFileSaved && window.onAndroidFileSaved(" + ok + ")", null);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) webView.destroy();
        super.onDestroy();
    }

    /** Ponte chamada pela página (window.AndroidApp): tema das barras e salvar arquivo. */
    private class Bridge {
        @JavascriptInterface
        public void setTheme(final String theme) {
            runOnUiThread(() -> applySystemBars("dark".equals(theme)));
        }

        /** Abre o "Salvar como" do sistema e grava o conteúdo (backup). Responde em window.onAndroidFileSaved(ok). */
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
