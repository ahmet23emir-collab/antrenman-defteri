# Antrenman Defteri — proje rehberi

Bu dosya projenin tek doğruluk kaynağıdır. Claude Code her oturumda önce bunu okur.
Program, koçluk kuralları ve özellik kararları Claude sohbetinde (koç/mimar) alınır ve buraya
"GÖREV" olarak eklenir. Claude Code bu görevleri uygular, kendi başına program değiştirmez.

## Ne yapıyoruz

Emir'in kişisel antrenman takip uygulaması. Türkçe arayüz, tek kullanıcı.
Hedef: telefonda ana ekrana kurulan, tam ekran açılan, internetsiz çalışan bir uygulama (PWA).
Masaüstünde de Chrome/Edge üzerinden kurulabilir olmalı. Antrenman sırasında Claude'u açmak gerekmemeli.

## Teknoloji kararı

- Tek sayfa, **vanilla HTML/CSS/JS**. Framework yok, build adımı yok, npm bağımlılığı yok.
- Dosyalar:
  - `index.html` — uygulamanın tamamı (CSS ve JS içinde).
  - `manifest.webmanifest` — ad, ikon, `display: standalone`, tema rengi.
  - `sw.js` — service worker: uygulama dosyalarını önbelleğe alır, internetsiz açılır, yeni sürüm gelince kendini günceller.
  - `icons/` — 192 ve 512 px ikon, ayrıca iOS için `apple-touch-icon` (180 px).
- Yayın: **GitHub Pages** (main dalı, kök klasör). Her push yeni sürümü yayınlar.
- React Native / Flutter / App Store şimdilik yok. Gerekirse Faz 3'te Capacitor ile sarılır.

## Mevcut durum

`index.html`, Claude sohbetinde artifact olarak geliştirildi ve oradan buraya kopyalandı.
İçinde artifact'a özel kod var:

- `window.claude.use('db' | 'user' | 'downloads')` çağrıları. Artifact dışında `window.claude` yok;
  kod bu durumda zaten localStorage'a düşüyor (`initCloud` erken çıkıyor), yani uygulama çalışır.
- Dosyanın başında artifact yayıncısının eklediği iskelet var (`<!doctype html><html><head>...`),
  `<title>` ve `<style>` ise `<body>` içinde kalmış.
- `exportData` artifact'ın `downloads` yeteneğini kullanıyor, yoksa metin kutusuna düşüyor.

## Veri modeli (geriye uyumluluk şart)

Tüm veri localStorage'da, üç anahtar:

- `antrenman-defteri-v1` — antrenmanlar. Anahtar `YYYY-MM-DD_<sid>`, sid: push1, pull1, legs, cardio, push2, pull2, rest.
  Belge: `{ date, s, fin, cardio:{d,m}, sets:{ <exId>: [ {d, w:[...], r:[...]} ] }, add:{<exId>:n}, t0, t1, note, u }`
  `w` ve `r` dizileri hareketin parçalarına göre (süperset 2 parça). `u` = son değişiklik zamanı (ms).
- `antrenman-defteri-daily-v1` — günlük: takviye, su, protein, kilo, bel, uyku, adım, öğünler. Anahtar tarih.
- `antrenman-defteri-profile-v1` — profil: takviye listesi, protein katsayısı, hedef, boy, yaş, cinsiyet, kalori ayarı, hareket notları, özel yemekler.

Okuma her zaman `normalize`, `normDaily`, `normProfile` üzerinden. Şema değişirse bu fonksiyonlar eski
veriyi okumaya devam etmeli. **Kullanıcı verisi asla silinmez veya sıfırlanmaz.**

Yedek dosyası formatı `{ app: 'antrenman-defteri', v: 2, exported, workouts, daily, profile }`.
Emir eski uygulamadan bu formatta yedek alıp yeni uygulamaya yükleyecek; içe aktarma bu formatı okumaya devam etmeli.

## Program ve koçluk kuralları

Program `index.html` içindeki `PROGRAM` dizisinde. Hareket, set, tekrar aralığı ve dinlenme süreleri
koç kararıdır; sadece bu dosyadaki bir GÖREV ile değişir.

Uygulamada olan kurallar (bozma):
- Antrenmanlar günden bağımsız; hafta pazartesi sıfırlanır; sıradaki önerisi dünkü kas grubunu atlar; aynı tür antrenman 48 saatten önce gelirse uyarı.
- Çift ilerleme: tüm setler üst tekrara ulaşınca kilo artır (üst vücut 2,5 kg, bacak 5 kg).
- 3 seans ilerleme yoksa takılma uyarısı; 7 hafta aralıksız antrenmanda deload önerisi.
- İlk sete yazılan kilo sonraki bitmemiş setlere geçer; elle değiştirilen set kendi kilosunu korur ve zincir oradan devam eder.
- Set bitince kilo/tekrar geri bildirimi, rekor etiketi, dinlenme sayacı, ekran açık kalma.

## Çalışma kuralları

- Arayüz metinleri Türkçe, sade, kısa.
- Mobil öncelikli (≈400 px), alt sekme çubuğu ve güvenli alan boşlukları korunur.
- Renkler `:root` token'larından; açık ve koyu tema ikisi de çalışmalı.
- Her görev bitince: tarayıcıda telefon genişliğinde kontrol et, sonra anlamlı bir commit at ve push et.
- Emin olmadığın bir program/koçluk kararı varsa uygulama, not düş ve Emir'e sor.

## Fazlar

- **Faz 1 — Kurulabilir uygulama (şimdi)**
  1. Artifact iskeletini temizle: düzgün `<!doctype html>`, `<head>` içinde charset, viewport (`viewport-fit=cover`), `<title>`, fontlar ve stil.
  2. `manifest.webmanifest`, ikonlar ve `sw.js` ekle; `index.html`'e bağla. iOS için `apple-mobile-web-app-capable` ve `apple-touch-icon`.
  3. `exportData`'yı `Blob` + `<a download>` ile dosya indirecek şekilde yaz; `window.claude` kodunu kaldır ya da zararsız bırak, "Hesabında kayıtlı" yazısını "Bu cihazda kayıtlı" olarak sabitle.
  4. Yedek ekranına açıklama: "Eski uygulamadan aldığın yedeği buradan yükle."
  5. GitHub Pages'te yayınla, linki Emir'e ver.
- **Faz 2 — Cihazlar arası eşitleme:** Supabase (ücretsiz), e-posta ile giriş, aynı üç veri türü, `u` alanına göre son yazan kazanır. İnternetsizken yerelde çalışmaya devam eder.
- **Faz 3 (isteğe bağlı):** Capacitor ile mağaza uygulaması.

## Görevler

Yeni görevler buraya eklenir, biten görev işaretlenir.

- [x] GÖREV 1: Faz 1'in tamamı. (Yayın: https://ahmet23emir-collab.github.io/antrenman-defteri/)
- [x] GÖREV 2: Hata düzeltme (QA raporu). Veri modeli ve geriye uyumluluk kuralları aynen geçerli.
  - Önemli (veri hataları):
    1. Set tamamlama doğrulaması: tekrar boş veya 0 ise set işaretlenmez; tekrar alanı kısa süre kırmızı çerçeve alır, "Tekrar sayısını yaz" uyarısı çıkar. Kilo boş olabilir (vücut ağırlığı hareketleri, boş = 0 ek kilo); doluysa geçerli sayı olmalı. Mevcut kayıtlara dokunulmaz, sadece yeni giriş doğrulanır.
    2. Kilo ve tekrar alanlarında harf girişi engellenir: `inputmode="decimal"`, virgül ve nokta kabul (42,5), harf ve eksi işareti girerken filtrelenir. Geçersiz değer sessizce silinmez; alan kırmızı olur ve kısa uyarı çıkar.
    3. Vücut sekmesi: boy, kilo, yaş değiştikçe protein/kalori hedefleri ve grafik anında güncellenir (input olayı, 300 ms gecikme).
  - Küçük:
    4. "Antrenmanı bitir": tamamlanmamış set varsa onay sorar ("14 setten 3'ü yapıldı. Yine de bitirelim mi?" [Devam et] [Bitir]); hepsi yapıldıysa sormadan biter.
    5. Antrenman bitince dinlenme sayacı durur ve kapanır.
    6. Takviye eklerken ad boşsa görünür uyarı çıkar.
    7. Geçmiş: takvimde güne veya seans kartına basınca antrenman detayı açılır (hareketler, set başına kilo × tekrar, not). Salt okunur; "Düzenle" ile kayıt ekranına geçilir. Şema değişmez.
    8. Haftalık kas çubukları kas grubuna göre renklenir: itiş, çekiş, bacak ayrı; renkler `:root` token'larından, iki temada okunur.
  - Yedek indirme:
    9. "Yedeği indir": `navigator.canShare({files})` destekleniyorsa paylaşım menüsü açılır, yoksa Blob + `<a download>`. İçerik formatı aynı: `{ app: 'antrenman-defteri', v: 2, exported, workouts, daily, profile }`.
  - Bitirince: `sw.js` VERSION artır; boş test tarayıcısında 400 px'te 1, 2, 3, 4, 5, 7'yi dene; commit + push.
- [x] GÖREV 3: Salon ergonomisi (UX denetimi, yüksek öncelik). Veri modeli, program ve koçluk kuralları aynen geçerli. Koç uyarıları (48 saat, takılma, deload) kaldırılmaz, sadece yerleri değişebilir.
  1. Antrenman sekmesi açılınca sıradaki yapılmamış sete kendiliğinden kaydırılır. Haftalık ızgara ve koç önerisi tek satırlık özete iner ("Bu hafta 3/6 · Öneri: Çekiş 1"), dokununca açılır. Başlık kartı küçülür; kilo/tekrar alanları, hedef ve ✓ en baskın öğe olur. Aktif uyarı (48 saat gibi) özet satırında görünür kalır.
  2. Boş tekrarla ✓ basınca geçen seansın tekrarını yazma davranışı kalır ama görünür olur: (a) geçen seferin değeri placeholder, kontrast en az 4,5:1; (b) yanında bugünün hedefi ("geçen sefer 5 · hedef 6–8"); (c) otomatik doldurulan değer farklı stille işaretlenir ve altta "Geçen seferki 5 tekrar yazıldı · Geri al" bildirimi çıkar.
  3. Antrenman sırasında basılan tüm düğmelerin dokunma alanı en az 44 × 44 px (.mini, .rb, .pill, "−", "Form, alternatif ve notum"); görsel boyut değil, padding/dokunma alanı büyür.
  4. Bildirim altta, dinlenme çubuğunun hemen üstünde, safe-area'ya uygun çıkar. "Yeni rekor" ve kilo önerisi en az 6 sn kalır, dokununca kapanır.
  5. Tüm düğme ve ✓ dairesine `touch-action: manipulation`.
  6. Dinlenme çubuğu sıradaki set satırını örtmez: sayfaya çubuk yüksekliği kadar alt boşluk, sıradaki set çubuğun üstünde görünür bırakılır.
  7. Kilo önerisinde alt ve üst sayı eşitse "6 tekrar hedefle" yazılır ("6–6" hatası).
  - Kapsam dışı: yazı boyutu cilası, sarı çubuk kontrastı, boş ekran düğmeleri, erişilebilirlik (aria, inert, h1).
  - Bitirince: `sw.js` VERSION 'v3'; boş test tarayıcısında 400 px, açık ve koyu temada dene; commit + push.
- [x] GÖREV 4: Görsel cila. Veri modeli, program, koçluk kuralları ve GÖREV 3'teki antrenman ekranı düzeni aynen kalır.
  1. En küçük yazılar en az 12 px (REKOR, takvim gün harfleri, RIR rozeti, "Sıradaki/Bekliyor", alt sekme adları); 400 px'te taşma/sıkışma yok, özellikle alt sekme çubuğu.
  2. Açık temada bacak rengi daha koyu amber/hardal (grafik nesneler için en az 3:1); koyu tema rengi kalır; kas ve protein çubukları dahil; renk `:root` token'ından.
  3. Boş ekran yönlendirmesi: Beslenme'de yemek yokken açıklama + "Yemek ekle"; Vücut'ta kilo/boy/yaş eksikken "Hedeflerini görmek için kilo, boy ve yaşını yaz" + ilgili alana götüren düğme.
  4. "Yemek listeme ekle" ve tüm sekmelerde 44 px altındaki etkileşimli öğeler 44 px.
  - Kapsam dışı: yeni özellik, palet/font değişikliği, antrenman ekranı düzeni, erişilebilirlik.
  - Bitirince: `sw.js` VERSION 'v4'; boş test tarayıcısında 400 px, açık ve koyu temada 5 sekme; commit + push.
- [x] GÖREV 5: Sakin görünüm (anti-ui-slop denetiminden). Geri dönüş noktası: `v4-oncesi` etiketi. Veri modeli, program, koçluk kuralları, GÖREV 3'teki antrenman ekranı sırası, set satırı/✓ boyutları, 44 px dokunma alanları ve 12 px yazı sınırı aynen kalır. Koç geri bildirimi (öneri, rekor, uyarılar) kaldırılmaz, sadece görünümü hafifler.
  - Commit 1 (yapı ve yazı), sw.js 'v5a':
    1. Hareket kartlarında kenarlık/gölge yok; hareketler ince ayırıcı ve boşlukla ayrılır; dolu yüzey sadece set satırları.
    2. Isınma, Geçen sefer, Bugünkü hedef ve set altı satır tek biçim (küçük gri etiket + normal yazı, sol çizgili blok yok). Arka planlı kutu sadece kilo artır/düşür önerisinde; "bu kiloda devam" sade tek satır.
    3. Dev sayfa başlıkları kalkar, üstte küçük logo satırı kalır; "Bu cihazda kayıtlı" sadece Geçmiş'teki yedek kartında.
    4. Dar büyük harfli yazı tipi sadece sayılarda; başlıklar ve öğün başlıkları gövde yazı tipinde, normal büyük-küçük harf, yarı kalın; harf aralıklı büyük harf etiketler normal yazıya döner.
  - Commit 2 (renk), sw.js 'v5b':
    5. Antrenman başlık kartı normal yüzey, plaka çizimi yok; tür rengi sadece küçük işaret ve ilerleme çubuğunda.
    6. Nötrler sıcak: açık temada kırık beyaz/kum, koyu temada sıcak kömür; ✓ yeşili biraz solar ama net kalır.
    7. İki temada tüm renk çiftleri ölçülür: metin ≥ 4,5:1, grafik ≥ 3:1 (bacak dahil); tür renkleri ayırt edilebilir kalır.
  - Kapsam dışı: üçlü istatistik kutuları, takvim ekranı, yeni özellik, font değişikliği, erişilebilirlik.
- [x] GÖREV 6: İlerleme ekranı. Geri dönüş noktası: `ilerleme-oncesi` etiketi. Veri modeli ve kayıtlar değişmez (sadece okunur), yeni bağımlılık yok (SVG elle), 400 px, iki tema, antrenman ekranı düzeni aynen kalır.
  - Yer: Geçmiş sekmesinin üstünde "Seanslar | İlerleme" seçici; mevcut "Hareket gelişimi" İlerleme tarafına taşınır. Alt sekme sayısı 5 kalır.
  - Grafik: seansın en ağır seti (kg) çizgisi, her noktada o setin tekrarı; altında son seansların listesi. Tahmini 1RM ayrı sayı, çizilmez.
  - Rekorlar: "En ağır set" (kg × tekrar) ve "En iyi tahmini 1RM", tarihleriyle.
  - Hafta karşılaştırması: bu hafta şu ana kadar ↔ geçen hafta aynı güne kadar; antrenman, set, hacim ve farkları.
  - Hareket durumu: Kilo artır (son seansta tüm setler üst tekrarda), İlerliyor, Takıldı (mevcut takılma kuralı), Veri az (3'ten az seans).
  - Sadece şu anki programdaki hareketler. Vücut ağırlığı hareketlerinde grafik en iyi tekrar; rekorlar en çok tekrar ve en ağır ek kilo.
  - Aralık: son 12 hafta varsayılan, "Tümü" düğmesi.
  - Rekor, tahmini 1RM, çift ilerleme ve takılma hesapları antrenman ekranıyla aynı fonksiyonları kullanır; iki ekranda farklı sayı çıkması hatadır.
  - Veri azsa (3'ten az seans) grafik yerine kısa açıklama; hiç kayıt yoksa boş durum.
- [x] GÖREV 7: İlerleme ekranı düzeltmeleri.
  1. Tekrar grafiğinin dikey ekseni tam sayı (ondalık yok); kilo ekseni ondalık kalabilir.
  2. Grafik nokta etiketleri çizgiyle çakışmaz (etiketin arkasında zemin rengi).
  3. Durum tutarlılığı: bugün devam eden, bitmemiş seans iki ekranda da takılma/ilerliyor/kilo artır hesabına girmez; iki ekran aynı seans kümesini kullanır. Rekor ve grafik bitmemiş seansı göstermeye devam edebilir.
  4. "12 hafta" süzmesi 14+ haftalık örnek veriyle test edilir.
  - Bitirince: `sw.js` VERSION 'v7'; 400 px açık ve koyu tema testi; commit + push.
- [x] GÖREV 8: Yeni görsel dil ve canlı bileşenler (prototipten taşıma). Geri dönüş noktası: `prototip-oncesi` etiketi. `prototip.html` referans olarak kalır. Bileşenler prototipten kopyalanıp uyarlanır. Veri modeli, program, koçluk kuralları, GÖREV 3'teki antrenman ekranı sırası ve set satırı boyutları, 44 px / 12 px kuralları aynen geçerli. Kullanıcı verisi değişmez veya silinmez; sadece okunur ve mevcut alanlara yazılır.
  - Commit 1 (bileşenler, mevcut renklerle), sw.js 'v8a':
    1. Su kontrolü prototipteki su şişesi olur (dalga, kabarcık, +250 ml / −, hedefte halka ve konfeti); veri günlük su alanına yazılır, mevcut su hedefi kullanılır; "Bugün" şeridindeki su düğmesi çalışmaya devam eder.
    2. Set ✓: daire dolma animasyonu; doğrulama, otomatik doldurma ve Geri al aynen kalır; navigator.vibrate varsa kısa titreşim.
    3. Dinlenme sayacı: +15 sn, Geç, ekran açık kalma ve "Sıradaki set" korunur; görünüm dairesel halka, son 10 sn nabız, bitişte titreşim; halka tek parça (ek yeri yok).
    4. Rekor: yeni rekorda 1 saniyelik madalya animasyonu; "Rekor" etiketi ve bildirimi kalır.
    5. Vücut haritası: Geçmiş > İlerleme'de yeni bölüm; önden/arkadan silüet, kaslar bu haftaki sete göre dolar, dokununca ad ve "X / Y set"; cinsiyet profilden, boşsa küçük seçici ve profile yazılır; sayılar haftalık kas çubuklarıyla aynı hesaptan.
  - Commit 2 (görsel dil), sw.js 'v8b':
    6. Prototipin paleti ve görsel dili tüm uygulamaya (koyu öncelikli, vurgu limon yeşili, su camgöbeği, rekor altın); açık tema çalışır; tür renkleri yeni palete uyarlanır, ayırt edilebilir kalır, antrenman adı yazıyla da durur.
    7. Tüm renk çiftleri iki temada ölçülür: metin ≥ 4,5:1, grafik ≥ 3:1.
- [x] GÖREV 9: iPhone titreşimi. Tüm titreşimler tek `haptic()` yardımcısından: navigator.vibrate varsa o (Android aynı), yoksa gizli `<input type="checkbox" switch>` etiketine tıklanarak iOS Taptic (tek atım = 1 tık, desen = ~90 ms arayla). Set ✓, su hedefi, dinlenme bitişi; rekor ve "Antrenmanı bitir" çift tık. Dinlenme bitişi: ses ilk dokunuşta açılır, arka plandaki müziği durdurmaz; halka limon yeşiliyle 2 kez nabız atar, "Sıradaki set" yazar; hareketi azalt açıksa sabit renk. sw.js 'v9'.
- [x] GÖREV 10: İçini açan arayüz. Geri dönüş noktası: `motivasyon-oncesi` etiketi. GÖREV 5'in sakinliği sürer (emoji yok, hazır motivasyon sözü yok, her yerde gradyan yok); veri modeli değişmez, kayıtlar sadece okunur; GÖREV 3'teki antrenman ekranı sırası, set satırı boyutları ve 44 px / 12 px kuralları aynen; hiçbir animasyon set girişini geciktirmez.
  - Commit 1 (Bugün ekranı + bitiş ekranı):
    1. Bugün ekranı (Antrenman sekmesinin açılış görünümü; yarım seans veya düzenleme varsa doğrudan antrenman ekranı): saate göre selam; antrenman adı büyük display fontla, arkasında tür renginde yumuşak radyal ışık (ışık sadece burada); "6 hareket · ~55 dk" (süre = set × (dinlenme + 40 sn)); başparmak bölgesinde büyük limon yeşili "Başla". "Bugün hazır" satırı (en çok 2): geçen seans tüm setleri üst tekrara ulaşan hareketler ("…: 62,5 kg'a çık"); yoksa "Geçen sefer X kg kaldırdın, bugün geç."; ilk antrenmansa yok. Haftalık seri: Pzt–Paz 7 nokta (yapılan dolu, bugün halka, gelecek boş), "Bu hafta 2/5" (hedef = programdaki antrenman sayısı), "N hafta üst üste" (hedefin tutturulduğu art arda hafta; günlük seri yok, dinlenme seriyi bozmaz). Dinlenme günü: "Toparlanma günü. Kaslar bugün büyüyor.", su ve adım öne çıkar.
    2. Bitiş ekranı: büyük "Antrenman tamam"; süre ve hacim, aynı türdeki son antrenmana göre fark (%); bu seansta kırılan rekorlar; haftalık noktanın dolma animasyonu ve seri; bir kezlik ~1 sn ışık/konfeti (hareketi azalt açıksa yok); çift haptic.
  - Commit 2 (genel cila): kartlarda biraz daha iç boşluk, başlıklarda display font; butonlara basınca 0.97 ölçek; sekme geçişlerinde 150 ms fade.
  - Kapsam dışı: karşılama ekranı ve otomatik program (GÖREV 11), kalça kas grubu, Supabase.
- [x] GÖREV 10b-iPhone: iPhone sahadan gelen hatalar. (1) Set ✓'ine basınca sayfa kaymaz (0 px): ✓ sonrası otomatik kaydırma kaldırıldı (sayfadaki ilk yapılmamış sete, yani listenin en üstüne zıplatıyordu; GÖREV 9 öncesinde de vardı); gizli switch tıklaması kaydırma konumunu korur. (2) haptic() ✓'te doğrulamadan hemen sonra, ekran değişmeden senkron çağrılır; Vücut sekmesinin altında "Titreşimi dene". (3) Dinlenme bitişi: 3 bip, ses 0,4; sayaç çubuğu limon yeşili dolar; nabız ~3 sn, "Sıradaki set" 6 sn görünür. sw.js 'v10c'.
- [x] Sürüm yazısı: Vücut sekmesinin en altında küçük, sönük "Sürüm vX" (sw.js VERSION; etkin önbellek adından okunur, internetsiz de çalışır). sw.js 'v10d'.
- [x] GÖREV 10c: Kalça kas grubu. Kas eşlemesine "Kalça" eklendi (haftalık hedef sabit 8 set). Kalçaya sayılan hareketler: Smith Machine Squat, Romanian Deadlift, Leg Press (set başına 1); Standing Calf Raise sayılmaz; programda başka kalça hareketi yok. Bu hareketlerin önceki gruplara yazdığı setler aynen kalır, kalça ek olarak sayılır. Vücut haritasındaki kalça şekli bu gruba bağlı; Seanslar'daki kas çubuklarında ve haritanın listesinde "Kalça x / 8". sw.js 'v10e'.
- [x] GÖREV 11a: Otomatik program motoru (arayüz yok). Geri dönüş noktası: `otomatik-program-oncesi` etiketi. Tasarım: `docs/superpowers/specs/2026-11-28-otomatik-program-design.md`, plan: `docs/superpowers/plans/2026-11-28-otomatik-program.md`.
  - `buildProgram(plan)`; plan = {gender erkek|kadın, goal kas|yag|form, level yeni|orta|ileri, equip salon|ev, days 3|4|5}; çıktı PROGRAM biçiminde, gün kimlikleri `a-` önekli. 3 gün: üç ayrı tüm vücut günü; 4 gün: üst/alt ×2; 5 gün: itiş/çekiş/bacak/üst/alt.
  - Profil: `plan`, `autoProgram`, `activeProgram` ('own' varsayılan); `normProfile` doğrular, geçersizse null / 'own'. Yedekte yeni alanlar da yazılır; eski yedekler okunur.
  - Kilo artışı hareketin kendi kas grubuna göre (alt +5, üst +2,5; ev dambılında 2 kg adım). Emir'in programında koç çıktıları önce/sonra birebir aynı (yedekle doğrulandı).
  - RIR seviyeye göre: yeni bileşik 2–3 / izolasyon 1–2; orta 1–2 / 1; ileri 1–2 / 0–1. yag: +2 kardiyo günü ve 8.000 adım; form: set aralığının alt sınırı; kalça hedefi kadın 12, erkek 8.
  - Açılışta etkin program yüklenir; diğer programın günleri gizli kalır, kayıtları Geçmiş/İlerleme'de görünür. Haftalık sayaçlar etkin programın gün sayısına göre. `window.AD = { buildProgram, validateProgram, weeklySets, setActiveProgram, normProfile, POOL }`.
  - Testler: `tests/` (108 kombinasyon, profil alanları, program geçişi, Emir'in koç çıktısı karşılaştırması). sw.js 'v11a'.
- [x] GÖREV 11b: Karşılama ekranı ve program seçimi. Geri dönüş noktası: `karsilama-oncesi` etiketi.
  - Yalnızca profilde plan yoksa ve hiç antrenman kaydı yoksa çıkar (Emir'e çıkmaz). 6 adım: boy/kilo/yaş, cinsiyet, hedef, seviye, ekipman, gün sayısı (yeni seviyede 5 gün yok, varsayılan 3); sonra "Programın hazır" (günler, hareket sayısı, tahmini süre, haftalık hedef setler) ve "Başla".
  - Boy, yaş ve cinsiyet profile, kilo bugünün günlük kaydına yazıldığı anda kaydedilir. Seçimler oturum taslağında (`sessionStorage`) tutulur; geri tuşu bir adım geri götürür, yenilemede kalınan adımdan devam eder.
  - İlk kurulumda kalori ayarı hedefe göre: kas +250, yağ yak −400, genel form 0 (`profile.gk`); Beslenme'de hedef değişince eski +300/−400 kuralı geçerli olur. Mevcut kullanıcılara dokunulmaz.
  - Vücut > Program: "Benim programım / Otomatik program" sayfa yenilemeden geçer; "Programı yeniden kur" aynı adımları açar, sonda onay ("Kayıtların silinmez. Eski programın 'Benim programım' olarak saklanır."). Eski otomatik programın seansları Geçmiş'te kalır (kayıttan yeniden kurulan gizli gün).
  - Yedek yüklenince program ve ekranlar sayfa yenilemeden güncellenir. Plank önerisi "saniye" der. `.gitignore`: `yedekler/`.
  - Test: `tests/onboarding.js`. sw.js 'v11b'.
- [x] GÖREV 12a: Sekme geçişi hayaletlenmesi. Sebep: her sekme dokunuşu (açık sekme dahil) ekranı yeniden çizip 150 ms fade'i opaklık 0'dan yeniden başlatıyordu; hızlı basışlarda ekran her seferinde sönüp yanıyordu. Açık sekmeye basınca hiçbir şey olmaz (Antrenman ekranından Bugün'e dönüş artık başka sekmeye geçip dönerek). 300 ms içinde gelen basış fade'i iptal eder, son sekme hemen tam opak. Seçili Seanslar/İlerleme ve 12 hafta/Tümü düğmeleri yeniden çizmez; vücut haritasının kas fade'i uygulama açılışında bir kez oynar. Su ve ✓ düğmelerinde sorun yok (yerinde güncelleme). Test: `tests/tab-flicker.js`. sw.js 'v12a'.
- [x] GÖREV 12b: Hareket rehberi ("Nasıl yapılır"). Geri dönüş noktası: `rehber-oncesi` etiketi. `GUIDE` sabiti `index.html` içinde (internetsiz çalışır); hareket adıyla eşleşir, büyük/küçük harfe ve parantez içi eklere duyarsız. Antrenman ekranında rehberi olan her hareketin başlığında 44 px "?" butonu (mutlak konumlu, başlık ve set satırı yüksekliği değişmez); alttan açılan panel: Hazırlık, 3 adım, Sık hatalar, Çalışan kaslar, sönük genel uyarı. Kapat butonu, dışarı dokunma, Escape ve aşağı kaydırma ile kapanır; panel açıkken arka plan kaymaz, dinlenme sayacı ve set girişi etkilenmez. İlerleme'de hareket seçicinin altında "Nasıl yapılır" bağlantısı. Rehberi olmayan harekette buton yok. Rehberi eksik hareketler raporda listelendi (içeriği Emir yazacak). Test: `tests/guide.js`. sw.js 'v12b'.
- [x] GÖREV 12b-2: Eksik rehberler ve eşleştirmeler. GUIDE'a 9 giriş eklendi (Tek Kol Kablo Overhead Extension, Barfiks (Pull-up), Plate Loaded Wide Grip Row, Incline Dumbbell Curl, Hammer Curl, Reverse Barbell Curl, Hanging Leg Raise, Dips, Cable Rear Delt Fly); mevcut girişlere dokunulmadı. Alias: "Cable Row" → Seated Cable Row, "Dumbbell Lateral Raise" → Lateral Raise. Adında " & " olan hareketlerde (süperset) her parçanın rehberi aynı panelde alt alta, tek genel uyarıyla; bir parçanın rehberi yoksa olan gösterilir. Uygulamadaki (senin programın ve otomatik havuz) hiçbir hareket rehbersiz kalmadı. sw.js 'v12c'.
- [x] GÖREV 12c: Yeni başlayan modu. Geri dönüş noktası: `yeni-baslayan-oncesi` etiketi. Yalnızca planda `level === 'yeni'` ve otomatik program etkinken (Emir ve orta/ileri seviyeye hiçbir şey çıkmaz); sözlük herkese açık.
  - Profil: `plan.builtAt` (YYYY-MM-DD; yoksa ilk açılışta bugün), `plan.alisma` ('on' | 'off', varsayılan 'on'), `guideSeen` ({ rehberAdı: true }), `firstTips` (ilk antrenman kartı kapatıldı). `normProfile` eksikleri doldurur, yedekte yazılır, eski yedekler yüklenir. Yeniden kurmada yeni seviyeli kullanıcının `builtAt` değeri korunur.
  - Alışma haftaları (ilk 14 gün): Bugün ekranının üstünde şerit "Alışma haftası 1/2" + RIR 3 uyarısı; "RIR nedir?" Vücut > Terimler > RIR'a götürür, "Kapat" `alisma: 'off'` yazar. 14 gün sonra şerit kalkar; program ve kurallar değişmez.
  - İlk kez yapılan harekette (daha önce kaydı yok, `guideSeen` yok) set alanına ilk dokunuşta "Nasıl yapılır" paneli bir kez kendiliğinden açılır; panelde "Başlangıç kilosu" yazısı (yeni seviyede "?" ile açılınca da). "?" ile açılan rehber de görülmüş sayılır.
  - Hiç antrenman kaydı yokken Bugün ekranında kapatılabilir "İlk antrenmanın için 3 ipucu" kartı.
  - Vücut > Terimler: açılır liste, 9 giriş (Set, Tekrar, RIR, Dinlenme, Isınma, Kilo artır, Bileşik hareket, İzolasyon, Süperset).
  - Test: `tests/beginner.js`. sw.js 'v12d'.
- [x] GÖREV 12d: "Alet dolu" (bugünlük alternatif). Geri dönüş noktası: `alet-dolu-oncesi` etiketi. Program kalıcı değişmez.
  - Antrenman ekranında tek hareketlerde, hedef satırının sağında "Alet dolu" (44 px, "?" ile çakışmaz, set satırları değişmez); hareketin bir seti işaretlenince gizlenir; süpersette yok.
  - Panel "Aleti bekleme": en çok 3 alternatif (aynı gruptan, önce aynı ekipman: makine/kablo, dambıl, vücut ağırlığı; o gün zaten yapılan hareket önerilmez); her birinde ad, kas etiketleri (rehberden), "Nasıl yapılır", "Bugünlük bununla yap". Gruplar `ALT_GROUPS` içinde.
  - Değişen hareket: set sayısı, tekrar aralığı, dinlenme ve RIR orijinalden; zamanlı tutuşa (Plank) geçişte 30–60 sn, Plank'tan geçişte 10–15 tekrar. Kilo boş başlar, alternatifin geçmişi varsa yer tutucu olarak önerilir. Altında "Bugünlük: <orijinal> yerine" ve "Geri al" (alternatifin seti işaretlenmemişse).
  - Veri: antrenman belgesinde opsiyonel `sw: { orijinalId: alternatifId }` (normalize eksikse {}; yedekte yazılır). Setler alternatifin kimliği altında; rekor, geçmiş, İlerleme (kendi satırı), haftalık kas setleri, seans tamamlanma ve "Bu hafta x/y" gerçekte yapılan hareketten (`exList`). Koç kuralları ve program değişmez; koç metinleri önce/sonra birebir aynı (Emir'in yedeğiyle doğrulandı).
  - Yeni başlayan modunda ilk kez yapılan alternatifin rehberi kendiliğinden açılır.
  - Test: `tests/alt-swap.js`. sw.js 'v12e'.
- [x] GÖREV 13: Hesap ve cihazlar arası eşitleme (Faz 2, Supabase). Geri dönüş noktası: `esitleme-oncesi` etiketi. Tasarım: `docs/superpowers/specs/2026-12-03-esitleme-design.md`.
  - Düz `fetch` istemcisi: parola ile giriş, token yenileme (süresi bitmeden 60 sn önce; 401'de bir kez yenileyip tekrar), PostgREST upsert (`on_conflict=user_id,kind,doc_key`), `delete_my_account` RPC. Yayımlanabilir anahtar yalnızca `apikey` başlığında; `Authorization` yalnızca kullanıcının access token'ı. Token yalnızca `antrenman-defteri-auth-v1`'de, ekrana/yedeğe yazılmaz.
  - Belge belge son yazan kazanır (`u`); ilk eşitlemede iki tarafın birleşimi, hiçbir şey silinmez. Kalıcı kuyruk ve durum `antrenman-defteri-sync-v1`'de. Tetikler: giriş, açılış, görünür olma, çevrimiçi olma, kayıttan ~3 sn sonra; hatada 30 sn → 5 dk sessiz yeniden deneme.
  - Güvenlik ağı: eşitleme öncesi yerel kopya (`antrenman-defteri-snap-v1`, günde bir, 30 gün); her hesabın ilk eşitlemesinden önce kopya zorunlu, alınamazsa eşitleme başlamaz. Geri yükleme kopyadaki belgelere şimdiki zamanı verir, sonradan eklenenleri silmez.
  - İçe aktarma: `u`'suz eski kayıtlar `u = 1` ile kaydedilir ve eşitlenir.
  - Vücut > Hesap: giriş (kayıt yok), durum (Eşitlendi / Eşitleniyor / Çevrimdışı / hata), Şimdi eşitle, Şifre değiştir, Çıkış yap (yerel veri kalır), Önce yedek dosyası indir, Eşitleme öncesi kopyayı geri yükle, iki aşamalı "Hesabımı ve bulut verilerimi sil", 4 satır gizlilik notu.
  - sw.js: Supabase istekleri hiç önbelleğe alınmaz. Eski artifact bulut kodu (`window.claude`) kaldırıldı.
  - Test: `tests/mock-supabase.js` (sahte sunucu), `tests/sync.js` + `tests/sync-run.py` (41 senaryo), `tests/account-ui.js`. Testler gerçek Supabase'e bağlanmaz; sahte sunucu yalnızca 127.0.0.1/localhost'ta `antrenman-defteri-sbtest` anahtarıyla seçilir. sw.js 'v13'.
- [x] GÖREV 13b: Yeni cihazda giriş ve profil koruması. Sebep: yeni cihazda karşılama doldurulunca oluşan profilin `u`'su buluttakinden büyük olduğu için ilk eşitlemede buluttaki gerçek profili eziyordu; karşılamada giriş yolu da yoktu.
  - Karşılamanın en altında "Zaten hesabım var, giriş yap" (yalnızca ilk kurulumda ve girişsizken): Vücut > Hesap'taki aynı giriş formu açılır (geri tuşu karşılamaya döner); giriş ve ilk eşitleme bitince karşılama kapanır, Bugün ekranı açılır.
  - Koruma: bir hesapla ilk eşitlemede yerel cihaz "taze" ise (işaretlenmiş set/kardiyo yok; günlükte karşılamanın yazdığı tek günlük kilo dışında kayıt yok) ve bulutta profil varsa, `u`'ya bakılmadan bulut profili kazanır; yerel profil gönderilmez. Yerelde gerçek veri varsa eski "u büyük olan kazanır" kuralı aynen sürer. Eşitleme öncesi yerel kopya aynen alınır.
  - Test: `tests/sync-onboard.py` (sahte sunucu, 21 kontrol). sw.js 'v13b'.
- [x] GÖREV 14: Haftalık özet. Geri dönüş noktası: `haftalik-ozet-oncesi` etiketi. Tasarım: `docs/superpowers/specs/2026-12-04-haftalik-ozet-design.md`. Salt okuma: hiçbir kayıt yazılmaz, yeni veri alanı ve bulut değişikliği yok; programı asla değiştirmez, yalnızca öneri verir.
  - Motor `window.AD.weekSummary(pazartesi)`: hafta Pazartesi–Pazar, yerel tarih (yaz/kış saatinde kayma yok). Seans: planlanan = etkin programın antrenman günü; biten hafta Tam / Eksik / Boş, süren hafta Tam / Sürüyor.
  - Kas seti: ölçü programdaki haftalık set ("Bu hafta çalışan kaslar" ile aynı hesap, alet dolu değişimleri dahil). Biten haftada %80 altı eksik, %120 üstü fazla; süren haftada düşük yüzde yargılanmaz; kalça sabit alt sınır, fazla sayılmaz.
  - İlerleyenler (en çok 3): haftadan önceki seanslara göre tahmini 1RM rekoru (vücut ağırlığında en çok tekrar), sonra bütün setlerde üst tekrar. Takılanlar (en çok 2): mevcut takılma kuralı; deload: 7+ hafta aralıksız ve son 42 günde deload yok.
  - Kilo: haftalık ortalama ve önceki haftaya fark (veri yoksa yok). Kreatin ve whey: işaretlenen gün sayısı (profilde varsa).
  - Koç notu: tek cümle + en çok 3 öneri (deload, eksik kas "+N set", kilo artır, takılma, 3+ gün ara); yeni seviyede sade dil, en çok 2 öneri. 2'den az seansta yargı yok: sıcak mesaj + "Bu hafta için 1 hedef".
  - Program notu: göğüs, sırt, omuz, ön ve arka bacakta programdaki haftalık set, seviye aralığının alt sınırının %80'inin altındaysa (seviye yoksa orta 10–14) haftada en çok 1 öneri notu; aynı not en sık 3 haftada bir (veri yazmadan, haftanın sırasına göre dönüşümlü).
  - Ekran: Geçmiş > İlerleme'nin en üstünde "Bu hafta" kartı; basınca "Haftalık özet" (Bu hafta / Geçen hafta, İlerleme'ye dönüş).
  - Test: `tests/summary-run.py` (Emir'in yedeğinin kopyasıyla, 53 kontrol), `tests/summary-dst.js` (yaz/kış saati), `tests/summary-ui.js`. sw.js 'v14'.
- [x] GÖREV 15: Arayüz v2 (yalnızca görünüm ve etkileşim; veri modeli, iş mantığı, eşitleme ve koçluk kuralları aynen). Geri dönüş noktası: `arayuz-v2-oncesi` etiketi.
  - Tasarım yönü: kahraman büyük rakam (Big Shoulders); her ekranda tek büyük sahne, gerisi sakin yardımcı; limon yeşili yalnızca eylem ve tamamlanma, altın yalnızca rekor; hareket yalnızca kullanıcının eylemine cevap.
  - Bugün: selam + tarih, 7 dilimli haftalık halka; yıldız kart "Bugünün antrenmanı" (çalışan kaslar küçük vücut haritasında, hareket sayısı ve süre, "Antrenmana başla" / "Devam et"). Dinlenme günü: son 48 saatte çalışan (toparlanan) kaslar ve hafif öneri. Altında "Bu hafta" özet kartı (Geçmiş'teki haftalık özete açılır) ve su şişesi.
  - Antrenman: üstte tek odak paneli (Hareket x/y ince çubuk, büyük hareket adı, "Geçen", büyük rakamlı kilo/tekrar ve −/+, büyük "Seti tamamla"). Panel gerçek set satırına yazar ve onun ✓'ine basar (doğrulama, otomatik doldurma, dinlenme, rekor, alet dolu aynen); tüm hareketler altta liste. GÖREV 3'teki "açılışta sıradaki sete kaydır" artık panele kaydırır. Dinlenme halkası biraz daha büyük.
  - Bitiş: tam ekran özet (süre, hacim, set, önceki seansa fark, kırılan rekorlar, tek cümle koç notu, haftalık noktalar, "Kaydet ve bitir"; seans "Antrenmanı bitir" ile kaydedilir, bu düğme özeti kapatır). Bitiş anı: limon ışığı + kendini çizen onay işareti (konfeti yok). Rekor: set satırında ve odak panelinde kısa altın parıltı (madalya açılır penceresi yok). Hareketi azaltta animasyon yok.
  - Test: `tests/focus.js` (açık, koyu ve hareketi azalt). sw.js 'v15'.
- [x] GÖREV 15b: Bugün ekranı cilası (iPhone ekran görüntülerine göre). Yalnızca Bugün ekranı; veri modeli aynen.
  1. Haftalık halka ile "Bu hafta" kartı aynı kaynaktan (`weekSummary(...).sessions`): halkanın ortası, dolu dilimler ve kart aynı sayıyı verir. Sebep: halkanın ortası yalnızca bitirilmiş seansları (`weekDoneN`) sayıyordu, dilimler ve kart en az bir seti işaretlenmiş seansı; yarım seansta "0/5" ile "1/5" çıkıyordu. (Biten hafta/başka ekranlardaki `weekDoneN` kullanımı ve seri hesabı değişmedi.)
  2. Su kartı kompakt: küçük şişe simgesi (seviyeyi doldurarak gösterir), "0,0 / 3,0 L", ince çubuk; −, "+250 ml" (çerçeveli, dolu değil), küçük ikincil "+500 ml" ve "+1 L"; hedefte "Hedef tamam". Ekranda tek dolu ana düğme "Antrenmana başla". Su verisi ve `data-act="water"` mantığı aynı; büyük şişe yalnızca Takviye sekmesinde.
  3. Şişenin içindeki dikey gri çubuk cam parlaması (süs) çizimiydi; Bugün'deki kompakt kartta şişe çizimi küçük simgeyle değiştiği için kalktı.
  4. "Bugün hazır" başlığı "Bugünün hedefi".
  5. Selam saate göre: 05–12 Günaydın, 12–18 İyi günler, 18–22 İyi akşamlar, 22–05 İyi geceler.
  - Test: `tests/today-polish.js`. sw.js 'v15b'.
- [x] GÖREV 16: Hareket ve anlar (yalnızca görünüm ve etkileşim; veri modeli, iş mantığı, eşitleme ve koçluk kuralları aynen). Geri dönüş noktası: `animasyon-oncesi` etiketi. Bugün cilası (halka = kart, kompakt su kartı, "Bugünün hedefi", saate göre selam) GÖREV 15b'de yapıldı.
  - Hareket dili: hareket bir sonucu anlatır (ilerleme akar, tamamlanma limon yeşiliyle dolar, rekorda altın süzülür, su yükselir); anlatacak sonucu olmayan kıpırdamaz (tek istisna Bugün kartında çalışacak kasların yavaş nefesi). Süreler 180 / 320 / 600 ms, hiçbiri bekletmez; girişler ease-out, yay yalnızca dokunuşa cevapta. Yalnızca transform ve opacity (CSS + Web Animations API). Hareketi azaltta hepsi kapalı, rakamlar hemen son değerde.
  - Sistem: açılışta Bugün parça parça belirir, halka dolar ve sayı yukarı sayar; kilo/tekrar ve su rakamları yuvarlanarak değişir; ana düğmeler basınca içe çöker, bırakınca yaylanır; sekme geçişi kısa kayma + solma (12a hayaletlenme koruması aynen, test geçiyor).
  - Anlar: set ✓ satırda ve odak panelinde limon parlaması, ilerleme çubukları akar (width yerine scaleX); hareket bitince numara rozeti onay işaretiyle yaylanır, panel sıradakine kayarak geçer; dinlenme halkası son 3 sn nabız atar, bitince ekran kenarında kısa limon ışık; rekor: altın ışık satırdan süzülür, "Rekor" etiketi ve rakamlar yaylanarak oturur; bitiş: süre/hacim/set sırayla sayar, rekorlar tek tek gelir, onay işareti kendini çizer, haftalık nokta dolar; su: simgedeki su yükselip oturur, hedefte küçük an; haftalık özet açılınca kas çubukları sırayla dolar.
  - Ses: set ✓'de çok kısa, sessiz moda saygılı "tık" (ambient ses oturumu); Vücut > Ses'ten kapatılabilir (cihaz ayarı `antrenman-defteri-ui-v1`, kullanıcı verisi değil). Bip mantığı aynen.
  - Düzeltme: hareketi azalt kuralı `::before`/`::after` sözde öğelerini kapsamıyordu (bitişteki nokta dolumu oynuyordu); artık kapsıyor.
  - Test: `tests/motion.js` (açık, koyu ve hareketi azalt; her animasyon 150–600 ms, hareketi azaltta çalışan animasyon yok). Kare dizileri: Masaüstü `antrenman-ekran-goruntuleri/gorev16/kareler`. sw.js 'v16'.
- [x] GÖREV 17: Hareket çizimleri. Geri dönüş noktası: `hareket-gorsel-oncesi` etiketi. Veri modeli, koçluk kuralları ve eşitleme aynen; yeni kütüphane yok, internetten bir şey indirilmedi.
  - Tek parametrik SVG figür: baş, gövde, kollar, bacaklar eklem açılarıyla; diz ve dirsek gerektiğinde iki eklemli ters kinematikle (ayak yerde, el tutamakta kalır). Çoğu hareket yandan; yana açılan hareketler (lateral raise, pec deck, kablo rear delt) önden. Alet basit şekiller (sehpa, koltuk, halter/dambıl, kablo ve makara, makine kolu, ray, bar).
  - Veri: GUIDE girişine opsiyonel `fig` alanı ({ v görünüm, eq alet, m kaslar, p: [başlangıç pozu, bitiş pozu] }); `fig` yoksa rehber eskisi gibi yalnızca metin.
  - Çalışan kas vücut haritasıyla aynı renkte (`--done`); figür renkleri `--fig` / `--fig-far` token'ları (iki temada ≥ 3:1).
  - Animasyon: iki poz arası 1,6 sn döngü, SVG `<animate>` ile (24 ara kare, uzuv boyları sabit). Hareketi azalt açıkken yalnızca iki sabit poz yan yana ("Başlangıç", "Bitiş").
  - Yer: rehber paneli ("?" ve İlerleme'deki "Nasıl yapılır") ve antrenmandaki "Form, alternatif ve notum" bölümü. Çerçeve çizime göre daralır; 400 px'te her çizim en az 96 px yüksek.
  - 45 rehberin 41'inde çizim var. Çizimi olmayanlar (iki boyutta okunur çizilemedi, metin kalır): Dumbbell Overhead Triceps Extension, Tek Kol Kablo Overhead Extension (kol başın arkasında kalıyor), Dumbbell Rear Delt Raise (öne eğilme önden okunmuyor), Dumbbell Fly (yatarak yana açılma yandan da ayak ucundan da okunmuyor).
  - Test: `tests/figures.js` (her figür: sayılar geçerli, çerçeve içinde, uzuv boyu döngüde sabit, zemin altına inmez, kas vurgusu var, 96 px; panel açık/koyu/hareketi azalt). Kontrol görüntüleri: Masaüstü `antrenman-ekran-goruntuleri/gorev17`. sw.js 'v17a' (1. commit), 'v17'.
- [x] GÖREV 18: Kilitten dönünce dinlenme çarkı ve ekran açık kalsın. Geri dönüş noktası: `kilit-sayac-oncesi` etiketi. Veri modeli ve koçluk kuralları aynen; yeni veri alanı yok.
  - Sebep: çark CSS `transition` ile (süre = kalan süre, `linear`) sürülüyordu, yazı ise her 250 ms `Date.now()`'dan hesaplanıyordu; iki ayrı saat. Telefon kilitlenince tarayıcı geçişi durduruyor, açınca geçiş kaldığı yerden devam ediyor (çarkta çeyrek), yazı ise gerçek saate atlıyor ("2 sn").
  - Çözüm: dinlenme mutlak zamanla (`restEnd`, `restTotal`, durum `off | run | end`); çark doluluğu ve yazı tek fonksiyonda (`restRender`) aynı `Date.now()`'dan, her karede (rAF) ve her 250 ms tikte hesaplanır; CSS geçişi yok. Hareketi azaltta kare döngüsü yok, tik yeter.
  - `visibilitychange` ve `pageshow`'da hemen yeniden hesap. Bittiyse "Sıradaki set" bip çalmadan gösterilir (1,5 sn'den geç kalındıysa sessiz); bitişten 6 sn'den fazla geçtiyse sessizce kapanır. Normal bitişte tek bip.
  - Ekran açık kalsın (Screen Wake Lock): antrenman ekranı açıkken veya dinlenme sürerken istenir; Bugün/bitiş ekranına geçince, antrenman bitince veya ayar kapanınca bırakılır; sayfa gizlenince tarayıcı bıraktığı için görünür olunca yeniden istenir. Desteklenmiyorsa sessizce geçilir. Vücut > Ekran: "Antrenmanda ekran açık kalsın" (cihaz ayarı `antrenman-defteri-ui-v1`.`awake`, varsayılan açık, kullanıcı verisi/yedek değil).
  - Test: `tests/rest-lock.js` (sahte saat + sahte görünürlük: yarıda, 2 sn kala, bitmiş, çok geç dönüş, normal bitiş, +15 sn; Wake Lock mock: başlangıç, gizle/göster, ayar, bitiş, desteklenmeyen). sw.js 'v18'.
- [x] GÖREV 19: Hareketi kalıcı değiştir. Geri dönüş noktası: `hareket-degistir-oncesi` etiketi. Tasarım: `docs/superpowers/specs/2026-12-20-hareket-degistir-design.md`. Koç kuralları ve program sabitleri aynen; kayıtlar silinmez, taşınmaz.
  - Antrenmanda her tek harekette "Form, alternatif ve notum" içinde "Bu hareketi değiştir": aynı ana kastan (MUS ilk kas) en çok 6 öneri; ekipman otomatik ev planında yalnızca dambıl ve vücut ağırlığı, salon ve Benim programım: hepsi. Sıra: aynı hareket ailesi (ALT_GROUPS), aynı ekipman. Her öneride kısa not (ekipman, vücut ağırlığı, tek taraf), aileden değilse "Benzer hareket değil" uyarısı. Seçince "Sadece bugün" (12d mantığı; hareketin seti işaretliyse kapalı) / "Hep böyle yap". Süpersette yok.
  - Veri: `profile.swaps = { programdakiId: yeniId }` (normProfile doğrular, eski profiller `{}`; `touchProfile` ile u güncellenir, eşitlenir, yedeğe yazılır). Değişim program kurulurken günlere uygulanır (`permOf`), Bugün/haftalık kas hedefi/özet/süre gerçekte planlanan hareketi görür. Seansın ilk seti işaretlenince etkin değişimler `doc.sw`'ye damgalanır; geri alınca o seans yine yapılan hareketi gösterir. Değişimden önce başlamış/eski seanslar asıl hareketi gösterir.
  - Eski kayıt ve rekorlar asıl hareketin altında kalır (İlerleme'de iki satır); çift ilerleme ve takılma yeni hareketin kendi geçmişinden. Yeni harekette ilk seansta "Başlangıç kilosu" satırı kiloyu sorar (sayı önerilmez). Kalıcı hareket üstünde "Alet dolu" çalışır; "Geri al" kalıcı harekete döner.
  - Vücut > Program: "Değiştirilen hareketler" listesi ve "Eski haline getir".
  - Kitaplığa rehberli 11 hareket eklendi (Şınav, Dar Şınav, Dumbbell Skull Crusher, Dumbbell Pullover, Sliding Leg Curl, Single-Leg Calf Raise, Seated Dumbbell Calf Raise, Reverse Crunch, Dead Bug, Glute Bridge, Dumbbell Step-up); her hareketin her bağlamda en az 2 alternatifi var. Yeni hareketlerin çizimi yok (rehber metni var).
  - Test: `tests/perm-swap.js` (kapsam, değiştir, geri al, geçmiş, haftalık hedef ve özet, Sadece bugün, yedek), `tests/perm-sync.py` (iki cihaz, sahte sunucu). sw.js 'v19'.
- [x] GÖREV 20: Hızlı kayıt (su, takviye, protein tek dokunuş). Geri dönüş noktası: `hizli-kayit-oncesi` etiketi. Tasarım: `docs/superpowers/specs/2026-12-22-hizli-kayit-design.md`. Bildirim yok; Beslenme ve Takviye sekmeleri ve eski kayıtlar aynen.
  - Bitiş ekranı: "Kaydet ve bitir"in üstünde "Bugün için": Su +500 ml, Su +1 L, Kreatin, Whey (yalnızca profildeki takviyeler). Takviye çipi bugünkü durumla dolu gelir, ikinci dokunuş geri alır; su çipi ikinci dokunuşta aynı miktarı geri alır (sayfa oturumu içinde). Çipler yerinde güncellenir, bitiş ekranı yeniden çizilmez. Yalnızca bugünün seansında.
  - Gün sonu kartı: Bugün ekranında yerel saat 20:00'den itibaren (antrenman olmayan günlerde de), "Gün sonu: bugünü kapat": aynı çipler, isteğe bağlı kilo, "Protein hedefine ulaştın mı?" Evet / Kısmen / Hayır (yeniden dokununca boşalır). Gün tam kaydedilince (su hedefi, profildeki kreatin/whey, protein cevabı) kendiliğinden kapanır; "Bugün gösterme" o gün için kapatır.
  - Veri: bugünün günlük kaydı (`water`, `s`, `bw`) + isteğe bağlı `pq` ('evet'|'kismen'|'hayir') ve `eod` (true). `normDaily` yalnızca geçerliyse yazar; eski kayıtlar aynen okunur. `touchDaily` ile u güncellenir, eşitlenir.
  - Haftalık özet: cevap varsa "Protein hedefine X/Y gün ulaştın" (kısmen parantezde); koç notu: en az 3 cevaplı günün yarısından azında tutturulduysa protein önerisi (eksik kas önerilerinden sonra).
  - Test: `tests/quick-log.js` (çipler, 20:00 sınırı sahte saatle, gün sonu kartı, eski günlük kayıtlar, haftalık özet), `tests/quick-dst.js` (Istanbul/Berlin/New York, saat değişim günleri), `tests/quick-sync.py` (iki cihaz, sahte sunucu). sw.js 'v20'.
- [x] GÖREV 21: "Yapı" arayüzü. Geri dönüş noktası: `yapi-oncesi` etiketi. Referans: `prototip-yapi.html`, plan: `docs/superpowers/plans/2026-12-23-yapi-arayuzu.md`. Veri modeli, eşitleme, koçluk kuralları ve program aynen; yeni veri alanı yok. Önceki görevlerin görünüm kararlarının (limon yeşili vurgu, haftalık halka, madalya, 5 sekme) yerine geçer.
  - Konsept: her antrenman bir kat, pencere = işaretli set, genişlik = hacim, renk = tür (`--b-push`, `--b-pull`, `--b-leg`). 1 kat = 3 m; hedefler Galata Kulesi 21, Kültür ve Bilim Sarayı 79, Eyfel 110 kat. Gökyüzü yerel saate göre: 21–06 gece, 06–11 sabah, 11–17 gün, 17–21 akşam.
  - Bina `AD.building()` ile her seferinde kayıtlardan hesaplanır (salt okunur). Kat = en az 1 işaretli seti olan antrenman (kardiyo hariç), ham `doc.sets` sayılır; program değişse de kat eksilmez. Yalnızca rekor pencereleri yanıktır (o güne kadarki en iyi tahmini 1RM'i geçen set; sonradan geçilse de sönmez, ilk seans ve vücut ağırlığı hareketleri rekor sayılmaz). Bahçe katı: haftanın kat sayısı, katın kendi programındaki gün sayısına ulaşınca (5; otomatik programda 3/4/5).
  - Ana ekran: bina (yalnızca görünen katlar DOM'da, 200 katta en çok ~24), kat ve metre, hedefe kalan, "Bugünün planı" (uyarılar, hedefler, kas haritası, antrenman seçici), büyük "Başla". Kata dokununca antrenman özeti.
  - Gezinme: Başla / Günlük (Beslenme + Takviye, gün sonu kartı) / Denge (İlerleme + Seanslar, haftalık özet, "Binan …" tür dağılımı); sağ üstte Profil (Vücut, Program, Terimler, Hesap, Ses, Ekran, Titreşim, Yedek). Eski adresler (`#gecmis`, `#vucut`, `#beslenme`, `#takviye`) yeni yerlerine gider.
  - Antrenman: ekranda tek set (`#focus`), gerçek set satırına yazar ve onun ✓'ine basar (`toggleSet` tek yol). Liste "Hareketler" çekmecesinde (`#drawer`, kapalıyken `inert`); "Bu hareketi değiştir", "Alet dolu", notlar orada. Büyük rakama dokununca elle yazılır. Dinlenme günü, bitmiş seans ve eski kayıt düzenleme düz sayfada.
  - Dinlenme: tüm ekran dolar (iki katman, `clip-path`), tek kaynak `restRender`; "Küçült" ile ince çubuk, antrenman ekranı dışında ve çekmece açıkken hep ince çubuk. Son setten sonra dinlenme başlamaz.
  - Bitiş: vinç katı indirir (1,5 sn), pencereler tek tek belirir, hafif sarsıntı; hareketi azaltta hepsi kapalı. Altta set/kg/dakika, rekorlar, hızlı kayıt (gerçek günlük kayıt), koç notu, "Tamam".
  - Yazı tipi Familjen Grotesk (`fonts/`, SIL OFL), Google Fonts kalktı; dışarıya hiçbir istek yok (Supabase hariç).
  - Test: `tests/building.js`, `tests/offline.py` (sunucu kapalıyken açılış), eski testler yeni arayüze uyarlandı. sw.js 'v21a' (1. commit), 'v21'.
