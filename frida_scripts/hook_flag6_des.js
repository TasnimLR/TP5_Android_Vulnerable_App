/**
 * Auteur : Tasnim LAIOUAR
 * Hook Flag 6 - DES Encryption Bypass
 * Cible: FlagSixLoginActivity.submitFlag()
 * Clé DES: Captur3Th1s (depuis classe h.b() -> Base64 "Q2FwdHVyM1RoMXM=")
 * Flag chiffré: k3FElEG9lnoWbOateGhj5pX6QsXRNJKh///8Jxi8KXW7iDpk2xRxhQ==
 * Flag déchiffré: {This_Isn't_Where_I_Parked_My_Car}
 */
Java.perform(function() {
    console.log("[*] Hook Flag 6 - DES Bypass...");

    // Hook classe k.a() pour voir les déchiffrements
    var k = Java.use('b3nac.injuredandroid.k');
    k.a.implementation = function(str) {
        console.log("[*] k.a() chiffré: " + str);
        var result = this.a(str);
        console.log("[+] k.a() déchiffré: " + result);
        return result;
    };

    // Hook classe h pour voir les clés DES
    var h = Java.use('b3nac.injuredandroid.h');
    h.a.implementation = function() {
        var result = this.a();
        var key = Java.use('java.lang.String').$new(result);
        console.log("[*] Clé DES (h.a): " + key);
        return result;
    };
    h.b.implementation = function() {
        var result = this.b();
        var key = Java.use('java.lang.String').$new(result);
        console.log("[*] Clé DES (h.b): " + key);
        return result;
    };

    // Hook FlagSixLoginActivity.submitFlag
    var FlagSixLoginActivity = Java.use('b3nac.injuredandroid.FlagSixLoginActivity');
    FlagSixLoginActivity.submitFlag.implementation = function(view) {
        console.log("[*] submitFlag() appelé");
        console.log("[+] Flag 6 attendu: {This_Isn't_Where_I_Parked_My_Car}");
        this.submitFlag(view);
    };

    console.log("[+] Hook Flag 6 activé");
    console.log("[+] Clé DES: Captur3Th1s");
    console.log("[+] Flag 6: {This_Isn't_Where_I_Parked_My_Car}");
});
