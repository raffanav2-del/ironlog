package io.github.raffanav2del.ironlog;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;

/** Notifiche del timer di recupero: conto alla rovescia (silenzioso) e fine recupero (suono e/o vibrazione). */
final class Notifications {
    static final String CH_LIVE = "rest_live";
    static final String CH_DONE_SOUND = "rest_done_sound";
    static final String CH_DONE_VIBRATE = "rest_done_vibrate";
    static final String CH_DONE_SILENT = "rest_done_silent";
    static final int ID_LIVE = 10, ID_DONE = 11;
    private static final long[] PATTERN = {0, 300, 120, 300, 120, 600};

    private Notifications() {
    }

    static void createChannels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel live = new NotificationChannel(CH_LIVE, "Recupero in corso", NotificationManager.IMPORTANCE_LOW);
        live.setDescription("Conto alla rovescia del recupero quando l'app è in background");
        live.setShowBadge(false);

        NotificationChannel sound = new NotificationChannel(CH_DONE_SOUND, "Fine recupero", NotificationManager.IMPORTANCE_HIGH);
        sound.setDescription("Avviso a fine recupero con suono e vibrazione");
        sound.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
        sound.enableVibration(true);
        sound.setVibrationPattern(PATTERN);

        NotificationChannel vibrate = new NotificationChannel(CH_DONE_VIBRATE, "Fine recupero (solo vibrazione)", NotificationManager.IMPORTANCE_HIGH);
        vibrate.setSound(null, null);
        vibrate.enableVibration(true);
        vibrate.setVibrationPattern(PATTERN);

        NotificationChannel silent = new NotificationChannel(CH_DONE_SILENT, "Fine recupero (silenzioso)", NotificationManager.IMPORTANCE_DEFAULT);
        silent.setSound(null, null);
        silent.enableVibration(false);

        nm.createNotificationChannel(live);
        nm.createNotificationChannel(sound);
        nm.createNotificationChannel(vibrate);
        nm.createNotificationChannel(silent);
    }

    private static PendingIntent openApp(Context c) {
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static void showCountdown(Context c, long endAt, String label) {
        Notification n = new Notification.Builder(c, CH_LIVE)
                .setSmallIcon(R.drawable.ic_stat_timer)
                .setContentTitle(label)
                .setContentText("Recupero in corso")
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .setWhen(endAt)
                .setShowWhen(true)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setTimeoutAfter(Math.max(1000, endAt - System.currentTimeMillis()))
                .setContentIntent(openApp(c))
                .build();
        notify(c, ID_LIVE, n);
    }

    static void showDone(Context c, String label, boolean sound, boolean vibrate) {
        String ch = sound ? CH_DONE_SOUND : vibrate ? CH_DONE_VIBRATE : CH_DONE_SILENT;
        Notification n = new Notification.Builder(c, ch)
                .setSmallIcon(R.drawable.ic_stat_timer)
                .setContentTitle("Recupero finito 💪")
                .setContentText(label != null && !label.isEmpty() ? label + " · prossima serie!" : "Prossima serie!")
                .setCategory(Notification.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setContentIntent(openApp(c))
                .build();
        notify(c, ID_DONE, n);
    }

    private static void notify(Context c, int id, Notification n) {
        try {
            c.getSystemService(NotificationManager.class).notify(id, n);
        } catch (SecurityException ignored) { // permesso notifiche negato
        }
    }

    static void cancelAll(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.cancel(ID_LIVE);
        nm.cancel(ID_DONE);
    }
}
