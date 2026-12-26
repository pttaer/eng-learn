package app.englishsingularity;

import android.content.Context;
import android.database.Cursor;
import android.net.LocalSocket;
import android.net.LocalSocketAddress;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.util.Log;
import android.webkit.JavascriptInterface;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Arrays;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Runs the AI model behind Cô Cú on the phone. The learner brings any .gguf file; llama.cpp's server (packed in the
 * APK as libllama-server.so) loads it and is reached over a socket file only this app can open, so the app still
 * needs no INTERNET permission. The page sees this object as window.AndroidOwlModel.
 */
final class OwlModel {
    interface Host {
        /** Calls window.__onOwlModel(id, type, text) in the page. */
        void send(String id, String type, String text);
        void pickFile();
    }

    private static final String TAG = "OwlModel";
    private static final long IDLE_MS = 5 * 60_000L;
    private static final long HIDDEN_MS = 60_000L;
    private static final long LOAD_MS = 4 * 60_000L;
    private static final long SPARE_BYTES = 300L << 20;

    private final Context context;
    private final Host host;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Map<String, LocalSocket> open = new ConcurrentHashMap<>();
    private final Map<String, Boolean> wanted = new ConcurrentHashMap<>();
    private final Object serverLock = new Object();
    private volatile Process server;
    private String serving;
    private volatile int importing = -1;
    private final Runnable stopLater = this::stopServerIfFree;

    OwlModel(Context context, Host host) {
        this.context = context.getApplicationContext();
        this.host = host;
    }

    // ---------- What the page can call ----------
    /** {supported, name, bytes, importing}. name is empty without a model; importing is a percentage or -1. */
    @JavascriptInterface
    public String status() {
        File model = model();
        try {
            return new JSONObject()
                .put("supported", supported())
                .put("name", model == null ? "" : model.getName())
                .put("bytes", model == null ? 0 : model.length())
                .put("importing", importing)
                .toString();
        } catch (JSONException e) {
            return "{\"supported\":false}";
        }
    }

    @JavascriptInterface
    public void choose() {
        if (importing < 0) main.post(host::pickFile);
    }

    @JavascriptInterface
    public void remove() {
        new Thread(() -> {
            stopServer();
            for (File f : files()) f.delete();
            host.send("import", "done", "");
        }, "owl-remove").start();
    }

    /** Loads the model ahead of the first question. */
    @JavascriptInterface
    public void warm() {
        if (model() == null) return;
        new Thread(() -> {
            try {
                ensureServer();
                rest(IDLE_MS);
            } catch (IOException e) {
                Log.w(TAG, "The model did not load", e);
            }
        }, "owl-warm").start();
    }

    /** Streams the server's answer back: any number of "line" events, then "end" or "error". */
    @JavascriptInterface
    public void ask(final String id, final String body) {
        wanted.put(id, true);
        new Thread(() -> {
            LocalSocket socket = null;
            String problem = null;
            main.removeCallbacks(stopLater);
            try {
                ensureServer();
                socket = connect();
                open.put(id, socket);
                if (wanted.containsKey(id)) {
                    int status = OwlHttp.request(socket.getInputStream(), socket.getOutputStream(), "POST",
                        "/v1/chat/completions", body, line -> { if (!line.isEmpty()) host.send(id, "line", line); });
                    if (status != 200) problem = "status " + status;
                }
            } catch (Exception e) {
                problem = String.valueOf(e.getMessage());
            } finally {
                open.remove(id);
                close(socket);
                boolean stopped = wanted.remove(id) == null;
                if (!stopped) {
                    if (problem != null) Log.w(TAG, "No answer: " + problem);
                    host.send(id, problem == null ? "end" : "error", problem == null ? "" : problem);
                }
                rest(IDLE_MS);
            }
        }, "owl-ask").start();
    }

    /** Hanging up makes the server stop writing. */
    @JavascriptInterface
    public void stop(String id) {
        wanted.remove(id);
        close(open.get(id));
    }

    // ---------- What the activity calls ----------
    void onHidden() { rest(HIDDEN_MS); }

    void onDestroy() {
        main.removeCallbacks(stopLater);
        new Thread(this::stopServer, "owl-stop").start();
    }

    /** Copies the chosen file into the app. The old model stays until the new one is complete. */
    void importFrom(final Uri uri) {
        if (uri == null || importing >= 0) return;
        importing = 0;
        new Thread(() -> {
            String problem = "failed";
            File part = null;
            try {
                String name = "model.gguf";
                long size = -1;
                try (Cursor c = context.getContentResolver().query(uri, null, null, null, null)) {
                    if (c != null && c.moveToFirst()) {
                        int n = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                        int s = c.getColumnIndex(OpenableColumns.SIZE);
                        if (n >= 0 && c.getString(n) != null) name = c.getString(n);
                        if (s >= 0 && !c.isNull(s)) size = c.getLong(s);
                    }
                }
                name = name.replaceAll("[^A-Za-z0-9._-]", "_");
                if (!name.endsWith(".gguf")) name += ".gguf";
                File dir = dir();
                if (size > 0 && dir.getUsableSpace() < size + SPARE_BYTES) {
                    problem = "space";
                    throw new IOException("Not enough space for " + size + " bytes");
                }
                part = new File(dir, name + ".part");
                try (InputStream in = context.getContentResolver().openInputStream(uri);
                     OutputStream out = new FileOutputStream(part)) {
                    if (in == null) throw new IOException("The file cannot be opened");
                    byte[] buf = new byte[1 << 20];
                    long done = 0;
                    for (int n = in.read(buf); n >= 0; n = in.read(buf)) {
                        if (done == 0 && !(n >= 4 && buf[0] == 'G' && buf[1] == 'G' && buf[2] == 'U' && buf[3] == 'F')) {
                            problem = "not_model";
                            throw new IOException("Not a GGUF file");
                        }
                        out.write(buf, 0, n);
                        done += n;
                        int percent = size > 0 ? (int) Math.min(99, done * 100 / size) : 0;
                        if (percent != importing) {
                            importing = percent;
                            host.send("import", "progress", String.valueOf(percent));
                        }
                    }
                    if (done == 0 || (size > 0 && done != size)) throw new IOException("Copied " + done + " of " + size);
                }
                stopServer();
                File ready = new File(dir, name);
                for (File f : files()) if (!f.equals(part)) f.delete();
                if (!part.renameTo(ready)) throw new IOException("The copy cannot be renamed");
                problem = null;
            } catch (Exception e) {
                Log.w(TAG, "Import failed", e);
            } finally {
                if (problem != null && part != null) part.delete();
                importing = -1;
                host.send("import", problem == null ? "done" : "error", problem == null ? "" : problem);
            }
        }, "owl-import").start();
    }

    // ---------- Files ----------
    /** scripts/owl-model.cjs pushes models into the same folder over USB. */
    private File dir() {
        File outside = context.getExternalFilesDir("models");
        File dir = outside != null ? outside : new File(context.getFilesDir(), "models");
        dir.mkdirs();
        return dir;
    }

    private File[] files() {
        File[] all = dir().listFiles();
        return all == null ? new File[0] : all;
    }

    private File model() {
        return Arrays.stream(files()).filter(f -> f.getName().endsWith(".gguf"))
            .max((a, b) -> Long.compare(a.lastModified(), b.lastModified())).orElse(null);
    }

    private File program() {
        return new File(context.getApplicationInfo().nativeLibraryDir, "libllama-server.so");
    }

    private boolean supported() {
        return Build.VERSION.SDK_INT >= 28 && program().canExecute();
    }

    // ---------- The server ----------
    private File socketFile() {
        return new File(context.getFilesDir(), "owl.sock");
    }

    private LocalSocket connect() throws IOException {
        LocalSocket socket = new LocalSocket();
        try {
            socket.connect(new LocalSocketAddress(socketFile().getPath(), LocalSocketAddress.Namespace.FILESYSTEM));
        } catch (IOException e) {
            close(socket);
            throw e;
        }
        return socket;
    }

    private void ensureServer() throws IOException {
        synchronized (serverLock) {
            File model = model();
            if (model == null || !supported()) throw new IOException("No model");
            String key = model.getPath() + model.length() + model.lastModified();
            if (server != null && server.isAlive() && key.equals(serving)) return;
            stopServer();
            socketFile().delete();
            File log = new File(context.getCacheDir(), "owl-server.log");
            int threads = Math.max(2, Math.min(4, Runtime.getRuntime().availableProcessors() - 2));
            ProcessBuilder starter = new ProcessBuilder(program().getPath(), "-m", model.getPath(),
                "--host", socketFile().getPath(), "-c", "2048", "-np", "1", "-t", String.valueOf(threads),
                "--jinja", "--no-ui",
                "--cache-ram", "0"); // Otherwise old conversations may fill up to 8 GB of memory
            starter.environment().put("LD_LIBRARY_PATH", context.getApplicationInfo().nativeLibraryDir);
            starter.directory(context.getFilesDir());
            starter.redirectErrorStream(true).redirectOutput(log);
            server = starter.start();
            serving = key;
            long deadline = System.currentTimeMillis() + LOAD_MS;
            while (!healthy()) {
                if (!server.isAlive() || System.currentTimeMillis() > deadline) {
                    boolean died = !server.isAlive();
                    stopServer();
                    throw new IOException((died ? "The model could not be loaded: " : "Loading took too long: ") + tail(log));
                }
                try {
                    Thread.sleep(250);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new IOException("Interrupted");
                }
            }
        }
    }

    private boolean healthy() {
        LocalSocket socket = null;
        try {
            socket = connect();
            return OwlHttp.request(socket.getInputStream(), socket.getOutputStream(), "GET", "/health", null, line -> {}) == 200;
        } catch (IOException | NumberFormatException e) {
            return false; // Not listening yet
        } finally {
            close(socket);
        }
    }

    /** The model holds two or more gigabytes of memory, so it does not stay when nobody talks. */
    private void rest(long ms) {
        main.removeCallbacks(stopLater);
        main.postDelayed(stopLater, ms);
    }

    private void stopServerIfFree() {
        if (wanted.isEmpty()) new Thread(this::stopServer, "owl-stop").start();
        else rest(HIDDEN_MS);
    }

    private void stopServer() {
        synchronized (serverLock) {
            if (server != null) server.destroy();
            server = null;
            serving = null;
        }
    }

    private static void close(LocalSocket socket) {
        if (socket == null) return;
        try { socket.shutdownInput(); } catch (IOException ignored) {}
        try { socket.shutdownOutput(); } catch (IOException ignored) {}
        try { socket.close(); } catch (IOException ignored) {}
    }

    private static String tail(File log) {
        try (FileInputStream in = new FileInputStream(log)) {
            long skip = Math.max(0, log.length() - 600);
            while (skip > 0) skip -= in.skip(skip);
            byte[] end = new byte[600];
            int n = in.read(end);
            return n <= 0 ? "" : new String(end, 0, n, java.nio.charset.StandardCharsets.UTF_8);
        } catch (IOException e) {
            return "";
        }
    }
}
