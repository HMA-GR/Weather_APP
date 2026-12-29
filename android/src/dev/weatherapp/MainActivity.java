package dev.weatherapp;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Address;
import android.location.Geocoder;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String APP_ORIGIN = "https://" + APP_HOST;
    private static final String APP_URL = APP_ORIGIN + "/index.html";
    private static final int LOCATION_REQUEST = 1;
    private WebView web;
    private GeolocationPermissions.Callback locationCallback;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setGeolocationEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!APP_HOST.equals(uri.getHost())) return null;
                if ("https".equals(uri.getScheme()) && "/device-place".equals(uri.getPath())) {
                    return resolveDevicePlace(uri);
                }
                if (!APP_URL.equals(uri.toString())) {
                    return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                        Collections.emptyMap(), null);
                }
                try {
                    return new WebResourceResponse("text/html", "UTF-8", getAssets().open("index.html"));
                } catch (IOException exception) {
                    return new WebResourceResponse("text/plain", "UTF-8", 500, "Asset missing",
                        Collections.emptyMap(), null);
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (APP_URL.equals(uri.toString())) return false;
                if (request.isForMainFrame() && request.hasGesture()
                        && "https".equals(uri.getScheme()) && "open-meteo.com".equals(uri.getHost())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (ActivityNotFoundException ignored) {
                        // The forecast remains available without an installed browser.
                    }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (!APP_ORIGIN.equals(origin) || locationCallback != null) {
                    callback.invoke(origin, false, false);
                } else if (hasLocationPermission()) {
                    callback.invoke(origin, true, false);
                } else {
                    locationCallback = callback;
                    requestPermissions(new String[] {
                        Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION
                    }, LOCATION_REQUEST);
                }
            }
        });
        setContentView(web);
        web.loadUrl(APP_URL);
    }

    @SuppressWarnings("deprecation")
    private WebResourceResponse resolveDevicePlace(Uri uri) {
        JSONObject place = new JSONObject();
        if (hasLocationPermission() && Geocoder.isPresent()) {
            try {
                double latitude = Double.parseDouble(uri.getQueryParameter("latitude"));
                double longitude = Double.parseDouble(uri.getQueryParameter("longitude"));
                if (Double.isFinite(latitude) && Double.isFinite(longitude)
                        && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) {
                    // WebView invokes shouldInterceptRequest off the main thread.
                    List<Address> matches = new Geocoder(this, new Locale("tr", "TR"))
                        .getFromLocation(latitude, longitude, 1);
                    if (matches != null && !matches.isEmpty()) {
                        Address address = matches.get(0);
                        String name = address.getLocality();
                        if (name == null) name = address.getSubAdminArea();
                        if (name == null) name = address.getAdminArea();
                        place.put("name", name);
                        place.put("country", address.getCountryName());
                    }
                }
            } catch (IOException | IllegalArgumentException | JSONException | NullPointerException ignored) {
                // GPS coordinates remain usable if the Android geocoder has no result.
            }
        }
        return new WebResourceResponse("application/json", "UTF-8",
            new ByteArrayInputStream(place.toString().getBytes(StandardCharsets.UTF_8)));
    }

    private boolean hasLocationPermission() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void finishLocationRequest(boolean allowed) {
        GeolocationPermissions.Callback callback = locationCallback;
        locationCallback = null;
        if (callback != null) callback.invoke(APP_ORIGIN, allowed, false);
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == LOCATION_REQUEST) finishLocationRequest(hasLocationPermission());
    }

    @Override
    protected void onDestroy() {
        finishLocationRequest(false);
        setContentView(new android.widget.FrameLayout(this));
        web.destroy();
        super.onDestroy();
    }
}
