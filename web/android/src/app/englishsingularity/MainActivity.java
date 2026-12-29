package app.englishsingularity;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Log;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import org.json.JSONObject;

/**
 * Hosts the offline phone build (index.html) bundled in assets/.
 * Everything runs locally: no network permission, storage stays in this app's WebView data.
 */
public class MainActivity extends Activity {
    private static final String TAG = "ES-WEB";
    private static final int FILE_REQUEST = 1001;
    private static final int SAVE_REQUEST = 1002;
    private static final int MODEL_REQUEST = 1003;
    private static final int PERMISSION_REQUEST_NOTIFICATIONS = 102;
    private static final int PERMISSION_REQUEST_AUDIO = 103;
    private static final int PERMISSION_REQUEST_SPEECH = 104;

    private WebView webView;
    private OwlModel owlModel;

    // Speech input: used on the main thread only
    private OwlEars ears;
    private OwlPack pack;
    private SpeechRecognizer recognizer;
    private String listeningId;
    private String listeningLang;
    private ValueCallback<Uri[]> filePathCallback;
    private PermissionRequest pendingAudioPermissionRequest;
    private long lastBackPressMs = 0L;

    private TextToSpeech tts;
    private final Object ttsLock = new Object();
    private boolean ttsReady = false;
    private boolean ttsInitializing = false;
    private boolean ttsTriedGoogle = false;
    private String activeTtsEngine = "";
    private String lastAppliedTtsLang = null;
    private String lastAppliedPreferredVoice = null;
    private String activeUtteranceId = null;

    /** Reads what has no recording; tts takes over when it cannot, or when the learner picked a voice of the phone. */
    private OwlVoice voice;

    private String pendingText = null;
    private String pendingLang = "en-US";
    private float pendingRate = 1.0f;
    private float pendingPitch = 1.0f;
    private String pendingUtteranceId = null;

    public class WidgetBridge {
        @JavascriptInterface
        public void updateWidgetData(String jsonStr) {
            try {
                JSONObject obj = new JSONObject(jsonStr);
                SharedPreferences prefs = getSharedPreferences(SingularityWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
                SharedPreferences.Editor editor = prefs.edit();

                if (obj.has("streak")) {
                    editor.putInt(SingularityWidgetProvider.PREF_STREAK, obj.optInt("streak", 0));
                }
                if (obj.has("progress")) {
                    editor.putString(SingularityWidgetProvider.PREF_PROGRESS, obj.optString("progress"));
                }
                if (obj.has("notification_hook")) {
                    editor.putString("notification_hook", obj.optString("notification_hook"));
                }
                if (obj.has("notification_tip")) {
                    editor.putString("notification_tip", obj.optString("notification_tip"));
                }
                if (obj.has("locale")) {
                    editor.putString("app_locale", obj.optString("locale", "en"));
                }
                if (obj.has("skin")) {
                    editor.putString(SingularityWidgetProvider.PREF_SKIN, obj.optString("skin"));
                    editor.putString(SingularityWidgetProvider.PREF_ACCENT, obj.optString("accent"));
                }
                if (obj.has("level")) {
                    editor.putInt(SingularityWidgetProvider.PREF_LEVEL, obj.optInt("level", 1));
                }
                if (obj.has("cefr_level")) {
                    editor.putString(SingularityWidgetProvider.PREF_CEFR_LEVEL, obj.optString("cefr_level", "A1"));
                }
                if (obj.has("guide_tier")) {
                    editor.putInt(SingularityWidgetProvider.PREF_GUIDE_TIER, obj.optInt("guide_tier", 1));
                }
                if (obj.has("reviews_count")) {
                    editor.putInt(SingularityWidgetProvider.PREF_REVIEWS_COUNT, obj.optInt("reviews_count", 0));
                }
                if (obj.has("completed_quests")) {
                    editor.putInt(SingularityWidgetProvider.PREF_COMPLETED_QUESTS, obj.optInt("completed_quests", 0));
                }
                if (obj.has("quests_total")) {
                    editor.putInt(SingularityWidgetProvider.PREF_QUESTS_TOTAL, obj.optInt("quests_total", 3));
                }
                if (obj.has("quests")) {
                    editor.putString(SingularityWidgetProvider.PREF_QUESTS_JSON, obj.getJSONArray("quests").toString());
                }
                if (obj.has("words")) {
                    editor.putString(SingularityWidgetProvider.PREF_CUSTOM_WORDS_JSON, obj.getJSONArray("words").toString());
                }
                if (obj.has("word")) {
                    editor.putString(SingularityWidgetProvider.PREF_WORD, obj.optString("word"));
                    editor.putString(SingularityWidgetProvider.PREF_PHONETIC, obj.optString("phonetic", ""));
                    editor.putString(SingularityWidgetProvider.PREF_MEANING, obj.optString("meaning", ""));
                    editor.putString(SingularityWidgetProvider.PREF_EXAMPLE, obj.optString("example", ""));
                    String tagsVal = obj.optString("tags", "").trim();
                    if (!tagsVal.isEmpty()) {
                        editor.putString(SingularityWidgetProvider.PREF_TAGS, tagsVal);
                    } else {
                        editor.remove(SingularityWidgetProvider.PREF_TAGS);
                    }
                }
                editor.apply();

                SingularityWidgetProvider.updateAllWidgets(MainActivity.this);
            } catch (Exception e) {
                Log.e(TAG, "Error updating widget data from JS", e);
            }
        }

        @JavascriptInterface
        public int consumeWidgetQuizScore() {
            SharedPreferences prefs = getSharedPreferences(SingularityWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE);
            int pending = prefs.getInt(SingularityWidgetProvider.PREF_QUIZ_PENDING_SCORE, 0);
            if (pending > 0) {
                prefs.edit().putInt(SingularityWidgetProvider.PREF_QUIZ_PENDING_SCORE, 0).apply();
            }
            return pending;
        }

        @JavascriptInterface
        public void postNotification(String title, String body, String route) {
            NotificationHelper.showNotification(MainActivity.this, title, body, route);
        }

        @JavascriptInterface
        public void scheduleNotification(String title, String body, String route, long delayMs) {
            try {
                getSharedPreferences(SingularityWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putLong("last_js_scheduled_reminder", System.currentTimeMillis())
                    .apply();
            } catch (Exception ignored) {}
            NotificationHelper.scheduleNotification(MainActivity.this, title, body, route, delayMs);
        }

        /** Settings > notifications: the switch, the daily time (HH:MM) and the last day studied. */
        @JavascriptInterface
        public void setReminderPrefs(boolean enabled, String time, String lastStudyDay) {
            getSharedPreferences(SingularityWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putBoolean(NotificationHelper.PREF_REMINDERS_ENABLED, enabled)
                .putString(NotificationHelper.PREF_REMINDER_TIME, time)
                .putString(NotificationHelper.PREF_LAST_STUDY_DAY, lastStudyDay)
                .apply();
            NotificationHelper.scheduleCircadianCadence(MainActivity.this);
        }

        /** Lets the learner choose where to keep a backup. Answers through window.__onBackupSaved(ok). */
        @JavascriptInterface
        public void saveTextFile(final String name, String text) {
            try {
                // On disk, so it survives if Android closes the app while the picker is open
                FileOutputStream out = new FileOutputStream(pendingBackupFile());
                try {
                    out.write(text.getBytes("UTF-8"));
                } finally {
                    out.close();
                }
            } catch (Exception e) {
                Log.e(TAG, "Could not prepare backup", e);
                notifyBackupSaved(false);
                return;
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                        intent.addCategory(Intent.CATEGORY_OPENABLE);
                        intent.setType("application/json");
                        intent.putExtra(Intent.EXTRA_TITLE, name);
                        startActivityForResult(intent, SAVE_REQUEST);
                    } catch (Exception e) {
                        Log.e(TAG, "No app can save files", e);
                        notifyBackupSaved(false);
                    }
                }
            });
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    checkAndRequestNotificationPermission();
                }
            });
        }

        @JavascriptInterface
        public boolean hasNotificationPermission() {
            if (Build.VERSION.SDK_INT >= 33) {
                return checkSelfPermission("android.permission.POST_NOTIFICATIONS") == android.content.pm.PackageManager.PERMISSION_GRANTED;
            }
            return true;
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            try {
                Intent intent = new Intent();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    intent.setAction(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                    intent.putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName());
                } else {
                    intent.setAction(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.parse("package:" + getPackageName()));
                }
                startActivity(intent);
            } catch (Exception e) {
                Log.e(TAG, "Error opening notification settings", e);
            }
        }

        @JavascriptInterface
        public boolean isTtsAvailable() {
            return true;
        }

        @JavascriptInterface
        public void speakText(String text, String langTag, float rate, float pitch, String utteranceId) {
            speakNative(text, langTag, rate, pitch, utteranceId);
        }

        @JavascriptInterface
        public void stopSpeak() {
            stopNativeSpeak();
        }

        @JavascriptInterface
        public boolean isSpeechInputAvailable() {
            return hearsOnDevice() || SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
        }

        @JavascriptInterface
        public boolean hearsOnDevice() {
            return ears.supported();
        }

        @JavascriptInterface
        public void startListening(final String lang, final String id) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    stopRecognizer();
                    listeningId = id;
                    listeningLang = lang;
                    if (checkSelfPermission("android.permission.RECORD_AUDIO") == PackageManager.PERMISSION_GRANTED) {
                        startRecognizer();
                    } else {
                        requestPermissions(new String[]{"android.permission.RECORD_AUDIO"}, PERMISSION_REQUEST_SPEECH);
                    }
                }
            });
        }

        @JavascriptInterface
        public void stopListening() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    stopRecognizer();
                }
            });
        }

        /** Miss Owl has voices of her own here, whatever phone voice was picked for the lessons. */
        @JavascriptInterface
        public boolean hasOwlVoice() {
            return voice.speaks("vi");
        }

        @JavascriptInterface
        public void warmOwlVoice() {
            voice.warm();
        }

        @JavascriptInterface
        public void prepareAsOwl(String text, String langTag, float rate, int who) {
            if (voice.speaks(langTag)) voice.prepare(text, langTag, rate, who);
        }

        @JavascriptInterface
        public void speakAsOwl(String text, String langTag, float rate, int who, String utteranceId) {
            synchronized (ttsLock) {
                activeUtteranceId = utteranceId;
                if (!voice.speaks(langTag)) speakWithPhone(text, langTag, rate, 1f, utteranceId);
                else speakOnDevice(text, langTag, rate, 1f, who, utteranceId);
            }
        }

        @JavascriptInterface
        public String getTtsInfo() {
            synchronized (ttsLock) {
                if (tts == null && !ttsInitializing) {
                    initNativeTts();
                }
                if (!ttsReady || tts == null) {
                    return "{\"ready\":false,\"engine\":\"" + activeTtsEngine + "\",\"voices\":[]}";
                }
                String pref = getPreferredTtsVoice();
                org.json.JSONObject obj = TtsVoiceHelper.buildTtsInfoJson(tts, activeTtsEngine, pref);
                try {
                    obj.put("ready", true);
                    if (pref.isEmpty() && voice.speaks("en")) obj.put("engine", "Supertonic");
                } catch (Exception ignored) {}
                return obj.toString();
            }
        }

        @JavascriptInterface
        public void setPreferredTtsVoice(String voiceName) {
            String clean = voiceName != null ? voiceName.trim() : "";
            getSharedPreferences(SingularityWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(TtsVoiceHelper.PREF_TTS_VOICE, clean)
                .apply();
            synchronized (ttsLock) {
                lastAppliedTtsLang = null;
                lastAppliedPreferredVoice = null;
                if (ttsReady && tts != null) {
                    TtsVoiceHelper.applyBestVoice(tts, pendingLang, clean);
                }
                // A voice picked by hand belongs to the phone's engine; Auto goes back to the app's own
                if (!clean.isEmpty()) voice.free();
            }
        }

        @JavascriptInterface
        public boolean openTtsSettings() {
            try {
                Intent intent = new Intent("com.android.settings.TTS_SETTINGS");
                intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return true;
            } catch (Exception e) {
                Log.e(TAG, "Error opening Android TTS settings", e);
                return false;
            }
        }
    }

    /** Tells the page about Cô Cú's model and pack. */
    private void sendOwl(String id, String type, String text) {
        final String js = "try{window.__onOwlModel&&window.__onOwlModel(" + org.json.JSONObject.quote(id) + ","
            + org.json.JSONObject.quote(type) + "," + org.json.JSONObject.quote(text) + ");}catch(e){}";
        runOnUiThread(() -> { if (webView != null) webView.evaluateJavascript(js, null); });
    }

    private File pendingBackupFile() {
        return new File(getCacheDir(), "pending-backup.json");
    }

    private void finishBackup(Uri target) {
        File source = pendingBackupFile();
        boolean ok = false;
        if (target != null && source.exists()) {
            try {
                InputStream in = new FileInputStream(source);
                OutputStream out = getContentResolver().openOutputStream(target);
                if (out != null) {
                    try {
                        byte[] buf = new byte[8192];
                        int n;
                        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                        out.flush();
                        ok = true;
                    } finally {
                        out.close();
                    }
                }
                in.close();
            } catch (Exception e) {
                ok = false;
                Log.e(TAG, "Backup could not be written", e);
            }
        }
        source.delete();
        notifyBackupSaved(ok);
    }

    private void notifyBackupSaved(final boolean ok) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (webView != null) {
                    webView.evaluateJavascript("try{window.__onBackupSaved&&window.__onBackupSaved(" + ok + ");}catch(e){}", null);
                }
            }
        });
    }

    private String getPreferredTtsVoice() {
        return getSharedPreferences(SingularityWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            .getString(TtsVoiceHelper.PREF_TTS_VOICE, "");
    }

    /** Reads with the app's own voice; the phone's engine takes over when it fails. */
    private void speakOnDevice(String text, String langTag, float rate, float pitch, int who, String id) {
        synchronized (ttsLock) {
            pendingText = null;
            pendingUtteranceId = null;
            if (tts != null && ttsReady) {
                try { tts.stop(); } catch (Exception ignored) {}
            }
            voice.speak(text, langTag, rate, pitch, who, type -> {
                if ("error".equals(type)) speakWithPhone(text, langTag, rate, pitch, id);
                else notifyTtsEvent(id, type);
            });
        }
    }

    private void initNativeTts() {
        initNativeTtsInternal(true);
    }

    private void initNativeTtsInternal(final boolean preferGoogle) {
        synchronized (ttsLock) {
            if (tts != null || ttsInitializing) return;
            ttsInitializing = true;
            final boolean usingGoogle = preferGoogle && TtsVoiceHelper.isPackageInstalled(getApplicationContext(), TtsVoiceHelper.GOOGLE_TTS_PACKAGE);
            ttsTriedGoogle = usingGoogle;
            activeTtsEngine = usingGoogle ? TtsVoiceHelper.GOOGLE_TTS_PACKAGE : "system-default";
            tts = TtsVoiceHelper.createEngine(getApplicationContext(), new TextToSpeech.OnInitListener() {
                @Override
                public void onInit(int status) {
                    String queuedText = null;
                    String queuedLang = null;
                    float queuedRate = 1.0f;
                    float queuedPitch = 1.0f;
                    String queuedId = null;
                    boolean shouldFallbackToSystem = false;

                    synchronized (ttsLock) {
                        ttsInitializing = false;
                        if (status == TextToSpeech.SUCCESS && tts != null) {
                            ttsReady = true;
                            TtsVoiceHelper.configureAudioAttributes(tts);
                            lastAppliedTtsLang = null;
                            lastAppliedPreferredVoice = null;
                            try {
                                String realEngine = tts.getDefaultEngine();
                                if (!usingGoogle && realEngine != null && !realEngine.isEmpty()) {
                                    activeTtsEngine = realEngine;
                                }
                            } catch (Exception ignored) {}
                            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                                @Override
                                public void onStart(String utteranceId) {
                                    notifyTtsEvent(utteranceId, "start");
                                }

                                @Override
                                public void onDone(String utteranceId) {
                                    notifyTtsEvent(utteranceId, "end");
                                }

                                @Override
                                public void onError(String utteranceId) {
                                    notifyTtsEvent(utteranceId, "error");
                                }

                                @Override
                                public void onError(String utteranceId, int errorCode) {
                                    notifyTtsEvent(utteranceId, "error");
                                }
                            });
                            if (pendingText != null) {
                                queuedText = pendingText;
                                queuedLang = pendingLang;
                                queuedRate = pendingRate;
                                queuedPitch = pendingPitch;
                                queuedId = pendingUtteranceId;
                                pendingText = null;
                                pendingUtteranceId = null;
                            }
                        } else if (usingGoogle) {
                            // Google TTS failed to bind; fall back to system default TTS engine
                            ttsReady = false;
                            if (tts != null) {
                                try { tts.shutdown(); } catch (Exception ignored) {}
                                tts = null;
                            }
                            shouldFallbackToSystem = true;
                        } else {
                            ttsReady = false;
                            if (pendingUtteranceId != null) {
                                queuedId = pendingUtteranceId;
                                pendingText = null;
                                pendingUtteranceId = null;
                            }
                        }
                    }

                    if (shouldFallbackToSystem) {
                        initNativeTtsInternal(false);
                        return;
                    }
                    if (queuedText != null) {
                        speakWithPhone(queuedText, queuedLang, queuedRate, queuedPitch, queuedId);
                    } else if (queuedId != null) {
                        notifyTtsEvent(queuedId, "error");
                    }
                }
            }, preferGoogle);
        }
    }

    private void notifyTtsEvent(final String utteranceId, final String eventType) {
        if (utteranceId == null || webView == null) return;
        synchronized (ttsLock) {
            if (("end".equals(eventType) || "error".equals(eventType))
                    && activeUtteranceId != null
                    && !utteranceId.equals(activeUtteranceId)) {
                return;
            }
            if ("end".equals(eventType) || "error".equals(eventType)) {
                if (utteranceId.equals(activeUtteranceId)) {
                    activeUtteranceId = null;
                }
            }
        }
        final String safeId = utteranceId.replaceAll("[^a-zA-Z0-9_-]", "");
        final String safeEvt = eventType.replaceAll("[^a-zA-Z0-9_-]", "");
        final String js = "try{window.__onNativeTtsEvent&&window.__onNativeTtsEvent('" + safeId + "','" + safeEvt + "');}catch(e){}";
        webView.post(new Runnable() {
            @Override
            public void run() {
                if (webView != null) {
                    webView.evaluateJavascript(js, null);
                }
            }
        });
    }

    private void applyTtsLocale(TextToSpeech engine, String langTag) {
        String normLang = (langTag != null && !langTag.trim().isEmpty()) ? langTag.trim() : "en-US";
        String prefVoice = getPreferredTtsVoice();
        if (normLang.equals(lastAppliedTtsLang) && prefVoice.equals(lastAppliedPreferredVoice)) {
            return;
        }
        TtsVoiceHelper.applyBestVoice(engine, normLang, prefVoice);
        lastAppliedTtsLang = normLang;
        lastAppliedPreferredVoice = prefVoice;
    }

    private void speakNative(String text, String langTag, float rate, float pitch, String utteranceId) {
        final String safeId = (utteranceId != null && !utteranceId.isEmpty())
            ? utteranceId
            : ("nat_" + System.currentTimeMillis());

        if (text == null || text.trim().isEmpty()) {
            synchronized (ttsLock) {
                activeUtteranceId = safeId;
            }
            notifyTtsEvent(safeId, "end");
            return;
        }

        float clampedRate = Math.max(0.25f, Math.min(3.0f, rate > 0f ? rate : 1.0f));
        float clampedPitch = Math.max(0.5f, Math.min(2.0f, pitch > 0f ? pitch : 1.0f));

        synchronized (ttsLock) {
            activeUtteranceId = safeId;
            if (getPreferredTtsVoice().isEmpty() && voice.speaks(langTag)) {
                speakOnDevice(text, langTag, clampedRate, clampedPitch, 0, safeId);
            } else {
                speakWithPhone(text, langTag, clampedRate, clampedPitch, safeId);
            }
        }
    }

    /** Google's engine or the phone's default one. */
    private void speakWithPhone(String text, String langTag, float rate, float pitch, String safeId) {
        synchronized (ttsLock) {
            voice.stop();
            if (!ttsReady || tts == null) {
                pendingText = text;
                pendingLang = langTag;
                pendingRate = rate;
                pendingPitch = pitch;
                pendingUtteranceId = safeId;
                initNativeTts();
                return;
            }
            try {
                applyTtsLocale(tts, langTag);
                tts.setSpeechRate(rate);
                tts.setPitch(pitch);
                if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, safeId) != TextToSpeech.SUCCESS) {
                    notifyTtsEvent(safeId, "error");
                }
            } catch (Exception e) {
                Log.e(TAG, "Native TTS speak failed", e);
                notifyTtsEvent(safeId, "error");
            }
        }
    }

    /** Tells the page what was heard. type: partial, final or error (denied, silent, failed). */
    private void notifySpeech(String type, String text) {
        if (webView == null || listeningId == null) return;
        String js = "try{window.__onNativeSpeech&&window.__onNativeSpeech("
            + org.json.JSONObject.quote(listeningId) + "," + org.json.JSONObject.quote(type) + ","
            + org.json.JSONObject.quote(text) + ");}catch(e){}";
        if (!"partial".equals(type)) listeningId = null;
        webView.evaluateJavascript(js, null);
    }

    private void stopRecognizer() {
        listeningId = null;
        ears.stop();
        if (recognizer == null) return;
        try {
            recognizer.destroy();
        } catch (Exception ignored) {}
        recognizer = null;
    }

    private static String firstResult(Bundle results) {
        java.util.ArrayList<String> heard = results == null ? null
            : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return heard == null || heard.isEmpty() || heard.get(0) == null ? "" : heard.get(0);
    }

    private void startRecognizer() {
        if (ears.supported()) {
            ears.start();
            return;
        }
        final SpeechRecognizer current;
        try {
            current = SpeechRecognizer.createSpeechRecognizer(this);
        } catch (Exception e) {
            Log.e(TAG, "Speech recognizer unavailable", e);
            notifySpeech("error", "failed");
            return;
        }
        recognizer = current;
        current.setRecognitionListener(new RecognitionListener() {
            // A recognizer that was replaced can still report
            private boolean stale() { return recognizer != current; }

            @Override public void onPartialResults(Bundle partial) {
                String text = firstResult(partial);
                if (!stale() && !text.isEmpty()) notifySpeech("partial", text);
            }

            @Override public void onResults(Bundle results) {
                if (stale()) return;
                String text = firstResult(results);
                if (text.isEmpty()) notifySpeech("error", "silent");
                else notifySpeech("final", text);
            }

            @Override public void onError(int error) {
                if (stale()) return;
                boolean silent = error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT;
                boolean denied = error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS;
                Log.d(TAG, "Speech recognition error " + error);
                notifySpeech("error", denied ? "denied" : silent ? "silent" : "failed");
            }

            @Override public void onReadyForSpeech(Bundle params) {}
            @Override public void onBeginningOfSpeech() {}
            @Override public void onRmsChanged(float rms) {}
            @Override public void onBufferReceived(byte[] buffer) {}
            @Override public void onEndOfSpeech() {}
            @Override public void onEvent(int type, Bundle params) {}
        });
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, listeningLang);
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        try {
            current.startListening(intent);
        } catch (Exception e) {
            Log.e(TAG, "Speech recognition did not start", e);
            notifySpeech("error", "failed");
        }
    }

    private void stopNativeSpeak() {
        synchronized (ttsLock) {
            activeUtteranceId = null;
            pendingText = null;
            pendingUtteranceId = null;
            voice.stop();
            if (tts != null && ttsReady) {
                try {
                    tts.stop();
                } catch (Exception ignored) {}
            }
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        setVolumeControlStream(AudioManager.STREAM_MUSIC);

        // Debug build only: lets Chrome DevTools attach to the WebView for testing
        WebView.setWebContentsDebuggingEnabled(true);

        webView = new WebView(this);
        setContentView(webView);

        pack = new OwlPack(this, new OwlPack.Host() {
            @Override
            public void send(String type, String text) { sendOwl("pack", type, text); }

            @Override
            public void beforeRemoval() {
                ears.free();
                voice.free();
            }
        });
        voice = new OwlVoice(pack, on -> { if (owlModel != null) owlModel.hold(on); });
        initNativeTts();

        // Auto-request POST_NOTIFICATIONS on Android 13+ (API 33+) so notifications are never silently blocked
        checkAndRequestNotificationPermission();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);   // localStorage holds all progress
        settings.setAllowFileAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);

        // Bridge to receive streak & vocabulary telemetry from the web app
        ears = new OwlEars(pack, this::notifySpeech);
        webView.addJavascriptInterface(new WidgetBridge(), "AndroidWidgetBridge");
        owlModel = new OwlModel(this, new OwlModel.Host() {
            @Override
            public void send(String id, String type, String text) { sendOwl(id, type, text); }

            @Override
            public void asked() {
                voice.warm();
            }

            @Override
            public void pickFile() {
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("*/*");
                try {
                    startActivityForResult(pick, MODEL_REQUEST);
                } catch (Exception e) {
                    Log.e(TAG, "No file picker", e);
                    send("import", "error", "failed");
                }
            }
        });
        webView.addJavascriptInterface(owlModel, "AndroidOwlModel");
        webView.addJavascriptInterface(pack, "AndroidOwlPack");

        // Keep every navigation inside the WebView (asset pages link to each other)
        webView.setWebViewClient(new WebViewClient() {
            // Android can kill the page to free memory; reopen it instead of crashing with it
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                Log.e(TAG, "WebView process ended; restarting the page");
                if (view == webView) {
                    webView = null;
                    view.destroy();
                    recreate();
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                String line = m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")";
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                    Log.e(TAG, line);
                } else {
                    Log.d(TAG, line);
                }
                return true;
            }

            // Needed for the profile import <input type="file">; a WebView does nothing without it
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    // createIntent() would use the page's ".json" as a MIME type, which no picker matches
                    Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                    pick.addCategory(Intent.CATEGORY_OPENABLE);
                    pick.setType("*/*");
                    startActivityForResult(pick, FILE_REQUEST);
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                if (request == null) return;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        boolean wantsAudio = false;
                        for (String res : request.getResources()) {
                            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                                wantsAudio = true;
                                break;
                            }
                        }
                        if (!wantsAudio) {
                            request.deny();
                            return;
                        }
                        if (checkSelfPermission("android.permission.RECORD_AUDIO") == PackageManager.PERMISSION_GRANTED) {
                            request.grant(request.getResources());
                        } else {
                            if (pendingAudioPermissionRequest != null) {
                                try { pendingAudioPermissionRequest.deny(); } catch (Exception ignored) {}
                            }
                            pendingAudioPermissionRequest = request;
                            requestPermissions(new String[]{"android.permission.RECORD_AUDIO"}, PERMISSION_REQUEST_AUDIO);
                        }
                    }
                });
            }
        });

        // Determine initial URL based on deep-link action or route extra
        String initialUrl = resolveInitialUrl(getIntent());
        webView.loadUrl(initialUrl);
    }

    private String resolveInitialUrl(Intent intent) {
        String defaultPage = "index.html";
        if (intent == null) return "file:///android_asset/" + defaultPage;
        String routeExtra = intent.getStringExtra("route");
        if (routeExtra != null && !routeExtra.isEmpty()) {
            return "file:///android_asset/index.html" + routeHash(routeExtra);
        }
        String action = intent.getAction();
        if (action != null) {
            if (SingularityWidgetProvider.ACTION_OPEN_VOCAB.equals(action)) {
                return "file:///android_asset/index.html#vocab";
            } else if (SingularityWidgetProvider.ACTION_OPEN_IELTS.equals(action)) {
                return "file:///android_asset/index.html"; // widgets placed before the update
            } else if (SingularityWidgetProvider.ACTION_OPEN_HABITS.equals(action)) {
                return "file:///android_asset/index.html#habits";
            } else if (SingularityWidgetProvider.ACTION_OPEN_QUIZ.equals(action)) {
                return "file:///android_asset/index.html#blitz";
            } else if (SingularityWidgetProvider.ACTION_OPEN_READING.equals(action)) {
                return "file:///android_asset/index.html#reading";
            } else if (SingularityWidgetProvider.ACTION_OPEN_WRITING.equals(action)) {
                return "file:///android_asset/index.html#writing";
            } else if (SingularityWidgetProvider.ACTION_OPEN_LISTENING.equals(action)) {
                return "file:///android_asset/index.html#listening";
            } else if (SingularityWidgetProvider.ACTION_OPEN_SPEAKING.equals(action)) {
                return "file:///android_asset/index.html#speaking";
            } else if (SingularityWidgetProvider.ACTION_OPEN_TREE.equals(action)) {
                return "file:///android_asset/index.html#tree";
            } else if (SingularityWidgetProvider.ACTION_OPEN_SKILLS.equals(action)) {
                return "file:///android_asset/index.html#skills";
            } else if (SingularityWidgetProvider.ACTION_OPEN_WORDS.equals(action)) {
                return "file:///android_asset/index.html#words";
            } else if (SingularityWidgetProvider.ACTION_OPEN_ME.equals(action)) {
                return "file:///android_asset/index.html#me";
            }
        }
        return "file:///android_asset/" + defaultPage;
    }

    /** '#route' from '#route', 'route' or an old 'page.html#route'. */
    private static String routeHash(String route) {
        int at = route.indexOf('#');
        if (at >= 0) return route.substring(at);
        return route.contains(".html") ? "" : "#" + route;
    }

    private void navigateToTarget(String targetPage, String targetHash) {
        if (webView == null) return;
        String currentUrl = webView.getUrl();
        final String safeHash = targetHash != null ? targetHash : "";
        if (currentUrl != null && currentUrl.contains(targetPage)) {
            // Already inside the requested HTML bundle; execute instant client-side route transition
            final String js = "try { " +
                "var t = '" + safeHash.replace("'", "\\'") + "'; " +
                "if (window.location.hash === t) { window.dispatchEvent(new Event('hashchange')); } " +
                "else { window.location.hash = t; } " +
                "} catch (e) { window.location.hash = '" + safeHash.replace("'", "\\'") + "'; }";
            webView.post(new Runnable() {
                @Override
                public void run() {
                    webView.evaluateJavascript(js, null);
                }
            });
        } else {
            // Not on the app page yet; perform full load
            webView.loadUrl("file:///android_asset/" + targetPage + safeHash);
        }
    }

    private void handleNavigationIntent(Intent intent) {
        if (intent == null || webView == null) return;
        String routeExtra = intent.getStringExtra("route");
        if (routeExtra != null && !routeExtra.isEmpty()) {
            navigateToTarget("index.html", routeHash(routeExtra));
            return;
        }

        String action = intent.getAction();
        if (action != null) {
            if (SingularityWidgetProvider.ACTION_OPEN_VOCAB.equals(action)) {
                navigateToTarget("index.html", "#vocab");
            } else if (SingularityWidgetProvider.ACTION_OPEN_IELTS.equals(action)) {
                navigateToTarget("index.html", "#tree");
            } else if (SingularityWidgetProvider.ACTION_OPEN_HABITS.equals(action)) {
                navigateToTarget("index.html", "#habits");
            } else if (SingularityWidgetProvider.ACTION_OPEN_QUIZ.equals(action)) {
                navigateToTarget("index.html", "#blitz");
            } else if (SingularityWidgetProvider.ACTION_OPEN_READING.equals(action)) {
                navigateToTarget("index.html", "#reading");
            } else if (SingularityWidgetProvider.ACTION_OPEN_WRITING.equals(action)) {
                navigateToTarget("index.html", "#writing");
            } else if (SingularityWidgetProvider.ACTION_OPEN_LISTENING.equals(action)) {
                navigateToTarget("index.html", "#listening");
            } else if (SingularityWidgetProvider.ACTION_OPEN_SPEAKING.equals(action)) {
                navigateToTarget("index.html", "#speaking");
            } else if (SingularityWidgetProvider.ACTION_OPEN_TREE.equals(action)) {
                navigateToTarget("index.html", "#tree");
            } else if (SingularityWidgetProvider.ACTION_OPEN_SKILLS.equals(action)) {
                navigateToTarget("index.html", "#skills");
            } else if (SingularityWidgetProvider.ACTION_OPEN_WORDS.equals(action)) {
                navigateToTarget("index.html", "#words");
            } else if (SingularityWidgetProvider.ACTION_OPEN_ME.equals(action)) {
                navigateToTarget("index.html", "#me");
            }
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleNavigationIntent(intent);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == MODEL_REQUEST && resultCode == RESULT_OK && data != null) {
            owlModel.importFrom(data.getData());
        }
        if (requestCode == SAVE_REQUEST) {
            finishBackup(resultCode == RESULT_OK && data != null ? data.getData() : null);
        }
        if (requestCode == FILE_REQUEST && filePathCallback != null) {
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null && data.getDataString() != null) {
                result = new Uri[] { Uri.parse(data.getDataString()) };
            }
            filePathCallback.onReceiveValue(result);
            filePathCallback = null;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript(
                "(function(){ return typeof window.__handleNativeBack === 'function' ? window.__handleNativeBack() : false; })()",
                value -> {
                    if ("true".equals(value)) {
                        return;
                    }
                    runOnUiThread(() -> {
                        long now = SystemClock.elapsedRealtime();
                        if (now - lastBackPressMs <= 2000L) {
                            MainActivity.super.onBackPressed();
                        } else {
                            lastBackPressMs = now;
                            webView.evaluateJavascript(
                                "(function(){ if (typeof window.__showExitBackToast === 'function') window.__showExitBackToast(); })()",
                                null
                            );
                        }
                    });
                }
            );
            return;
        }
        super.onBackPressed();
    }

    private void checkAndRequestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, PERMISSION_REQUEST_NOTIFICATIONS);
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == PERMISSION_REQUEST_NOTIFICATIONS) {
            if (grantResults.length > 0 && grantResults[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                NotificationHelper.createChannel(this);
                NotificationHelper.scheduleCircadianCadence(this);
                Log.d(TAG, "POST_NOTIFICATIONS granted by user");
            } else {
                Log.d(TAG, "POST_NOTIFICATIONS denied by user");
            }
        } else if (requestCode == PERMISSION_REQUEST_SPEECH) {
            // The learner may have closed the talk while the question was open
            if (listeningId == null) return;
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) startRecognizer();
            else notifySpeech("error", "denied");
        } else if (requestCode == PERMISSION_REQUEST_AUDIO) {
            if (pendingAudioPermissionRequest != null) {
                if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                    pendingAudioPermissionRequest.grant(pendingAudioPermissionRequest.getResources());
                } else {
                    pendingAudioPermissionRequest.deny();
                }
                pendingAudioPermissionRequest = null;
            }
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        // Also runs while Android asks for the microphone, before a recognizer exists
        if (recognizer != null || ears.listening()) {
            notifySpeech("error", "silent");
            stopRecognizer();
        }
        if (webView != null) webView.onPause();
        NotificationHelper.scheduleInactivityReminder(this);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
        NotificationHelper.cancelPendingReminders(this);
        NotificationHelper.scheduleCircadianCadence(this);
        if (webView != null) {
            webView.post(new Runnable() {
                @Override
                public void run() {
                    if (webView != null) {
                        webView.evaluateJavascript("try{window.dispatchEvent(new Event('es:resume'));}catch(e){}", null);
                    }
                }
            });
        }
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (owlModel != null) owlModel.onHidden();
        ears.free();
        voice.free();
    }

    /** From Android 14 on, only the background levels arrive. */
    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        // Hiding the app also calls this; onStop deals with that
        if (level != TRIM_MEMORY_RUNNING_CRITICAL && level < TRIM_MEMORY_BACKGROUND) return;
        if (owlModel != null) owlModel.onLowMemory();
        if (ears != null && !ears.listening()) ears.free();
        if (voice != null && level >= TRIM_MEMORY_BACKGROUND) voice.free();
    }

    @Override
    protected void onDestroy() {
        stopRecognizer();
        ears.free();
        if (owlModel != null) owlModel.onDestroy();
        synchronized (ttsLock) {
            activeUtteranceId = null;
            pendingText = null;
            pendingUtteranceId = null;
            ttsReady = false;
            voice.free();
            if (tts != null) {
                try {
                    tts.stop();
                    tts.shutdown();
                } catch (Exception ignored) {}
                tts = null;
            }
        }
        super.onDestroy();
    }
}
