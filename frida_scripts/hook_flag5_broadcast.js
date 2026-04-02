/**
 * Auteur : Tasnim LAIOUAR
 * Hook Flag 5 - Broadcast Receiver
 * Cible: FlagFiveReceiver.onReceive()
 * Mécanisme: Envoyer 3 broadcasts consécutifs pour obtenir le flag
 * Flag chiffré DES: Zkdlt0WwtLQ= -> {F1v3!}
 */
Java.perform(function() {
    console.log("[*] Hook Flag 5 - BroadcastReceiver...");

    // Hook le déchiffrement DES
    var k = Java.use('b3nac.injuredandroid.k');
    k.a.implementation = function(str) {
        console.log("[*] k.a() appelé avec: " + str);
        var result = this.a(str);
        console.log("[+] Déchiffré: " + result);
        return result;
    };

    // Hook FlagFiveReceiver.onReceive
    var FlagFiveReceiver = Java.use('b3nac.injuredandroid.FlagFiveReceiver');
    FlagFiveReceiver.onReceive.implementation = function(context, intent) {
        console.log("[*] onReceive() appelé - Action: " + intent.getAction());

        // Forcer le compteur à 2 pour déclencher le flag
        var counterField = FlagFiveReceiver.class.getDeclaredField('a');
        counterField.setAccessible(true);
        counterField.setInt(null, 2);
        console.log("[+] Compteur forcé à 2 -> le flag va s'afficher!");

        this.onReceive(context, intent);
    };

    // Envoyer automatiquement le broadcast
    Java.scheduleOnMainThread(function() {
        var currentApp = Java.use('android.app.ActivityThread').currentApplication();
        var context = currentApp.getApplicationContext();
        var Intent = Java.use('android.content.Intent');
        var intent = Intent.$new("com.b3nac.injuredandroid.intent.action.CUSTOM_INTENT");
        context.sendBroadcast(intent);
        console.log("[*] Broadcast envoyé !");
    });

    console.log("[+] Hook Flag 5 activé");
    console.log("[+] Flag 5 (déchiffré DES): {F1v3!}");
});
