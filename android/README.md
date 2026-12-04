# Mealnest pre Android – pracovný prototyp

Zdrojom je webový manifest a ikony z tohto checkoutu. Konfigurácia Androidu je v `prototype.json`. Bubblewrap Core 1.28.1 poskytuje šablónu s compileSdk a targetSdk 36. Generátor pre tri skratky použije aj väčšiu ikonu Mealnestu a pre závislosti použije Google Maven a Maven Central.

`minSdkVersion: 24` je minimum generátora. `appVersionCode: 1` a `appVersion: "0.0-prototype"` slúžia na lokálne overenie. Pred prípravou aktualizácie porovnajte pôvodný manifest s výstupom, vrátane minSdk, oprávnení, intent filtrov a delegovania notifikácií. Ak pôvodné minimum bolo nižšie ako 24, treba vyriešiť kompatibilitu wrappera. V Play Console skontrolujte najvyšší použitý versionCode naprieč vydaniami a nastavte vyššiu hodnotu.

## Nepodpísaný build

V čistom checkoute s Node.js 22+, JDK 17 alebo 21 a nastaveným ANDROID_HOME (platforms;android-36, build-tools;35.0.0):

```sh
cd android
npm ci
npm run generate
cd generated
./gradlew :app:bundleRelease :app:testReleaseUnitTest :app:lintRelease
```

Pri opakovaní generovania presuňte predchádzajúci adresár generated bokom. Výstup je app/build/outputs/bundle/release/app-release.aab. Release nemá nastavený signingConfig. Overenie pomocou oficiálneho nástroja bundletool:

```sh
AAB=app/build/outputs/bundle/release/app-release.aab
java -jar "$BUNDLETOOL_JAR" validate --bundle="$AAB"
java -jar "$BUNDLETOOL_JAR" dump manifest --bundle="$AAB" --module=base
java -jar "$BUNDLETOOL_JAR" dump resources --bundle="$AAB" --resource=com.losprey.mealnest:string/launchUrl --values
jarsigner -verify "$AAB"
```

Očakávaný výsledok je com.losprey.mealnest, targetSdkVersion 36, pracovné minSdkVersion 24 a versionCode 1, launchUrl https://losprey.github.io/Revepattor/ a nepodpísaný archív. Na zariadení s Androidom 16 overte aktualizáciu existujúcej testovacej inštalácie, otvorenie bez panela prehliadača, skratky, zdieľanie a notifikácie. Aktualizácia cez existujúci uzavretý test vyžaduje potvrdené hodnoty a pôvodný autorizovaný postup podpisu upload kľúčom. Digital Asset Links porovnajte s certifikátom podpisovania aplikácie v Play Console.
