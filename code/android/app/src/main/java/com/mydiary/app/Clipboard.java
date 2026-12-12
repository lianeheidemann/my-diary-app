package com.mydiary.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

/** Copy, paste (text or an image) and translate for the editor's toolbar buttons (the system selection menu is hidden). */
final class Clipboard {
    private final Activity activity;
    private final PastedImage images;

    Clipboard(Activity activity, PastedImage images) {
        this.activity = activity;
        this.images = images;
    }

    private ClipboardManager manager() {
        return (ClipboardManager) activity.getSystemService(Context.CLIPBOARD_SERVICE);
    }

    /** Puts the text on the clipboard (with its formatting as HTML when given). */
    void copy(String plain, String html) {
        ClipboardManager m = manager();
        if (m == null) return;
        String text = plain == null ? "" : plain;
        ClipData clip = html == null || html.isEmpty()
                ? ClipData.newPlainText("text", text)
                : ClipData.newHtmlText("text", text, html);
        m.setPrimaryClip(clip);
    }

    /** The clipboard's content as plain text ("" when empty). */
    String read() {
        ClipboardManager m = manager();
        if (m == null || !m.hasPrimaryClip()) return "";
        ClipData clip = m.getPrimaryClip();
        if (clip == null || clip.getItemCount() == 0) return "";
        CharSequence text = clip.getItemAt(0).coerceToText(activity);
        return text == null ? "" : text.toString();
    }

    /** The clipboard's image as a data URL ("" when it holds no image). */
    String readImage() {
        ClipboardManager m = manager();
        if (m == null || !m.hasPrimaryClip()) return "";
        ClipData clip = m.getPrimaryClip();
        if (clip == null) return "";
        for (int i = 0; i < clip.getItemCount(); i++) {
            Uri uri = clip.getItemAt(i).getUri();
            if (uri == null) continue;
            String url = images.read(uri);
            if (!url.isEmpty()) return url;
        }
        return "";
    }

    /** Opens the system translator with the text (Google Translate or whatever the phone offers). */
    void translate(String text) {
        if (text == null || text.isEmpty()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                && start(new Intent(Intent.ACTION_TRANSLATE).putExtra(Intent.EXTRA_TEXT, text))) return;
        if (start(new Intent(Intent.ACTION_PROCESS_TEXT).setType("text/plain")
                .putExtra(Intent.EXTRA_PROCESS_TEXT, text)
                .putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, true))) return;
        start(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT, text), null));
    }

    private boolean start(Intent intent) {
        try {
            activity.startActivity(intent);
            return true;
        } catch (ActivityNotFoundException | SecurityException e) {
            return false;
        }
    }
}
