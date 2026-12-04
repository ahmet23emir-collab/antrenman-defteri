# GÖREV 14 — Haftalık özet (tasarım)

Onay: Emir, 2026-12-04 (A: ölçü programdaki haftalık set; ek: haftada en çok 1 "Program notu").

## Amaç ve neden
Kullanıcıyı her hafta uygulamaya geri getiren, yapay zekasız, koçluk kurallarıyla çalışan bir hafta özeti.
Tamamen mevcut veriden hesaplanır; programı asla değiştirmez, yalnızca öneri verir.

## Hedefler / hedef olmayanlar
- Hedef: Geçmiş > İlerleme'nin en üstünde kısa "Bu hafta" kartı; basınca tam "Haftalık özet" (Bu hafta (sürüyor) / Geçen hafta).
- Hedef olmayan: bildirim, paylaşma görseli, programı otomatik değiştirme, yapay zeka, yeni veri alanı, bulut değişikliği.
- Olmaz: herhangi bir kullanıcı verisini yazmak/silmek/değiştirmek; programla çelişen kalıcı "eksik" yargısı; suçlayıcı dil.

## Kısıtlar
Salt okuma (dolgu yapan `setsOf` kullanılmaz). Hesap saf fonksiyon: `window.AD.weekSummary(pazartesi)`. Hafta Pazartesi–Pazar, yerel tarih (gün aritmetiği yerel tarihle; yaz/kış saatinde kayma yok). Otomatik ve Benim programım; alet dolu değişimleri (`exList`) gerçekte yapılan hareketle sayılır.

## Kurallar
1. **Seans:** planlanan = etkin programın antrenman günü sayısı; yapılan = haftadaki işaretli setli antrenman belgeleri. Biten hafta: Tam (≥ plan), Boş (0), Eksik. Süren hafta: Tam ya da Sürüyor.
2. **Kas seti:** hedef = programdaki haftalık set (Bu hafta çalışan kaslar ile aynı; kalça sabit hedef). Yüzde = yapılan / hedef. Biten haftada %80 altı "eksik", %120 üstü "fazla"; süren haftada düşük yüzde yargılanmaz ("sürüyor").
3. **İlerleyenler (en çok 3):** haftada tahmini 1RM rekoru kıran (haftadan önceki bütün seanslara göre; vücut ağırlığında en çok tekrar), sonra son seansında bütün setleri üst tekrara ulaşan (çift ilerleme) hareketler.
4. **Takılanlar (en çok 2):** mevcut takılma kuralı (`isStalled`, hafta sonuna göre); deload: o haftaya kadar 7+ hafta aralıksız antrenman ve son 42 günde deload yapılmamış.
5. **Kilo ve takviye:** haftalık ortalama kilo ve önceki haftaya fark (veri yoksa gösterilmez); profilde varsa Kreatin ve Whey için işaretlenen gün sayısı.
6. **Koç notu:** tek cümle (seans durumuna göre) + en çok 3 öneri (öncelik: deload, eksik kas "+N set", kilo artır, takılma, ara). Yeni seviyede en çok 2 öneri ve sade dil.
7. **Az veri (< 2 seans):** yargı yok; kısa sıcak mesaj ve "bu hafta için 1 hedef".
8. **Program notu (Emir'in eki):** büyük kas gruplarından (göğüs, sırt, omuz, ön bacak, arka bacak) programdaki haftalık seti seviye aralığının alt sınırının %80'inin altında olanlar adaydır (seviye yoksa "orta" 10–14). Bunlar "eksik" diye gösterilmez; haftada en çok 1 not, ör. "Ön bacak programında haftada 6 set var; gelişim için 10–14 aralığı önerilir." Tekrar sınırı veri yazmadan, haftanın sırasına göre dönüşümlü: P = max(3, aday sayısı); hafta sırası mod P < aday sayısı ise o sıradaki aday gösterilir. Böylece aynı not en sık 3 haftada bir çıkar.

## Yaklaşımlar
- A (seçildi): ölçü programdaki haftalık set — programa uyumu ölçer, Emir'in bilinçli program tasarımıyla çelişmez.
- B: seviye aralığı ortası — Emir'in programında kalıcı "eksik/fazla" uyarıları üretirdi; bunun yerine Program notu eklendi.

## Uygulayıcıya bırakılanlar
Metinlerin ayrıntısı, kartın görünümü (mevcut görsel dil), özet ekranının açılış biçimi.

## Test
Emir'in yedeğinin kopyası (dosyaya dokunmadan) ile bir ve birkaç haftalık hesap; boş hafta; tek seanslı hafta; hafta sınırı (Pazar 23:59 / Pazartesi) ve yaz/kış saati; kilo/takviye verisi olmayan hafta; Otomatik ve Benim programım; yeni/orta/ileri seviye; özetin hiçbir şey yazmadığı (depo önce/sonra aynı). 400 px açık ve koyu ekran görüntüleri.
