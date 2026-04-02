# TP 5 – Reverse Engineering d'une App Android IoT
## Rapport d'analyse – InjuredAndroid v1.0.12

**Auteur : Tasnim LAIOUAR**

---

## Phase 1 : Analyse Statique avec jadx

### 1.1 Décompilation

**Outil utilisé : jadx v1.5.0**

```bash
./jadx/bin/jadx -d sources_decompilees/ InjuredAndroid.apk
```

![jadx version et APK](captures/01_jadx_version.png)

Résultat : 2169 classes décompilées avec succès.

![Décompilation jadx](captures/02_decompilation.png)

---

### 1.2 Analyse du AndroidManifest.xml – Activités exportées

**Commande :**
```bash
grep -B2 'exported="true"' sources_decompilees/resources/AndroidManifest.xml
```

![Activités exportées](captures/03_activites_exportees.png)

**Activités vulnérables identifiées :**

| Activité | Risque |
|----------|--------|
| `b3nac.injuredandroid.FlagEighteenActivity` | Accessible sans authentification |
| `b3nac.injuredandroid.ExportedProtectedIntent` | Accessible sans authentification |
| `b3nac.injuredandroid.QXV0aA` (= "Auth") | Activité d'auth cachée, nom obfusqué |
| `b3nac.injuredandroid.b25lActivity` (= "one") | Nom obfusqué en Base64 |
| `b3nac.injuredandroid.FlagFiveReceiver` | BroadcastReceiver exposé publiquement |

---

### 1.3 Noms d'activités obfusqués en Base64

![Activités obfusquées décodées](captures/12_activites_obfusquees.png)

---

### 1.4 Flag 1 – Credential hardcodé dans le code source

**Fichier :** `FlagOneLoginActivity.java`

![Flag 1 hardcodé](captures/04_flag1_hardcode.png)

**Flag 1 : `F1ag_0n3`** — comparaison directe dans `submitFlag()`, visible en clair dans le code décompilé.

---

### 1.5 Flag 3 – Credential dans les ressources XML

**Fichier :** `res/values/strings.xml` – clé `cmVzb3VyY2VzX3lv` (nom encodé en Base64)

![Flag 3 strings.xml](captures/05_flag3_strings.png)

**Flag 3 : `F1ag_thr33`**

---

### 1.6 Flag 4 – Credential encodé en Base64

**Fichier :** `g.java` – classe de décodage Base64

![Flag 4 Base64](captures/06_flag4_base64.png)

**Flag 4 : `4_overdone_omelets`** — `Base64.decode("NF9vdmVyZG9uZV9vbWVsZXRz")`

---

### 1.7 Clés DES hardcodées – Classe h.java

![Clés DES hardcodées](captures/07_cles_des.png)

**Clés extraites :**
- Clé 1 : `Captur3Th1s` (Base64 : `Q2FwdHVyM1RoMXM=`)
- Clé 2 : `{Captur3Th1sToo}` (Base64 : `e0NhcHR1cjNUaDFzVG9vfQ==`)

---

### 1.8 Flag 5 – Déchiffrement DES

![Flag 5 DES](captures/08_flag5_des.png)

**Flag 5 : `{F1v3!}`** — DES ECB decrypt de `Zkdlt0WwtLQ=` avec clé `Captur3Th1s`

---

### 1.9 Flag 6 – Déchiffrement DES

![Flag 6 DES](captures/09_flag6_des.png)

**Flag 6 : `{This_Isn't_Where_I_Parked_My_Car}`** — même clé DES `Captur3Th1s`

---

### 1.10 Flag 7 – Firebase + SQLite + ROT47

![Flag 7 Firebase ROT47](captures/10_flag7_firebase.png)

**Mécanisme :**
- URL Firebase obfusquée en ROT47 dans `h.c()` → `https://injuredandroid.firebaseio.com/sqlite.json`
- Endpoint Firebase public → retourne `"S3V3N_11"` sans authentification
- Hash MD5 stocké dans SQLite : `2ab96390c7dbe3439de74d0c9b0b1767`

**Flag 7 password : `S3V3N_11`**

---

### 1.11 Flag 8 – Firebase endpoint AWS public

![Flag 8 AWS Firebase](captures/11_flag8_aws.png)

**Flag 8 : `C10ud_S3cur1ty_lol`** — endpoint `/aws` Firebase accessible sans authentification.

---

## Phase 2 : Analyse Dynamique avec Frida

### 2.1 Setup Frida

```bash
adb push frida-server-16.x.x-android-x86 /data/local/tmp/frida-server
adb shell 'chmod 755 /data/local/tmp/frida-server'
adb shell '/data/local/tmp/frida-server &'
```

### 2.2 Scripts developpes

| Script | Cible | Technique |
|--------|-------|-----------|
| `hook_flag1.js` | FlagOneLoginActivity | Hook submitFlag() + monitor comparaisons |
| `hook_flag4.js` | FlagFourActivity | Intercept classe g (decodeur Base64) |
| `hook_flag5_broadcast.js` | FlagFiveReceiver | Force compteur a 2, dechiffrement DES |
| `hook_flag6_des.js` | FlagSixLoginActivity | Hook classe k (DES) et h (cles) |
| `hook_bypass_auth.js` | Multi-activites | Bypass global authentification |

### 2.3 Lancement des scripts

```bash
# Hook Flag 1
frida -U -l frida_scripts/hook_flag1.js -f b3nac.injuredandroid --no-pause

# Bypass global
frida -U -l frida_scripts/hook_bypass_auth.js -f b3nac.injuredandroid --no-pause

# Hook Flag 5 BroadcastReceiver
frida -U -l frida_scripts/hook_flag5_broadcast.js -f b3nac.injuredandroid --no-pause
```

---

## Phase 3 : Bypass avec Objection

### 3.1 Lancement

![Lancement Objection](objection_captures/13_objection_launch.png)

```bash
objection -g b3nac.injuredandroid explore
```

### 3.2 Desactivation root detection

![Root detection disable](objection_captures/14_objection_root_disable.png)

### 3.3 Desactivation SSL Pinning

![SSL Pinning disable](objection_captures/15_objection_ssl_pinning.png)

### 3.4 Liste des activites

![Liste activites](objection_captures/16_objection_list_activities.png)

### 3.5 Lancement des activites exportees

![Launch exported activity](objection_captures/17_objection_launch_activity.png)

### 3.6 Lecture des SharedPreferences

![SharedPreferences](objection_captures/18_objection_shared_prefs.png)

### 3.7 Exploration du systeme de fichiers

![Filesystem](objection_captures/19_objection_filesystem.png)

### 3.8 Hook de methode avec dump complet

![Hook method](objection_captures/20_objection_hook_method.png)

---

## Phase 4 : Docker & SSL Bypass

### 4.1 Environnement Docker (alternative a l'emulateur local)

```bash
docker run -d -p 6080:6080 -p 5555:5555 \
  -e EMULATOR_DEVICE="Samsung Galaxy S10" \
  --privileged budtmo/docker-android:emulator_11.0
```

Connexion ADB au conteneur :

```bash
adb connect localhost:5555
adb devices
adb install InjuredAndroid.apk
```

### 4.2 Bypass SSL Pinning via Frida

```javascript
Java.perform(function() {
    var TrustManagerImpl = Java.use('com.android.org.conscrypt.TrustManagerImpl');
    TrustManagerImpl.verifyChain.implementation = function() {
        return arguments[0];
    };
});
```

Lancement :

```bash
frida -U -l ssl_bypass.js -f b3nac.injuredandroid --no-pause
```

**Resultat :** Tout le trafic HTTPS de l'application est interceptable via Burp Suite sans erreur de certificat.

---

## Resume des Vulnerabilites

| # | Vulnerabilite | Severite | CWE |
|---|--------------|----------|-----|
| 1 | Credentials hardcodes dans le code source | CRITIQUE | CWE-798 |
| 2 | Chiffrement DES obsolete (56-bit) | HAUTE | CWE-327 |
| 3 | Cles de chiffrement hardcodees en Base64 | CRITIQUE | CWE-321 |
| 4 | Activites exportees sans permission | HAUTE | CWE-926 |
| 5 | Firebase endpoint public en lecture | HAUTE | CWE-284 |
| 6 | Obfuscation faible (Base64, ROT47) | MOYENNE | CWE-261 |
| 7 | BroadcastReceiver expose | MOYENNE | CWE-926 |
| 8 | Donnees sensibles en clair dans SQLite | HAUTE | CWE-312 |

---

## Recommandations

| Priorite | Mesure | Detail |
|----------|--------|--------|
| CRITIQUE | Ne jamais hardcoder de credentials | Utiliser Android Keystore ou variables d'environnement |
| CRITIQUE | Remplacer DES par AES-256-GCM | DES est casse depuis 1999, cle 56-bit insuffisante |
| HAUTE | Restreindre les activites exportees | Ajouter `android:exported="false"` ou des permissions explicites |
| HAUTE | Securiser Firebase | Mettre en place des regles d'acces avec authentification |
| HAUTE | Chiffrer SQLite | Utiliser SQLCipher pour les donnees sensibles |
| MOYENNE | Certificate Pinning robuste | Implementer le pinning au niveau reseau (Network Security Config) |
| MOYENNE | Obfuscation reelle | Utiliser ProGuard/R8 avec regles strictes, pas du Base64 |
| MOYENNE | Root/emulateur detection | Renforcer la detection avec plusieurs vecteurs |
