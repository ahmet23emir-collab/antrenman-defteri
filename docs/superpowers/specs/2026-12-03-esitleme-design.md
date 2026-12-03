# GÖREV 13 — Hesap ve cihazlar arası eşitleme (tasarım)

Onay: Emir, 2026-12-03 (A yaklaşımı, u=1 önerisi, ilk eşitleme öncesi zorunlu kopya).

## Amaç ve neden
Aynı hesapla giriş yapan cihazlar (telefon, bilgisayar) aynı antrenman, günlük ve profil verisini görsün.
Uygulama her zaman önce yerelde çalışır; bulut arka planda eşitlenir. İnternet yokken hiçbir şey değişmez.

## Hedefler
- E-posta + şifre ile giriş (kayıt yok), oturumun sessizce yenilenmesi.
- Belge belge "son yazan kazanır" (`u`), iki tarafın birleşimi; hiçbir kayıt silinmez.
- Çevrimdışı değişiklikler kalıcı bir kuyrukta bekler, internet gelince gider.
- Güvenlik ağı: eşitleme öncesi yerel kopya, geri yükleme, yedek dosyası.

## Hedef olmayanlar
Kayıt ekranı, e-posta kodu, sosyal giriş, anlık yayın (realtime), program kuralları, yapay zeka.

## Kesin "olmaz"lar (başarısızlık sayılır)
- Bir cihazdaki kaydın eşitleme yüzünden kaybolması veya eski hâline dönmesi (daha yeni `u` varken).
- Yayımlanabilir anahtarın (`sb_publishable_…`) `Authorization` başlığına konması; service_role/secret anahtar kullanımı.
- Token'ın ekrana, konsola veya yedek dosyasına yazılması.
- İnternet yokken ya da sunucu hata verirken uygulamanın bozulması.

## Kısıtlar
- Tek sayfa, düz `fetch`; npm/build/bağımlılık yok.
- Veri modeli geriye uyumlu: `normalize`, `normDaily`, `normProfile` aynen okunur; üç türde de `u` (ms) zaten var.
- Sunucu: `public.user_docs(user_id, kind 'workouts'|'daily'|'profile', doc_key, doc jsonb, u bigint, deleted, server_ts)`, RLS sahibine kilitli, silme politikası yok, RPC `delete_my_account()`.

## Yaklaşımlar
- **A (seçildi): belge belge LWW.** Her antrenman (`YYYY-MM-DD_sid`), gün (tarih) ve profil (`main`) ayrı satır. Yerelde değişen belge kalıcı kuyruğa girer, ~3 sn sonra gönderilir; buluttan yalnızca son çekmeden beri değişenler alınır; çakışmada `u` büyük olan kazanır.
- B: her türü tek parça göndermek — iki cihaz aynı gün farklı kayıt yazarsa biri kaybolur; "hiçbir şey silinmez" kuralına aykırı.
- C: realtime — kapsam dışı.

## Kararlar (Emir)
- A yaklaşımı.
- `u` alanı olmayan eski yedek kayıtlarına içe aktarmada `u = 1` verilir: kaydedilir, eşitlenir; bulutta daha yeni varsa o kazanır.
- Her hesapta **ilk** eşitlemeden önce yerel verinin tam kopyası mutlaka alınır (günde bir kuralından bağımsız); kopya kaydedilemezse eşitleme başlamaz.

## Nasıl (uygulayıcının çağrıları dahil)
**Yapılandırma.** `SB_URL = https://pmqhkiwdtqhgmrnmazpp.supabase.co`, `SB_KEY = sb_publishable_…` (herkese açık).
Testte yalnızca `127.0.0.1`/`localhost` üzerinde, `antrenman-defteri-sbtest` anahtarı varsa sahte sunucu adresi kullanılır (testler gerçek Supabase'e hiç gitmez).

**Başlıklar.** Her istekte `apikey: SB_KEY`. `Authorization: Bearer <kullanıcının access token'ı>` yalnızca girişten sonra; anahtar asla `Authorization`'a konmaz.

**Kimlik.**
- Giriş: `POST /auth/v1/token?grant_type=password {email,password}`.
- Yenileme: `grant_type=refresh_token`, süresi bitmeden 60 sn önce. Yenileme reddedilirse oturum kapanır, yerel veri kalır, "Oturum süresi doldu" yazar.
- Şifre: `PUT /auth/v1/user {password}`.
- Çıkış: `POST /auth/v1/logout` (başarısız olsa da yerel oturum silinir).
- Hesap silme: `POST /rest/v1/rpc/delete_my_account`, iki aşamalı onay, sonra çıkış; yerel veri kalır.
- Oturum `antrenman-defteri-auth-v1` anahtarında.

**Eşitleme durumu** (`antrenman-defteri-sync-v1`): `uid`, `first` (bu hesapta ilk eşitleme tamam mı), `cursor` (son çekilen `server_ts`), `dirty` ({ "w:key" | "d:key" | "p:main" : işaretlendiği andaki u }), `lastOk`, `err`. Başka hesapla girilirse `first`/`cursor` sıfırlanır.

**Bir eşitleme turu** (aynı anda tek tur; tur sürerken gelen tetik bir tur daha ister):
1. Oturum yoksa çık. Token tazele.
2. Kopya: bu hesap için "ilk" kopya yoksa al; alınamazsa dur (hata). Yoksa bugün kopya yoksa günlük kopya al (yer yoksa en eski günlük kopyalar silinir; ilk kopyalar silinmez).
3. Çek: `GET /rest/v1/user_docs?select=kind,doc_key,doc,u,server_ts&order=server_ts.asc&limit=500&offset=n`, ilk turda filtresiz, sonra `server_ts=gt.(cursor − 10 sn)`. Her satır: bulut `u` > yerel `u` → yereli bulutla değiştir; yerel `u` > bulut `u` → kuyruğa ekle; `deleted` satırlar yok sayılır. İlk turda bulutta olmayan her yerel belge de kuyruğa girer.
4. Gönder: kuyruktakiler 200'lük gruplarla `POST /rest/v1/user_docs?on_conflict=user_id,kind,doc_key` (`Prefer: resolution=merge-duplicates,return=minimal`), satır `{user_id, kind, doc_key, doc, u, deleted:false}`. Başarılı olan belge, `u`'su o arada değişmediyse kuyruktan çıkar.
5. `cursor`, `first = true`, `lastOk` yazılır. Değişen veri varsa ekran yenilenir (yazı girilirken ertelenir); profil değiştiyse program yeniden kurulur.

**Tetikler.** Girişten sonra, açılışta, sayfa görünür olunca, `online` olayında, her kayıttan ~3 sn sonra (debounce), "Şimdi eşitle". Hata olursa artan aralıkla (30 sn → 5 dk) sessiz yeniden deneme.

**Durum yazısı.** "Eşitlendi · N dk önce", "Eşitleniyor", "Çevrimdışı, sonra eşitlenecek", "Eşitlenemedi, tekrar denenecek", "Oturum süresi doldu, tekrar giriş yap".

**Güvenlik ağı.** Kopyalar `antrenman-defteri-snap-v1` anahtarında, 30 gün. "Eşitleme öncesi kopyayı geri yükle": seçilen kopyadaki belgeler şimdiki zamanla (`u = now`) yazılır, böylece bir sonraki eşitlemede bulutu da geri alır; kopyadan sonra eklenen kayıtlar silinmez. "Önce yedek dosyası indir" mevcut yedek indirmesini çağırır.

**İçe aktarma.** Format aynen kalır; `u`'suz belgelere `u = 1`; yüklenenler kuyruğa girer ve sonraki eşitlemede buluta yazılır.

**sw.js.** Supabase adresine giden her istek service worker tarafından hiç işlenmez (önbelleğe alınmaz, ağdan gider).

**Arayüz (Vücut > Hesap).** Girişsiz: e-posta, şifre, "Giriş yap", kopya/yedek düğmeleri. Girişli: e-posta, durum, "Şimdi eşitle", "Şifre değiştir", "Çıkış yap", kopya/yedek düğmeleri, "Hesabımı ve bulut verilerimi sil" (iki aşamalı). Altında 4 satır gizlilik notu. Mevcut görsel dil; 44 px / 12 px.

## Uygulayıcıya bırakılanlar
Metinlerin küçük ayrıntıları, sahte sunucunun iç yapısı, kopya listesinin görünümü.

## Test
Node ile yerel sahte sunucu (auth + PostgREST + RPC taklidi, başlık denetimi). İki cihaz arası eşitleme; aynı belgeyi iki yerde değiştirme (son yazan kazanır); çevrimdışı yazıp çevrimiçi olunca eşitleme; ilk eşitlemede iki tarafta farklı veri (birleşim, kayıp yok); token yenileme; hesap silme; `u`'suz eski belgeler; ilk kopya alınamazsa eşitlemenin başlamaması; Emir'in verisi ve 11a–12d testleri. Gerçek Supabase'e ve gerçek şifreye asla bağlanılmaz.
