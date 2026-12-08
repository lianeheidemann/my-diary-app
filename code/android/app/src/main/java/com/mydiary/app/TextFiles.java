package com.mydiary.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;

import java.io.FileNotFoundException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Saving text files: the system "Save as" for a backup the user exports, and writing a chosen file in the background. */
final class TextFiles {
    static final int REQ_SAVE_FILE = 1;

    interface WriteResult { void done(String result); }

    private final Activity activity;
    private final PageEvents events;
    /** Backup content waiting for "Save as". */
    private String pendingSaveContent;

    TextFiles(Activity activity, PageEvents events) {
        this.activity = activity;
        this.events = events;
    }

    /** Writes the text to the file (replacing it) off the UI thread; answers 'saved', 'failed' or 'lost' (file gone or no permission). */
    static void writeInBackground(Activity activity, Uri target, String content, WriteResult callback) {
        new Thread(() -> {
            String result = "failed";
            try (OutputStream out = activity.getContentResolver().openOutputStream(target, "wt")) {
                if (out != null) {
                    out.write(content.getBytes(StandardCharsets.UTF_8));
                    result = "saved";
                }
            } catch (SecurityException | FileNotFoundException e) {
                result = "lost";
            } catch (Exception ignored) { }
            final String r = result;
            activity.runOnUiThread(() -> callback.done(r));
        }).start();
    }

    /** Opens the system "Save as" for the content (UI thread). Replies via window.onAndroidFileSaved(ok). */
    void saveAs(String name, String mime, String content) {
        pendingSaveContent = content;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(mime);
        intent.putExtra(Intent.EXTRA_TITLE, name);
        try {
            activity.startActivityForResult(intent, REQ_SAVE_FILE);
        } catch (Exception e) {
            pendingSaveContent = null;
            notifySaved(false);
        }
    }

    /** The answer of "Save as": writes the pending content to the chosen file. */
    void onSaveResult(boolean ok, Intent data) {
        String content = pendingSaveContent;
        pendingSaveContent = null;
        if (!ok || data == null || data.getData() == null || content == null) {
            notifySaved(false);
            return;
        }
        writeInBackground(activity, data.getData(), content, result -> notifySaved("saved".equals(result)));
    }

    private void notifySaved(boolean ok) {
        events.send("onAndroidFileSaved", ok);
    }
}
