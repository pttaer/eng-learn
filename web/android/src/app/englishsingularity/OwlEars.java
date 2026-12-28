package app.englishsingularity;

import android.annotation.SuppressLint;
import android.content.Context;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.Looper;
import android.system.Os;
import android.util.Log;

import com.k2fsa.sherpa.onnx.OfflineModelConfig;
import com.k2fsa.sherpa.onnx.OfflineNemoEncDecCtcModelConfig;
import com.k2fsa.sherpa.onnx.OfflineRecognizer;
import com.k2fsa.sherpa.onnx.OfflineRecognizerConfig;
import com.k2fsa.sherpa.onnx.OfflineStream;
import com.k2fsa.sherpa.onnx.OfflineTransducerModelConfig;
import com.k2fsa.sherpa.onnx.SileroVadModelConfig;
import com.k2fsa.sherpa.onnx.Vad;
import com.k2fsa.sherpa.onnx.VadModelConfig;

import java.io.File;
import java.io.IOException;
import java.util.Arrays;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Hears one answer in English or Vietnamese and writes it down, inside the app: nothing is sent anywhere. Many phones
 * have no speech recogniser that other apps can use. The files come from scripts/android-speech.cjs.
 */
final class OwlEars {
    interface Host {
        /** On the main thread, once per listening unless it was stopped. type: final or error (silent, failed). */
        void heard(String type, String text);
    }

    private static final String TAG = "OwlEars";
    private static final int RATE = 16000;
    private static final int WINDOW = 512; // What the speech detector takes at a time
    private static final float END_SILENCE = 1.3f; // Learners stop to think in the middle of a sentence
    private static final float MIN_SPEECH = 0.15f;
    private static final int LEAD_IN = (int) (RATE * (MIN_SPEECH + 0.4f));
    private static final int NOTHING_SAID = RATE * 8;
    private static final int LONGEST = RATE * 30;

    private static final long REST_MS = 2 * 60_000L; // Longer than any listening

    private final Context context;
    private final Host host;
    private final Handler main = new Handler(Looper.getMainLooper());
    /** Everything native happens on this one thread, so nothing is freed while in use. */
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private volatile Object current;
    private final Runnable release = this::release;
    private Vad vad;
    private OfflineRecognizer english;
    private OfflineRecognizer vietnamese;

    OwlEars(Context context, Host host) {
        this.context = context;
        this.host = host;
    }

    boolean supported() {
        return lib("vi-encoder").exists();
    }

    boolean listening() {
        return current != null;
    }

    void start() {
        final Object mine = new Object();
        current = mine;
        releaseLater();
        worker.execute(() -> {
            String type = "error";
            String text = "failed";
            try {
                text = listen(mine);
                if (text.isEmpty()) text = "silent";
                else type = "final";
            } catch (Exception | LinkageError e) {
                Log.e(TAG, "Listening failed", e);
            }
            final String sentType = type;
            final String sentText = text;
            main.post(() -> {
                if (current != mine) return;
                current = null;
                host.heard(sentType, sentText);
            });
        });
    }

    void stop() {
        current = null;
    }

    /** Gives the memory back. The next start loads again. */
    void free() {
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
            if (vad != null) vad.release();
            if (english != null) english.release();
            if (vietnamese != null) vietnamese.release();
            vad = null;
            english = null;
            vietnamese = null;
        });
    }

    private File lib(String name) {
        return new File(context.getApplicationInfo().nativeLibraryDir, "libears-" + name + ".so");
    }

    /** sherpa-onnx takes a model called .so for a program. The folder also changes with every update of the app. */
    private String model(String name) throws Exception {
        File link = new File(context.getFilesDir(), "ears-" + name + ".onnx");
        link.delete();
        Os.symlink(lib(name).getPath(), link.getPath());
        return link.getPath();
    }

    private OfflineRecognizer recognizer(String language, OfflineModelConfig.Builder model) {
        return new OfflineRecognizer(OfflineRecognizerConfig.builder().setOfflineModelConfig(
            model.setTokens(lib(language + "-tokens").getPath()).setNumThreads(2).setDebug(false).build()).build());
    }

    private void load() throws Exception {
        if (vad == null) {
            vad = new Vad(VadModelConfig.builder()
                .setSileroVadModelConfig(SileroVadModelConfig.builder().setModel(lib("vad").getPath())
                    .setMinSilenceDuration(END_SILENCE).setMinSpeechDuration(MIN_SPEECH)
                    .setMaxSpeechDuration(LONGEST / (float) RATE).setWindowSize(WINDOW).build())
                .setSampleRate(RATE).setNumThreads(1).setDebug(false).build());
        }
        if (english == null) {
            english = recognizer("en", OfflineModelConfig.builder()
                .setNemo(OfflineNemoEncDecCtcModelConfig.builder().setModel(model("en-model")).build()));
        }
        if (vietnamese == null) {
            vietnamese = recognizer("vi", OfflineModelConfig.builder()
                .setTransducer(OfflineTransducerModelConfig.builder().setEncoder(model("vi-encoder"))
                    .setDecoder(model("vi-decoder")).setJoiner(model("vi-joiner")).build()));
        }
    }

    private static String write(OfflineRecognizer recognizer, float[] sound) {
        OfflineStream stream = recognizer.createStream();
        try {
            stream.acceptWaveform(sound, RATE);
            recognizer.decode(stream);
            return recognizer.getResult(stream).getText().trim();
        } finally {
            stream.release();
        }
    }

    /**
     * Both models write down the same sound, and the one that did not know the language gives itself away: it writes
     * fewer words, and Vietnamese has accents on most words. Measured on 160 recordings: 2 English ones taken for
     * Vietnamese, none the other way round.
     */
    static String pick(String en, String vi) {
        if (vi.isEmpty()) return en;
        String[] words = vi.split("\\s+");
        long accented = Arrays.stream(words).filter(w -> w.chars().anyMatch(c -> c > 127)).count();
        if (accented < 0.3 * words.length || words.length < en.split("\\s+").length) return en;
        // That model writes in capitals
        return vi.substring(0, 1) + vi.substring(1).toLowerCase(Locale.ROOT);
    }

    @SuppressLint("MissingPermission") // MainActivity asks before it starts this
    private String listen(Object mine) throws Exception {
        if (current != mine) return "";
        // Ten seconds of room, so what is said while the model loads is kept
        AudioRecord mic = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, RATE,
            AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, RATE * 2 * 10);
        float[] heard = new float[LONGEST + WINDOW];
        int length = 0;
        int from = -1;
        try {
            if (mic.getState() != AudioRecord.STATE_INITIALIZED) throw new IOException("No microphone");
            mic.startRecording();
            if (mic.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) throw new IOException("Microphone in use");
            load();
            vad.reset();
            vad.clear();
            short[] pcm = new short[WINDOW];
            float[] window = new float[WINDOW];
            while (current == mine && length < LONGEST) {
                for (int got = 0; got < WINDOW; ) {
                    int n = mic.read(pcm, got, WINDOW - got);
                    if (n <= 0) throw new IOException("Microphone stopped: " + n);
                    got += n;
                }
                for (int i = 0; i < WINDOW; i++) window[i] = pcm[i] / 32768f;
                System.arraycopy(window, 0, heard, length, WINDOW);
                length += WINDOW;
                vad.acceptWaveform(window);
                boolean talking = vad.isSpeechDetected();
                if (talking && from < 0) from = Math.max(0, length - LEAD_IN);
                if (!talking && (from >= 0 || length >= NOTHING_SAID)) break;
            }
        } finally {
            mic.release();
        }
        if (current != mine || from < 0) return "";
        float[] sound = Arrays.copyOfRange(heard, from, length);
        return pick(write(english, sound), write(vietnamese, sound));
    }
}
