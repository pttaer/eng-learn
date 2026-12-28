package app.englishsingularity;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Handler;
import android.os.Looper;
import android.system.Os;
import android.util.Log;

import com.k2fsa.sherpa.onnx.GenerationConfig;
import com.k2fsa.sherpa.onnx.OfflineTts;
import com.k2fsa.sherpa.onnx.OfflineTtsConfig;
import com.k2fsa.sherpa.onnx.OfflineTtsModelConfig;
import com.k2fsa.sherpa.onnx.OfflineTtsSupertonicModelConfig;

import java.io.File;
import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.LinkedBlockingQueue;

/**
 * Reads aloud what has no recording, inside the app: Supertonic, for English and Vietnamese. The files come
 * from scripts/android-voice.cjs. One line at a time; a new one cuts the old one off.
 */
final class OwlVoice {
    interface Listener {
        /** On the main thread. type: start, then end; or error, when nothing was heard. Nothing after stop. */
        void event(String type);
    }

    /** Makes the model wait. Written at the same time, a sentence takes 5 seconds to be made instead of 1. */
    interface Quiet {
        void hold(boolean on);
    }

    private static final String TAG = "OwlVoice";
    private static final int VOICES = 3; // As packed by android-voice.cjs, in the order of owl-voice.ts
    /** Read any slower, Vietnamese gets words twice: 2 to 3 lines in 20 at 0.95, none at 1.25. */
    private static final float VIETNAMESE_PACE = 1.3f;
    private static final int STEPS = 5; // More sounds a little cleaner and takes longer
    private static final long PATIENCE_MS = 8000; // The first line also waits for the voice to load
    private static final long REST_MS = 2 * 60_000L;
    private static final short[] LAST = new short[0];

    private static final class Line {
        final Listener listener;
        boolean heard;

        Line(Listener listener) { this.listener = listener; }
    }

    private final Context context;
    private final Quiet model;
    private final Handler main = new Handler(Looper.getMainLooper());
    /** Everything native happens on this one thread, so nothing is freed while in use. */
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final ExecutorService player = Executors.newSingleThreadExecutor();
    private volatile Line current;
    private volatile int slowLines;
    /** Goes up when she is cut off, so what was being prepared is dropped. */
    private volatile int era;
    /** Sentences made ahead of time. Only the worker touches it. */
    private final Map<String, short[]> ready = new HashMap<>();
    private OfflineTts voice;
    private final Runnable release = this::release;

    OwlVoice(Context context, Quiet model) {
        this.context = context;
        this.model = model;
    }

    /** False too after two slow lines in a row: the phone's own voice is then quicker, until the app is reopened. */
    boolean speaks(String langTag) {
        String language = language(langTag);
        return slowLines < 2 && (language.equals("en") || language.equals("vi")) && lib("vector").exists();
    }

    void speak(String text, String langTag, float rate, float pitch, int who, Listener listener) {
        final Line mine = new Line(listener);
        current = mine;
        releaseLater();
        main.postDelayed(() -> {
            if (current != mine || mine.heard) return;
            slowLines++;
            Log.w(TAG, "Too slow");
            tell(mine, "error");
        }, PATIENCE_MS);
        final BlockingQueue<short[]> sound = new LinkedBlockingQueue<>();
        worker.execute(() -> {
            try {
                if (current != mine) return;
                load();
                // Played faster than it was made, a voice sounds higher
                int hz = Math.round(voice.getSampleRate() * pitch);
                player.execute(() -> play(mine, sound, hz));
                // One sentence at a time, so the first is heard while the next is made
                for (String sentence : sentences(text)) {
                    if (current != mine) return;
                    short[] made = ready.remove(key(sentence, langTag, rate, who));
                    sound.add(made != null ? made : make(sentence, langTag, rate, who));
                }
            } catch (Exception | LinkageError e) {
                Log.e(TAG, "Reading failed", e);
                main.post(() -> tell(mine, mine.heard ? "end" : "error"));
            } finally {
                sound.add(LAST);
            }
        });
    }

    /** Makes the next line while this one is being read, so there is no gap between them. */
    void prepare(String text, String langTag, float rate, int who) {
        final int now = era;
        releaseLater();
        worker.execute(() -> {
            try {
                for (String sentence : sentences(text)) {
                    if (now != era) return;
                    load();
                    if (ready.size() > 5) ready.clear();
                    ready.put(key(sentence, langTag, rate, who), make(sentence, langTag, rate, who));
                }
            } catch (Exception | LinkageError e) {
                Log.e(TAG, "Preparing failed", e);
            }
        });
    }

    private static String[] sentences(String text) {
        return text.trim().split("(?<=[.!?…])\\s+");
    }

    private static String key(String sentence, String langTag, float rate, int who) {
        return who + "|" + rate + "|" + langTag + "|" + sentence;
    }

    private short[] make(String sentence, String langTag, float rate, int who) {
        GenerationConfig how = new GenerationConfig();
        how.setSid(Math.max(0, Math.min(VOICES - 1, who)));
        how.setNumSteps(STEPS);
        how.setSpeed(language(langTag).equals("vi") ? rate * VIETNAMESE_PACE : rate);
        how.setExtra(Collections.singletonMap("lang", language(langTag)));
        model.hold(true);
        try {
            return toPcm(voice.generateWithConfig(sentence, how).getSamples());
        } finally {
            model.hold(false);
        }
    }

    /** Gets the voice ready while the answer is still being written. */
    void warm() {
        if (!speaks("en")) return;
        releaseLater();
        worker.execute(() -> {
            try {
                load();
            } catch (Exception | LinkageError e) {
                Log.e(TAG, "The voice did not load", e);
            }
        });
    }

    void stop() {
        era++;
        current = null;
    }

    /** Gives the memory back. The next line loads again. */
    void free() {
        Line cut = current;
        if (cut != null) main.post(() -> cut.listener.event("end")); // The page waits for it
        stop();
        release();
    }

    private void releaseLater() {
        main.removeCallbacks(release);
        main.postDelayed(release, REST_MS);
    }

    private void release() {
        main.removeCallbacks(release);
        worker.execute(() -> {
            ready.clear();
            if (voice != null) voice.release();
            voice = null;
        });
    }

    private void tell(Line line, String type) {
        if (current != line) return;
        if (type.equals("start")) {
            line.heard = true;
            slowLines = 0;
        } else {
            current = null;
        }
        line.listener.event(type);
    }

    private void play(Line mine, BlockingQueue<short[]> sound, int hz) {
        AudioTrack track = null;
        try {
            int room = 2 * AudioTrack.getMinBufferSize(hz, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
            boolean any = false;
            while (current == mine) {
                short[] part = sound.take();
                boolean last = part == LAST;
                if (last && !any) throw new IOException("No sound was made");
                // Filling the buffer with silence pushes the last word out, and a line shorter than the buffer too
                if (last) part = new short[room / 2];
                if (part.length == 0) continue;
                if (track == null) {
                    track = new AudioTrack.Builder()
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                        .setAudioFormat(new AudioFormat.Builder().setSampleRate(hz)
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                        .setBufferSizeInBytes(room).build();
                    track.play();
                    main.post(() -> tell(mine, "start"));
                    any = true;
                }
                // In small steps, so a stop is heard at once
                for (int at = 0; at < part.length && current == mine; ) {
                    int n = track.write(part, at, Math.min(hz / 20, part.length - at));
                    if (n <= 0) throw new IOException("Playing stopped: " + n);
                    at += n;
                }
                if (last) {
                    main.post(() -> tell(mine, "end"));
                    return;
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "Playing failed", e);
            main.post(() -> tell(mine, mine.heard ? "end" : "error"));
        } finally {
            if (track != null) {
                try {
                    track.pause();
                    track.flush();
                } catch (IllegalStateException ignored) {}
                track.release();
            }
        }
    }

    /** As loud as her recordings (prerender-owl.py), because one answer can have both. */
    private static short[] toPcm(float[] samples) {
        double power = 0;
        for (float x : samples) power += x * x;
        float gain = (float) Math.min(3, 0.1 / Math.max(1e-4, Math.sqrt(power / Math.max(1, samples.length))));
        short[] pcm = new short[samples.length];
        for (int i = 0; i < pcm.length; i++) pcm[i] = (short) (Math.max(-0.98f, Math.min(0.98f, samples[i] * gain)) * 32767);
        return pcm;
    }

    private static String language(String langTag) {
        return langTag == null || langTag.isEmpty() ? "en" : Locale.forLanguageTag(langTag.replace('_', '-')).getLanguage();
    }

    // ---------- Files ----------
    private File lib(String name) {
        return new File(context.getApplicationInfo().nativeLibraryDir, "libvoice-" + name + ".so");
    }

    /** sherpa-onnx ends the whole app over a wrong file ending. The folder also changes with every update of the app. */
    private String link(String name, String ending) throws Exception {
        File link = new File(context.getFilesDir(), "voice-" + name + ending);
        link.delete();
        Os.symlink(lib(name).getPath(), link.getPath());
        return link.getPath();
    }

    private void load() throws Exception {
        if (voice != null) return;
        voice = new OfflineTts(OfflineTtsConfig.builder().setModel(OfflineTtsModelConfig.builder()
            .setSupertonic(OfflineTtsSupertonicModelConfig.builder()
                .setDurationPredictor(link("duration", ".onnx")).setTextEncoder(link("text", ".onnx"))
                .setVectorEstimator(link("vector", ".onnx")).setVocoder(link("vocoder", ".onnx"))
                .setTtsJson(link("settings", ".json")).setUnicodeIndexer(link("letters", ".bin"))
                .setVoiceStyle(link("styles", ".bin")).build())
            .setNumThreads(Math.max(2, Math.min(4, Runtime.getRuntime().availableProcessors() - 2)))
            .setDebug(false).build()).build());
    }
}
