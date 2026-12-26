package app.englishsingularity;

import android.content.Context;
import android.content.res.Resources;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Typeface;
import android.os.Build;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.util.DisplayMetrics;

/**
 * Draws what a home screen widget cannot lay out itself in the app's Slash style: the dotted colour
 * field with its slanted edges, and slanted plates of display type. Colours match skin-slash.css.
 */
final class WidgetSlash {

    static final String SKIN = "slash";
    private static final float TILT = 3f;
    private static final float SLANT = 0.2f;

    /** The colour field, and the same accent readable as text on black. */
    final int field, ink;
    private final Resources res;
    private final float dp;
    private final float textScale;
    private final Typeface display;

    WidgetSlash(Context context, String accent) {
        res = context.getResources();
        dp = res.getDisplayMetrics().density;
        textScale = res.getConfiguration().fontScale;
        display = displayFont(res);
        switch (accent) {
            case "gold": field = 0xffffd800; ink = 0xffffd800; break;
            case "rose": field = 0xffd4000f; ink = 0xffff8a93; break;
            case "emerald": field = 0xff00704a; ink = 0xff34d399; break;
            case "cyan": field = 0xff006994; ink = 0xff6fd6ff; break;
            case "violet": field = 0xff6a1fd0; ink = 0xffcbb0ff; break;
            default: field = 0xff1238d6; ink = 0xff6fd6ff;
        }
    }

    private static Typeface displayFont(Resources res) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                return res.getFont(R.font.widget_archivo);
            } catch (Resources.NotFoundException ignored) {}
        }
        return Typeface.create("sans-serif-black", Typeface.NORMAL);
    }

    float toDp(int px) {
        return px / dp;
    }

    int px(float value) {
        return Math.round(value * dp);
    }

    /** The colour field behind everything: halftone dots, top and bottom edges on a slant. */
    Bitmap field(float widthDp, float heightDp) {
        DisplayMetrics screen = res.getDisplayMetrics();
        float w = widthDp * dp, h = heightDp * dp;
        // Pictures of one widget may use 1.5 screens of memory; upright and sideways share it
        float scale = (float) Math.min(1, Math.sqrt(0.4 * screen.widthPixels * screen.heightPixels / (w * h)));
        Bitmap bitmap = Bitmap.createBitmap(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        canvas.scale(scale, scale);
        float cut = Math.min(10 * dp, h * 0.08f);
        Path shape = polygon(0, cut, w, 0, w * 0.985f, h - cut, w * 0.015f, h);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(field);
        canvas.drawPath(shape, paint);
        canvas.clipPath(shape);
        paint.setColor(0x3d000000);
        for (float y = 4.5f * dp; y < h; y += 9 * dp) {
            for (float x = 4.5f * dp; x < w; x += 9 * dp) canvas.drawCircle(x, y, 1.6f * dp, paint);
        }
        return bitmap;
    }

    /** White on black, as large as fits; long phrases take more lines. */
    Bitmap word(String text, float maxWidthDp, float maxHeightDp, float maxTextDp) {
        return plate(text, maxWidthDp, maxHeightDp, maxTextDp, 3, 0xff000000, 0xffffffff, false);
    }

    /** Black on white with a black echo: the one button that asks for a tap. */
    Bitmap button(String text, float maxWidthDp, float maxHeightDp) {
        return plate(text, maxWidthDp, maxHeightDp, 19, 1, 0xffffffff, 0xff000000, true);
    }

    private Bitmap plate(String text, float maxWidthDp, float maxHeightDp, float maxTextDp, int maxLines, int back, int front, boolean isButton) {
        float maxWidth = maxWidthDp * dp, maxHeight = maxHeightDp * dp;
        float padStart = (isButton ? 16 : 10) * dp, padEnd = (isButton ? 18 : 14) * dp, padY = (isButton ? 0 : 3) * dp;
        float echo = isButton ? 5 * dp : 0;
        double tilt = isButton ? 0 : Math.toRadians(TILT);

        TextPaint type = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        type.setTypeface(display);
        type.setTextSkewX(-SLANT);
        type.setColor(front);
        type.setLetterSpacing(-0.02f);

        StaticLayout lines = null;
        float width = 0, height = 0;
        for (float size = maxTextDp * Math.max(1, textScale); size >= 7; size -= 1) {
            type.setTextSize(size * dp);
            float slant = SLANT * size * dp;
            float room = maxWidth - padStart - padEnd - slant - echo;
            float longest = 0;
            for (String part : text.split("\\s+")) longest = Math.max(longest, type.measureText(part));
            lines = StaticLayout.Builder.obtain(text, 0, text.length(), type, Math.max(1, (int) Math.ceil(room)))
                .setAlignment(Layout.Alignment.ALIGN_NORMAL).setIncludePad(false).setLineSpacing(0, 0.95f).build();
            float widest = 0;
            for (int i = 0; i < lines.getLineCount(); i++) widest = Math.max(widest, lines.getLineMax(i));
            width = widest + padStart + padEnd + slant;
            height = Math.max(lines.getHeight() + 2 * padY, isButton ? maxHeight - echo : 0);
            if (longest <= room && lines.getLineCount() <= maxLines && height + echo + width * Math.sin(tilt) <= maxHeight) break;
        }

        float rise = (float) (width * Math.sin(tilt));
        Bitmap bitmap = Bitmap.createBitmap((int) Math.ceil(Math.min(width + echo + dp, maxWidth)),
            (int) Math.ceil(Math.min(height + rise + echo, maxHeight)), Bitmap.Config.ARGB_8888);
        bitmap.setDensity(res.getDisplayMetrics().densityDpi);
        Canvas canvas = new Canvas(bitmap);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        if (isButton) {
            paint.setColor(0xff000000);
            canvas.save();
            canvas.translate(echo, echo);
            canvas.drawPath(polygon(width * 0.015f, height * 0.08f, width * 0.995f, 0, width * 0.97f, height * 0.93f, 0, height), paint);
            canvas.restore();
        }
        canvas.translate(0, rise);
        canvas.rotate((float) -Math.toDegrees(tilt));
        paint.setColor(back);
        canvas.drawPath(isButton
            ? polygon(width * 0.015f, height * 0.08f, width * 0.995f, 0, width * 0.97f, height * 0.93f, 0, height)
            : polygon(0, height * 0.09f, width, 0, width * 0.96f, height, width * 0.03f, height * 0.93f), paint);
        canvas.translate(padStart, (height - lines.getHeight()) / 2);
        lines.draw(canvas);
        return bitmap;
    }

    private static Path polygon(float... points) {
        Path path = new Path();
        path.moveTo(points[0], points[1]);
        for (int i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
        path.close();
        return path;
    }

    /** Text sizes in px for the black slab; a part that does not fit is left out rather than cut. */
    static final class Fit {
        float meaning, ipa, example;
        int meaningLines;
        boolean showIpa, showExample;
    }

    /** The largest sizes at which the whole text fits, so the slab is filled whatever its shape. */
    Fit fit(String ipa, String meaning, String example, float widthDp, float heightDp) {
        Fit fit = new Fit();
        // In a tight space large text gives way down to 12dp, so the meaning stays whole
        int smallest = Math.round(100 * 12 / (18 * textScale));
        for (int parts = 2; parts >= 0; parts--) { // everything, then no example, then the meaning alone
            fit.showExample = parts == 2 && !example.isEmpty();
            fit.showIpa = parts >= 1 && !ipa.isEmpty();
            for (int percent = 160; percent >= (parts == 0 ? smallest : 90); percent -= 5) {
                float zoom = percent / 100f;
                fit.meaning = 18 * zoom * textScale * dp;
                fit.ipa = 14 * Math.max(1, Math.min(zoom, 1.2f)) * textScale * dp;
                fit.example = 15 * Math.max(0.94f, Math.min(zoom, 1.3f)) * textScale * dp;
                StaticLayout main = measure(meaning, fit.meaning, "sans-serif-medium", widthDp);
                float height = main.getHeight();
                if (fit.showIpa) {
                    StaticLayout line = measure(ipa, fit.ipa, "sans-serif", widthDp);
                    height += line.getLineCount() > 1 ? Float.MAX_VALUE : line.getHeight() + 2 * dp;
                }
                if (fit.showExample) height += measure(example, fit.example, "sans-serif", widthDp).getHeight() + 8 * dp;
                fit.meaningLines = main.getLineCount();
                if (height <= heightDp * dp) return fit;
            }
        }
        fit.meaningLines = Math.max(1, (int) (heightDp * dp / (fit.meaning * 1.2f)));
        return fit;
    }

    private StaticLayout measure(String text, float size, String family, float widthDp) {
        TextPaint paint = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        paint.setTypeface(Typeface.create(family, Typeface.NORMAL));
        paint.setTextSize(size);
        return StaticLayout.Builder.obtain(text, 0, text.length(), paint, Math.max(1, (int) (widthDp * dp))).build();
    }
}
