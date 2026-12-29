package dev.weatherapp;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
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
    private WebView web;
    private DeviceLocator locator;
    private WebMessagePort locationChannel;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        locator = new DeviceLocator(this);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setUserAgentString(settings.getUserAgentString() + " WeatherAPP/Android");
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
            public void onPageFinished(WebView view, String url) {
                if (APP_URL.equals(url) && APP_URL.equals(view.getUrl())) connectLocation(view);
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
        setContentView(web);
        web.loadUrl(APP_URL);
    }

    private void connectLocation(WebView view) {
        if (locationChannel != null) {
            locator.cancel();
            locationChannel.close();
        }
        WebMessagePort[] ports = view.createWebMessageChannel();
        locationChannel = ports[0];
        locationChannel.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override
            public void onMessage(WebMessagePort port, WebMessage message) {
                if (!APP_URL.equals(view.getUrl())) return;
                String request = message.getData();
                if ("pin-small-widget".equals(request) || "pin-wide-widget".equals(request)) {
                    WeatherWidgets.pin(MainActivity.this, "pin-wide-widget".equals(request));
                    return;
                }
                if (!"locate".equals(request)) {
                    if (request != null && request.startsWith("{")) WeatherWidgets.accept(MainActivity.this, request);
                    return;
                }
                locator.request(new DeviceLocator.Result() {
                    @Override
                    public void complete(Location location, String error) {
                        JSONObject response = new JSONObject();
                        try {
                            if (location == null) {
                                response.put("error", error);
                            } else {
                                response.put("latitude", location.getLatitude());
                                response.put("longitude", location.getLongitude());
                            }
                        } catch (JSONException ignored) {
                            port.postMessage(new WebMessage("{\"error\":\"unavailable\"}"));
                            return;
                        }
                        port.postMessage(new WebMessage(response.toString()));
                    }
                });
            }
        });
        view.postWebMessage(new WebMessage("weather-app-location", new WebMessagePort[] { ports[1] }),
            Uri.parse(APP_ORIGIN));
    }

    @SuppressWarnings("deprecation")
    private WebResourceResponse resolveDevicePlace(Uri uri) {
        JSONObject place = new JSONObject();
        if (locator.hasPermission() && Geocoder.isPresent()) {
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

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == DeviceLocator.REQUEST_CODE) locator.onPermissionResult();
    }

    @Override
    protected void onDestroy() {
        locator.cancel();
        if (locationChannel != null) locationChannel.close();
        setContentView(new android.widget.FrameLayout(this));
        web.destroy();
        super.onDestroy();
    }
}
