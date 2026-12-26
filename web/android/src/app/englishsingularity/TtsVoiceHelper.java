package app.englishsingularity;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.os.Build;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Shared Android TextToSpeech engine & neural/high-quality Voice selector.
 * Ensures Google Speech Services (com.google.android.tts) and highest-quality
 * local English voices are preferred over robotic OEM/AOSP fallback voices.
 * An installed Kokoro engine, when there is one, reads English ahead of both.
 */
public final class TtsVoiceHelper {
    public static final String GOOGLE_TTS_PACKAGE = "com.google.android.tts";
    /** sherpa-onnx's TTS engine app. Every APK of it has this name, whichever model is inside. */
    public static final String KOKORO_TTS_PACKAGE = "com.k2fsa.sherpa.onnx.tts.engine";
    public static final String PREF_TTS_VOICE = "preferred_tts_voice";

    private TtsVoiceHelper() {}

    public static boolean isPackageInstalled(Context context, String packageName) {
        if (context == null || packageName == null) return false;
        try {
            PackageManager pm = context.getPackageManager();
            pm.getPackageInfo(packageName, 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** True if the sherpa-onnx engine is installed, enabled and built with a Kokoro model (a folder in its assets). */
    public static boolean hasKokoro(Context context) {
        try {
            PackageManager pm = context.getPackageManager();
            Intent service = new Intent(TextToSpeech.Engine.INTENT_ACTION_TTS_SERVICE).setPackage(KOKORO_TTS_PACKAGE);
            if (pm.queryIntentServices(service, 0).isEmpty()) return false;
            String[] assets = pm.getResourcesForApplication(KOKORO_TTS_PACKAGE).getAssets().list("");
            if (assets == null) return false;
            for (String name : assets) {
                if (name.startsWith("kokoro")) return true;
            }
        } catch (Exception ignored) {}
        return false;
    }

    public static boolean isEnglish(String langTag) {
        return "en".equals(Locale.forLanguageTag(normalizeTag(langTag)).getLanguage());
    }

    /** Asks the running engine for English; false if it does not speak it. */
    public static boolean useEnglish(TextToSpeech engine) {
        try {
            return engine.setLanguage(Locale.US) >= TextToSpeech.LANG_AVAILABLE;
        } catch (Exception e) {
            return false;
        }
    }

    public static TextToSpeech createEngine(Context context, TextToSpeech.OnInitListener listener, boolean preferGoogle) {
        Context appCtx = context.getApplicationContext();
        if (preferGoogle && isPackageInstalled(appCtx, GOOGLE_TTS_PACKAGE)) {
            return new TextToSpeech(appCtx, listener, GOOGLE_TTS_PACKAGE);
        }
        return new TextToSpeech(appCtx, listener);
    }

    public static void configureAudioAttributes(TextToSpeech engine) {
        if (engine == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            try {
                engine.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build());
            } catch (Exception ignored) {}
        }
    }

    private static String normalizeTag(String langTag) {
        if (langTag == null || langTag.trim().isEmpty()) return "en-US";
        return langTag.trim().replace('_', '-');
    }

    private static boolean isVoiceInstalled(Voice voice) {
        if (voice == null) return false;
        Set<String> features = voice.getFeatures();
        return features == null || !features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED);
    }

    private static int scoreVoice(Voice voice, Locale targetLocale) {
        if (!isVoiceInstalled(voice)) return Integer.MIN_VALUE;
        Locale vLoc = voice.getLocale();
        if (vLoc == null) return Integer.MIN_VALUE;

        String vLang = vLoc.getLanguage().toLowerCase(Locale.ROOT);
        String tLang = targetLocale.getLanguage().toLowerCase(Locale.ROOT);
        if (!vLang.equals(tLang)) return Integer.MIN_VALUE;

        int score = 0;
        String vCountry = vLoc.getCountry().toUpperCase(Locale.ROOT);
        String tCountry = targetLocale.getCountry().toUpperCase(Locale.ROOT);
        if (!tCountry.isEmpty() && vCountry.equals(tCountry)) {
            score += 1000;
        } else if ("US".equals(vCountry) || "GB".equals(vCountry)) {
            score += 200;
        } else {
            score += 100;
        }

        // Quality ranking: VERY_HIGH (500) > HIGH (400) > NORMAL (300) > LOW (200)
        int q = voice.getQuality();
        if (q >= Voice.QUALITY_VERY_HIGH) {
            score += 500;
        } else if (q >= Voice.QUALITY_HIGH) {
            score += 400;
        } else if (q >= Voice.QUALITY_NORMAL) {
            score += 200;
        }

        // Prefer local offline voices when quality is high/very high (0ms latency, works offline)
        if (!voice.isNetworkConnectionRequired()) {
            score += 120;
        }

        // Latency bonus
        int lat = voice.getLatency();
        if (lat <= Voice.LATENCY_LOW) {
            score += 30;
        } else if (lat <= Voice.LATENCY_NORMAL) {
            score += 15;
        }

        // Google neural/x-voices naming heuristic (prefer over legacy pico/espeak)
        String name = voice.getName() != null ? voice.getName().toLowerCase(Locale.ROOT) : "";
        if (name.contains("-x-") || name.contains("neural") || name.contains("natural") || name.contains("wavenet")) {
            score += 40;
        }
        if (name.contains("espeak") || name.contains("pico")) {
            score -= 200;
        }

        return score;
    }

    public static Voice selectBestVoice(TextToSpeech engine, String langTag, String preferredVoiceName) {
        if (engine == null) return null;
        Set<Voice> voices;
        try {
            voices = engine.getVoices();
        } catch (Exception e) {
            return null;
        }
        if (voices == null || voices.isEmpty()) return null;

        Locale target = Locale.forLanguageTag(normalizeTag(langTag));

        // 1. Honor explicit user-selected voice if installed, but never for another language
        if (preferredVoiceName != null && !preferredVoiceName.trim().isEmpty()) {
            String wanted = preferredVoiceName.trim();
            for (Voice v : voices) {
                if (v != null && wanted.equals(v.getName()) && scoreVoice(v, target) != Integer.MIN_VALUE) {
                    return v;
                }
            }
        }

        // 2. Score installed voices for target locale
        Voice best = null;
        int bestScore = Integer.MIN_VALUE;
        for (Voice v : voices) {
            int s = scoreVoice(v, target);
            if (s > bestScore) {
                bestScore = s;
                best = v;
            }
        }
        return best;
    }

    public static Voice applyBestVoice(TextToSpeech engine, String langTag, String preferredVoiceName) {
        if (engine == null) return null;
        String normalized = normalizeTag(langTag);
        Locale target = Locale.forLanguageTag(normalized);

        Voice best = selectBestVoice(engine, normalized, preferredVoiceName);
        if (best != null) {
            try {
                int res = engine.setVoice(best);
                if (res != TextToSpeech.ERROR) {
                    return best;
                }
            } catch (Exception ignored) {}
        }

        // Fallback to setLanguage if setVoice failed or voices unavailable
        int res = engine.setLanguage(target);
        if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
            String lower = normalized.toLowerCase(Locale.ROOT);
            if (lower.startsWith("en-gb") || lower.startsWith("en-au") || lower.startsWith("en-in") || lower.startsWith("en-sg")) {
                res = engine.setLanguage(Locale.UK);
            }
            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                res = engine.setLanguage(Locale.US);
            }
            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                engine.setLanguage(Locale.getDefault());
            }
        }
        try {
            return engine.getVoice();
        } catch (Exception e) {
            return null;
        }
    }

    public static JSONObject buildTtsInfoJson(TextToSpeech engine, String activeEnginePkg, String preferredVoiceName) {
        JSONObject root = new JSONObject();
        try {
            root.put("engine", activeEnginePkg != null ? activeEnginePkg : "");
            root.put("preferredVoice", preferredVoiceName != null ? preferredVoiceName : "");

            Voice current = null;
            try {
                current = engine != null ? engine.getVoice() : null;
            } catch (Exception ignored) {}

            root.put("activeVoice", current != null && current.getName() != null ? current.getName() : "");
            root.put("activeQuality", current != null ? current.getQuality() : 0);
            root.put("activeLocale", current != null && current.getLocale() != null ? current.getLocale().toLanguageTag() : "");

            List<Voice> englishVoices = new ArrayList<>();
            if (engine != null) {
                Set<Voice> all = null;
                try {
                    all = engine.getVoices();
                } catch (Exception ignored) {}
                if (all != null) {
                    for (Voice v : all) {
                        if (v != null && isVoiceInstalled(v) && v.getLocale() != null
                                && "en".equalsIgnoreCase(v.getLocale().getLanguage())) {
                            englishVoices.add(v);
                        }
                    }
                }
            }

            Collections.sort(englishVoices, new Comparator<Voice>() {
                @Override
                public int compare(Voice a, Voice b) {
                    int qa = a.getQuality();
                    int qb = b.getQuality();
                    if (qa != qb) return Integer.compare(qb, qa);
                    boolean na = a.isNetworkConnectionRequired();
                    boolean nb = b.isNetworkConnectionRequired();
                    if (na != nb) return Boolean.compare(na, nb);
                    String la = a.getLocale() != null ? a.getLocale().toLanguageTag() : "";
                    String lb = b.getLocale() != null ? b.getLocale().toLanguageTag() : "";
                    int lc = la.compareTo(lb);
                    if (lc != 0) return lc;
                    String va = a.getName() != null ? a.getName() : "";
                    String vb = b.getName() != null ? b.getName() : "";
                    return va.compareTo(vb);
                }
            });

            JSONArray arr = new JSONArray();
            int limit = Math.min(englishVoices.size(), 30);
            for (int i = 0; i < limit; i++) {
                Voice v = englishVoices.get(i);
                JSONObject vo = new JSONObject();
                vo.put("name", v.getName());
                vo.put("locale", v.getLocale() != null ? v.getLocale().toLanguageTag() : "");
                vo.put("quality", v.getQuality());
                vo.put("networkRequired", v.isNetworkConnectionRequired());
                arr.put(vo);
            }
            root.put("voices", arr);
        } catch (Exception ignored) {}
        return root;
    }
}
