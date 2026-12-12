package com.mydiary.app;

import android.webkit.WebView;

/** Replies to the page: calls window.onAndroid…(…) when the page defines it. */
final class PageEvents {
    private final WebView webView;

    PageEvents(WebView webView) {
        this.webView = webView;
    }

    /** Calls window.<fn>() with no argument. */
    void send(String fn) {
        webView.evaluateJavascript("window." + fn + " && window." + fn + "()", null);
    }

    /** Calls window.<fn>() from any thread. */
    void post(String fn) {
        webView.post(() -> send(fn));
    }

    /** Calls window.<fn>('<word>'): `word` is one of our own fixed answers (never page or user text). */
    void send(String fn, String word) {
        webView.evaluateJavascript("window." + fn + " && window." + fn + "('" + word + "')", null);
    }

    /** Calls window.<fn>(true|false). */
    void send(String fn, boolean value) {
        webView.evaluateJavascript("window." + fn + " && window." + fn + "(" + value + ")", null);
    }
}
