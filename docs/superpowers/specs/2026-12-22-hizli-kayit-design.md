# Hızlı kayıt (GÖREV 20) — akış tasarımı

## Amaç
Su, takviye ve beslenme kaydı ayrı sekmeye gitmeden, zaten yapılan akışın içinde tek dokunuşla yapılsın.

## Yaklaşımlar
1. **Mevcut iki ana yerleştirmek (seçilen):** seans bitiş ekranı ("Kaydet ve bitir"in üstü) ve akşam Bugün ekranında tek kart. Yeni sekme ya da ekran yok; kullanıcı zaten oradan geçiyor.
2. Bugün ekranında her zaman duran bir "günlük kayıt" kartı: gün boyu yer kaplar, akşam hatırlatma etkisi kaybolur.
3. Açılışta tam ekran "dünü kapat" sorusu: akışı keser, üşengeç kullanıcıyı uygulamadan kaçırır.

## Akış
- **Bitiş ekranı:** "Bugün için" satırı: Su +500 ml, Su +1 L, Kreatin, Whey (yalnızca profilde olan takviyeler). Takviye çipi bugünün durumunu gösterir, ikinci dokunuş geri alır. Su çipi eklediğini gösterir, ikinci dokunuş aynı miktarı geri alır (bu oturum içinde). Ekran yeniden çizilmez (bitiş anı tekrar oynamaz). Zorunlu değil.
- **Gün sonu kartı:** yerel saat 20:00'den itibaren Bugün ekranında, antrenman olsun olmasın. Aynı çipler, isteğe bağlı kilo alanı, "Protein hedefine ulaştın mı?" Evet / Kısmen / Hayır. Gün tam kaydedilince (su hedefi, profildeki kreatin/whey, protein cevabı) kendiliğinden kapanır; "Bugün gösterme" o gün için kapatır (cihazlar arası, kayıtta). Bildirim yok.
- **Bugün su kartı:** aynı kompakt kart; düğmeleri zaten tek dokunuş.

## Veri
- Bugünün günlük kaydı; mevcut alanlar (`water`, `s`, `bw`).
- Yeni isteğe bağlı alanlar: `pq` ('evet' | 'kismen' | 'hayir') ve `eod` (true). `normDaily` yalnızca geçerliyse ve varsa yazar; eski kayıtlar bayt bayt aynı okunur. Her dokunuş `touchDaily` ile `u`'yu günceller ve eşitlenir.

## Haftalık özet
Haftada en az bir cevap varsa "Protein hedefine X/Y gün ulaştın" (kısmen günleri parantezde). Koç notu: en az 3 cevaplı gün ve hedefin yarısından azında tutturulduysa protein önerisi (eksik kas önerilerinden sonra, kilo artır önerilerinden önce).
