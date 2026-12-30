package dev.weatherapp;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

public abstract class WeatherWidgets extends AppWidgetProvider {
    public static final class Small extends WeatherWidgets {}
    public static final class Wide extends WeatherWidgets {}

    private static final ExecutorService worker = Executors.newSingleThreadExecutor();
    private static final AtomicBoolean refreshing = new AtomicBoolean();
    private static JSONObject conditions;

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        render(context, manager, ids, this instanceof Wide);
        if (ids.length == 0 || WidgetForecast.isFresh(WidgetForecast.read(context))
                || !refreshing.compareAndSet(false, true)) return;
        final PendingResult event = goAsync();
        final Context app = context.getApplicationContext();
        worker.execute(new Runnable() {
            @Override
            public void run() {
                WidgetForecast.Place place = WidgetForecast.selected(app);
                long startedAt = System.currentTimeMillis();
                try {
                    if (WidgetForecast.store(app, place, WidgetForecast.fetch(place), startedAt)) refreshViews(app);
                } catch (IOException | JSONException | DateTimeException ignored) {
                    // Keep the previous forecast and its update time during an outage.
                } finally {
                    refreshing.set(false);
                    if (event != null) event.finish();
                }
            }
        });
    }

    static void pin(Context context, boolean wide) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName provider = new ComponentName(context, wide ? Wide.class : Small.class);
        if (!manager.isRequestPinAppWidgetSupported() || !manager.requestPinAppWidget(provider, null, null)) {
            Toast.makeText(context, R.string.widget_pin_fallback, Toast.LENGTH_LONG).show();
        }
    }

    static void accept(Context context, String message) {
        if (message.length() > 12000) return;
        try {
            JSONObject json = new JSONObject(message);
            WidgetForecast.Place place = WidgetForecast.Place.parse(json.getJSONObject("place"));
            switch (json.getString("action")) {
                case "widget-place":
                    if (WidgetForecast.select(context, place)) refreshViews(context);
                    break;
                case "widget-theme":
                    if (WidgetForecast.setTheme(context, place, json)) refreshViews(context);
                    break;
                case "widget-forecast":
                    if (WidgetForecast.store(context, place, WidgetForecast.snapshot(json))) refreshViews(context);
                    break;
                default:
                    break;
            }
        } catch (JSONException | DateTimeException ignored) {
            // Ignore incomplete messages without overwriting the installed widgets.
        }
    }

    private static void refreshViews(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        render(context, manager, manager.getAppWidgetIds(new ComponentName(context, Small.class)), false);
        render(context, manager, manager.getAppWidgetIds(new ComponentName(context, Wide.class)), true);
    }

    private static void render(Context context, AppWidgetManager manager, int[] ids, boolean wide) {
        if (ids.length == 0) return;
        WidgetForecast.Place place = WidgetForecast.selected(context);
        JSONObject data = WidgetForecast.read(context);
        JSONArray rows = data == null ? null : data.optJSONArray("hours");
        JSONObject current = getRow(rows, 0);
        JSONObject override = WidgetForecast.theme(context);
        JSONObject palette = paletteFor(context, override == null ? current : override);
        String backgroundColor = palette.optString("bg", "#e8eff7");
        int primary = Color.parseColor(palette.optString("ink", "#171c24"));
        int background = Color.parseColor(backgroundColor);
        int secondary = Color.rgb(
            mutedChannel(Color.red(primary), Color.red(background)),
            mutedChannel(Color.green(primary), Color.green(background)),
            mutedChannel(Color.blue(primary), Color.blue(background)));
        int drawable = context.getResources().getIdentifier("widget_theme_" + backgroundColor.substring(1),
            "drawable", context.getPackageName());
        RemoteViews view = new RemoteViews(context.getPackageName(), wide ? R.layout.widget_wide : R.layout.widget_small);
        view.setInt(R.id.widget_root, "setBackgroundResource", drawable != 0 ? drawable : R.drawable.widget_background);
        PendingIntent open = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        view.setOnClickPendingIntent(R.id.widget_root, open);
        view.setTextViewText(R.id.widget_place, place.name);
        view.setTextColor(R.id.widget_place, wide ? secondary : primary);
        if (wide) {
            view.setTextViewText(R.id.widget_updated, updateLabel(data));
            view.setTextColor(R.id.widget_updated, secondary);
            view.removeAllViews(R.id.widget_hours);
            for (int index = 1; index <= 3; index++) {
                JSONObject row = getRow(rows, index);
                RemoteViews cell = new RemoteViews(context.getPackageName(), R.layout.widget_hour);
                String probability = format(row.optDouble("precipitation_probability"), "0", "%", "");
                String amount = format(row.optDouble("precipitation"), "0.#", "", " mm");
                cell.setTextViewText(R.id.widget_time, row.optString("time", "—"));
                cell.setTextViewText(R.id.widget_temperature, format(row.optDouble("temperature_2m"), "0", "", "°"));
                cell.setTextViewText(R.id.widget_rain, probability + " · " + amount);
                cell.setTextColor(R.id.widget_time, secondary);
                cell.setTextColor(R.id.widget_temperature, primary);
                cell.setTextColor(R.id.widget_rain, secondary);
                cell.setContentDescription(R.id.widget_rain, "Yağış ihtimali " + probability + ", miktar " + amount);
                applyIcon(context, cell, row);
                view.addView(R.id.widget_hours, cell);
            }
        } else {
            view.setTextColor(R.id.widget_temperature, primary);
            view.setTextColor(R.id.widget_condition, secondary);
            view.setTextViewText(R.id.widget_temperature, format(current.optDouble("temperature_2m"), "0", "", "°"));
            String title = applyIcon(context, view, current);
            double apparentTemperature = current.optDouble("apparent_temperature");
            if (Double.isFinite(apparentTemperature)) {
                String feels = format(apparentTemperature, "0", "", "°C");
                view.setTextViewText(R.id.widget_condition, title + " · " + feels);
                view.setContentDescription(R.id.widget_condition, title + ", hissedilen sıcaklık " + feels);
            } else {
                view.setTextViewText(R.id.widget_condition, title);
            }
        }
        manager.updateAppWidget(ids, view);
    }

    private static JSONObject getRow(JSONArray rows, int index) {
        JSONObject row = rows == null ? null : rows.optJSONObject(index);
        return row == null ? new JSONObject() : row;
    }

    private static String updateLabel(JSONObject data) {
        if (data == null) return "Tahmin yok";
        return "Son kayıt " + WidgetForecast.CLOCK.withZone(ZoneId.of(data.optString("timezone", "UTC")))
            .format(Instant.ofEpochMilli(data.optLong("savedAt")));
    }

    private static String format(double value, String pattern, String prefix, String suffix) {
        if (!Double.isFinite(value)) return "—";
        DecimalFormat number = new DecimalFormat(pattern, DecimalFormatSymbols.getInstance(Locale.US));
        number.setRoundingMode(java.math.RoundingMode.HALF_UP);
        return prefix + number.format(Math.abs(value) < .5 && "0".equals(pattern) ? 0 : value) + suffix;
    }

    private static synchronized JSONObject conditions(Context context) {
        if (conditions == null) {
            try (InputStream stream = context.getAssets().open("widget-weather.json")) {
                conditions = new JSONObject(WidgetForecast.readText(stream));
            } catch (IOException | JSONException ignored) {
                conditions = new JSONObject();
            }
        }
        return conditions;
    }

    private static int mutedChannel(int foreground, int background) {
        return Math.round(foreground * .89f + background * .11f);
    }

    private static JSONObject paletteFor(Context context, JSONObject row) {
        int code = row.optInt("weather_code", -1);
        if (row.length() == 0) return new JSONObject();
        JSONObject condition = conditions(context).optJSONObject(Integer.toString(code));
        if (condition == null) condition = conditions(context).optJSONObject("3");
        JSONObject palette = condition == null ? null :
            condition.optJSONObject(row.optInt("is_day", 0) == 1 ? "day" : "night");
        return palette == null ? new JSONObject() : palette;
    }

    private static String applyIcon(Context context, RemoteViews view, JSONObject row) {
        JSONObject condition = conditions(context).optJSONObject(Integer.toString(row.optInt("weather_code", -1)));
        if (condition == null) {
            view.setViewVisibility(R.id.widget_icon, View.INVISIBLE);
            return "Tahmin bekleniyor";
        }
        String title = condition.optString("title", "Hava durumu");
        String phase = row.optInt("is_day", 1) == 1 ? "day" : "night";
        String icon = condition.optString("icon").replace("{phase}", phase).replace('-', '_');
        int drawable = context.getResources().getIdentifier("weather_" + icon, "drawable", context.getPackageName());
        view.setViewVisibility(R.id.widget_icon, drawable == 0 ? View.INVISIBLE : View.VISIBLE);
        if (drawable != 0) view.setImageViewResource(R.id.widget_icon, drawable);
        view.setContentDescription(R.id.widget_icon, title);
        return title;
    }
}
