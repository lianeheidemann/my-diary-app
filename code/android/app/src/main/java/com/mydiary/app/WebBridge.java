package com.mydiary.app;

import android.webkit.JavascriptInterface;

/** Bridge called by the page (window.AndroidApp): bar theme, saving a file, automatic backup, content protection,
    fingerprint/face, daily reminder, clipboard and pasted images. Methods run on a WebView thread: anything that touches the UI or starts an
    activity goes through runOnUiThread. */
final class WebBridge {
    private final MainActivity activity;
    private final TextFiles files;
    private final AutoBackup autoBackup;
    private final Biometric biometric;
    private final Reminders reminders;
    private final Clipboard clipboard;
    private final PastedImage images;

    WebBridge(MainActivity activity, TextFiles files, AutoBackup autoBackup, Biometric biometric, Reminders reminders,
              Clipboard clipboard, PastedImage images) {
        this.images = images;
        this.activity = activity;
        this.files = files;
        this.autoBackup = autoBackup;
        this.biometric = biometric;
        this.reminders = reminders;
        this.clipboard = clipboard;
    }

    /** Content protection (FLAG_SECURE) while the PIN lock is on; remembered for the next launch. */
    @JavascriptInterface
    public void setSecure(final boolean on) {
        activity.rememberSecure(on);
        activity.runOnUiThread(() -> activity.applySecure(on));
    }

    /** Daily reminder at hour:minute; texts in the app's language. Replies via window.onAndroidReminder('ok' | 'denied'). */
    @JavascriptInterface
    public void setReminder(final int hour, final int minute, final String title, final String text, final String channelName) {
        activity.runOnUiThread(() -> reminders.enable(hour, minute, title, text, channelName));
    }

    @JavascriptInterface
    public void cancelReminder() {
        reminders.disable();
    }

    /** {"enabled":…,"hour":…,"minute":…} */
    @JavascriptInterface
    public String getReminder() {
        return reminders.stateJson();
    }

    @JavascriptInterface
    public boolean canUseBiometric() {
        return biometric.available();
    }

    @JavascriptInterface
    public void biometric(final String title, final String subtitle, final String cancelLabel) {
        activity.runOnUiThread(() -> biometric.show(title, subtitle, cancelLabel));
    }

    @JavascriptInterface
    public void setTheme(final String theme) {
        activity.runOnUiThread(() -> activity.applySystemBars("dark".equals(theme)));
    }

    /** Opens the system "Save as" and writes the content (backup). Replies via window.onAndroidFileSaved(ok). */
    @JavascriptInterface
    public void saveFile(final String name, final String mime, final String content) {
        activity.runOnUiThread(() -> files.saveAs(name, mime, content));
    }

    /** Asks where to keep the automatic backup (system "Save as", e.g. Google Drive) and keeps the permission.
     *  Replies via window.onAndroidAutoBackup('chosen' | 'cancelled' | 'failed'). */
    @JavascriptInterface
    public void chooseAutoBackup(final String name) {
        activity.runOnUiThread(() -> autoBackup.choose(name));
    }

    /** Replaces the automatic backup file with the content. Replies via window.onAndroidAutoBackup('saved' | 'failed' | 'lost'). */
    @JavascriptInterface
    public void writeAutoBackup(final String content) {
        activity.runOnUiThread(() -> autoBackup.write(content));
    }

    /** {"on": true|false, "name": "file name"} */
    @JavascriptInterface
    public String getAutoBackup() {
        return autoBackup.stateJson();
    }

    @JavascriptInterface
    public void stopAutoBackup() {
        activity.runOnUiThread(autoBackup::release);
    }

    /** Editor toolbar: puts the selected text on the clipboard (plain text and HTML). */
    @JavascriptInterface
    public void copyText(final String plain, final String html) {
        activity.runOnUiThread(() -> clipboard.copy(plain, html));
    }

    /** Editor toolbar: the clipboard's text ("" when empty). */
    @JavascriptInterface
    public String readClipboard() {
        return clipboard.read();
    }

    /** Editor toolbar: the clipboard's image as a data URL ("" when none). */
    @JavascriptInterface
    public String readClipboardImage() {
        return clipboard.readImage();
    }

    /** Editor: the image a keyboard sent (after window.onAndroidPastedImage), as a data URL ("" when none). */
    @JavascriptInterface
    public String takePastedImage() {
        return images.take();
    }

    /** Editor toolbar: opens the system translator with the selected text. */
    @JavascriptInterface
    public void translate(final String text) {
        activity.runOnUiThread(() -> clipboard.translate(text));
    }
}
