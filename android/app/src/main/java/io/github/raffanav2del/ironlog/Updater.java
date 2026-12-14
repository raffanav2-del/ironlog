package io.github.raffanav2del.ironlog;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Aggiornamenti dall'ultima Release GitHub (come l'app Finanza): tag vX.Y con IronLog.apk allegato.
 * All'avvio controlla al massimo ogni 6 ore; da Impostazioni → Novità e versioni anche a richiesta.
 */
final class Updater {
    private static final String LATEST = "https://api.github.com/repos/raffanav2-del/ironlog/releases/latest";
    private static final long AUTO_EVERY_MS = 6 * 60 * 60 * 1000L;

    private Updater() {
    }

    static String currentVersion(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "0";
        }
    }

    static boolean isNewer(String candidate, String current) {
        String[] a = candidate.replaceAll("-.*$", "").split("\\."), b = current.replaceAll("-.*$", "").split("\\.");
        for (int i = 0; i < Math.max(a.length, b.length); i++) {
            int x = i < a.length ? toInt(a[i]) : 0, y = i < b.length ? toInt(b[i]) : 0;
            if (x != y) return x > y;
        }
        return false;
    }

    private static int toInt(String s) {
        try {
            return Integer.parseInt(s.trim());
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    static void check(Activity act, boolean manual) {
        SharedPreferences p = act.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        if (!manual && now - p.getLong("lastUpdateCheck", 0) < AUTO_EVERY_MS) return;
        p.edit().putLong("lastUpdateCheck", now).apply();
        new Thread(() -> {
            try {
                JSONObject json = new JSONObject(new String(fetch(LATEST), StandardCharsets.UTF_8));
                String version = json.getString("tag_name").replaceFirst("^v", "");
                String notes = json.optString("body", "").trim();
                JSONArray assets = json.getJSONArray("assets");
                String apkUrl = null;
                for (int i = 0; i < assets.length(); i++) {
                    JSONObject a = assets.getJSONObject(i);
                    if (a.getString("name").endsWith(".apk")) apkUrl = a.getString("browser_download_url");
                }
                String current = currentVersion(act);
                if (apkUrl != null && isNewer(version, current)) {
                    final String url = apkUrl;
                    act.runOnUiThread(() -> offer(act, version, notes, url));
                } else if (manual) {
                    toast(act, "Hai già l'ultima versione (" + current + ")");
                }
            } catch (Exception e) {
                if (manual) toast(act, "Controllo non riuscito: serve la connessione");
            }
        }).start();
    }

    private static void offer(Activity act, String version, String notes, String url) {
        if (act.isFinishing()) return;
        new AlertDialog.Builder(act)
                .setTitle("IronLog " + version + " disponibile")
                .setMessage(notes.isEmpty() ? "È disponibile una nuova versione." : notes)
                .setPositiveButton("Aggiorna", (d, w) -> install(act, version, url))
                .setNegativeButton("Più tardi", null)
                .show();
    }

    private static void install(Activity act, String version, String url) {
        if (!act.getPackageManager().canRequestPackageInstalls()) {
            Toast.makeText(act, "Consenti a IronLog di installare app, poi torna indietro e tocca di nuovo Aggiorna", Toast.LENGTH_LONG).show();
            act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName())));
            act.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE).edit().putLong("lastUpdateCheck", 0).apply();
            return;
        }
        Toast.makeText(act, "Scarico IronLog " + version + "…", Toast.LENGTH_SHORT).show();
        new Thread(() -> {
            try {
                byte[] apk = fetch(url);
                PackageInstaller installer = act.getPackageManager().getPackageInstaller();
                PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                if (Build.VERSION.SDK_INT >= 31) {
                    params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                }
                int id = installer.createSession(params);
                try (PackageInstaller.Session session = installer.openSession(id)) {
                    try (OutputStream os = session.openWrite("ironlog.apk", 0, apk.length)) {
                        os.write(apk);
                        session.fsync(os);
                    }
                    Intent i = new Intent(act, InstallReceiver.class);
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                    PendingIntent pi = PendingIntent.getBroadcast(act, id, i, flags);
                    session.commit(pi.getIntentSender());
                }
            } catch (Exception e) {
                toast(act, "Aggiornamento non riuscito: " + e.getMessage());
            }
        }).start();
    }

    private static byte[] fetch(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setRequestProperty("Accept", "application/vnd.github+json");
        c.setRequestProperty("User-Agent", "IronLog-Android");
        c.setConnectTimeout(15000);
        c.setReadTimeout(60000);
        c.setInstanceFollowRedirects(true);
        try {
            int code = c.getResponseCode();
            if (code / 100 != 2) throw new IOException("HTTP " + code);
            try (InputStream in = c.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                return out.toByteArray();
            }
        } finally {
            c.disconnect();
        }
    }

    private static void toast(Activity act, String msg) {
        act.runOnUiThread(() -> Toast.makeText(act, msg, Toast.LENGTH_LONG).show());
    }

    /** Esito dell'installazione: se Android chiede conferma mostra la sua schermata. */
    public static class InstallReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent intent) {
            int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirm != null) c.startActivity(confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } else if (status != PackageInstaller.STATUS_SUCCESS) {
                String msg = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
                Toast.makeText(c, "Aggiornamento non riuscito: " + (msg != null ? msg : "errore sconosciuto"), Toast.LENGTH_LONG).show();
            }
        }
    }
}
