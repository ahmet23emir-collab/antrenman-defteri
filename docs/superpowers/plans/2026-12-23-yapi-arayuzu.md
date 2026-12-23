# "Yapı" arayüzü (GÖREV 21) uygulama planı

**Amaç:** Uygulamanın yeni yüzü: her antrenman bir kat, bina mevcut kayıtlardan hesaplanır.
**Mimari:** `index.html` içinde tek dosya. `buildingData()` kayıtları okuyup katları üretir (hiç yazmaz); sahne SVG ile çizilir, yalnızca görünen katlar DOM'da durur. Antrenman ekranı mevcut set satırlarına yazmaya devam eder (tek yol: `toggleSet`), liste çekmecede durur.
**Referans:** `prototip-yapi.html` ve GÖREV 21 metni. Geri dönüş: `yapi-oncesi`.

## Sabitler
- Kat = en az 1 işaretli seti olan antrenman (kardiyo hariç). Pencere = set. 1 kat = 3 m. Hedefler 21 / 79 / 110 kat.
- Rekor penceresi: o güne kadarki en iyi tahmini 1RM'i geçen set (sonradan geçilse de sönmez). Yalnızca rekor pencereleri yanık.
- Bahçe: haftanın kat sayısı, o katın programındaki gün sayısına ulaşınca (kendi programı 5; otomatik program gün kimliğinden 3/4/5). Program sonradan değişse de bahçe kaybolmaz.
- Veri modeli, eşitleme, koçluk kuralları ve program değişmez. 44 px, 12 px, 4,5:1.

## Commit 1: bina + ana ekran (v21a)
1. Yerel yazı tipi, `sw.js` CORE, Google Fonts kalkar. Test: `tests/offline.py`.
2. `AD.building()`; test: `tests/building.js` (kat, sıra, rekor, bahçe, hedef, 200 katta DOM sayısı).
3. Ana ekran, Günlük / Denge / Profil, eski adreslerin (#gecmis, #vucut, #beslenme, #takviye) yönlenmesi.
4. Palet; ışık, parlama ve geçiş renkleri temizliği.

## Commit 2: antrenman, dinlenme, bitiş (v21)
1. Tek set ekranı, plan çizimi, "Hareketler" çekmecesi.
2. Tam ekran dolan dinlenme (`restRender` tek kaynak; küçültülebilir).
3. Vinçli bitiş ve hızlı kayıt.
4. Tüm testler, denetim, ekran görüntüleri, CLAUDE.md.

## Özellikle bakılacaklar
- Hiç kayıt yok; hedef tam tutuldu (21. kat); 110 katı geçti; aynı gün iki antrenman; eski programın gizli günleri.
- Yarım seans: Kapat → ana ekran → Devam et. Dinlenirken uygulamadan çıkıp dönme.
- Küçük telefon (375×667), uzun hareket adı, süperset.
