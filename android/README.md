# Mealnest pre Android – kandidát 1.3.0.5

Zdrojom je webový manifest a ikony z tohto checkoutu. Konfigurácia Androidu je v `candidate.json`. Bubblewrap Core 1.25.0 poskytuje šablónu s compileSdk a targetSdk 36. Generátor pre tri skratky použije aj väčšiu ikonu Mealnestu a pre závislosti použije Google Maven a Maven Central.

Kandidát používa minSdk 24 podľa požiadavky zapnutej ochrany Play. Pracovný versionCode 8 treba pred prípadným nahratím overiť v Play Console. Alpha v7 nie je týmto kandidátom nahradená.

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
java -jar "$BUNDLETOOL_JAR" dump resources --bundle="$AAB" --resource=string/launchUrl --values
jarsigner -verify "$AAB"
```

Očakávaný výsledok je com.losprey.mealnest, targetSdkVersion 36, minSdkVersion 24, pracovný versionCode 8 a versionName 1.3.0.5, launchUrl https://losprey.github.io/Revepattor/ a nepodpísaný archív. Na zariadeniach s Androidom 7.0 a Androidom 16 overte aktualizáciu existujúcej testovacej inštalácie, otvorenie bez panela prehliadača, skratky, zdieľanie a notifikácie. Aktualizácia cez existujúci uzavretý test vyžaduje potvrdené hodnoty a pôvodný autorizovaný postup podpisu upload kľúčom. Digital Asset Links porovnajte s certifikátom podpisovania aplikácie v Play Console.


## Zdieľanie receptu

Zdieľanie textu nemusí preniesť doplnkové TWA údaje v každom prehliadači.
Vygenerovaný Android launcher vyberie jeden HTTP(S) odkaz z textu, ClipData,
priamej URI alebo predmetu a otvorí bežnú navigáciu Mealnestu s parametrom
`shared_url`. Ostatné údaje neposiela. Ak odkaz chýba, zobrazí sa existujúce
upozornenie webu. Bežné otváranie appky, skratky a zdieľanie do nainštalovanej
webovej verzie sa nemenia. Pred distribúciou overte studený aj teplý štart na
skutočnom Android zariadení zo Samsung Internet aj z Chrome, svetlú/tmavú
tému a navigáciu gestami aj tromi tlačidlami.

```sh
tmp=$(mktemp -d)
javac -d "$tmp" native/RecipeSharePayload.java tests/RecipeSharePayloadTest.java
java -cp "$tmp" com.losprey.mealnest.RecipeSharePayloadTest
```
