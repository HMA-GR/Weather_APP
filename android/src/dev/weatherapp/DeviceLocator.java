package dev.weatherapp;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import java.util.List;
import java.util.concurrent.TimeUnit;

final class DeviceLocator {
    static final int REQUEST_CODE = 1;
    private static final long MAX_AGE_NANOS = TimeUnit.MINUTES.toNanos(2);
    private static final long FIX_TIMEOUT_MILLIS = 20000;

    interface Result {
        void complete(Location location, String error);
    }

    private final Activity activity;
    private final LocationManager manager;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable timeout = new Runnable() {
        @Override
        public void run() {
            complete(null, "unavailable");
        }
    };
    private Result pending;
    private boolean listening;

    private final LocationListener listener = new LocationListener() {
        @Override
        public void onLocationChanged(Location location) {
            if (isRecent(location)) complete(location, null);
        }

        @Override
        public void onProviderEnabled(String provider) {}

        @Override
        public void onProviderDisabled(String provider) {}

        @Override
        public void onStatusChanged(String provider, int status, Bundle extras) {}
    };

    DeviceLocator(Activity activity) {
        this.activity = activity;
        manager = activity.getSystemService(LocationManager.class);
    }

    boolean hasPermission() {
        return activity.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                == PackageManager.PERMISSION_GRANTED
            || activity.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                == PackageManager.PERMISSION_GRANTED;
    }

    void request(Result result) {
        if (pending != null) return;
        pending = result;
        if (hasPermission()) {
            findFix();
        } else {
            activity.requestPermissions(new String[] {
                Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION
            }, REQUEST_CODE);
        }
    }

    void onPermissionResult() {
        if (pending == null) return;
        if (hasPermission()) findFix();
        else complete(null, "permission");
    }

    private boolean isRecent(Location location) {
        return location != null
            && SystemClock.elapsedRealtimeNanos() - location.getElapsedRealtimeNanos() <= MAX_AGE_NANOS;
    }

    private void findFix() {
        if (manager == null) {
            complete(null, "unavailable");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && !manager.isLocationEnabled()) {
            complete(null, "disabled");
            return;
        }
        List<String> providers = manager.getProviders(true);
        if (providers.isEmpty() || (providers.size() == 1 && providers.contains(LocationManager.PASSIVE_PROVIDER))) {
            complete(null, "disabled");
            return;
        }

        Location best = null;
        for (String provider : providers) {
            try {
                Location cached = manager.getLastKnownLocation(provider);
                if (isRecent(cached) && (best == null || cached.getElapsedRealtimeNanos() > best.getElapsedRealtimeNanos())) {
                    best = cached;
                }
            } catch (IllegalArgumentException | SecurityException ignored) {
                // Some providers require precise permission.
            }
        }
        if (best != null) {
            complete(best, null);
            return;
        }

        for (String provider : providers) {
            if (LocationManager.PASSIVE_PROVIDER.equals(provider)) continue;
            try {
                manager.requestLocationUpdates(provider, 0L, 0f, listener, Looper.getMainLooper());
                listening = true;
            } catch (IllegalArgumentException | SecurityException ignored) {
                // Keep any other available providers active.
            }
        }
        if (listening) handler.postDelayed(timeout, FIX_TIMEOUT_MILLIS);
        else complete(null, "unavailable");
    }

    private void complete(Location location, String error) {
        Result result = pending;
        cancel();
        if (result != null) result.complete(location, error);
    }

    void cancel() {
        pending = null;
        handler.removeCallbacks(timeout);
        if (listening) {
            manager.removeUpdates(listener);
            listening = false;
        }
    }
}
