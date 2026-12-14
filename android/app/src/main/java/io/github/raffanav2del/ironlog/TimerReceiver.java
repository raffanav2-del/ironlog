package io.github.raffanav2del.ironlog;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

/** Allarme di sistema a fine recupero: se l'app non è in primo piano avvisa con una notifica (lì ci pensa il JavaScript). */
public class TimerReceiver extends BroadcastReceiver {
    static PendingIntent pending(Context c) {
        Intent i = new Intent(c, TimerReceiver.class).setAction("io.github.raffanav2del.ironlog.REST_DONE");
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        SharedPreferences p = c.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE);
        long endAt = p.getLong("timerEndAt", 0);
        if (endAt == 0) return; // timer annullato
        p.edit().remove("timerEndAt").apply();
        Notifications.cancelAll(c);
        if (MainActivity.inForeground) return;
        Notifications.showDone(c, p.getString("timerLabel", ""), p.getBoolean("timerSound", true), p.getBoolean("timerVibrate", true));
    }
}
