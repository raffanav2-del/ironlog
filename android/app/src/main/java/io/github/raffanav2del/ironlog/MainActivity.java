package io.github.raffanav2del.ironlog;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONArray;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * IronLog come app Android: l'interfaccia (HTML/CSS/JS) è dentro l'APK, in assets/www,
 * servita da WebViewAssetLoader su https://appassets.androidplatform.net così IndexedDB e fetch funzionano.
 * Le funzioni del telefono passano dall'oggetto JavaScript IronLogNative (classe Bridge).
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String START_URL = "https://" + HOST + "/assets/www/index.html";
    static final String PREFS = "ironlog";
    static volatile boolean inForeground = false;

    private static final int REQ_PICK = 1, REQ_SAVE = 2, REQ_NOTIF = 3;

    private WebView web;
    private ValueCallback<Uri[]> pickCallback;
    private String pendingSaveText;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Notifications.createChannels(this);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setBackgroundColor(0xFF0E1013);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "IronLogNative");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return false;
                openExternal(u); // link esterni (GitHub, APK...) nel browser
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pickCallback != null) pickCallback.onReceiveValue(null);
                pickCallback = callback;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Scegli il file"), REQ_PICK);
                } catch (ActivityNotFoundException e) {
                    pickCallback = null;
                    return false;
                }
                return true;
            }
        });

        setContentView(web);
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START_URL);

        Updater.check(this, false);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onResume() {
        super.onResume();
        inForeground = true;
        Notifications.cancelAll(this);
        web.evaluateJavascript("window.IronLogResume && IronLogResume()", null);
    }

    @Override
    protected void onPause() {
        inForeground = false;
        web.evaluateJavascript("window.IronLogPause && IronLogPause()", null);
        // timer in corso: conto alla rovescia nella barra delle notifiche finché l'app è in background
        SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
        long endAt = p.getLong("timerEndAt", 0);
        if (endAt > System.currentTimeMillis()) Notifications.showCountdown(this, endAt, p.getString("timerLabel", "Recupero"));
        super.onPause();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.IronLogBack ? IronLogBack() : false", v -> {
            if (!"true".equals(v)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        Uri uri = resultCode == RESULT_OK && data != null ? data.getData() : null;
        if (requestCode == REQ_PICK && pickCallback != null) {
            pickCallback.onReceiveValue(uri != null ? new Uri[]{uri} : null);
            pickCallback = null;
        } else if (requestCode == REQ_SAVE && pendingSaveText != null) {
            if (uri != null) {
                try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                    os.write(pendingSaveText.getBytes(StandardCharsets.UTF_8));
                    toast("File salvato ✓");
                } catch (Exception e) {
                    toast("Salvataggio non riuscito: " + e.getMessage());
                }
            }
            pendingSaveText = null;
        }
    }

    void openExternal(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
            toast("Nessuna app per aprire il link");
        }
    }

    void toast(String msg) {
        runOnUiThread(() -> Toast.makeText(this, msg, Toast.LENGTH_LONG).show());
    }

    private void askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
            if (!p.getBoolean("notifAsked", false)) {
                p.edit().putBoolean("notifAsked", true).apply();
                runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF));
            }
        }
    }

    /** Funzioni chiamate dal JavaScript (thread in background: la UI passa da runOnUiThread). */
    class Bridge {
        @JavascriptInterface
        public String appVersion() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void vibrate(String json) {
            try {
                JSONArray a = new JSONArray(json);
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator() || a.length() == 0) return;
                if (a.length() == 1) {
                    v.vibrate(VibrationEffect.createOneShot(Math.max(1, a.getLong(0)), VibrationEffect.DEFAULT_AMPLITUDE));
                } else {
                    long[] t = new long[a.length() + 1];
                    for (int i = 0; i < a.length(); i++) t[i + 1] = a.getLong(i);
                    v.vibrate(VibrationEffect.createWaveform(t, -1));
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void keepAwake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void timerSet(double endAt, String label, boolean sound, boolean vibrate) {
            long end = (long) endAt;
            getSharedPreferences(PREFS, MODE_PRIVATE).edit()
                    .putLong("timerEndAt", end).putString("timerLabel", label)
                    .putBoolean("timerSound", sound).putBoolean("timerVibrate", vibrate).apply();
            AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
            PendingIntent pi = TimerReceiver.pending(MainActivity.this);
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, pi);
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, pi);
            }
            askNotificationPermission();
        }

        @JavascriptInterface
        public void timerCancel() {
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().remove("timerEndAt").apply();
            ((AlarmManager) getSystemService(Context.ALARM_SERVICE)).cancel(TimerReceiver.pending(MainActivity.this));
            Notifications.cancelAll(MainActivity.this);
        }

        @JavascriptInterface
        public void shareFile(String name, String text, String mime) {
            try {
                File dir = new File(getCacheDir(), "share");
                dir.mkdirs();
                File f = new File(dir, name.replaceAll("[\\\\/:*?\"<>|]", "_"));
                try (FileOutputStream os = new FileOutputStream(f)) {
                    os.write(text.getBytes(StandardCharsets.UTF_8));
                }
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                Intent send = new Intent(Intent.ACTION_SEND).setType(mime)
                        .putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_SUBJECT, name)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                send.setClipData(ClipData.newRawUri(name, uri));
                runOnUiThread(() -> startActivity(Intent.createChooser(send, "Salva o condividi " + name)));
            } catch (Exception e) {
                toast("Condivisione non riuscita: " + e.getMessage());
            }
        }

        @JavascriptInterface
        public void saveFile(String name, String text, String mime) {
            pendingSaveText = text;
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mime).putExtra(Intent.EXTRA_TITLE, name);
            runOnUiThread(() -> startActivityForResult(i, REQ_SAVE));
        }

        @JavascriptInterface
        public boolean copyText(String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm == null) return false;
            cm.setPrimaryClip(ClipData.newPlainText("IronLog", text));
            return true;
        }

        @JavascriptInterface
        public String pasteText() {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm == null || !cm.hasPrimaryClip() || cm.getPrimaryClip().getItemCount() == 0) return "";
            CharSequence t = cm.getPrimaryClip().getItemAt(0).coerceToText(MainActivity.this);
            return t == null ? "" : t.toString();
        }

        @JavascriptInterface
        public void checkUpdate(boolean manual) {
            Updater.check(MainActivity.this, manual);
        }
    }
}
