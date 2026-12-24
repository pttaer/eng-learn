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
                        isVi ? "⚡ 2 phút kích hoạt phản xạ!" : "⚡ 2-Minute Habit Kickstarter!",
                        isVi ? "Chỉ cần 60 giây ôn nhanh 1 cụm từ để khởi động hành trình học tập."
                             : "Just 60 seconds to learn 1 useful collocation today. Tap to try!",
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
                title = isVi ? "☀️ Cà phê sáng cùng 5 từ vựng" : "☀️ Morning Espresso Vocabulary";
                body = isVi ? "Khởi động trước khi bận rộn: 5 từ trong 2 phút."
                            : "Prime your brain before the rush. 5 high-yield words in 2 minutes.";
            } else if (hour < 17) {
                title = isVi ? "🍱 Đổi gió giờ trưa với 3 từ mới" : "🍱 Quick Lunchtime Brain Reset";
                body = isVi ? "Lướt nhẹ 3 cụm từ hay trong giờ nghỉ."
                            : "Give your screen time a purposeful twist. 3 rapid-fire collocations.";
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
                    isVi ? ("🔥 Đừng để mất chuỗi " + streak + " ngày!") : ("🔥 Don’t lose your " + streak + "-day streak!"),
                    isVi ? "Chỉ 1 phút ôn nhanh để giữ vững chuỗi học của bạn."
                         : "1 quick quiz keeps your streak going.",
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
                            title = "Streak Protection: 🔥 Giữ trọn chuỗi " + streak + " ngày!";
                            body = "Đừng để ngọn lửa học tập bị tắt. 3 phút ôn tập hôm nay để bảo vệ chuỗi ngày rực rỡ!";
                            break;
                        case 1:
                            title = "Khiên bảo vệ (" + streak + " Ngày): 🛡️ Kích hoạt ngay";
                            body = "Đừng đánh mất chuỗi " + streak + " ngày rực rỡ! Dành 3 phút ôn luyện để giữ đà.";
                            break;
                        case 2:
                            title = "Kiên trì phi thường: 👑 Top 5% (" + streak + " ngày)!";
                            body = "Bạn thuộc nhóm giữ chuỗi bền bỉ nhất. Hoàn thành 1 bài tập trước nửa đêm nhé!";
                            break;
                        default:
                            title = "Đồng hồ đếm ngược: ⏳ Giữ chuỗi " + streak + " ngày!";
                            body = "Chỉ còn vài tiếng nữa là hết ngày! Bảo vệ kỷ lục học tập của bạn nào!";
                            break;
                    }
                } else {
                    switch (pick) {
                        case 0:
                            title = "Trí nhớ Ebbinghaus: 🧠 90% từ vựng sẽ phai sau 48h!";
                            body = "2 phút ôn nhanh các thẻ nhớ spaced repetition để khắc sâu vào trí nhớ dài hạn.";
                            break;
                        case 1:
                            title = "Cà phê cùng tiếng Anh: ☕ 3 phút mỗi ngày";
                            body = "Nạp 1 cụm từ C2 mỗi ngày để phản xạ tự nhiên như người bản xứ!";
                            break;
                        case 2:
                            title = "Luyện viết Franklin: ✍️ Viết hay hơn";
                            body = "Chép và phân tích 1 câu mẫu để bài viết trôi chảy hơn!";
                            route = "#write";
                            break;
                        default:
                            title = "Luyện nói 4-3-2: 🎙️ Tự tin Speaking";
                            body = "4 phút luyện nói để bớt ngập ngừng hôm nay!";
                            route = "#speak";
                            break;
                    }
                }
            } else {
                if (streak > 1) {
                    switch (pick) {
                        case 0:
                            title = "Streak Protection: 🔥 Defend your " + streak + "-day streak!";
                            body = "Don't let today break your streak. 1 quick 3-minute session keeps the fire blazing!";
                            break;
                        case 1:
                            title = "Streak Shield (" + streak + " Days): 🛡️ Activated";
                            body = "Don't break your " + streak + "-day streak. Spend 3 quick minutes to secure momentum!";
                            break;
                        case 2:
                            title = "Legendary Grit (" + streak + " Days): 👑 Top 5%!";
                            body = "You're in the top 5% keeping an unbroken chain. Keep the fire burning today!";
                            break;
                        default:
                            title = "Clock is ticking: ⏳ Save your " + streak + "-day streak!";
                            body = "Keep the chain unbroken before midnight. Your future fluent self will thank you!";
                            break;
                    }
                } else {
                    switch (pick) {
                        case 0:
                            title = "Ebbinghaus Recall: 🧠 90% of memory fades in 48h!";
                            body = "2 minutes of spaced repetition recall locks your vocabulary into permanent memory.";
                            break;
                        case 1:
                            title = "Coffee Break English: ☕ 3-Minute Micro-Drill";
                            body = "Micro-learning compounds fast. Pick up 1 sharp C2 expression today!";
                            break;
                        case 2:
                            title = "Franklin Copywork: Elevate Writing";
                            body = "Reconstruct 1 rhetorical model sentence today to elevate essay variety!";
                            route = "#write";
                            break;
                        default:
                            title = "Speaking 4-3-2: AI Fluency Drill";
                            body = "Practice 4 minutes of speech delivery to eliminate hesitation!";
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
