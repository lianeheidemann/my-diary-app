package com.mydiary.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;

import org.json.JSONObject;

/** Automatic backup: a file chosen once in the system "Save as" (e.g. on Google Drive), kept with a persisted
    permission and replaced by js/backup.js. Replies via window.onAndroidAutoBackup('chosen' | 'cancelled' | 'saved' |
    'failed' | 'lost'). */
final class AutoBackup {
    static final int REQ_AUTO_BACKUP = 5;
    /** File chosen for the automatic backup (content:// URI with a persisted permission). */
    private static final String PREF_AUTO_BACKUP = "autoBackupUri";

    private final Activity activity;
    private final PageEvents events;

    AutoBackup(Activity activity, PageEvents events) {
        this.activity = activity;
        this.events = events;
    }

    private SharedPreferences prefs() {
        return activity.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE);
    }

    private Uri uri() {
        String s = prefs().getString(PREF_AUTO_BACKUP, null);
        return s == null ? null : Uri.parse(s);
    }

    /** Asks where to keep the backup (UI thread). */
    void choose(String name) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, name);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        try {
            activity.startActivityForResult(intent, REQ_AUTO_BACKUP);
        } catch (Exception e) {
            reply("failed");
        }
    }

    /** The answer of "Save as": keeps the permission for the chosen file. */
    void onChosen(boolean ok, Intent data) {
        Uri target = ok && data != null ? data.getData() : null;
        if (target == null) {
            reply("cancelled");
            return;
        }
        try {
            activity.getContentResolver().takePersistableUriPermission(target,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (SecurityException e) {
            reply("failed");   // this storage cannot keep the permission
            return;
        }
        if (!target.equals(uri())) release();   // a different file: give the old one back
        prefs().edit().putString(PREF_AUTO_BACKUP, target.toString()).apply();
        reply("chosen");
    }

    /** Replaces the backup file with the content (UI thread). */
    void write(String content) {
        Uri target = uri();
        if (target == null) {
            reply("lost");
            return;
        }
        TextFiles.writeInBackground(activity, target, content, result -> {
            if ("lost".equals(result)) release();
            reply(result);
        });
    }

    /** {"on": true|false, "name": "file name"} */
    String stateJson() {
        Uri uri = uri();
        JSONObject o = new JSONObject();
        try {
            o.put("on", uri != null);
            o.put("name", uri == null ? "" : name(uri));
        } catch (Exception ignored) { }
        return o.toString();
    }

    /** Forgets the backup file and gives its permission back. */
    void release() {
        Uri uri = uri();
        if (uri == null) return;
        try {
            activity.getContentResolver().releasePersistableUriPermission(uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception ignored) { }
        prefs().edit().remove(PREF_AUTO_BACKUP).apply();
    }

    /** Name of the file as the storage shows it (e.g. on Google Drive). */
    private String name(Uri uri) {
        try (Cursor c = activity.getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) { }
        return "";
    }

    private void reply(String result) {
        events.send("onAndroidAutoBackup", result);
    }
}
