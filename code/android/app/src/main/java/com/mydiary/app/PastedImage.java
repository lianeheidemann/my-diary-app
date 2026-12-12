package com.mydiary.app;

import android.content.ContentResolver;
import android.content.Context;
import android.net.Uri;
import android.util.Base64;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

/** Images pasted into the editor: from the keyboard (its clipboard or image picker, via EditorWebView's commitContent)
    or from the system clipboard (the Paste button). Reads the image as a data URL; the page shrinks it like a gallery
    photo. A keyboard image is kept until the page takes it: window.onAndroidPastedImage() → AndroidApp.takePastedImage(). */
final class PastedImage {
    private static final int MAX_BYTES = 25 * 1024 * 1024;

    private final Context context;
    private final PageEvents events;
    private String waiting = "";

    PastedImage(Context context, PageEvents events) {
        this.context = context;
        this.events = events;
    }

    /** The image at `uri` as a data URL, or "" when it is not an image or cannot be read. Any thread. */
    String read(Uri uri) {
        ContentResolver resolver = context.getContentResolver();
        String mime = resolver.getType(uri);
        if (mime == null || !mime.startsWith("image/")) return "";
        try (InputStream in = resolver.openInputStream(uri)) {
            if (in == null) return "";
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[64 * 1024];
            for (int n; (n = in.read(buf)) > 0; ) {
                out.write(buf, 0, n);
                if (out.size() > MAX_BYTES) return "";
            }
            return "data:" + mime + ";base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (IOException | SecurityException e) {
            return "";
        }
    }

    /** A keyboard sent an image: reads it off the UI thread, then tells the page. `done` runs afterwards
        (releases the keyboard's read permission). */
    void receive(Uri uri, Runnable done) {
        new Thread(() -> {
            String url = read(uri);
            done.run();
            if (url.isEmpty()) return;
            synchronized (this) { waiting = url; }
            events.post("onAndroidPastedImage");
        }).start();
    }

    /** The image a keyboard sent, once ("" when none). */
    synchronized String take() {
        String url = waiting;
        waiting = "";
        return url;
    }
}
