package com.mydiary.app;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import java.util.Calendar;

/**
 * Daily reminder (Settings → Reminder).
 *
 * The time and the texts are saved in SharedPreferences, because this receiver runs without the page.
 * Each alarm shows the notification and schedules the next day. The alarm is inexact
 * (setAndAllowWhileIdle): it needs no special permission and may arrive a few minutes late.
 * After a restart, an app update or a time/zone change, the alarm is scheduled again.
 */
public class ReminderReceiver extends BroadcastReceiver {
    static final String ACTION_FIRE = "com.mydiary.app.action.REMINDER";
    private static final String PREFS = "reminder";
    private static final String CHANNEL = "daily_reminder";
    private static final int NOTIFICATION_ID = 1;

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (ACTION_FIRE.equals(action)) {
            showNotification(context);
            schedule(context);
        } else if (Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            schedule(context);
        }
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Saves the reminder (texts in the app's language) and schedules the next one. */
    static void enable(Context context, int hour, int minute, String title, String text, String channelName) {
        prefs(context).edit()
                .putBoolean("enabled", true).putInt("hour", hour).putInt("minute", minute)
                .putString("title", title).putString("text", text).putString("channel", channelName)
                .apply();
        schedule(context);
    }

    static void disable(Context context) {
        prefs(context).edit().putBoolean("enabled", false).apply();
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms != null) alarms.cancel(alarmIntent(context));
    }

    /** {"enabled":…,"hour":…,"minute":…} for the page. */
    static String stateJson(Context context) {
        SharedPreferences p = prefs(context);
        return "{\"enabled\":" + p.getBoolean("enabled", false)
                + ",\"hour\":" + p.getInt("hour", 20)
                + ",\"minute\":" + p.getInt("minute", 0) + "}";
    }

    private static PendingIntent alarmIntent(Context context) {
        Intent intent = new Intent(context, ReminderReceiver.class).setAction(ACTION_FIRE);
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Schedules the next reminder: today at the chosen time if it is still ahead, otherwise tomorrow. */
    static void schedule(Context context) {
        SharedPreferences p = prefs(context);
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms == null) return;
        PendingIntent pending = alarmIntent(context);
        alarms.cancel(pending);
        if (!p.getBoolean("enabled", false)) return;
        Calendar next = Calendar.getInstance();
        next.set(Calendar.HOUR_OF_DAY, p.getInt("hour", 20));
        next.set(Calendar.MINUTE, p.getInt("minute", 0));
        next.set(Calendar.SECOND, 0);
        next.set(Calendar.MILLISECOND, 0);
        if (next.getTimeInMillis() <= System.currentTimeMillis() + 1000) next.add(Calendar.DAY_OF_YEAR, 1);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pending);
    }

    private static void showNotification(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            return;
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) return;
        SharedPreferences p = prefs(context);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL,
                p.getString("channel", context.getString(R.string.app_name)), NotificationManager.IMPORTANCE_DEFAULT));
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_notification)
                .setColor(context.getColor(R.color.accent))
                .setContentTitle(p.getString("title", context.getString(R.string.app_name)))
                .setContentText(p.getString("text", ""))
                .setContentIntent(tap)
                .setAutoCancel(true)
                .build();
        manager.notify(NOTIFICATION_ID, notification);
    }
}
