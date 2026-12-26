package app.englishsingularity;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** The little HTTP that is needed to talk to llama.cpp's server over a socket inside the app. No Android classes. */
final class OwlHttp {
    interface Lines { void line(String text) throws IOException; }

    private OwlHttp() {}

    /** Sends one request and hands over the answer line by line as it arrives. Returns the status code. */
    static int request(InputStream rawIn, OutputStream out, String method, String path, String body, Lines lines) throws IOException {
        byte[] payload = body == null ? new byte[0] : body.getBytes(StandardCharsets.UTF_8);
        String head = method + " " + path + " HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n"
            + "Content-Type: application/json\r\nContent-Length: " + payload.length + "\r\n\r\n";
        out.write(head.getBytes(StandardCharsets.US_ASCII));
        out.write(payload);
        out.flush();

        InputStream in = new BufferedInputStream(rawIn, 8192);
        String[] first = readLine(in).split(" ");
        if (first.length < 2) throw new IOException("Not an HTTP answer");
        int status = Integer.parseInt(first[1]);
        boolean chunked = false;
        long length = -1;
        for (String h = readLine(in); !h.isEmpty(); h = readLine(in)) {
            String lower = h.toLowerCase(java.util.Locale.ROOT);
            if (lower.startsWith("transfer-encoding:") && lower.contains("chunked")) chunked = true;
            if (lower.startsWith("content-length:")) length = Long.parseLong(lower.substring(15).trim());
        }

        // Lines are cut as bytes, so a letter split between two chunks is never decoded in halves
        ByteArrayOutputStream line = new ByteArrayOutputStream();
        if (chunked) {
            while (true) {
                int size = Integer.parseInt(readLine(in).split(";")[0].trim(), 16);
                if (size == 0) break;
                copy(in, size, line, lines);
                readLine(in);
            }
        } else {
            copy(in, length < 0 ? Long.MAX_VALUE : length, line, lines);
        }
        if (line.size() > 0) lines.line(new String(line.toByteArray(), StandardCharsets.UTF_8));
        return status;
    }

    private static void copy(InputStream in, long count, ByteArrayOutputStream line, Lines lines) throws IOException {
        for (long i = 0; i < count; i++) {
            int b = in.read();
            if (b < 0) {
                if (count == Long.MAX_VALUE) return;
                throw new EOFException("The answer was cut off");
            }
            if (b == '\n') {
                lines.line(new String(line.toByteArray(), StandardCharsets.UTF_8));
                line.reset();
            } else if (b != '\r') {
                line.write(b);
            }
        }
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream text = new ByteArrayOutputStream();
        for (int b = in.read(); b != '\n'; b = in.read()) {
            if (b < 0) throw new EOFException("The answer was cut off");
            if (b != '\r') text.write(b);
        }
        return new String(text.toByteArray(), StandardCharsets.US_ASCII);
    }
}
