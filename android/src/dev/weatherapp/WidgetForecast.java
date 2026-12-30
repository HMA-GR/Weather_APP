package dev.weatherapp;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

final class WidgetForecast {
    private static final String STORAGE = "weather_widgets";
    private static final String FIELDS = "temperature_2m,weather_code,is_day";
    private static final String HOURLY_FIELDS = FIELDS + ",precipitation_probability,precipitation";
    private static final int MAX_RESPONSE_BYTES = 262144;
    private static final long FRESH_MILLIS = 25 * 60 * 1000L;
    private static final Place ISTANBUL = new Place("İstanbul", 41.0082, 28.9784);
    static final DateTimeFormatter CLOCK = DateTimeFormatter.ofPattern("HH:mm");

    static final class Place {
        final String name;
        final double latitude;
        final double longitude;

        Place(String name, double latitude, double longitude) {
            this.name = name;
            this.latitude = latitude;
            this.longitude = longitude;
        }

        static Place parse(JSONObject json) throws JSONException {
            double latitude = json.getDouble("latitude");
            double longitude = json.getDouble("longitude");
            String name = json.getString("name").trim();
            if (!Double.isFinite(latitude) || !Double.isFinite(longitude)
                    || Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || name.isEmpty()) {
                throw new JSONException("Invalid widget location");
            }
            return new Place(name.substring(0, Math.min(120, name.length())), latitude, longitude);
        }

        boolean matches(Place other) {
            return Double.compare(latitude, other.latitude) == 0
                && Double.compare(longitude, other.longitude) == 0;
        }

        JSONObject json() throws JSONException {
            return new JSONObject().put("name", name).put("latitude", latitude).put("longitude", longitude);
        }
    }

    private WidgetForecast() {}

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences(STORAGE, Context.MODE_PRIVATE);
    }

    static Place selected(Context context) {
        try {
            return Place.parse(new JSONObject(preferences(context).getString("place", "{}")));
        } catch (JSONException ignored) {
            return ISTANBUL;
        }
    }

    static synchronized boolean select(Context context, Place place) throws JSONException {
        Place previous = selected(context);
        if (previous.matches(place) && previous.name.equals(place.name)) return false;
        SharedPreferences.Editor change = preferences(context).edit().putString("place", place.json().toString());
        if (!previous.matches(place)) change.remove("forecast").remove("theme").remove("themeAt");
        change.apply();
        return true;
    }

    static boolean store(Context context, Place place, JSONObject snapshot) {
        return store(context, place, snapshot, 0);
    }

    static synchronized boolean store(Context context, Place place, JSONObject snapshot, long backgroundStartedAt) {
        if (!selected(context).matches(place)) return false;
        JSONObject prior = read(context);
        long latest = prior == null ? 0 : prior.optLong("savedAt");
        long acceptedSince = backgroundStartedAt == 0 ? snapshot.optLong("savedAt") : backgroundStartedAt;
        if (latest > acceptedSince) return false;
        SharedPreferences preferences = preferences(context);
        SharedPreferences.Editor change = preferences.edit().putString("forecast", snapshot.toString());
        if (backgroundStartedAt != 0 && preferences.getLong("themeAt", 0) <= backgroundStartedAt) {
            change.remove("theme").remove("themeAt");
        }
        change.apply();
        return true;
    }

    static synchronized boolean setTheme(Context context, Place place, JSONObject message) throws JSONException {
        if (!selected(context).matches(place)) return false;
        JSONObject theme = new JSONObject().put("weather_code", message.getInt("weather_code"))
            .put("is_day", message.getInt("is_day"));
        SharedPreferences preferences = preferences(context);
        String serialized = theme.toString();
        boolean changed = !serialized.equals(preferences.getString("theme", ""));
        preferences.edit().putString("theme", serialized).putLong("themeAt", System.currentTimeMillis()).apply();
        return changed;
    }

    private static JSONObject storedJson(Context context, String key) {
        try {
            return new JSONObject(preferences(context).getString(key, ""));
        } catch (JSONException ignored) {
            return null;
        }
    }

    static JSONObject read(Context context) { return storedJson(context, "forecast"); }
    static JSONObject theme(Context context) { return storedJson(context, "theme"); }

    static boolean isFresh(JSONObject data) {
        return data != null && System.currentTimeMillis() - data.optLong("savedAt") < FRESH_MILLIS;
    }

    static JSONObject snapshot(JSONObject message) throws JSONException {
        JSONArray hours = message.getJSONArray("hours");
        ZoneId timezone = ZoneId.of(message.getString("timezone"));
        long savedAt = message.getLong("savedAt");
        if (hours.length() != 4 || savedAt <= 0 || savedAt > System.currentTimeMillis() + 60000) {
            throw new JSONException("Invalid widget forecast");
        }
        return new JSONObject().put("hours", hours).put("timezone", timezone.getId()).put("savedAt", savedAt);
    }

    static JSONObject fetch(Place place) throws IOException, JSONException {
        Uri uri = Uri.parse("https://api.open-meteo.com/v1/forecast").buildUpon()
            .appendQueryParameter("latitude", Double.toString(place.latitude))
            .appendQueryParameter("longitude", Double.toString(place.longitude))
            .appendQueryParameter("timezone", "auto")
            .appendQueryParameter("timeformat", "unixtime")
            .appendQueryParameter("forecast_hours", "6")
            .appendQueryParameter("current", FIELDS + ",apparent_temperature")
            .appendQueryParameter("hourly", HOURLY_FIELDS)
            .build();
        HttpURLConnection connection = (HttpURLConnection) new URL(uri.toString()).openConnection();
        connection.setConnectTimeout(3000);
        connection.setReadTimeout(3000);
        connection.setInstanceFollowRedirects(false);
        try {
            if (connection.getResponseCode() != 200) throw new IOException("Forecast unavailable");
            try (InputStream stream = connection.getInputStream()) {
                return parse(new JSONObject(readText(stream)));
            }
        } finally {
            connection.disconnect();
        }
    }

    static JSONObject parse(JSONObject data) throws JSONException {
        JSONObject current = data.getJSONObject("current");
        JSONObject hourly = data.getJSONObject("hourly");
        JSONArray times = hourly.getJSONArray("time");
        ZoneId timezone = ZoneId.of(data.getString("timezone"));
        long currentTime = current.getLong("time");
        JSONArray rows = new JSONArray();
        rows.put(current);
        for (int i = 0; i < times.length() && rows.length() < 4; i++) {
            long time = times.optLong(i, 0);
            if (time <= currentTime) continue;
            JSONObject row = new JSONObject();
            row.put("time", CLOCK.withZone(timezone).format(Instant.ofEpochSecond(time)));
            for (String field : HOURLY_FIELDS.split(",")) {
                JSONArray values = hourly.optJSONArray(field);
                row.put(field, values == null || values.isNull(i) ? JSONObject.NULL : values.opt(i));
            }
            rows.put(row);
        }
        if (rows.length() != 4) throw new JSONException("Incomplete widget forecast");
        return new JSONObject().put("hours", rows).put("timezone", timezone.getId())
            .put("savedAt", System.currentTimeMillis());
    }

    static String readText(InputStream stream) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        byte[] bytes = new byte[4096];
        int count;
        while ((count = stream.read(bytes)) != -1) {
            if (output.size() + count > MAX_RESPONSE_BYTES) throw new IOException("Forecast is too large");
            output.write(bytes, 0, count);
        }
        return output.toString(StandardCharsets.UTF_8.name());
    }
}
