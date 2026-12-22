# Kalıcı hareket değişimi (GÖREV 19) — veri tasarımı

## Amaç
Kullanıcı yapamadığı/istemediği bir hareketi bir alternatifle kalıcı değiştirir. Geçmiş, rekor ve koç kuralları bozulmaz.

## Yaklaşımlar
1. **Program kurulurken uygula + seans damgası (seçilen).** `profile.swaps` program günlerine kurulumda uygulanır (`day.ex` içindeki hareket yerine `permOf` işaretli yeni hareket). Böylece Bugün ekranı, haftalık kas hedefleri, haftalık özet ve süre hesabı ek kod olmadan değişimi görür. Seans belgesi ilk seti işaretlendiğinde etkin kalıcı değişimleri `doc.sw` içine damgalar; geri alındıktan sonra da o seans doğru hareketi gösterir.
2. Yalnızca okumada uygula (`exList` içinde profil eşlemesi). Program düzeyindeki tüm görünümlerin (`day.ex` doğrudan kullanan 5+ yer) tek tek değişmesi gerekir; unutulan bir yer sessiz tutarsızlık üretir.
3. Programı kopyalayıp düzenlenmiş program olarak saklamak. Otomatik programın yeniden kurulmasında ve "Benim programım" sabitinde değişimler kaybolur; veri modeline büyük ekleme.

## Veri
- `profile.swaps = { orijinalId: yeniId }`. `normProfile`: yalnızca dize→dize, ≤40 karakter, anahtar ≠ değer, en çok 60 giriş; yoksa `{}`. Değişimde `touchProfile()` (u güncellenir, eşitlenir). Yedekte profil ile birlikte yazılır, eski yedekler `{}` ile okunur.
- Anahtar her zaman programdaki asıl hareketin kimliği (zincir yok). Aynı hareket yeniden değiştirilirse değer güncellenir; asıl hareket seçilirse giriş silinir.
- `doc.sw` (GÖREV 12d) aynen; ek anlam: değer kalıcı hareketin kimliği olabilir (damga).

## Okuma kuralı (`exList(day, doc)`)
Her program hareketi için `yuva = e.permOf || e`:
1. `doc.sw[yuva.id]` varsa: kalıcı hareketse o; değilse bugünlük alternatif (`altEx`).
2. Yoksa, hareket kalıcı değişmişse ve seansta işaretli set varsa (değişimden önce başlamış/eski seans) → asıl hareket.
3. Yoksa programdaki hareket.

Setler gerçekte yapılan hareketin kimliği altında: eski kayıtlar ve rekorlar asıl hareketin altında kalır, hiçbir şey silinmez veya taşınmaz. Çift ilerleme ve takılma yeni hareketin kendi geçmişinden yürür; ilk seansta "Başlangıç kilosu" satırı kilo seçmeyi sorar.

## Alternatifler
Aynı ana kas (MUS ilk kas), süpersetler hariç, o gün zaten yapılan hareket yok. Ekipman: otomatik ev planında yalnızca dambıl ve vücut ağırlığı; salon ve Benim programım: hepsi. Sıra: aynı hareket ailesi (ALT_GROUPS), aynı ekipman, diğerleri; en çok 6. Her birinde kısa not; aynı aileden değilse uyarı.
Her bağlamda 2'den az alternatifi kalan kas grupları için kitaplığa rehberli 11 hareket eklendi.

## Arayüz
- "Form, alternatif ve notum" içinde "Bu hareketi değiştir" → liste → seçim: "Sadece bugün" (12d mantığı; set işaretlendiyse kapalı) / "Hep böyle yap".
- Vücut > Program: "Değiştirilen hareketler" listesi, her satırda "Eski haline getir".
