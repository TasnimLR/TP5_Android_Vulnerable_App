# TP 5 – Reverse Engineering d'une App Android IoT
## Rapport d'analyse – InjuredAndroid v1.0.12

**Auteur : Tasnim LAIOUAR**

---

## Phase 1 : Analyse Statique avec jadx

### 1.1 Décompilation

```bash
./jadx/bin/jadx -d sources_decompilees/ InjuredAndroid.apk
```

Résultat : 2169 classes décompilées, code Java disponible dans `sources_decompilees/sources/`

### 1.2 Analyse du AndroidManifest.xml

**Activités exportées sans permission** (vulnérables à l'accès direct via ADB) :

| Activité | Risque |
|----------|--------|
| `b3nac.injuredandroid.FlagEighteenActivity` | Accessible sans auth |
| `b3nac.injuredandroid.ExportedProtectedIntent` | Accessible sans auth |
| `b3nac.injuredandroid.QXV0aA` (= "Auth") | Activité cachée accessible |
| `b3nac.injuredandroid.b25lActivity` (= "one") | Nom obfusqué en Base64 |
| `b3nac.injuredandroid.FlagFiveReceiver` | BroadcastReceiver exposé |

**Accès via ADB :**
```bash
adb shell am start -n b3nac.injuredandroid/.FlagEighteenActivity
adb shell am start -n b3nac.injuredandroid/.QXV0aA
adb shell am broadcast -a com.b3nac.injuredandroid.intent.action.CUSTOM_INTENT
```

### 1.3 Flags découverts par analyse statique

| Flag | Valeur | Méthode de découverte |
|------|--------|----------------------|
| Flag 1 | `F1ag_0n3` | Hardcodé dans `FlagOneLoginActivity.submitFlag()` |
| Flag 3 | `F1ag_thr33` | Référence `R.string.cmVzb3VyY2VzX3lv` dans `strings.xml` |
| Flag 4 | `4_overdone_omelets` | Base64 decode de `NF9vdmVyZG9uZV9vbWVsZXRz` (classe `g`) |
| Flag 5 | `{F1v3!}` | DES decrypt de `Zkdlt0WwtLQ=` (clé: `Captur3Th1s`) |
| Flag 6 | `{This_Isn't_Where_I_Parked_My_Car}` | DES decrypt (clé: `Captur3Th1s`) |
| Flag 7 | Hash: `2ab96390c7dbe3439de74d0c9b0b1767` / Password: `S3V3N_11` | SQLite DB + Firebase `https://injuredandroid.firebaseio.com/sqlite.json` |
| Flag 8 | `C10ud_S3cur1ty_lol` | Firebase `/aws` endpoint |

### 1.4 Vulnérabilités de chiffrement

- **DES** utilisé (algorithme obsolète, 56-bit) — classe `k.java`
- **Clés hardcodées** dans le code source — classe `h.java` :
  - Clé 1 : `Captur3Th1s` (Base64: `Q2FwdHVyM1RoMXM=`)
  - Clé 2 : `{Captur3Th1sToo}` (Base64: `e0NhcHR1cjNUaDFzVG9vfQ==`)
- **Firebase mal configuré** : endpoint public lisible sans authentification
- **ROT47** utilisé pour obfusquer l'URL Firebase dans `h.c()` (pas du chiffrement)

### 1.5 Firebase URL décodée (ROT47)

```
Encodé : 9EEADi^^:?;FC652?5C@:5]7:C632D6:@]4@>^DB=:E6];D@?
Décodé : https://injuredandroid.firebaseio.com/sqlite.json
```

---

## Phase 2 : Analyse Dynamique avec Frida

### 2.1 Setup Frida

```bash
# Pousser frida-server sur l'émulateur
adb push frida-server-16.x.x-android-x86 /data/local/tmp/frida-server
adb shell 'chmod 755 /data/local/tmp/frida-server'
adb shell '/data/local/tmp/frida-server &'
```

### 2.2 Scripts développés

| Script | Cible | Technique |
|--------|-------|-----------|
| `hook_flag1.js` | FlagOneLoginActivity | Hook submitFlag + monitor string comparison |
| `hook_flag4.js` | FlagFourActivity | Intercept Base64 decoder class `g` |
| `hook_flag5_broadcast.js` | FlagFiveReceiver | Force le compteur à 2, déchiffrement DES |
| `hook_flag6_des.js` | FlagSixLoginActivity | Hook DES decrypt class `k` + class `h` |
| `hook_bypass_auth.js` | Multi-activités | Bypass global d'authentification |

### 2.3 Lancement des scripts

```bash
# Hook Flag 1
frida -U -l frida_scripts/hook_flag1.js -f b3nac.injuredandroid --no-pause

# Bypass global
frida -U -l frida_scripts/hook_bypass_auth.js -f b3nac.injuredandroid --no-pause

# Hooker le Flag 5 (BroadcastReceiver)
frida -U -l frida_scripts/hook_flag5_broadcast.js -f b3nac.injuredandroid --no-pause
```

---

## Phase 3 : Bypass avec Objection

### 3.1 Lancement

```bash
objection -g b3nac.injuredandroid explore
```

### 3.2 Commandes utilisées

```
# Désactiver root detection
android root disable
android root simulate

# Désactiver certificate pinning
android sslpinning disable

# Lister les activités
android hooking list activities

# Lancer activités exportées directement
android intent launch_activity b3nac.injuredandroid.FlagEightLoginActivity
android intent launch_activity b3nac.injuredandroid.QXV0aA
android intent launch_activity b3nac.injuredandroid.ExportedProtectedIntent

# Lire les SharedPreferences (flags déjà complétés)
android preferences get

# Explorer le stockage
file ls /data/data/b3nac.injuredandroid/
file ls /data/data/b3nac.injuredandroid/shared_prefs/

# Hooker une méthode avec dump complet
android hooking watch class_method b3nac.injuredandroid.FlagOneLoginActivity.submitFlag \
    --dump-args --dump-backtrace --dump-return
```

---

## Résumé des Vulnérabilités

| # | Vulnérabilité | Sévérité | CWE |
|---|--------------|----------|-----|
| 1 | Credentials hardcodés dans le code source | CRITIQUE | CWE-798 |
| 2 | Chiffrement DES (obsolète, 56-bit) | HAUTE | CWE-327 |
| 3 | Clés de chiffrement hardcodées (Base64) | CRITIQUE | CWE-321 |
| 4 | Activités exportées sans permission | HAUTE | CWE-926 |
| 5 | Firebase endpoint public en lecture | HAUTE | CWE-284 |
| 6 | Obfuscation faible (Base64, ROT47) | MOYENNE | CWE-261 |
| 7 | BroadcastReceiver exporté | MOYENNE | CWE-926 |
| 8 | Stockage de données sensibles en clair (SQLite) | HAUTE | CWE-312 |
