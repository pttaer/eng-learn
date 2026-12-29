package app.englishsingularity;

import android.content.Context;
import android.util.Log;
import android.webkit.JavascriptInterface;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;

/**
 * What Cô Cú hears with (OwlEars) and reads new lines with (OwlVoice). Too big for the APK, so the learner downloads
 * it once; after that both work without a network. Packed by scripts/owl-pack.cjs. The page sees window.AndroidOwlPack.
 */
final class OwlPack {
    interface Host {
        /** Calls window.__onOwlModel("pack", type, text) in the page. */
        void send(String type, String text);
        /** The files are about to go: nothing may use them any more. */
        void beforeRemoval();
    }

    private static final String TAG = "OwlPack";
    // From scripts/owl-pack.cjs. A changed pack gets a new name, so an old app keeps finding its own.
    private static final String NAME = "owl-voice-1";
    private static final long BYTES = 283_478_729L;
    private static final long UNPACKED = 354_356_510L;
    private static final String SHA256 = "e6dfdf4c6115b3d5709cbf4d54c56b855f4b5eba2ffb569ca3337d902c1b417d";
    private static final String URL = "https://github.com/pttaer/eng-learn/releases/download/" + NAME + "/" + NAME + ".zip";
    private static final long SPARE_BYTES = 200L << 20;
    private static final int UNPACK_SHARE = 10; // Of the percentage shown

    /** Shared by every activity, because a download goes on when Android makes the screen again. -1: none. */
    private static volatile int downloading = -1;
    private static volatile boolean cancelled;

    private final Context context;
    private final Host host;

    OwlPack(Context context, Host host) {
        this.context = context.getApplicationContext();
        this.host = host;
    }

    /** False on phones that are not 64-bit ARM: the program that runs the files is not there. */
    private boolean supported() {
        return new File(context.getApplicationInfo().nativeLibraryDir, "libsherpa-onnx-jni.so").exists();
    }

    boolean ready() {
        return supported() && folder().exists();
    }

    /** The full path of one file, for OwlEars and OwlVoice. */
    String path(String name) {
        return new File(folder(), name).getPath();
    }

    /** Not part of the phone's backup: it can be downloaded again. */
    private File folder() {
        return new File(context.getNoBackupFilesDir(), NAME);
    }

    private File part() {
        return new File(context.getNoBackupFilesDir(), NAME + ".part");
    }

    // ---------- What the page can call ----------
    /** {supported, ready, bytes, downloading}. */
    @JavascriptInterface
    public String status() {
        try {
            return new JSONObject().put("supported", supported()).put("ready", ready())
                .put("bytes", BYTES).put("downloading", downloading).toString();
        } catch (JSONException e) {
            return "{\"supported\":false}";
        }
    }

    @JavascriptInterface
    public void download() {
        synchronized (OwlPack.class) {
            if (downloading >= 0 || ready() || !supported()) return;
            downloading = 0;
            cancelled = false;
        }
        host.send("progress", "0");
        new Thread(this::run, "owl-pack").start();
    }

    @JavascriptInterface
    public void cancelDownload() {
        cancelled = true;
    }

    @JavascriptInterface
    public void remove() {
        if (downloading >= 0) return;
        host.beforeRemoval();
        new Thread(() -> {
            OwlDownload.delete(folder());
            host.send("removed", "");
        }, "owl-pack-remove").start();
    }

    private void run() {
        String type = "error";
        String text = "download_failed";
        File part = part();
        try {
            if (part.getParentFile().getUsableSpace() < BYTES - part.length() + UNPACKED + SPARE_BYTES) {
                text = "space";
                throw new IOException("Not enough space");
            }
            OwlDownload.fetch(URL, part, BYTES, () -> cancelled, (done, total) -> show((int) (done * (100 - UNPACK_SHARE) / total)));
            if (!OwlDownload.sha256(part, () -> cancelled).equals(SHA256)) {
                part.delete();
                throw new IOException("The file is damaged");
            }
            OwlDownload.unzip(part, folder(), () -> cancelled,
                (done, total) -> show(Math.min(99, 100 - UNPACK_SHARE + (int) (done * UNPACK_SHARE / total))));
            part.delete();
            type = "done";
            text = "";
        } catch (OwlDownload.Cancelled e) {
            part.delete();
            type = "cancelled";
            text = "";
        } catch (IOException | RuntimeException e) {
            // What has arrived stays, so the next try goes on from there
            Log.w(TAG, "The download ended", e);
        } finally {
            downloading = -1;
            host.send(type, text);
        }
    }

    private void show(int percent) {
        if (percent == downloading) return;
        downloading = percent;
        host.send("progress", String.valueOf(percent));
    }
}
