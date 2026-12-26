package app.englishsingularity;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;

/**
 * 100% Offline Native Notification & Circadian Habit Retention Engine.
 * Implements modern multi-cadence scheduling (Day 0 onboarding, 23.5h habit timing,
 * Ebbinghaus decay, midnight streak rescue, and interactive shade actions).
 * Zero external libraries; uses standard Android platform SDK APIs only.
 */
public class NotificationHelper {
    private static final String TAG = "ES-NOTIF";

    // Versioned channel ID allows upgrading importance from DEFAULT to HIGH on existing devices
    public static final String CHANNEL_ID = "singularity_notifications_v2";
    public static final String CHANNEL_NAME = "English Singularity Reminders";
    public static final int NOTIF_ID = 2001;

    // Distinct request codes to prevent scheduled alarms from overwriting each other
    public static final int ALARM_REQUEST_CODE = 9001;
    public static final int ALARM_REQ_CIRCADIAN_MORNING = 9002;
    public static final int ALARM_REQ_CIRCADIAN_AFTERNOON = 9003;
    public static final int ALARM_REQ_CIRCADIAN_EVENING = 9004;
    public static final int ALARM_REQ_CIRCADIAN_MIDNIGHT = 9005;
    public static final int ALARM_REQ_DAY0_TRIAGE = 9006;
    public static final int ALARM_REQ_DAY0_EVENING = 9007;

    // Written by the web app through MainActivity.WidgetBridge.setReminderPrefs
    public static final String PREF_REMINDERS_ENABLED = "reminders_enabled";
    public static final String PREF_REMINDER_TIME = "reminder_time";
    public static final String PREF_LAST_STUDY_DAY = "last_study_day";
    private static final String PREF_DAY0_SENT = "day0_reminder_armed";

    public static final String KIND_DAILY = "daily";
    public static final String KIND_STREAK = "streak";
    public static final String KIND_EXIT = "exit";
    public static final String KIND_SNOOZE = "snooze";

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(SingularityWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
    }

    private static String dayKey(int daysAgo) {
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, -daysAgo);
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.getTime());
    }

    private static boolean isQuietHour(int hour) {
        return hour >= 22 || hour < 8;
    }

    /** Decides at the moment an alarm fires whether the learner still wants it. */
    public static boolean shouldShow(Context context, String kind) {
        SharedPreferences prefs = prefs(context);
        if (!prefs.getBoolean(PREF_REMINDERS_ENABLED, true)) return false;
        if (KIND_SNOOZE.equals(kind)) return true; // asked for by the learner

        String lastStudy = prefs.getString(PREF_LAST_STUDY_DAY, "");
        boolean studiedToday = dayKey(0).equals(lastStudy);
        if (KIND_DAILY.equals(kind)) return !studiedToday; // the learner chose this time, quiet or not
        if (isQuietHour(Calendar.getInstance().get(Calendar.HOUR_OF_DAY))) return false;
        if (KIND_STREAK.equals(kind)) {
            // One missed day is forgiven, so the streak is still alive two days on
            boolean alive = dayKey(1).equals(lastStudy) || dayKey(2).equals(lastStudy);
            return alive && prefs.getInt(SingularityWidgetProvider.PREF_STREAK, 0) > 0;
        }
        return !studiedToday;
    }

    private static long nextTime(int hour, int minute) {
        Calendar c = Calendar.getInstance();
        c.set(Calendar.HOUR_OF_DAY, hour);
        c.set(Calendar.MINUTE, minute);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        if (c.getTimeInMillis() <= System.currentTimeMillis()) c.add(Calendar.DAY_OF_YEAR, 1);
        return c.getTimeInMillis();
    }

    public static void createChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm == null) return;

                // Remove deprecated low/default channel if present
                try {
                    if (nm.getNotificationChannel("singularity_notifications") != null) {
                        nm.deleteNotificationChannel("singularity_notifications");
                    }
                } catch (Exception ignored) {}

                if (nm.getNotificationChannel(CHANNEL_ID) == null) {
                    NotificationChannel channel = new NotificationChannel(
                        CHANNEL_ID,
                        CHANNEL_NAME,
                        NotificationManager.IMPORTANCE_HIGH
                    );
                    channel.setDescription("Spaced repetition recall, streak protection, and circadian habit alerts");
                    channel.enableLights(true);
                    channel.setLightColor(0xFF6366F1); // Indigo accent
                    channel.enableVibration(true);
                    channel.setVibrationPattern(new long[]{0, 250, 150, 250});
                    channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                    channel.setShowBadge(true);
                    nm.createNotificationChannel(channel);
                }
            } catch (Exception e) {
                Log.w(TAG, "Failed to create notification channel", e);
            }
        }
    }

    /**
     * Immediately posts a system notification with rich interactive actions
     * and deep-link navigation directly to the target view.
     */
    public static void showNotification(Context context, String title, String body, String route) {
        try {
            createChannel(context);
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            // 1. Primary content intent: User taps the main notification body
            Intent intent = new Intent(context, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            if (route != null && !route.isEmpty()) {
                intent.putExtra("route", route);
                if (route.contains("writing")) {
                    intent.setAction(SingularityWidgetProvider.ACTION_OPEN_WRITING);
                } else if (route.contains("reading")) {
                    intent.setAction(SingularityWidgetProvider.ACTION_OPEN_READING);
                } else if (route.contains("listening")) {
                    intent.setAction(SingularityWidgetProvider.ACTION_OPEN_LISTENING);
                } else if (route.contains("speaking")) {
                    intent.setAction(SingularityWidgetProvider.ACTION_OPEN_SPEAKING);
                } else if (route.contains("vocab") || route.contains("colloc")) {
                    intent.setAction(SingularityWidgetProvider.ACTION_OPEN_VOCAB);
                }
            }

            PendingIntent contentPi = PendingIntent.getActivity(
                context,
                (int) System.currentTimeMillis(),
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            Notification.Builder builder;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                builder = new Notification.Builder(context, CHANNEL_ID);
            } else {
                builder = new Notification.Builder(context);
            }

            builder.setContentTitle(title)
                   .setContentText(body)
                   .setSmallIcon(R.mipmap.ic_launcher)
                   .setAutoCancel(true)
                   .setContentIntent(contentPi);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN) {
                builder.setStyle(new Notification.BigTextStyle().bigText(body));
            }

            // 2. Interactive Action A: [⚡ Quick 60s Quiz] (Launches straight to rapid quiz)
            Intent quizIntent = new Intent(context, MainActivity.class);
            quizIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            quizIntent.putExtra("route", "#blitz");
            PendingIntent quizPi = PendingIntent.getActivity(
                context,
                1002,
                quizIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            // 3. Interactive Action B: [💤 Remind in 1h] (Silent background broadcast snooze)
            Intent snoozeIntent = new Intent(context, NotificationActionReceiver.class);
            snoozeIntent.setAction(NotificationActionReceiver.ACTION_SNOOZE_1H);
            snoozeIntent.putExtra("title", title);
            snoozeIntent.putExtra("body", body);
            snoozeIntent.putExtra("route", route);
            PendingIntent snoozePi = PendingIntent.getBroadcast(
                context,
                1003,
                snoozeIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            // 4. Interactive Action C: [📖 View Word / Target]
            Intent viewIntent = new Intent(context, MainActivity.class);
            viewIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            viewIntent.putExtra("route", (route != null && !route.isEmpty()) ? route : "#vocab");
            PendingIntent viewPi = PendingIntent.getActivity(
                context,
                1004,
                viewIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT_WATCH) {
                builder.addAction(new Notification.Action.Builder(0, "⚡ Quick 60s Quiz", quizPi).build());
                builder.addAction(new Notification.Action.Builder(0, "💤 Remind in 1h", snoozePi).build());
                builder.addAction(new Notification.Action.Builder(0, "📖 Open", viewPi).build());
            }

            nm.notify(NOTIF_ID, builder.build());
        } catch (Exception e) {
            Log.e(TAG, "Error displaying notification", e);
        }
    }

    /**
     * Resiliently arms an alarm via AlarmManager, supporting exact alarms on Android 12+
     * when permitted and gracefully falling back to setAndAllowWhileIdle() in Doze mode.
     */
    public static void scheduleNotificationWithCode(
        Context context,
        int requestCode,
        String title,
        String body,
        String route,
        long triggerAtMillis
    ) {
        scheduleNotificationWithCode(context, requestCode, title, body, route, triggerAtMillis, KIND_EXIT);
    }

    /** Each alarm carries its kind, because whether it is still wanted is decided when it fires. */
    public static void scheduleNotificationWithCode(
        Context context,
        int requestCode,
        String title,
        String body,
        String route,
        long triggerAtMillis,
        String kind
    ) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;

            Intent intent = new Intent(context, NotificationReceiver.class);
            intent.putExtra("title", title);
            intent.putExtra("body", body);
            intent.putExtra("route", route);
            intent.putExtra("kind", kind);

            PendingIntent pi = PendingIntent.getBroadcast(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            long now = System.currentTimeMillis();
            long safeTriggerAt = Math.max(now + 3000, triggerAtMillis);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    try {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, safeTriggerAt, pi);
                        Log.d(TAG, "Armed exact alarm [code " + requestCode + "] for " + (safeTriggerAt - now) / 1000 + "s ahead");
                        return;
                    } catch (SecurityException ignored) {}
                }
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, safeTriggerAt, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, safeTriggerAt, pi);
            }
            Log.d(TAG, "Armed resilient alarm [code " + requestCode + "] for " + (safeTriggerAt - now) / 1000 + "s ahead");
        } catch (Exception e) {
            Log.e(TAG, "Error scheduling alarm with code " + requestCode, e);
        }
    }

    /**
     * Standard backward-compatible delay scheduler.
     */
    public static void scheduleNotification(Context context, String title, String body, String route, long delayMs) {
        scheduleNotificationWithCode(context, ALARM_REQUEST_CODE, title, body, route, System.currentTimeMillis() + delayMs);
    }

    /**
     * Cancels any pending scheduled reminder alarms.
     */
    public static void cancelPendingReminders(Context context) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;

            int[] codes = new int[]{
                ALARM_REQUEST_CODE,
                ALARM_REQ_CIRCADIAN_MORNING,
                ALARM_REQ_CIRCADIAN_AFTERNOON,
                ALARM_REQ_CIRCADIAN_EVENING,
                ALARM_REQ_CIRCADIAN_MIDNIGHT,
                ALARM_REQ_DAY0_TRIAGE,
                ALARM_REQ_DAY0_EVENING
            };

            for (int code : codes) {
                Intent intent = new Intent(context, NotificationReceiver.class);
                PendingIntent pi = PendingIntent.getBroadcast(
                    context,
                    code,
                    intent,
                    PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                );
                if (pi != null) {
                    am.cancel(pi);
                    pi.cancel();
                }
            }
        } catch (Exception ignored) {}
    }

    /**
     * Arms the reminders the learner asked for in Settings:
     * - one daily reminder at the chosen time;
     * - one evening alert when a streak is about to end;
     * - on install day only, a single nudge two hours after the first launch.
     * All of them are checked again in shouldShow() when they fire.
     */
    public static void scheduleCircadianCadence(Context context) {
        try {
            SharedPreferences prefs = prefs(context);
            if (!prefs.getBoolean(PREF_REMINDERS_ENABLED, true)) {
                cancelPendingReminders(context);
                return;
            }
            boolean isVi = "vi".equalsIgnoreCase(prefs.getString("app_locale", "en"));
            int streak = prefs.getInt(SingularityWidgetProvider.PREF_STREAK, 0);
            long now = System.currentTimeMillis();

            // Alarms armed by older versions at fixed hours
            cancelAlarm(context, ALARM_REQ_CIRCADIAN_AFTERNOON);
            cancelAlarm(context, ALARM_REQ_CIRCADIAN_MIDNIGHT);
            cancelAlarm(context, ALARM_REQ_DAY0_EVENING);

            if (prefs.getLong("first_launch_time", 0) == 0) {
                prefs.edit().putLong("first_launch_time", now).apply();
            }
            if (!prefs.getBoolean(PREF_DAY0_SENT, false)) {
                prefs.edit().putBoolean(PREF_DAY0_SENT, true).apply();
                long firstLaunch = prefs.getLong("first_launch_time", now);
                if (now - firstLaunch < 2 * 60 * 60 * 1000L) {
                    scheduleNotificationWithCode(context, ALARM_REQ_DAY0_TRIAGE,
                        isVi ? "Bạn có một phút không?" : "Got a minute?",
                        isVi ? "Học thử một cụm từ tiếng Anh nhé."
                             : "Try learning one English phrase.",
                        "#collocations", firstLaunch + 2 * 60 * 60 * 1000L, KIND_EXIT);
                }
            }

            int hour = 20;
            int minute = 0;
            String time = prefs.getString(PREF_REMINDER_TIME, "20:00");
            if (time != null && time.matches("([01]\\d|2[0-3]):[0-5]\\d")) {
                hour = Integer.parseInt(time.substring(0, 2));
                minute = Integer.parseInt(time.substring(3));
            }
            String title;
            String body;
            if (hour < 11) {
                title = isVi ? "Sáng nay học 5 từ nhé" : "5 words this morning";
                body = isVi ? "Mất vài phút, trước khi bạn bắt đầu bận."
                            : "It takes a few minutes, before your day gets busy.";
            } else if (hour < 17) {
                title = isVi ? "Giờ nghỉ trưa, học 3 cụm từ nhé" : "3 phrases at lunch?";
                body = isVi ? "Lướt vài thẻ rồi nghỉ tiếp."
                            : "Go through a few cards, then get back to your break.";
            } else {
                title = isVi ? "Đến giờ học tiếng Anh rồi" : "Time for today's English";
                body = isVi ? "Vài phút ôn tập là đủ cho hôm nay." : "A few minutes of review is enough for today.";
            }
            scheduleNotificationWithCode(context, ALARM_REQ_CIRCADIAN_MORNING, title, body, "#collocations",
                nextTime(hour, minute), KIND_DAILY);

            if (streak > 0) {
                // Before quiet hours, and at least an hour away from an evening reminder
                boolean eveningReminder = hour >= 19 && hour < 21;
                scheduleNotificationWithCode(context, ALARM_REQ_CIRCADIAN_EVENING,
                    isVi ? ("🔥 Giữ chuỗi " + streak + " ngày nhé") : ("🔥 Keep your " + streak + "-day streak"),
                    isVi ? "Ôn vài thẻ tối nay là giữ được chuỗi."
                         : "Review a few cards tonight to keep it going.",
                    "#habits", eveningReminder ? nextTime(21, 45) : nextTime(20, 30), KIND_STREAK);
            } else {
                cancelAlarm(context, ALARM_REQ_CIRCADIAN_EVENING);
            }
            Log.d(TAG, "Armed daily reminder for " + hour + ":" + minute);
        } catch (Exception e) {
            Log.e(TAG, "Failed to schedule reminders", e);
        }
    }

    private static void cancelAlarm(Context context, int code) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(context, code, new Intent(context, NotificationReceiver.class),
            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (am != null && pi != null) {
            am.cancel(pi);
            pi.cancel();
        }
    }

    /**
     * Schedules an exit inactivity reminder and ensures circadian cadence is armed.
     */
    public static void scheduleInactivityReminder(Context context) {
        try {
            // First arm the full circadian cadence
            scheduleCircadianCadence(context);

            SharedPreferences prefs = context.getSharedPreferences(SingularityWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
            if (!prefs.getBoolean(PREF_REMINDERS_ENABLED, true)) return;
            long lastJs = prefs.getLong("last_js_scheduled_reminder", 0);
            if (System.currentTimeMillis() - lastJs < 10000) {
                Log.d(TAG, "Inactivity reminder already scheduled by JS exit hook, skipping fallback override.");
                return;
            }

            String locale = prefs.getString("app_locale", "en");
            boolean isVi = "vi".equalsIgnoreCase(locale);
            int streak = prefs.getInt(SingularityWidgetProvider.PREF_STREAK, 0);

            String title;
            String body;
            String route = "#collocations";
            int pick = (int) (System.currentTimeMillis() % 4);

            if (isVi) {
                if (streak > 1) {
                    switch (pick) {
                        case 0:
                            title = "Giữ chuỗi " + streak + " ngày nhé";
                            body = "Làm một bài trước nửa đêm là giữ được chuỗi.";
                            break;
                        case 1:
                            title = "Bạn đã học " + streak + " ngày liên tiếp";
                            body = "Làm một bài để sang ngày thứ " + (streak + 1) + ".";
                            break;
                        case 2:
                            title = "Hôm nay bận quá à?";
                            body = "Ôn vài thẻ thôi cũng giữ được chuỗi " + streak + " ngày.";
                            break;
                        default:
                            title = "Chuỗi " + streak + " ngày sẽ mất sau nửa đêm";
                            body = "Một bài ngắn là đủ.";
                            break;
                    }
                } else {
                    switch (pick) {
                        case 0:
                            title = "Đến giờ ôn từ rồi";
                            body = "Bạn làm trước vài thẻ cũng được.";
                            break;
                        case 1:
                            title = "Học một cụm từ mới nhé?";
                            body = "Mở app, chọn một thẻ và đặt một câu với cụm từ đó.";
                            break;
                        case 2:
                            title = "Chép lại một câu hay";
                            body = "Đọc câu mẫu, ẩn đi rồi viết lại theo trí nhớ.";
                            route = "#write";
                            break;
                        default:
                            title = "Luyện nói 4-3-2";
                            body = "Nói về một chủ đề ba lần, mỗi lần ngắn hơn, để bớt ngập ngừng.";
                            route = "#speak";
                            break;
                    }
                }
            } else {
                if (streak > 1) {
                    switch (pick) {
                        case 0:
                            title = "Keep your " + streak + "-day streak";
                            body = "One exercise before midnight keeps it going.";
                            break;
                        case 1:
                            title = "You have studied " + streak + " days in a row";
                            body = "Do one exercise to reach day " + (streak + 1) + ".";
                            break;
                        case 2:
                            title = "Busy day?";
                            body = "Reviewing a few cards is enough to keep your " + streak + "-day streak.";
                            break;
                        default:
                            title = "Your " + streak + "-day streak ends at midnight";
                            body = "One short exercise is enough.";
                            break;
                    }
                } else {
                    switch (pick) {
                        case 0:
                            title = "Time to review your words";
                            body = "Doing just a few cards is fine too.";
                            break;
                        case 1:
                            title = "Learn one new phrase?";
                            body = "Open the app, pick a card and make a sentence with it.";
                            break;
                        case 2:
                            title = "Copy a good sentence";
                            body = "Read the model, hide it, then write it again from memory.";
                            route = "#write";
                            break;
                        default:
                            title = "4-3-2 speaking";
                            body = "Talk about one topic three times, with less time each round, to pause less.";
                            route = "#speak";
                            break;
                    }
                }
            }

            // Schedule standard inactivity fallback (4 hours after exit)
            scheduleNotificationWithCode(context, ALARM_REQUEST_CODE, title, body, route, System.currentTimeMillis() + (4 * 60 * 60 * 1000L));
        } catch (Exception e) {
            Log.e(TAG, "Failed to schedule inactivity reminder", e);
        }
    }
}
