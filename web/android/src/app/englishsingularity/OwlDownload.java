package app.englishsingularity;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Collections;
import java.util.function.BooleanSupplier;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** Fetches, checks and unpacks one big file. Nothing here belongs to Android, so it can be tried on a computer. */
final class OwlDownload {
    interface Progress {
        void at(long done, long total);
    }

    static final class Cancelled extends IOException {
        Cancelled() { super("Cancelled by the learner"); }
    }

    private static final int MAX_REDIRECTS = 6;

    private OwlDownload() {}

    /** Goes on where an earlier try stopped. Afterwards part has every byte; the caller checks which bytes they are. */
    static void fetch(String address, File part, long bytes, BooleanSupplier cancelled, Progress progress) throws IOException {
        if (part.length() > bytes) part.delete();
        if (part.length() == bytes) return;
        long existing = part.length();
        HttpURLConnection conn = connect(address, existing);
        try {
            int code = conn.getResponseCode();
            if (code != HttpURLConnection.HTTP_OK && code != HttpURLConnection.HTTP_PARTIAL) throw new IOException("HTTP " + code);
            boolean append = code == HttpURLConnection.HTTP_PARTIAL && existing > 0;
            long done = append ? existing : 0;
            progress.at(done, bytes);
            try (InputStream in = conn.getInputStream(); OutputStream out = new FileOutputStream(part, append)) {
                byte[] buf = new byte[128 * 1024];
                for (int n = in.read(buf); n >= 0; n = in.read(buf)) {
                    if (cancelled.getAsBoolean()) throw new Cancelled();
                    out.write(buf, 0, n);
                    done += n;
                    progress.at(done, bytes);
                }
            }
            if (done != bytes) throw new IOException("Got " + done + " of " + bytes + " bytes");
        } finally {
            conn.disconnect();
        }
    }

    private static HttpURLConnection connect(String address, long from) throws IOException {
        URL url = new URL(address);
        for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(20_000);
            conn.setReadTimeout(30_000);
            conn.setInstanceFollowRedirects(false);
            conn.setRequestProperty("User-Agent", "EnglishSingularity-Android/1.0");
            if (from > 0) conn.setRequestProperty("Range", "bytes=" + from + "-");
            int code = conn.getResponseCode();
            if (code < 300 || code >= 400) return conn;
            String next = conn.getHeaderField("Location");
            conn.disconnect();
            if (next == null || next.isEmpty()) throw new IOException("Redirect without Location");
            url = new URL(url, next);
        }
        throw new IOException("Too many redirects");
    }

    static String sha256(File file, BooleanSupplier cancelled) throws IOException {
        MessageDigest digest;
        try {
            digest = MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new IOException(e);
        }
        try (InputStream in = new DigestInputStream(new FileInputStream(file), digest)) {
            byte[] buf = new byte[1 << 20];
            while (in.read(buf) >= 0) if (cancelled.getAsBoolean()) throw new Cancelled();
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : digest.digest()) hex.append(String.format("%02x", b));
        return hex.toString();
    }

    /** The folder appears only when every file in it is complete. */
    static void unzip(File zip, File folder, BooleanSupplier cancelled, Progress progress) throws IOException {
        File making = new File(folder.getPath() + ".making");
        delete(making);
        if (!making.mkdirs()) throw new IOException("No folder " + making);
        try (ZipFile from = new ZipFile(zip)) {
            long total = 0;
            for (ZipEntry e : Collections.list(from.entries())) total += e.getSize();
            long done = 0;
            byte[] buf = new byte[1 << 20];
            for (ZipEntry e : Collections.list(from.entries())) {
                if (!e.getName().matches("[a-zA-Z0-9.-]+")) throw new IOException("Unexpected name " + e.getName());
                try (InputStream in = from.getInputStream(e); OutputStream out = new FileOutputStream(new File(making, e.getName()))) {
                    for (int n = in.read(buf); n >= 0; n = in.read(buf)) {
                        if (cancelled.getAsBoolean()) throw new Cancelled();
                        out.write(buf, 0, n);
                        done += n;
                        progress.at(done, total);
                    }
                }
            }
            delete(folder);
            if (!making.renameTo(folder)) throw new IOException("Could not finish " + folder);
        } finally {
            delete(making);
        }
    }

    static void delete(File file) {
        File[] inside = file.listFiles();
        if (inside != null) for (File f : inside) delete(f);
        file.delete();
    }
}
