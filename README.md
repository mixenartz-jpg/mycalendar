# Kero Takvim

Saatsiz görevleri, saatli görevleri, rutinleri ve hedefleri tek ekranda toplayan kişisel takvim.

## Kurulum

1. `npm install`
2. `.env.example` dosyasını `.env.local` adıyla kopyala, Supabase adresini ve herkese açık anahtarı yaz.
3. Yeni bir veritabanında `supabase/migrations` içindeki SQL dosyalarını sırayla çalıştır.
4. `npm run dev`

Kayıt sayfası yoktur. Kullanıcı Supabase panelinden eklenir, yeni kayıtlar kapalı tutulur.

## Komutlar

- `npm run check`: tür kontrolü, lint, test ve derleme
- `tests/rls.sql`: veritabanı erişim kurallarının testi. Sonunda geri alınır, veri bırakmaz.

## Yayın

Vercel'de `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_ANON_KEY` tanımlanmalıdır.
