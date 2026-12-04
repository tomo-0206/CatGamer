package com.catgamer.play;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.ActivityManager;
import android.app.KeyguardManager;
import android.content.Intent;
import android.content.res.Configuration;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.os.VibrationEffect;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.Collections;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final String APP_URL = "https://appassets.androidplatform.net/index.html";
    private WebView web;
    private volatile boolean protectedGame = false;
    private volatile boolean trialAllowed = false;
    private volatile boolean releasingSession = false;
    private int unlockSerial = 0;
    private boolean loaded = false;
    private boolean waitingForPin = false;
    private boolean resumed = false;
    private long pinDeadline = 0;
    private Vibrator vibrator;
    private volatile boolean vibrationAvailable = false;
    private boolean feedbackActive = false;
    private long lastVibrationAt = -10000;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable pinCheck = new Runnable() {
        @Override public void run() {
            if (web == null || !resumed) return;
            updatePinState();
            if (waitingForPin && SystemClock.uptimeMillis() > pinDeadline) {
                waitingForPin = false;
                script("window.CatGamerAndroid?.playNeedsPin()");
            }
            if (waitingForPin || protectedGame) handler.postDelayed(this, 400);
        }
    };

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                VibratorManager manager = (VibratorManager) getSystemService(VIBRATOR_MANAGER_SERVICE);
                if (manager != null) vibrator = manager.getDefaultVibrator();
            } else vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            vibrationAvailable = vibrator != null && vibrator.hasVibrator();
        } catch (RuntimeException unavailable) { vibrationAvailable = false; }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
        getWindow().setNavigationBarColor(Color.rgb(38, 50, 59));
        getWindow().setStatusBarColor(Color.rgb(38, 50, 59));
        web = new WebView(this) {
            @Override protected void onScrollChanged(int x, int y, int oldX, int oldY) {
                super.onScrollChanged(x, y, oldX, oldY);
                // The document fits the viewport. Only the settings pane scrolls inside it.
                if (x != 0 || y != 0) scrollTo(0, 0);
            }
        };
        web.setBackgroundColor(Color.rgb(38, 50, 59));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHorizontalScrollBarEnabled(false);
        web.setVerticalScrollBarEnabled(false);
        web.setInitialScale(0);
        web.setLongClickable(false);
        web.setOnLongClickListener(view -> true);
        web.setHapticFeedbackEnabled(false);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        web.addJavascriptInterface(new NativeBridge(), "CatGamerNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && "appassets.androidplatform.net".equals(uri.getHost()) && "/index.html".equals(uri.getPath())) {
                    try { return new WebResourceResponse("text/html", "UTF-8", getAssets().open("index.html")); }
                    catch (IOException ignored) { }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView view, String url) {
                loaded = APP_URL.equals(url); updatePinState(); applySystemBars();
            }
        });
        setContentView(web);
        web.addOnLayoutChangeListener((view, l, t, r, b, ol, ot, or, ob) -> updateGestureRegions());
        applySystemBars();
        web.loadUrl(APP_URL);
    }

    private void script(String value) { if (web != null && loaded) web.evaluateJavascript(value, null); }
    private String appText(int resource) {
        Configuration config = new Configuration(getResources().getConfiguration());
        Locale primary = config.getLocales().get(0);
        config.setLocale("zh".equals(primary.getLanguage()) ? primary : Locale.ENGLISH);
        return createConfigurationContext(config).getString(resource);
    }
    private void cancelVibration() {
        try { if (vibrator != null) vibrator.cancel(); } catch (RuntimeException ignored) { }
    }
    private void playFeedback(int level, boolean preview) {
        if (level < 1 || level > 2 || !vibrationAvailable || !resumed || !hasWindowFocus() || releasingSession) return;
        if (preview ? protectedGame : !feedbackActive) return;
        long now = SystemClock.uptimeMillis();
        if (now - lastVibrationAt < 350) return;
        try {
            int amplitude = vibrator.hasAmplitudeControl() ? (level == 1 ? 60 : 110) : VibrationEffect.DEFAULT_AMPLITUDE;
            vibrator.vibrate(VibrationEffect.createOneShot(level == 1 ? 25 : 40, amplitude));
            lastVibrationAt = now;
        } catch (RuntimeException unavailable) { vibrationAvailable = false; }
    }

    @SuppressWarnings("deprecation")
    private void applySystemBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                if (protectedGame) controller.hide(WindowInsets.Type.systemBars());
                else controller.show(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(protectedGame ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE : View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
        updateGestureRegions();
    }

    private void updateGestureRegions() {
        if (Build.VERSION.SDK_INT < 29 || web == null) return;
        if (!protectedGame || web.getWidth() == 0 || web.getHeight() == 0) {
            web.setSystemGestureExclusionRects(Collections.emptyList());
            return;
        }
        int edge = Math.round(40 * getResources().getDisplayMetrics().density);
        int width = web.getWidth(), height = web.getHeight();
        web.setSystemGestureExclusionRects(Arrays.asList(
            new Rect(0, 0, Math.min(edge, width), height),
            new Rect(Math.max(0, width - edge), 0, width, height)));
        // Android's mandatory bottom Home gesture cannot be excluded here.
        // Protected play requires real pinning; the owner may explicitly choose a trial.
    }

    private int systemLockMode() {
        ActivityManager manager = (ActivityManager) getSystemService(ACTIVITY_SERVICE);
        try { return manager == null ? ActivityManager.LOCK_TASK_MODE_NONE : manager.getLockTaskModeState(); }
        catch (RuntimeException unavailable) { return ActivityManager.LOCK_TASK_MODE_NONE; }
    }
    private boolean isPinned() { return systemLockMode() != ActivityManager.LOCK_TASK_MODE_NONE; }

    private void updatePinState() {
        int mode = systemLockMode();
        boolean pinned = mode != ActivityManager.LOCK_TASK_MODE_NONE;
        if (pinned) trialAllowed = false;
        script("window.CatGamerAndroid?.pinState(" + mode + ")");
        if (waitingForPin && pinned && resumed && hasWindowFocus()) {
            waitingForPin = false;
            script("window.CatGamerAndroid?.allowPlay()");
        }
    }

    private void schedulePinCheck() {
        handler.removeCallbacks(pinCheck);
        if (!releasingSession && resumed && (waitingForPin || protectedGame)) handler.post(pinCheck);
    }

    private void requestPinnedPlay() {
        if (web == null || releasingSession) return;
        KeyguardManager keyguard = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
        if (keyguard != null && keyguard.isKeyguardLocked()) return;
        waitingForPin = true;
        pinDeadline = SystemClock.uptimeMillis() + 30000;
        try { if (!isPinned()) startLockTask(); }
        catch (IllegalArgumentException | IllegalStateException | SecurityException exception) {
            waitingForPin = false;
            script("window.CatGamerAndroid?.playNeedsPin()");
        }
        updatePinState(); schedulePinCheck();
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) { applySystemBars(); updatePinState(); }
        else { feedbackActive = false; cancelVibration(); if (protectedGame) script("window.CatGamerAndroid?.suspend()"); }
    }

    @Override protected void onPause() {
        resumed = false;
        feedbackActive = false; cancelVibration();
        handler.removeCallbacks(pinCheck);
        script("window.CatGamerAndroid?.suspend()");
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        if (web != null) web.onResume();
        applySystemBars(); updatePinState(); schedulePinCheck();
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (loaded) script("window.CatGamerAndroid?.back()");
        else finish();
    }

    @Override protected void onDestroy() {
        unlockSerial++;
        feedbackActive = false; cancelVibration();
        handler.removeCallbacksAndMessages(null);
        if (web != null) { web.removeJavascriptInterface("CatGamerNative"); web.destroy(); web = null; }
        super.onDestroy();
    }

    private final class NativeBridge {
        @JavascriptInterface public String getLanguage() {
            return getResources().getConfiguration().getLocales().get(0).getLanguage();
        }
        @JavascriptInterface public boolean hasVibration() { return vibrationAvailable; }
        @JavascriptInterface public void catchFeedback(int level) { runOnUiThread(() -> playFeedback(level, false)); }
        @JavascriptInterface public void previewFeedback(int level) { runOnUiThread(() -> playFeedback(level, true)); }
        @JavascriptInterface public void stopFeedback() { runOnUiThread(() -> cancelVibration()); }
        @JavascriptInterface public boolean canPlay() { return !releasingSession && (isPinned() || trialAllowed); }
        @JavascriptInterface public void unlockSession(int requestId) {
            runOnUiThread(() -> {
                if (web == null) return;
                releasingSession = true;
                waitingForPin = false;
                trialAllowed = false;
                protectedGame = false;
                feedbackActive = false; cancelVibration();
                handler.removeCallbacks(pinCheck);
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_USER);
                boolean failed = false;
                try { if (isPinned()) stopLockTask(); }
                catch (RuntimeException unavailable) { failed = true; }
                applySystemBars();
                final boolean stopFailed = failed;
                final int serial = ++unlockSerial;
                final long deadline = SystemClock.uptimeMillis() + 2000;
                handler.post(new Runnable() {
                    @Override public void run() {
                        if (web == null || serial != unlockSerial) return;
                        int mode = systemLockMode();
                        if (mode == ActivityManager.LOCK_TASK_MODE_NONE || stopFailed || SystemClock.uptimeMillis() >= deadline) {
                            releasingSession = false;
                            updatePinState();
                            applySystemBars();
                            script("window.CatGamerAndroid?.ownerUnlocked(" + requestId + "," + (mode == ActivityManager.LOCK_TASK_MODE_NONE) + "," + mode + ")");
                        } else handler.postDelayed(this, 100);
                    }
                });
            });
        }
        @JavascriptInterface public boolean chooseTrial() {
            if (protectedGame || releasingSession) return false;
            KeyguardManager keyguard = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            if (keyguard != null && keyguard.isKeyguardLocked()) return false;
            trialAllowed = !isPinned();
            runOnUiThread(() -> { waitingForPin = false; schedulePinCheck(); });
            return true;
        }
        @JavascriptInterface public void clearTrial() { trialAllowed = false; }
        @JavascriptInterface public void stateChanged(boolean locked, boolean awake) {
            runOnUiThread(() -> {
                boolean protect = locked && !releasingSession;
                if (protectedGame != protect) setRequestedOrientation(protect ? ActivityInfo.SCREEN_ORIENTATION_LOCKED : ActivityInfo.SCREEN_ORIENTATION_USER);
                protectedGame = protect;
                boolean allowAwake = awake && !releasingSession && (isPinned() || trialAllowed);
                feedbackActive = protect && allowAwake;
                if (!feedbackActive) cancelVibration();
                if (allowAwake) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                if (protect && awake && !allowAwake) script("window.CatGamerAndroid?.suspend()");
                applySystemBars();
                schedulePinCheck();
            });
        }
        @JavascriptInterface public void requestPlay() { runOnUiThread(() -> requestPinnedPlay()); }
        @JavascriptInterface public void cancelPlayRequest() {
            runOnUiThread(() -> { waitingForPin = false; schedulePinCheck(); });
        }
        @JavascriptInterface public void openNavigationSettings() {
            runOnUiThread(() -> {
                if (protectedGame || releasingSession) return;
                waitingForPin = false;
                try { startActivity(new Intent(Settings.ACTION_SETTINGS)); }
                catch (RuntimeException unavailable) { Toast.makeText(MainActivity.this, appText(R.string.navigation_settings_unavailable), Toast.LENGTH_LONG).show(); }
            });
        }
        @JavascriptInterface public void setPinned(boolean enable) {
            runOnUiThread(() -> {
                if (protectedGame || releasingSession) return;
                KeyguardManager keyguard = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
                if (keyguard != null && keyguard.isKeyguardLocked()) return;
                try {
                    if (enable && !isPinned()) startLockTask();
                    else if (!enable && isPinned()) stopLockTask();
                } catch (IllegalArgumentException | IllegalStateException | SecurityException exception) {
                    script("window.CatGamerAndroid?.pinError(" + !enable + ")");
                    Toast.makeText(MainActivity.this, appText(enable ? R.string.enable_app_pinning : R.string.unpin_with_system), Toast.LENGTH_LONG).show();
                }
                web.postDelayed(() -> updatePinState(), 500);
            });
        }
        @JavascriptInterface public void exitApp() {
            runOnUiThread(() -> {
                if (protectedGame || releasingSession) return;
                try { if (isPinned()) stopLockTask(); } catch (RuntimeException ignored) { }
                finish();
            });
        }
    }
}
