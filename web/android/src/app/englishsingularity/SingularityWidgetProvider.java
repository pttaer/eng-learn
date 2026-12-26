package app.englishsingularity;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.ArrayMap;
import android.util.SizeF;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.RemoteViews;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Offline home screen widget. Every size has one task, learning the word on it:
 * small sizes show the word, larger ones add its sound, meaning and example, and the largest
 * one can swap the word for a three-option quiz. Everything else is one tap away, in the app.
 */
public class SingularityWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "singularity_widget_prefs";
    public static final String PREF_STREAK = "streak";
    public static final String PREF_PROGRESS = "progress_text";
    public static final String PREF_WORD = "custom_word";
    public static final String PREF_PHONETIC = "custom_phonetic";
    public static final String PREF_MEANING = "custom_meaning";
    public static final String PREF_EXAMPLE = "custom_example";
    public static final String PREF_TAGS = "custom_tags";
    public static final String PREF_WORD_INDEX = "word_rotation_index";
    public static final String PREF_ACTIVE_TAB = "expanded_active_tab";
    private static final int TAB_WORD = 0;
    private static final int TAB_QUIZ = 1;
    public static final String PREF_QUIZ_INDEX = "widget_quiz_index";
    public static final String PREF_QUIZ_SELECTED = "widget_quiz_selected";
    public static final String PREF_QUIZ_SCORE = "widget_quiz_score";
    public static final String PREF_QUIZ_PENDING_SCORE = "widget_quiz_pending_score";
    public static final String PREF_LEVEL = "player_level";
    public static final String PREF_COMPLETED_QUESTS = "completed_quests_count";
    public static final String PREF_QUESTS_TOTAL = "quests_total_count";
    public static final String PREF_QUESTS_JSON = "daily_quests_json";
    public static final String PREF_CUSTOM_WORDS_JSON = "custom_words_json";
    public static final String PREF_CEFR_LEVEL = "cefr_level";
    public static final String PREF_GUIDE_TIER = "guide_tier";
    public static final String PREF_REVIEWS_COUNT = "reviews_count";
    public static final String PREF_SKIN = "app_skin";
    public static final String PREF_ACCENT = "app_accent";

    /** One word, as the web app sends it or from the built-in list. */
    private static class Word {
        final String word, phonetic, definition, vietnamese, example;

        Word(String word, String phonetic, String definition, String vietnamese, String example) {
            this.word = word;
            this.phonetic = phonetic;
            this.definition = definition;
            this.vietnamese = vietnamese;
            this.example = example;
        }

        String gloss(boolean isVi) {
            return isVi && !vietnamese.isEmpty() ? vietnamese : definition;
        }

        /** The IPA line. Phrases carry a level and category there instead, which is no help here. */
        String ipa() {
            return phonetic.startsWith("/") ? phonetic : "";
        }
    }

    /** The learner's own queue, or the built-in list until the app has been opened once. */
    private static List<Word> loadWords(SharedPreferences prefs) {
        List<Word> words = new ArrayList<>();
        try {
            org.json.JSONArray arr = new org.json.JSONArray(prefs.getString(PREF_CUSTOM_WORDS_JSON, "[]"));
            for (int i = 0; i < arr.length(); i++) {
                org.json.JSONObject o = arr.getJSONObject(i);
                // "meaning" can hold both languages: "definition, blank line, flag, Vietnamese"
                String[] both = o.optString("meaning", "").split("🇻🇳", 2);
                String definition = o.optString("definition", "").trim();
                String vietnamese = o.optString("vietnamese", "").trim();
                if (definition.isEmpty()) definition = both[0].trim();
                if (vietnamese.isEmpty() && both.length > 1) vietnamese = both[1].trim();
                if (definition.isEmpty()) definition = vietnamese;
                String word = o.optString("word", "").trim();
                if (word.isEmpty() || definition.isEmpty()) continue;
                words.add(new Word(word, o.optString("phonetic", "").trim(), definition, vietnamese, unquote(o.optString("example", ""))));
            }
        } catch (Exception ignored) {}
        return words.isEmpty() ? builtInWords() : words;
    }

    private static List<Word> builtInWords() {
        List<Word> words = new ArrayList<>();
        for (String[] w : OFFLINE_WORDS) words.add(new Word(w[0], w[1], w[2], w[4], unquote(w[3])));
        return words;
    }

    private static Word wordAt(List<Word> words, int index) {
        return words.get(Math.floorMod(index, words.size()));
    }

    private static String unquote(String text) {
        return text.replaceAll("[“”\"]", "").trim();
    }

    public static final String ACTION_NEXT_WORD = "app.englishsingularity.ACTION_NEXT_WORD";
    public static final String ACTION_SPEAK_WORD = "app.englishsingularity.ACTION_SPEAK_WORD";
    public static final String ACTION_SELECT_TAB = "app.englishsingularity.ACTION_SELECT_TAB";
    public static final String ACTION_ANSWER_QUIZ = "app.englishsingularity.ACTION_ANSWER_QUIZ";
    public static final String ACTION_NEXT_QUIZ = "app.englishsingularity.ACTION_NEXT_QUIZ";
    public static final String ACTION_OPEN_VOCAB = "app.englishsingularity.ACTION_OPEN_VOCAB";
    public static final String ACTION_OPEN_IELTS = "app.englishsingularity.ACTION_OPEN_IELTS";
    public static final String ACTION_OPEN_READING = "app.englishsingularity.ACTION_OPEN_READING";
    public static final String ACTION_OPEN_WRITING = "app.englishsingularity.ACTION_OPEN_WRITING";
    public static final String ACTION_OPEN_LISTENING = "app.englishsingularity.ACTION_OPEN_LISTENING";
    public static final String ACTION_OPEN_SPEAKING = "app.englishsingularity.ACTION_OPEN_SPEAKING";
    public static final String ACTION_OPEN_HABITS = "app.englishsingularity.ACTION_OPEN_HABITS";
    public static final String ACTION_OPEN_QUIZ = "app.englishsingularity.ACTION_OPEN_QUIZ";
    public static final String ACTION_OPEN_TREE = "app.englishsingularity.ACTION_OPEN_TREE";
    public static final String ACTION_OPEN_SKILLS = "app.englishsingularity.ACTION_OPEN_SKILLS";
    public static final String ACTION_OPEN_WORDS = "app.englishsingularity.ACTION_OPEN_WORDS";
    public static final String ACTION_OPEN_ME = "app.englishsingularity.ACTION_OPEN_ME";

    private static PendingIntent createActivityPendingIntent(Context context, String action, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction(action);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    // Built-in words, for before the app has been opened: word, IPA, meaning, example, Vietnamese
    private static final String[][] OFFLINE_WORDS = {
        {
            "Ephemeral",
            "/ɪˈfem.ər.əl/ • adj",
            "Lasting for only a very short time; transient or fleeting.",
            "“Fame in the digital era is intensely ephemeral, vanishing as swiftly as it emerges.”",
            "Ngắn ngủi, chóng qua"
        },
        {
            "Ubiquitous",
            "/juːˈbɪk.wɪ.təs/ • adj",
            "Present, appearing, or found everywhere simultaneously.",
            "“Mobile devices have become ubiquitous in daily modern life.”",
            "Có ở khắp nơi"
        },
        {
            "Paradigm",
            "/ˈpær.ə.daɪm/ • n",
            "A typical example, pattern, model, or conceptual framework.",
            "“The shift marked an entirely new paradigm in economic thought.”",
            "Mô hình, khuôn mẫu"
        },
        {
            "Salient",
            "/ˈseɪ.li.ənt/ • adj",
            "Most noticeable, prominent, or of pivotal importance.",
            "“She highlighted the salient features of the academic proposal.”",
            "Nổi bật nhất, đáng chú ý nhất"
        },
        {
            "Mitigate",
            "/ˈmɪt.ɪ.ɡeɪt/ • v",
            "Make less severe, serious, painful, or damaging.",
            "“Stringent safeguards mitigate systemic failure risk.”",
            "Làm nhẹ bớt, giảm bớt"
        },
        {
            "Juxtapose",
            "/ˌdʒʌk.stəˈpəʊz/ • v",
            "Place close together for contrasting effect.",
            "“The essay juxtaposes urban decay and modern high-tech.”",
            "Đặt cạnh nhau để so sánh"
        },
        {
            "Plausible",
            "/ˈplɔː.zə.bəl/ • adj",
            "Reasonable or probable; having an appearance of truth.",
            "“The investigator offered a plausible explanation for the anomaly.”",
            "Nghe hợp lý, có thể đúng"
        },
        {
            "Exacerbate",
            "/ɪɡˈzæs.ə.beɪt/ • v",
            "Make a problem, bad situation, or negative feeling worse.",
            "“Budget cutbacks will exacerbate the existing labor shortage.”",
            "Làm cho tệ hơn"
        },
        {
            "Proponent",
            "/prəˈpəʊ.nənt/ • n",
            "A person who advocates a theory, proposal, or course of action.",
            "“He was an articulate proponent of sustainable clean energy.”",
            "Người ủng hộ"
        },
        {
            "Comprehensive",
            "/ˌkɒm.prɪˈhen.sɪv/ • adj",
            "Including or dealing with all or nearly all aspects of something.",
            "“The research paper provides a comprehensive review of the empirical data.”",
            "Đầy đủ, bao quát"
        },
        {
            "Pragmatic",
            "/præɡˈmæt.ɪk/ • adj",
            "Dealing with things sensibly and realistically based on practical results.",
            "“They adopted a pragmatic approach to resolve the complex dilemma.”",
            "Thực tế, thực dụng"
        },
        {
            "Ambivalent",
            "/æmˈbɪv.ə.lənt/ • adj",
            "Having mixed feelings or contradictory ideas about something.",
            "“Many scholars remain ambivalent about the rapid proliferation of AI.”",
            "Lưỡng lự, vừa thích vừa không"
        },
        {
            "Conundrum",
            "/kəˈnʌn.drəm/ • n",
            "A confusing and difficult problem or question.",
            "“Balancing economic growth with conservation is a major policy conundrum.”",
            "Vấn đề khó giải"
        },
        {
            "Resilient",
            "/rɪˈzɪl.jənt/ • adj",
            "Able to withstand or recover quickly from difficult conditions.",
            "“The local ecosystem proved remarkably resilient against severe droughts.”",
            "Kiên cường, mau hồi phục"
        },
        {
            "Tenacious",
            "/təˈneɪ.ʃəs/ • adj",
            "Tending to keep a firm hold of something; clinging or determined.",
            "“Her tenacious defense of human rights earned international acclaim.”",
            "Kiên trì, không bỏ cuộc"
        },
        {
            "Scrutinize",
            "/ˈskruː.tɪ.naɪz/ • v",
            "Examine or inspect closely and thoroughly.",
            "“Regulators must rigorously scrutinize the bank's internal transactions.”",
            "Xem xét kỹ"
        }
    };

    /**
     * Internal singleton TTS engine for instant home-screen word pronunciation.
     */
    static class WidgetTtsManager {
        private static TextToSpeech tts;
        private static String pendingWord;
        private static boolean isInitializing = false;
        private static volatile Runnable currentCallback = null;

        private static void setupUtteranceListener(TextToSpeech engine) {
            engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override
                public void onStart(String utteranceId) {}

                @Override
                public void onDone(String utteranceId) {
                    dispatchFinish();
                }

                @Override
                public void onError(String utteranceId) {
                    dispatchFinish();
                }

                @Deprecated
                public void onError(String utteranceId, int errorCode) {
                    dispatchFinish();
                }
            });
        }

        private static synchronized void dispatchFinish() {
            Runnable cb = currentCallback;
            if (cb != null) {
                currentCallback = null;
                cb.run();
            }
        }

        private static void speakText(TextToSpeech engine, String text, Runnable callback) {
            currentCallback = callback;
            String utteranceId = "singularity_widget_audio_" + System.currentTimeMillis();
            engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId);
        }

        public static synchronized void speak(Context context, final String text, final PendingResult pendingResult) {
            final AtomicBoolean isFinished = new AtomicBoolean(false);
            final Runnable safeFinish = () -> {
                if (pendingResult != null && isFinished.compareAndSet(false, true)) {
                    try {
                        pendingResult.finish();
                    } catch (Exception ignored) {}
                }
            };

            if (text == null || text.trim().isEmpty()) {
                safeFinish.run();
                return;
            }

            final Context appContext = context.getApplicationContext();

            // Safety timeout: ensure pendingResult is finished within 6s even if engine hangs
            if (pendingResult != null) {
                new Handler(Looper.getMainLooper()).postDelayed(safeFinish, 6000);
            }

            if (tts == null) {
                pendingWord = text;
                if (!isInitializing) {
                    isInitializing = true;
                    tts = TtsVoiceHelper.createEngine(appContext, status -> {
                        synchronized (WidgetTtsManager.class) {
                            isInitializing = false;
                            if (status == TextToSpeech.SUCCESS && tts != null) {
                                TtsVoiceHelper.configureAudioAttributes(tts);
                                String prefVoice = appContext
                                    .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                                    .getString(TtsVoiceHelper.PREF_TTS_VOICE, "");
                                TtsVoiceHelper.applyBestVoice(tts, "en-GB", prefVoice);
                                tts.setSpeechRate(0.95f);
                                setupUtteranceListener(tts);
                                if (pendingWord != null) {
                                    speakText(tts, pendingWord, safeFinish);
                                    pendingWord = null;
                                } else {
                                    safeFinish.run();
                                }
                            } else {
                                safeFinish.run();
                            }
                        }
                    }, true);
                }
            } else {
                speakText(tts, text, safeFinish);
            }
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int current = prefs.getInt(PREF_WORD_INDEX, 0);
        prefs.edit().putInt(PREF_WORD_INDEX, current + 1).apply();
        for (int widgetId : appWidgetIds) {
            updateWidget(context, appWidgetManager, widgetId, null);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager appWidgetManager, int appWidgetId, Bundle newOptions) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions);
        updateWidget(context, appWidgetManager, appWidgetId, newOptions);
    }

    /** A layout, how much of the word it shows, and the smallest space that fits it. */
    private static class Size {
        final int layout, meaningLines, exampleLines;
        final boolean ipa;
        final float minWidth, minHeight;

        Size(int layout, int meaningLines, int exampleLines, boolean ipa, float minWidth, float minHeight) {
            this.layout = layout;
            this.meaningLines = meaningLines;
            this.exampleLines = exampleLines;
            this.ipa = ipa;
            this.minWidth = minWidth;
            this.minHeight = minHeight;
        }
    }

    /** From largest to smallest. Heights are fixed parts + text, and the text part follows the phone's text size. */
    private static Size[] sizes(Context context, boolean quiz) {
        float text = Math.max(1f, context.getResources().getConfiguration().fontScale);
        int large = quiz ? R.layout.widget_singularity_quiz : R.layout.widget_singularity_expanded;
        return new Size[] {
            new Size(large, 5, 4, true, 220, 118 + 200 * text),
            new Size(large, 3, 2, true, 220, 118 + 120 * text),
            new Size(R.layout.widget_singularity_medium, 2, 3, true, 220, 76 + 120 * text),
            new Size(R.layout.widget_singularity_medium, 2, 2, true, 220, 76 + 100 * text),
            new Size(R.layout.widget_singularity_medium, 2, 0, true, 220, 70 + 62 * text),
            new Size(R.layout.widget_singularity_medium, 2, 0, false, 220, 70 + 44 * text),
            new Size(R.layout.widget_singularity_small, 4, 0, false, 110, 60 + 78 * text),
            new Size(R.layout.widget_singularity_small, 2, 0, false, 110, 60 + 40 * text),
            new Size(R.layout.widget_singularity_strip, 1, 0, false, 220, 30 + 20 * text),
            new Size(R.layout.widget_singularity_small, 0, 0, false, 110, 40),
        };
    }

    public static void updateWidget(Context context, AppWidgetManager appWidgetManager, int widgetId, Bundle options) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (WidgetSlash.SKIN.equals(prefs.getString(PREF_SKIN, ""))) {
            updateSlashWidget(context, appWidgetManager, widgetId, options);
            return;
        }
        Size[] sizes = sizes(context, prefs.getInt(PREF_ACTIVE_TAB, 0) == TAB_QUIZ);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            // The home screen picks the largest one that fits
            Map<SizeF, RemoteViews> views = new ArrayMap<>();
            for (Size size : sizes) views.put(new SizeF(size.minWidth, size.minHeight), buildViews(context, prefs, size));
            appWidgetManager.updateAppWidget(widgetId, new RemoteViews(views));
            return;
        }

        // Older phones report the upright size as min width x max height, and sideways as the reverse
        Bundle o = options != null ? options : appWidgetManager.getAppWidgetOptions(widgetId);
        int minWidth = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
        int minHeight = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110);
        Size upright = pick(sizes, minWidth, o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, minHeight));
        Size sideways = pick(sizes, o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, minWidth), minHeight);
        appWidgetManager.updateAppWidget(widgetId,
            new RemoteViews(buildViews(context, prefs, sideways), buildViews(context, prefs, upright)));
    }

    private static Size pick(Size[] sizes, int width, int height) {
        for (Size size : sizes) {
            if (width >= size.minWidth && height >= size.minHeight) return size;
        }
        return sizes[sizes.length - 1];
    }

    private static boolean isVietnamese(SharedPreferences prefs) {
        return "vi".equalsIgnoreCase(prefs.getString("app_locale", Locale.getDefault().getLanguage()));
    }

    /** Strings in the language chosen in the app, which can differ from the phone's. */
    private static Context localized(Context context, boolean isVi) {
        Configuration config = new Configuration(context.getResources().getConfiguration());
        config.setLocale(new Locale(isVi ? "vi" : "en"));
        return context.createConfigurationContext(config);
    }

    private static PendingIntent broadcast(Context context, int requestCode, Intent intent) {
        return PendingIntent.getBroadcast(context, requestCode, intent.setClass(context, SingularityWidgetProvider.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static RemoteViews buildViews(Context context, SharedPreferences prefs, Size size) {
        boolean isVi = isVietnamese(prefs);
        Context strings = localized(context, isVi);
        RemoteViews views = new RemoteViews(context.getPackageName(), size.layout);
        if (size.layout == R.layout.widget_singularity_quiz) {
            bindQuiz(context, strings, views, prefs, isVi);
        } else {
            bindWord(context, strings, views, prefs, size, isVi);
        }
        return views;
    }

    /** The text shrinks to fit its box; as many lines as there are words keeps a long word in one piece. */
    private static void setWord(RemoteViews views, Word word, int maxLines) {
        views.setTextViewText(R.id.widget_word, word.word);
        views.setInt(R.id.widget_word, "setMaxLines", Math.min(maxLines, word.word.split("\\s+").length));
    }

    private static void bindWord(Context context, Context strings, RemoteViews views, SharedPreferences prefs, Size size, boolean isVi) {
        Word word = wordAt(loadWords(prefs), prefs.getInt(PREF_WORD_INDEX, 0));
        bindCard(context, strings, views, prefs);
        setWord(views, word, size.layout == R.layout.widget_singularity_strip ? 1 : 3);
        if (size.layout == R.layout.widget_singularity_small) {
            views.setInt(R.id.widget_root, "setGravity", size.meaningLines > 0 ? Gravity.TOP : Gravity.CENTER_VERTICAL);
        }
        views.setViewVisibility(R.id.widget_meaning, size.meaningLines > 0 ? View.VISIBLE : View.GONE);
        views.setTextViewText(R.id.widget_meaning, word.gloss(isVi));
        if (size.meaningLines > 0) views.setInt(R.id.widget_meaning, "setMaxLines", size.meaningLines);

        boolean isExpanded = size.layout == R.layout.widget_singularity_expanded;
        if (!isExpanded && size.layout != R.layout.widget_singularity_medium) return;

        boolean showExample = size.exampleLines > 0 && !word.example.isEmpty();
        views.setViewVisibility(R.id.widget_phonetic, size.ipa && !word.ipa().isEmpty() ? View.VISIBLE : View.GONE);
        views.setTextViewText(R.id.widget_phonetic, word.ipa());
        views.setViewVisibility(R.id.widget_example, showExample ? View.VISIBLE : View.GONE);
        views.setTextViewText(R.id.widget_example, word.example);
        if (showExample) views.setInt(R.id.widget_example, "setMaxLines", size.exampleLines);

        bindListen(context, strings, views, word, showExample);

        if (!isExpanded) return;
        bindFooter(context, views, prefs);
        views.setTextViewText(R.id.widget_btn_quiz, strings.getString(R.string.widget_quiz));
    }

    /** A tap on the card opens the app; the arrow brings the next word. */
    private static void bindCard(Context context, Context strings, RemoteViews views, SharedPreferences prefs) {
        boolean isNewLearner = prefs.getInt(PREF_GUIDE_TIER, 3) <= 1 && prefs.getInt(PREF_REVIEWS_COUNT, 1) == 0;
        views.setOnClickPendingIntent(R.id.widget_root,
            createActivityPendingIntent(context, isNewLearner ? ACTION_OPEN_TREE : ACTION_OPEN_VOCAB, 200));
        views.setContentDescription(R.id.widget_action_next, strings.getString(R.string.widget_next));
        views.setOnClickPendingIntent(R.id.widget_action_next, broadcast(context, 100, new Intent(ACTION_NEXT_WORD)));
    }

    /** Says what is on the card: the word, then its example when that is showing too. */
    private static void bindListen(Context context, Context strings, RemoteViews views, Word word, boolean showExample) {
        Intent listen = new Intent(ACTION_SPEAK_WORD).putExtra("word_to_speak", showExample ? word.word + ". " + word.example : word.word);
        views.setContentDescription(R.id.widget_btn_audio, strings.getString(R.string.widget_listen));
        views.setOnClickPendingIntent(R.id.widget_btn_audio, broadcast(context, showExample ? 501 : 500, listen));
    }

    /** Only the first half of the hook asks for something ("12 cards due • Lv.4"). */
    private static String alertText(SharedPreferences prefs) {
        return prefs.getString("notification_hook", "").split(" • ")[0];
    }

    private static void bindFooter(Context context, RemoteViews views, SharedPreferences prefs) {
        views.setTextViewText(R.id.widget_alert, alertText(prefs));
        views.setOnClickPendingIntent(R.id.widget_alert, createActivityPendingIntent(context, ACTION_OPEN_TREE, 250));
        views.setOnClickPendingIntent(R.id.widget_btn_quiz,
            broadcast(context, 1001, new Intent(ACTION_SELECT_TAB).putExtra("tab_index", TAB_QUIZ)));
    }

    /** Which option holds the right meaning, 0 to 2. */
    private static int correctSlot(int quizIndex) {
        return Math.abs(quizIndex * 7 + 1) % 3;
    }

    /** The right meaning in its slot, with two different ones from the words that follow. */
    private static String[] quizOptions(List<Word> words, int quizIndex, boolean isVi) {
        String right = wordAt(words, quizIndex).gloss(isVi);
        List<String> wrong = new ArrayList<>();
        List<Word> pool = new ArrayList<>();
        for (int step = 1; step < words.size(); step++) pool.add(wordAt(words, quizIndex + step));
        pool.addAll(builtInWords()); // a short queue still gets three options
        for (Word w : pool) {
            String gloss = w.gloss(isVi);
            if (wrong.size() < 2 && !gloss.equalsIgnoreCase(right) && !wrong.contains(gloss)) wrong.add(gloss);
        }
        wrong.add(correctSlot(quizIndex), right);
        return wrong.toArray(new String[0]);
    }

    private static void bindQuiz(Context context, Context strings, RemoteViews views, SharedPreferences prefs, boolean isVi) {
        setWord(views, wordAt(loadWords(prefs), prefs.getInt(PREF_QUIZ_INDEX, 0)), 3);
        bindQuestion(context, strings, views, prefs, isVi, R.drawable.widget_btn_bg, R.drawable.widget_opt_good,
            R.drawable.widget_opt_bad, R.drawable.widget_ic_good, R.drawable.widget_ic_bad);
    }

    private static void bindQuestion(Context context, Context strings, RemoteViews views, SharedPreferences prefs, boolean isVi,
                                     int plainBg, int rightBg, int wrongBg, int rightIcon, int wrongIcon) {
        List<Word> words = loadWords(prefs);
        int quizIndex = prefs.getInt(PREF_QUIZ_INDEX, 0);
        int selected = prefs.getInt(PREF_QUIZ_SELECTED, -1);
        int correct = correctSlot(quizIndex);
        String[] options = quizOptions(words, quizIndex, isVi);

        views.setContentDescription(R.id.widget_quiz_close, strings.getString(R.string.widget_quiz_close));
        views.setOnClickPendingIntent(R.id.widget_quiz_close,
            broadcast(context, 1000, new Intent(ACTION_SELECT_TAB).putExtra("tab_index", TAB_WORD)));
        views.setContentDescription(R.id.widget_action_next, strings.getString(R.string.widget_next_question));
        views.setOnClickPendingIntent(R.id.widget_action_next, broadcast(context, 800, new Intent(ACTION_NEXT_QUIZ)));

        int[] ids = { R.id.widget_quiz_opt_1, R.id.widget_quiz_opt_2, R.id.widget_quiz_opt_3 };
        for (int i = 0; i < ids.length; i++) {
            boolean isRight = selected != -1 && i == correct;
            boolean isWrong = selected == i && i != correct;
            views.setTextViewText(ids[i], options[i]);
            views.setInt(ids[i], "setBackgroundResource",
                isRight ? rightBg : isWrong ? wrongBg : plainBg);
            views.setTextViewCompoundDrawablesRelative(ids[i], 0, 0,
                isRight ? rightIcon : isWrong ? wrongIcon : 0, 0);
            views.setContentDescription(ids[i], isRight ? options[i] + ". " + strings.getString(R.string.widget_answer_right)
                : isWrong ? options[i] + ". " + strings.getString(R.string.widget_answer_wrong) : options[i]);
            // One answer per question
            views.setOnClickPendingIntent(ids[i], selected != -1 ? null
                : broadcast(context, 700 + i, new Intent(ACTION_ANSWER_QUIZ).putExtra("option_index", i)));
        }
    }

    /** The Slash style draws its shapes to size, so it needs the real sizes the home screen shows. */
    private static void updateSlashWidget(Context context, AppWidgetManager appWidgetManager, int widgetId, Bundle options) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        Bundle o = options != null ? options : appWidgetManager.getAppWidgetOptions(widgetId);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            List<SizeF> shown = o.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
            if (shown != null && !shown.isEmpty()) {
                Map<SizeF, RemoteViews> views = new ArrayMap<>();
                for (SizeF size : shown) views.put(size, buildSlashViews(context, prefs, size.getWidth(), size.getHeight()));
                appWidgetManager.updateAppWidget(widgetId, new RemoteViews(views));
                return;
            }
        }
        int minWidth = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
        int minHeight = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110);
        int maxWidth = Math.max(minWidth, o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, minWidth));
        int maxHeight = Math.max(minHeight, o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, minHeight));
        appWidgetManager.updateAppWidget(widgetId, new RemoteViews(
            buildSlashViews(context, prefs, maxWidth, minHeight), buildSlashViews(context, prefs, minWidth, maxHeight)));
    }

    private static RemoteViews buildSlashViews(Context context, SharedPreferences prefs, float width, float height) {
        width = Math.max(width, 40);
        height = Math.max(height, 40);
        boolean isVi = isVietnamese(prefs);
        Context strings = localized(context, isVi);
        WidgetSlash slash = new WidgetSlash(context, prefs.getString(PREF_ACCENT, ""));
        boolean isWide = width >= 220;
        boolean hasQuiz = isWide && height >= 250;
        boolean isQuiz = hasQuiz && prefs.getInt(PREF_ACTIVE_TAB, 0) == TAB_QUIZ;
        Word word = wordAt(loadWords(prefs), prefs.getInt(isQuiz ? PREF_QUIZ_INDEX : PREF_WORD_INDEX, 0));
        String meaning = word.gloss(isVi);
        float plate = height >= 300 ? 76 : height >= 170 ? 62 : 48;

        RemoteViews views;
        if (isQuiz) {
            views = new RemoteViews(context.getPackageName(), R.layout.widget_slash_quiz);
            Bitmap title = slash.word(word.word, width - 122, plate, 38);
            views.setImageViewBitmap(R.id.widget_word, title);
            bindQuestion(context, strings, views, prefs, isVi, R.drawable.widget_slash_slab, R.drawable.widget_slash_slab_right,
                R.drawable.widget_slash_slab_wrong, R.drawable.widget_slash_ic_right, R.drawable.widget_slash_ic_wrong);
            int selected = prefs.getInt(PREF_QUIZ_SELECTED, -1);
            int[] ids = { R.id.widget_quiz_opt_1, R.id.widget_quiz_opt_2, R.id.widget_quiz_opt_3 };
            views.setTextColor(ids[correctSlot(prefs.getInt(PREF_QUIZ_INDEX, 0))], selected == -1 ? 0xffffffff : 0xff000000);
            // One text size for all three, small enough for the longest, with room for the tick
            float option = (height - 8 - Math.max(44, slash.toDp(title.getHeight())) - 16 - 14) / 3;
            WidgetSlash.Fit smallest = null;
            for (String text : quizOptions(loadWords(prefs), prefs.getInt(PREF_QUIZ_INDEX, 0), isVi)) {
                WidgetSlash.Fit fit = slash.fit("", text, "", width - 24 - 32 - 34, option - 10);
                if (smallest == null || fit.meaning < smallest.meaning) smallest = fit;
            }
            for (int id : ids) {
                views.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_PX, smallest.meaning);
                views.setInt(id, "setMaxLines", Math.max(2, smallest.meaningLines));
            }
        } else if (isWide && height >= 130) {
            views = new RemoteViews(context.getPackageName(), R.layout.widget_slash_word);
            Bitmap title = slash.word(word.word, width - 122, plate, 38);
            views.setImageViewBitmap(R.id.widget_word, title);
            float slab = height - 8 - Math.max(44, slash.toDp(title.getHeight())) - 4 - (hasQuiz ? 56 : 0) - 14;
            WidgetSlash.Fit fit = slash.fit(word.ipa(), meaning, word.example, width - 24 - 32, slab - 20);
            setSlabText(views, R.id.widget_meaning, meaning, fit.meaning, true);
            views.setInt(R.id.widget_meaning, "setMaxLines", fit.meaningLines);
            setSlabText(views, R.id.widget_phonetic, word.ipa(), fit.ipa, fit.showIpa);
            views.setTextColor(R.id.widget_phonetic, slash.ink);
            setSlabText(views, R.id.widget_example, word.example, fit.example, fit.showExample);
            bindCard(context, strings, views, prefs);
            bindListen(context, strings, views, word, fit.showExample);
            views.setViewVisibility(R.id.widget_footer, hasQuiz ? View.VISIBLE : View.GONE);
            if (hasQuiz) {
                bindFooter(context, views, prefs);
                Bitmap button = slash.button(strings.getString(R.string.widget_quiz), width * 0.5f, 48);
                views.setImageViewBitmap(R.id.widget_btn_quiz, button);
                WidgetSlash.Fit alert = slash.fit("", alertText(prefs), "", width - 24 - 8 - slash.toDp(button.getWidth()) - 34, 40);
                views.setTextViewTextSize(R.id.widget_alert, TypedValue.COMPLEX_UNIT_PX, Math.min(alert.meaning, slash.px(18)));
                views.setContentDescription(R.id.widget_btn_quiz, strings.getString(R.string.widget_quiz));
            }
        } else if (height >= 110) {
            views = new RemoteViews(context.getPackageName(), R.layout.widget_slash_small);
            Bitmap title = slash.word(word.word, width - 24, plate, 32);
            views.setImageViewBitmap(R.id.widget_word, title);
            WidgetSlash.Fit fit = slash.fit("", meaning, "", width - 24 - 48 - 18, height - 6 - slash.toDp(title.getHeight()) - 4 - 12 - 8);
            setSlabText(views, R.id.widget_meaning, meaning, fit.meaning, true);
            views.setInt(R.id.widget_meaning, "setMaxLines", fit.meaningLines);
            bindCard(context, strings, views, prefs);
        } else {
            views = new RemoteViews(context.getPackageName(), R.layout.widget_slash_strip);
            boolean hasNext = width >= 150; // the word comes first where only one of them fits
            float room = width - 20 - 12 - (hasNext ? 44 : 0);
            Bitmap title = slash.word(word.word, isWide ? room * 0.5f : room, height - 8, 30);
            views.setImageViewBitmap(R.id.widget_word, title);
            views.setViewVisibility(R.id.widget_action_next, hasNext ? View.VISIBLE : View.GONE);
            WidgetSlash.Fit fit = slash.fit("", meaning, "", room - slash.toDp(title.getWidth()) - 26, height - 20);
            setSlabText(views, R.id.widget_meaning, meaning, Math.min(fit.meaning, slash.px(18)), isWide);
            views.setInt(R.id.widget_meaning, "setMaxLines", fit.meaningLines);
            bindCard(context, strings, views, prefs);
        }
        views.setImageViewBitmap(android.R.id.background, slash.field(width, height));
        views.setContentDescription(R.id.widget_word, word.word);
        return views;
    }

    private static void setSlabText(RemoteViews views, int id, String text, float sizePx, boolean isShown) {
        views.setViewVisibility(id, isShown ? View.VISIBLE : View.GONE);
        views.setTextViewText(id, text);
        views.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_PX, sizePx);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);

        if (intent == null || intent.getAction() == null) {
            return;
        }

        String action = intent.getAction();

        if (ACTION_NEXT_WORD.equals(action)) {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            int current = prefs.getInt(PREF_WORD_INDEX, 0);
            prefs.edit()
                .putInt(PREF_WORD_INDEX, current + 1)
                .apply();

            updateAllWidgets(context);
        } else if (ACTION_SELECT_TAB.equals(action)) {
            int tabIndex = intent.getIntExtra("tab_index", 0);
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            SharedPreferences.Editor editor = prefs.edit().putInt(PREF_ACTIVE_TAB, tabIndex);
            if (tabIndex == TAB_QUIZ && prefs.getInt(PREF_QUIZ_SELECTED, -1) != -1) {
                // Coming back to the quiz starts on a fresh question, not the one already answered
                editor.putInt(PREF_QUIZ_INDEX, prefs.getInt(PREF_QUIZ_INDEX, 0) + 1).putInt(PREF_QUIZ_SELECTED, -1);
            }
            editor.apply();
            updateAllWidgets(context);
        } else if (ACTION_ANSWER_QUIZ.equals(action)) {
            int opt = intent.getIntExtra("option_index", -1);
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            int currentSelected = prefs.getInt(PREF_QUIZ_SELECTED, -1);
            if (currentSelected == -1 && opt >= 0 && opt <= 2) {
                int quizIdx = prefs.getInt(PREF_QUIZ_INDEX, 0);
                int correctSlot = correctSlot(quizIdx);
                int score = prefs.getInt(PREF_QUIZ_SCORE, 0);
                int pending = prefs.getInt(PREF_QUIZ_PENDING_SCORE, 0);
                if (opt == correctSlot) {
                    score++;
                    pending++;
                }
                prefs.edit()
                    .putInt(PREF_QUIZ_SELECTED, opt)
                    .putInt(PREF_QUIZ_SCORE, score)
                    .putInt(PREF_QUIZ_PENDING_SCORE, pending)
                    .apply();
                updateAllWidgets(context);
            }
        } else if (ACTION_NEXT_QUIZ.equals(action)) {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            int quizIdx = prefs.getInt(PREF_QUIZ_INDEX, 0);
            prefs.edit()
                .putInt(PREF_QUIZ_INDEX, quizIdx + 1)
                .putInt(PREF_QUIZ_SELECTED, -1)
                .apply();
            updateAllWidgets(context);
        } else if (ACTION_SPEAK_WORD.equals(action)) {
            final PendingResult pendingResult = goAsync();
            String wordToSpeak = intent.getStringExtra("word_to_speak");
            WidgetTtsManager.speak(context, wordToSpeak, pendingResult);
        }
    }

    /**
     * Broadcasts an update to all active Singularity home screen widgets.
     */
    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName widget = new ComponentName(context, SingularityWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(widget);
        if (ids != null && ids.length > 0) {
            for (int id : ids) {
                updateWidget(context, manager, id, null);
            }
        }
    }
}
