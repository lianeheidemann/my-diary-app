package com.mydiary.app;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;

/** Daily reminder set from Settings (scheduling and the notification live in ReminderReceiver).
    Replies via window.onAndroidReminder('ok' | 'denied'). */
final class Reminders {
    static final int REQ_NOTIFICATIONS = 4;

    private final Activity activity;
    private final PageEvents events;

    Reminders(Activity activity, PageEvents events) {
        this.activity = activity;
        this.events = events;
    }

    /** Turns the reminder on at hour:minute (UI thread); asks for the notification permission on Android 13+. */
    void enable(int hour, int minute, String title, String text, String channelName) {
        ReminderReceiver.enable(activity, hour, minute, title, text, channelName);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            activity.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFICATIONS);
        } else {
            reply("ok");
        }
    }

    void disable() {
        ReminderReceiver.disable(activity);
    }

    /** {"enabled":…,"hour":…,"minute":…} */
    String stateJson() {
        return ReminderReceiver.stateJson(activity);
    }

    /** The answer to the notification permission. */
    void onPermission(boolean granted) {
        if (!granted) ReminderReceiver.disable(activity);   // no notifications allowed: the reminder stays off
        reply(granted ? "ok" : "denied");
    }

    private void reply(String result) {
        events.send("onAndroidReminder", result);
    }
}
