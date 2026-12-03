# AGENTS.md — Bizim Mutfak / Unsere Küche

Bu belge, **Bizim Mutfak (Unsere Küche)** projesinin güncel mimarisini, kullanılan teknolojileri, şimdiye kadar yapılan tüm geliştirmeleri ve ajan çalışma kurallarını tek bir kaynakta toplar.

> **Zorunlu Ajan Kuralı:** Bu projede yapılan her kod, özellik, kamera, UI, veritabanı, asset veya yapılandırma güncellemesinden sonra bu dosya (`AGENTS.md`) — ilgili bölümler ve **Güncelleme Günlüğü** dahil — **mutlaka güncellenmelidir**. (Ayrıca bkz. `.agents/rules/kitchen-game-rules.md`.)

---

## 1. Proje Özeti

- **Tür:** 2 kişilik (aynı zamanda tek kişi de sorunsuz oynanabilen) izometrik 3D Web/PWA mutfak oyunu.
- **Hedef Platform & Cihazlar:** Yalnızca Web/PWA (native derleme yok) — **iPhone 17 Pro (iOS Safari PWA)** ve **Samsung Galaxy S23 (Android Chrome PWA)**, **yalnızca yatay (landscape)** ekran yönü.
- **Yayın (Canlı URL):** https://mistsoull.github.io/59533317-4f03-40e6-986b-50b495b8daf4/
- **Depo:** https://github.com/Mistsoull/59533317-4f03-40e6-986b-50b495b8daf4
- **Kapsam:** Sabit tek kalıcı ev (`home`), sabit 2 profil (`p1`, `p2`) + ortak PIN; yürünebilir **14 adet 3D alan**: **Evimiz (`home`)** (iki kişilik yatak + `Sleep` animasyonu, tişört seçimi için **3D Gardırop (`WardrobeModal`)** ve AVM'den alınan mobilyaları 2D AABB ızgarada yerleştirme), **Mahalle Sokağı (`street`)** (yukarıdan çapraz takip kamerası, canlı saat/atmosfer döngüsü + akşam sokak lambaları, girilebilir 4 bina + kapalı dekoratif yan dükkanlar), **Bizim Dükkan / Restoran (`restaurant`)** (3 bistro masası, kasa bankosu + sabit Kasiyer NPC, yürüyen müşteri NPC'leri, otomatik Garson NPC, CC0 espresso bar & sandalyeler), **Mutfak (`kitchen`)** (5 istasyon: 2 Kesme Tahtası, 2 Ocak, 1 Buzdolabı + Servis Zili; Market doğrudan kapısı kaldırılmıştır), **Mahalle Marketi (`market`)** (3 tezgah — kasa kasa dolu ahşap manav kasaları + süt & kuru gıda dolapları; Sokak giriş/çıkışı) ve **2 Katlı Dev AVM (`mall` 1. Kat + `mall_f2` 2. Kat)** (yürüyen merdivenle 2. kata çıkış, 34 kapalı dekoratif mağaza) + içine yürünebilir **3 mağaza iç mekanı** (**`mall_florist` Çiçekçi**, **`mall_tech` Teknoloji**, **`mall_clothing` Kıyafet** — açık cam vitrinden dışarıdaki AVM koridorunu gören, kasada selamlama bulutlu Kasiyer NPC'li ve yalnızca ilgili mağazanın ürünlerini satan `MallShopModal`) + içine yürünebilir **3 yeme-içme mekanı** (**`mall_cafe` AVM Kafe**, **`mall_kfc` KFC**, **`mall_mcdonalds` McDonald's** — özgün logolu tabelalar, kasa NPC'si, gerçek `Sit` oturma animasyonu ve aynı masada yan yana **Birlikte Yemek / Kahve Randevusu**) + 2. katta içine yürünebilir **🕹️ Oyun & Arcade Salonu (`mall_arcade`)** (Hafıza Eşleştirme & Yıldız Yakala mini-oyunları). **5 oynanabilir karakter** (`bubu`, `dudu`, `cat`, `dog`, `chick` Civciv; `Idle`, `Walk`, `Interact`, `Sleep`, `Sit` klipleri), pürüzsüz **360° 3D Tişörtler** (`white_ugurcan`, `plain_black` + AVM tişörtleri), **Canlı Sohbet** (`ChatModal` + eşzamanlı en fazla 2 alt bildirim), **3 tarif** ve varsayılan olarak otomatik açık gizli Google Maps URL veritabanı kaydı (`profile_locations`).

---

## 2. Kullanılan Teknolojiler ve Paketler

### Çekirdek Uygulama Yığını
| Katman | Teknoloji / Paket | Sürüm | Kullanım Amacı |
| :--- | :--- | :--- | :--- |
| Derleyici / Paketleyici | **Vite** + `@vitejs/plugin-react` | `^6.2.0` / `^4.3.4` | Hızlı geliştirme sunucusu, ES2022 üretim derlemesi, `BASE_URL` ile GitHub Pages uyumlu yollar |
| UI Çerçevesi | **React** / **React DOM** | `^19.0.0` | Bileşen tabanlı HUD, modallar, mini-oyunlar ve giriş ekranı |
| Dil | **TypeScript** (`strict: true`) | `^5.8.2` | Uçtan uca tip güvenliği (`tsc -b --noEmit`) |
| Stil & Tema | **Tailwind CSS** + `@tailwindcss/vite` | `^4.0.14` | `color-scheme`, `light-dark()`, `@custom-variant dark` ile Açık/Gece teması ve safe-area düzeni |
| İkonlar | **Lucide React** | `^0.479.0` | HUD, ayarlar ve modal ikonları |
| 3D Render Motoru | **Three.js**, **@react-three/fiber** v9, **@react-three/drei** v10 + `SafeHtml` | `^0.174.0` / `^9.1.2` / `^10.0.7` | **Yalnızca WebGL 2** (WebGPU kullanılmaz), `dpr={[1, 2]}`, izometrik/perspektif kamera, React 19 güvenli `SafeHtml` etiketleri, `SkeletonUtils.clone`, `CanvasTexture` 3D tişörtler |
| Durum Yönetimi | **Zustand** | `^5.0.3` | React tarafı oturum, ev durumu, tema, dil ve ayar store'ları |
| 60 FPS Transient Store | Saf TS (`playerMotionStore`) | Dahili | Oyuncu koordinat/yönelim/lerp güncellemeleri React render tetiklemeden `useFrame` içinde çalışır |
| Hareket & Çarpışma | Saf TS 2D AABB + 2D Izgara A* | Dahili | Fizik motoru (Rapier/Cannon/WASM) olmadan Tap-to-Move yön bulma ve çarpışma çözümü |
| Ses | **Web Audio API** (`kitchenAudio`) | Dahili | Prosedürel ses efektleri; ilk dokunuşta senkron `resume()` ve iOS `visibilitychange`/`pageshow` kurtarması |
| PWA | **vite-plugin-pwa** (Workbox) | `^0.21.1` | Uygulama kabuğu, ikonlar, `/draco/`, `/textures/*.jpg` ve `.glb` önbellekleme; Supabase uçları kesinlikle `NetworkOnly`; `display: 'fullscreen'` |

### Backend, Ağ ve Kalıcılık
| Katman | Teknoloji | Kullanım Amacı |
| :--- | :--- | :--- |
| Cloud Backend | **Supabase** (`@supabase/supabase-js` `^2.49.1`) | Auth (`p1@home.local`, `p2@home.local`), Postgres + RLS, atomik PL/pgSQL RPC fonksiyonları |
| Gerçek Zamanlı Hareket | **Supabase Realtime Broadcast** | Oyuncu konumu, yönü, odası ve animasyonu (`kitchen:home` kanalı, ~12.5 Hz throttle + 2s idle heartbeat + alıcıda 60fps lerp/slerp + 20s Broadcast-otoriter grace penceresi). **Postgres'e asla yazılmaz.** |
| Çevrimiçi & Lobi Durumu | **Supabase Realtime Presence** | İzole Broadcast+Presence kanalı (`kitchen:home`); giriş ekranında salt-okunur gözlemci istemci |
| Kalıcı Ev Senkronizasyonu | **Supabase Realtime Postgres Changes** | Ayrı `kitchen:db` kanalında `profiles`, `home_state`, `home_inventory`, `kitchen_stations`, `recipe_progress`, `restaurant_orders`, `chat_messages`, `home_owned_items`, `home_placements` canlı senkronizasyonu |
| Yerel Fallback | `localStorage` + `sessionStorage` + `BroadcastChannel` | Supabase yapılandırması yoksa tarayıcı sekmeleri arasında yerel çok oyunculu demo modu |

### 3D Asset Pipeline, Test ve CI/CD
| Katman | Teknoloji | Kullanım Amacı |
| :--- | :--- | :--- |
| 3D Model Üretimi | **@gltf-transform/core, extensions, functions** (`^4.1.0`) + **draco3dgltf** (`^1.5.7`) | Prosedürel Draco sıkıştırmalı `.glb` üretimi (`scripts/generate-models.mjs`) ve yerel Draco çözücü (`public/draco/`) |
| Asset Doğrulama | Node betiği (`scripts/check-assets.mjs`) | Draco sıkıştırması, `y=0` taban pivotu, karakter iskelet/klip (`Idle`, `Walk`, `Interact`) ve `< 15 MB` bütçe kontrolü |
| Birim Testleri | **Vitest** (`^3.0.8`) | Saf TypeScript domain kuralları testleri (`src/test/*.test.ts`) |
| CI/CD & Hosting | **GitHub Actions** + **GitHub Pages** | `.github/workflows/deploy.yml`: `typecheck` -> `vitest` -> `check:assets` -> `vite build` -> Pages dağıtımı |

---

## 3. Zorunlu Mimari Kurallar Özeti

Tam bağlayıcı kurallar `.agents/rules/kitchen-game-rules.md` dosyasındadır:
1. **Sadece Web/PWA & Landscape:** Native wrapper eklenmez; `LandscapeGuard`, `touch-action: none`, `overscroll-behavior: none`, `viewport-fit=cover`, `env(safe-area-inset-*)` zorunludur.
2. **Sadece WebGL 2:** WebGPU (`WebGPURenderer`) ve ağır post-processing (Bloom/SSAO/EffectComposer) kullanılmaz; `<Canvas dpr={[1, 2]}>` korunur.
3. **Fizik Motoru Yasağı:** Rapier, Cannon, Ammo vb. eklenmez; yalnızca 2D AABB + 2D ızgara A* + Tap-to-Move kullanılır.
4. **Ağ Sözleşmesi:** Pozisyon/animasyon yalnızca Realtime Broadcast'ten akar (asla Postgres'e yazılmaz); kalıcı ev mutasyonları atomik Postgres RPC ile yapılır; istemcide `service_role` anahtarı asla yer almaz.
5. **3D Asset Sözleşmesi:** `public/models/*.glb` (1 birim = 1 m, alt merkez pivot `y = 0`, Draco sıkıştırmalı, toplam `< 15 MB`), karakterler `SkeletonUtils.clone` ile klonlanır, tüm yollar `import.meta.env.BASE_URL` ile çözülür.

---

## 4. Klasör ve Modül Yapısı

```text
.agents/rules/kitchen-game-rules.md   # Her zaman aktif zorunlu proje kuralları
.github/workflows/deploy.yml          # CI doğrulama ve GitHub Pages dağıtım hattı
public/
  draco/                              # Yerel barındırılan Draco WASM/JS çözücüleri
  icons/                              # PWA uygulama ikonları (192, 512, maskable, apple-touch)
  models/                             # 155 adet Draco .glb model (toplam 2.068 MB)
  textures/                           # Poly Haven CC0 1K PBR yol, kaldırım, çim, seramik karo, ahşap parke, mermer & terrazzo dokuları (20 .jpg)
scripts/
  fetch-street-assets.mjs             # Quaternius CC0 binalar/şehir kuleleri/ev-mutfak mobilyaları ve Poly Haven 1K PBR doku indirici/yeniden boyayıcı/normalize edici
  fetch-kenney-assets.mjs             # Kenney CC0 Food Kit & Furniture Kit çıkarıcı, compositing (`station_cutting_board`, `crate_*`, `restaurant_*`) & Draco sıkıştırıcı
  fetch-mall-assets.mjs               # Polyfork CC0 AVM/mağaza/mobilya modelleri & Poly Haven 1K PBR mermer/terrazzo doku indirici/Draco sıkıştırıcı
  generate-models.mjs                 # Prosedürel 3D .glb model üretici (karakterler, NPC'ler, gardırop, sokak araçları/bankı, 3 teknoloji + kıyafet askısı, masa)
  generate-icons.mjs                  # PWA PNG ikon üretici
  check-assets.mjs                    # 3D asset sözleşme & boyut bütçesi doğrulayıcı
supabase/
  migrations/001..008_*.sql           # Şema, RLS, atomik RPC'ler, seed, profil/karakter, restoran/garson, v2, 007 (serve_streak + toplu alım) ve 008 (5 mutfak istasyonu + sıkı FOR UPDATE kilitler) migration'ları
  full_setup.sql                      # Tek seferlik kurulum SQL paketi
src/
  config/                             # characters (5 adet), tshirts (5 adet), mallCatalog (14 ürün), diningCatalog (13 yeme-içme ürünü), homeLayout, streetLayout, mallLayout, mallShopLayouts, mallDiningLayouts, ingredients, kitchenLayout, marketLayout, profiles, recipes, restaurantLayout
  domain/                             # Saf TS iş mantığı: audio, chatRules, collision2d, fullscreen, geoLocation, homePlacement, lobbyOccupancy, partnerPresence, pathfinding, restaurantRules, shopRules, stationRules
  i18n/translations.ts                # Türkçe (tr) ve Almanca (de) tam yerelleştirme paketi
  scene/
    assets/                           # assetManifest, ModelSlot (+ fallback placeholders), tshirtTextures (CanvasTexture), streetSignTextures (CanvasTexture tabela, gökyüzü & tek renk bölmeli kaldırım)
    entities/                         # LocalPlayer, RemotePlayer, CashierNpc (konuşma balonu selamlamalı sabit kasa NPC'leri), MallNpcs (AVM 1F/2F ve mağaza içi gezen müşteri NPC'leri), WaiterNpc (2D A* otomatik servis), RestaurantGuests (yürüyen müşteriler), StreetNpcs (sokak yayaları), StreetTraffic (iki yönlü akan trafik)
    stations/                         # StationInteractable, MarketStallInteractable, MallShopInteractable (3 ayrı cam vitrinli butik), MallDiningVenueInteractable (Kafe, KFC, McDonald's vitrinleri), ServicePassInteractable, RestaurantTableInteractable
    IsometricCamera.tsx               # Tam ekran 3 duvarlı iç mekan, Sokak takip ve 2 katlı AVM'de serbest 360° dönebilen X/Z takip kamerası
    SafeHtml.tsx                      # React 19 uyumlu async-unmount 3D HTML etiket sarmalayıcısı
    KitchenCanvas.tsx                 # WebGL 2 Canvas, aydınlık gün ışığı rig'i, 13 alan geçişi (unmount olmadan visible)
    HomeRoom.tsx                      # Çift kişilik yatak (sol/sağ tıklamaya duyarlı Sleep/Wake), 3D Gardırop (WardrobeModal) ve dinamik AVM mobilya yerleşimli Evimiz sahnesi
    StreetRoom.tsx                    # Aydınlık gün ışıklı CC0 Quaternius binaları (1 katlı bistro Bizim Dükkan dahil), çevre şehir blokları/gökdelenleri/parkı, tek renk bölmeli kaldırım, hareketli araçlar & sokak prop'ları
    MallRoom.tsx                      # 36m x 22m Dev AVM 1. kat meydanı ve uzun koridorlar (Poly Haven mermer, CC0 çeşme/palmiyeler/kahve kiosku/lounge, Kuzey'de 3 girilebilir mağaza, Güney'de Kafe/KFC/McDonald's, 4 cephede 14 kilitli dükkan, 2. kata yürüyen merdiven, 10 gezen NPC)
    MallFloor2Room.tsx                # 36m x 22m 360° yürünebilir Dev AVM 2. kat galeri halkası (Poly Haven terrazzo, ortadaki 21m açık atrium boşluğundan alt kat görünümü, 4 tarafta 21 kilitli dükkan, 1. kata iniş yürüyen merdiveni, 8 gezen NPC)
    MallShopInteriorRoom.tsx          # AVM içindeki 3 girilebilir mağaza iç mekanı (açık cam vitrinden dışarıdaki AVM manzarası, Kasiyer NPC ve gerçekçi CC0 ürünler)
    MallDiningInteriorRoom.tsx        # AVM içindeki 3 girilebilir yeme-içme mekanı (mall_cafe, mall_kfc, mall_mcdonalds — Kasiyer NPC, sipariş bankosu ve oturulabilir 3D masa/kabinler)
    KitchenRoom.tsx                   # Kapalı 3 duvarlı tam ekran Mutfak sahnesi ve duvar/tezgah dekoru
    MarketRoom.tsx                    # Kapalı 3 duvarlı tam ekran Mahalle Marketi sahnesi
    RestaurantRoom.tsx                # Kapalı 3 duvarlı tam ekran Restoran Salonu (Poly Haven PBR parke, 3 CC0 bistro masa/sandalye, espresso barı, menü tahtası, pencere & bitkiler)
    RoomDoor.tsx                      # Alanlar arasındaki yürüyerek geçiş kapıları
    TargetMarker.tsx                  # Zemin dokunma hedef halkası
  services/
    locationSync.ts                   # Otomatik açık Google Maps URL veritabanı konum kaydedici (HUD'da gizli)
    local/localHomeStore.ts           # Supabase yokken yerel kalıcılık & RPC simülasyonu (v2 sohbet/ev/AVM dahil)
    supabase/                         # client (+ izole lobby observer), auth, homeRepository (+ clockOffsetMs), realtimeSync, types
  store/                              # playerMotionStore, restaurantMotionStore, useGameStore, useSessionStore, useThemeStore, useLanguageStore, useSettingsStore
  test/                               # Vitest birim testleri (10 dosya, 39 test: chatRules, collision2d, geoLocation, homePlacement, lobbyOccupancy, partnerPresence, pathfinding, restaurantRules, shopRules, stationRules)
  ui/
    auth/ProfilePinGate.tsx           # Profil slotu, özel isim, 5 karakter seçici, canlı doluluk kilidi ve PIN tuş takımı
    common/ModalDialog.tsx            # Erişilebilir ortak modal kabuğu
    guards/LandscapeGuard.tsx         # Dikey yön engelleme katmanı
    hud/                              # TopHudBar (Coin, Evde Düzenle/Kalk, Sohbet, Siparişler, Tarif Defteri, Ayarlar), HomeDecorToolbar, ToastLayer (en fazla 2 sohbet + sipariş bildirimi)
    minigames/                        # ChoppingMiniGame (Kesme Tahtası), CookingMiniGame (Ocak -> hazır tabak)
    modals/                           # ChatModal, WardrobeModal, MallShopModal, DiningMenuModal, FridgeModal, MarketModal, ServicePassModal, RecipeBookModal, SettingsModal (otomatik açık konum DB kaydı)
```

---

## 5. Şimdiye Kadar Yapılanlar (Güncel Özellik Envanteri)

### Oyun Mekaniği, 3D Sahne ve Kamera
- **Mutfak Sahnesi (`KitchenRoom`):** Market gibi etrafında boşluk bırakmayan, 3 duvarlı tam ekran kapalı iç mekan çapraz `PerspectiveCamera` açısı (`[1.45, 5.35, 7.45]`, `lookAt(-0.1, 0.65, -0.65)`). Poly Haven 1K PBR seramik karo zemin (`floor_tiles_04`), pastel metro fayans tezgah arkası, CC0 `house_interior_pack` evye/çekmece/duvar dolapları, duvar rafı, kafesli pencere, davlumbaz, sarkıt lambalar ve 2 tabureli meşe kahvaltı adasıyla aydınlık ve sıcak bir gerçekçilik sunar. 8m × 6m yürünebilir ızgara; arka tezgah boyunca yan yana **5 istasyon** — **Kesme Tahtası 1** (`[-2.25, 0, -2.42]`), **Kesme Tahtası 2** (`[-0.90, 0, -2.42]`), CC0 fırın/ocak **Ocak 1** (`[0.60, 0, -2.42]`), **Ocak 2** (`[1.92, 0, -2.42]`) ve engelsiz sağ arka köşede **Buzdolabı** (`[3.28, 0, -2.42]`); sağ duvarda servis penceresi, **Servis Zili / Bankosu** (`[3.68, 0, 0.38]`) ve tam **Restoran Kapısı** (`[3.95, 0, 2.05]`) bulunur (Mutfak ↔ Market doğrudan kapısı kaldırılmıştır).
- **Yürünebilir 3D Mahalle Marketi (`MarketRoom`):** HUD'da ışınlanma butonu yoktur; yalnızca Sokak kapısından (`[-3.95, 0, 2.22]`) yürüyerek girilir. Etrafında boşluk bırakmayan, 3 duvarlı tam ekran kapalı iç mekan çapraz `PerspectiveCamera` açısı (`[2.35, 5.0, 6.7]`, `lookAt(-0.35, 0.92, -1.35)`). Poly Haven 1K PBR doğal `hinoki_planks` ahşap parke zemin, `MAHALLE MARKETİ` kara tahta tabelası, CC0 `Shelf_Large` ahşap ürün rafları, `Kitchen_2Drawers` kasa bankosu, `Table_RoundLarge` orta teşhir masası ve **Manav Tezgahı** üzerinde iki katlı yan yana dizili dopdolu ahşap kasalar (`crate_tomatoes`, `crate_peppers`, `crate_strawberries`, `crate_apples`, `crate_oranges`, `crate_greens`, `crate_mushrooms`), `market_dairy` soğutucu ve `market_pantry` kuru gıda rafıyla ferah bir butik market atmosferi sunar.
- **Yürünebilir 3D Restoran Salonu & Otomatik Garson NPC (`RestaurantRoom`, `WaiterNpc`, `RestaurantGuests`):**
  - Mutfak'taki sağ bistro kapısından veya Sokak'tan yürüyerek geçilen, etrafında boşluk bırakmayan 3 duvarlı tam ekran kapalı iç mekan (`PerspectiveCamera` `[1.45, 5.35, 7.45]`, `lookAt(-0.1, 0.65, -0.65)`), Poly Haven 1K PBR ahşap parke zemin, çerçeveli `BİZİM DÜKKAN • MENÜ` karatahtası, pencereler, sarkıt lambalar, CC0 saksı bitkileri, CC0 espresso barı (`restaurant_bar_counter` + `restaurant_stool`), 3 adet CC0 örtülü bistro masası & sandalyesi (`restaurant_table` + `restaurant_chair`), sokak giriş kapısı ve restoran tarafı servis bankosu.
  - **Manuel Açılış & Deterministik Host:** `home_state.restaurant_open` varsayılanı `false` (servis manuel açılır). Oturum açılışında süresi dolmuş siparişler sessizce temizlenir. Presence üzerinden `p1` öncelikli Host seçimi + sunucu taraflı 8 sn cooldown + aktif masa limiti (1 kişi max 2, 2 kişi max 3 masa) + `get_server_time()` ile `clockOffsetMs` saat sapması telafisi çalışır.
  - **Zorluk Seviyesine Göre Teslim Süreleri & Cozy Mod:** Menemen (Kolay `115 sn`), Çilekli Pankek (Orta `145 sn`), Kremalı Mantarlı Makarna (Zor `175 sn`); tek oyuncuda otomatik `×1.35` (`155 / 196 / 236 sn`). Kalan süre `>%50` ise hızlı servis bahşişi (`+%25`/`+%30`), `%20–%50` normal ücret, `<%20` `%85` ücret; süre dolunca **Cozy Mod** gereği coin cezası yok, sadece seri sıfırlanır.
  - **Otomatik Garson Teslimatı:** Pişen yemekler `stage = 'cooked'` stoğuna girer. Oyuncular tabağı elle taşımaz; yeni sipariş geldiğinde tıklanabilir bildirim çıkar ve üst çubuktaki **🔔 Siparişler** butonu (veya 3D **Servis Zili**) ile açılan ortalı **ServicePassModal** penceresinden **"Hazır / Gönder"** basıldığı an `serve_restaurant_order` RPC süreyi dondurup (`status = 'delivering'`) coin + bahşişi kilitler (garson yürürken sipariş asla zaman aşımına uğramaz). 3D **Garson NPC (`waiter.glb`)** 2D A* ile tabağı masaya götürür, müşteri ~4 sn yiyip kapıdan çıkar (sıfır DB pozisyon yazımı; 3D masa süre barları `useFrame` Three.js ref ile güncellenir; `pickNextSpawnCandidate` aynı müşterinin ve gereksiz yere aynı tarifin eşzamanlı 2 masada çıkmasını engeller).
  - **Fazla Tabak Paket Satışı:** `ServicePassModal` üzerinden fazla pişen tabaklar `sell_cooked_dish` RPC ile satılabilir; `needsPantrySupport` hazır tabak stoğunu da dikkate alır.
- **Oda Geçiş Performansı & React 19 `SafeHtml`:** Tüm 6 alan React ağacında canlı tutulur (`visible={currentRoom === ...}`), React 19 StrictMode / çıkış anındaki `@react-three/drei` `<Html>` `removeChild` ve senkron unmount hatalarını önlemek için `src/scene/SafeHtml.tsx` kullanılır.
- **Evimiz (`HomeRoom`) & Çift Kişilik Yatak:** Oyuncular giriş yaptığında **Evimiz** odasında başlar. Başlangıçta yalnızca **1 adet iki kişilik CC0 yatak** (`home_double_bed.glb`, `bed_left` / `bed_right` slotları) bulunur. Yatağın sol veya sağ yarısına dokununca (`pickPreferredBedSlot`) karakter seçilen taraftaki slota yürüyüp `Sleep` animasyonuna geçer (`💤`, ikisi de uyuyorsa `💤❤️`; seçilen taraf partner tarafından doluysa diğer tarafa geçer); zemine dokunarak veya HUD/yatak üstündeki `☀️ Kalk` butonuyla kalkar.
- **Yürünebilir 3D Mahalle Sokağı (`StreetRoom`), Çevre Şehir & 3D AVM (`MallRoom`):**
  - Evden çıkışta aydınlık dış mekan **Mahalle Sokağı** (`STREET_BOUNDS.maxZ = 1.15` ile yaya kaldırımında güvenli yürüme) açılır; sokaktaki tüm Quaternius binaları koyu yeşil fabrikasyon tonlarından arındırılıp sıcak/aydınlık renklere boyanmıştır. Sokakta girilebilir 4 yapı (**Evimiz**, gerçek **1 katlı bistro tente/ışıklandırmalı ve açık hava masalı Bizim Dükkan / Restoran**, **Mahalle Marketi**, **AVM**) ile girilemeyen 4 dekoratif yan dükkan (**Köşe Kafe**, **Mahalle Fırını**, **Kitapçı**, **Eczane**) yer alır. Kaldırım **tek renk beton-taş + keskin bölmeli karo doku** (`getSidewalkTileTexture` / `getSidewalkBumpTexture`) ile kaplıdır; kaldırımda yürüyen **5 sokak NPC'si (`StreetNpcs`)** dolaşır, bulvarın iki şeridinde karşılıklı **4 hareketli araç (`StreetTraffic`)** akar ve ana sokağın arkasını/yanlarını/güneyini yürünemez çok katlı şehir blokları, gökdelenler (`ext_city_*`), yan caddeler ve park alanı çevreler.
  - **Kamera Kontrolü (`IsometricCamera`):** Tüm odalarda **iki parmakla dokunup sürükleyerek/yakınlaştırarak** (masaüstünde sağ tuş sürükleme / fare tekerleği) bakış açısı ve zoom güvenli sınırlar içinde ayarlanabilir.
  - **AVM & İçine Girilebilir 3 Mağaza (`MallRoom`, `MallShopInteriorRoom`):** 2 katlı mermer atriumdaki 3 cam vitrinli mağaza (**🌸 Botanik Çiçekçi**, **💻 Tech Zone**, **👕 Moda Butik**) yürüyerek içine girilebilir tam ekran 3D iç mekanlara (`mall_florist`, `mall_tech`, `mall_clothing`) dönüştürüldü; içerideki ürün stantlarına veya kasaya dokunulup `MallShopModal` ile 14 ürün (`mallCatalog.ts`: 11 adet CC0 3D mobilya/çiçek/teknoloji eşyası + 3 giyilebilir AVM tişörtü) satın alınabilir ve kapıdan mağazanın önündeki AVM koridoruna çıkılır. Satın alınan eşyalar `HomeDecorToolbar` üzerinden Evimiz'deki 0.5m 2D AABB ızgarasına yerleştirilip `90°` döndürülebilir/taşınabilir/depolanabilir (`homeNavGrid` dinamik güncellenir).
- **Civciv Karakteri & Pürüzsüz 360° 3D Tişörtler:** `char_chick.glb` 5. karakter olarak eklendi. Eski çıkıntılı göğüs paneli kaldırılarak tüm 5 karakterde vücudu saran tek parça bisiklet yaka `buildFittedTshirtTorso` + kollar + `1024×512` `CanvasTexture` (`tshirtTextures.ts`) ile başlangıç ve AVM tişörtleri temiz giyilir.
- **Canlı Sohbet (`ChatModal` + `ToastLayer`):** Üst HUD'da **💬 Sohbet** butonu (okunmamış sayacıyla ortalı `ChatModal` açar) ve partner mesajlarında tıklanabilir alt bildirimler (aynı anda **en fazla 2 sohbet bildirimi**, `chatRules.ts`) çalışır.
- **Google Maps Veritabanı Konum Kaydı:** Ayarlar penceresinden isteğe bağlı açılabilen (varsayılan kapalı) `locationSync.ts` ile `profile_locations` tablosuna tıklanabilir `https://www.google.com/maps?q=lat,lng` linki kaydedilir; kullanıcının isteğiyle ana oyun arayüzünde konum/harita butonu gösterilmez.
- **Tap-to-Move & Çarpışma:** Saf TypeScript 2D AABB (`collision2d.ts`) ve 2D ızgara A* (`pathfinding.ts`). İstasyon, servis bankosu veya kapıya dokunulduğunda oyuncu otomatik `interactionPoint` noktasına yürür, yüzünü döner ve etkileşimi başlatır.
- **Mini-Oyunlar ve Tarif Defteri:**
  - **Kesme Tahtası (`ChoppingMiniGame`):** Yeşil zamanlama bölgesinde dokunarak ham malzemeleri doğrama (`complete_prep` RPC); her malzeme seçiminde hedef kesme sayısı `rollChopTargetSlices` ile **1–5 arası rastgele** belirlenir.
  - **Ocak (`CookingMiniGame`):** Isıyı altın bölgede tutup zamanlı karıştırma/çevirme ile 3 tarifi pişirip servise hazır tabak üretme (`complete_cook` RPC); bekleyen müşteri siparişleri rozetle vurgulanır.
  - **Tarif Defteri (`RecipeBookModal`):** 3 tarifin oyun içi gereksinimleri, isteğe bağlı açılıp kapatılabilen **Gerçek Hayat Tarifleri** (malzemeler, adımlar, şef notu) ve çift onay bonuslu **"Gerçekte Yaptık!"** akışı (`confirm_recipe_irl` RPC).
  - **Ekonomik Kilitlenme Koruması:** Kasa, hazır tabak ve stok boşaldığında ücretsiz `+50 Coin` destek paketi (`claim_pantry_support` RPC).

### 3D Asset Envanteri (`1.896 MB / 15.000 MB`)
- **Dış Dünya Mimari Binaları, Şehir Silueti & Sokak Prop'ları (CC0 Quaternius + Prosedürel Araç/Bank):** Aydınlık/renklendirilmiş 8 farklı mimari bina (`ext_bldg_home`, `ext_bldg_bookstore`, `ext_bldg_cafe`, gerçek 1 katlı `ext_bldg_restaurant`, `ext_bldg_bakery`, `ext_bldg_market`, 4 katlı `ext_bldg_mall`, `ext_bldg_pharmacy`), 2 kenar bina (`ext_bldg_end_house`, `ext_bldg_end_apt`), 3 arka şehir bloğu/kule (`ext_city_tower_a`, `ext_city_tower_b`, `ext_city_block`), CC0 masa/sandalye/koltuklar (`ext_prop_chair`, `ext_prop_table_round`, `ext_prop_couch`), CC0 ağaçlar/çalılar/çiçekler/direkler/trafik ışığı (`ext_prop_tree_common`, `ext_prop_tree_birch`, `ext_prop_bush`, `ext_prop_flowers`, `ext_prop_streetlight`, `ext_prop_traffic_light`), iki şeritte hareketli 2 araç modeli (`ext_prop_car_sedan`, `ext_prop_car_suv`) ve park bankı (`ext_prop_bench`) + `public/textures/` altında Poly Haven 1K PBR asfalt/çim dokuları ve prosedürel tek renk bölmeli kaldırım dokusu.
- **5 İskeletli Oyuncu Karakteri (`SkeletonUtils.clone`, `Idle`/`Walk`/`Interact`/`Sleep`, UV 3D Tişört destekli):** `char_bubu.glb` (Bubu), `char_dudu.glb` (Dudu), `char_cat.glb` (Kedi), `char_dog.glb` (Köpek), `char_chick.glb` (Civciv). (`buildEllipsoid` dışa dönük yüzey sarımı düzeltilerek tam katı gövde/kafa render'ı sağlandı.)
- **4 İskeletli NPC (`SkeletonUtils.clone`, `Idle`/`Walk`/`Interact`):** `waiter.glb` (Garson), `cust_fox.glb` (Tilki), `cust_bunny.glb` (Tavşan), `cust_bear.glb` (Ayıcık) — Restoran ve Sokak yaya NPC'leri tarafından paylaşılır.
- **Ev & 11 AVM Eşyası (CC0 Quaternius Ev Mobilyaları + Prosedürel Teknoloji):** `home_double_bed.glb` (CC0), `home_wardrobe.glb` + Çiçekçi (`item_monstera`, `item_rose_vase`, `item_ficus_tree`, `item_orchid` — CC0), Teknoloji (`item_smart_tv`, `item_gaming_pc`, `item_record_player`, `item_floor_lamp` — CC0 lamba), Kıyafet/Oda (`item_clothes_rack`, `item_full_mirror`, `item_dresser` — CC0 ayna & şifonyer).
- **3 Mutfak İstasyonu, Gerçekçi Mutfak Dolapları & 1 Bistro Masası (CC0 Kenney Furniture/Food Kit + Quaternius `house_interior_pack`):** `station_fridge.glb` (CC0 iki kapılı buzdolabı), `station_stove.glb` (CC0 `Kitchen_Oven`), `station_cutting_board.glb` (Kenney `kitchenCabinetDrawer` + `cutting-board` + `cooking-knife-chopping` + `tomato-slice` + `knife-block` birleşik modeli), `restaurant_table.glb`, Mutfak mobilya/cihazları (`kitchen_sink_cabinet`, `kitchen_counter_drawers`, `kitchen_wall_cabinet`, `kitchen_wall_cabinet_wide`, `kitchen_wall_shelf`, `kitchen_stool`, `kitchen_window`, `kitchen_ceiling_lamp`, `kitchen_plate_stack`, `kitchen_trashcan`, `prop_frying_pan`, `prop_pot_stew`, `prop_coffee_machine`, `prop_blender`) + `floor_tiles_04` PBR seramik zemin dokuları.
- **9 Temel Ham Malzeme, 3 Pişmiş Yemek & Ek Mutfak/Market Ürünleri (CC0 Kenney Food Kit + `crops_pack`):** `food_domates`, `food_biber`, `food_yumurta`, `food_mantar`, `food_makarna`, `food_krema`, `food_cilek`, `food_un`, `food_sut`, `dish_menemen`, `dish_mantarli_makarna`, `dish_pankek`, Kenney manav/kuru gıda/şarküteri ürünleri (`prop_apple`, `prop_orange`, `prop_banana`, `prop_carrot`, `prop_broccoli`, `prop_cheese`, `prop_bread`, `prop_bottle_oil`, `prop_honey`) ve Quaternius `prop_produce_*`.
- **3 Market Tezgahı & Gerçekçi Market Mobilyaları (CC0 Quaternius `MarketStand_1` + Kenney `bookcaseOpen` + `house_interior_pack` + `medieval_village_pack`):** `market_produce.glb` (iki katlı tente/ahşap manav tezgahı), `market_dairy.glb` (mavi taçlı beyaz soğutucu süt/yumurta dolabı), `market_pantry.glb` (meşe kuru gıda rafı) + `market_shelf_large`, `market_checkout_cabinet`, `market_display_table`, `market_crate`, `market_sack`, `market_window`, `market_plant` ve `hinoki_planks` PBR ahşap parke zemin dokuları.

### Çok Oyunculu, Supabase Cloud ve Giriş Koruması
- **Supabase Cloud Kurulumu:** `001_initial_schema.sql` – `008_multi_stations_and_strict_locks.sql` şemaları, RLS politikaları, atomik RPC'ler ve `p1@home.local` / `p2@home.local` hesapları canlı Supabase projesinde yapılandırıldı.
- **Sıkı İstasyon Kilidi & Heartbeat (`008_multi_stations_and_strict_locks.sql`, `App.tsx`, `StationInteractable.tsx`):** `cutting_board`, `cutting_board_2`, `stove` ve `stove_2` için `SELECT ... FOR UPDATE` satır kilitli atomik `acquire_station_lock` (45s TTL + aynı oyuncunun diğer kilitlerini otomatik temizleme), `boolean` dönen 8 saniyelik `heartbeat_station_lock` (+ `visibilitychange`/`online` anında yenileme), `complete_prep`/`complete_cook` içinde istasyon bazlı kilit doğrulaması, istemcide `acquiringStationRef` çift-tıklama kilidi, `clockOffsetMs` ile sunucu saatine hizalı kilit kontrolü ve Realtime üzerinde kilit kaybında anlık modal tahliyesi (`stationLockLostToast`).
- **Geç Katılan Oyuncu & Kesintisiz Görünürlük (`realtimeSync.ts`, `partnerPresence.ts`, `RemotePlayer.tsx`, `ModelSlot.tsx`):**
  - Broadcast+Presence (`kitchen:home`) ve `postgres_changes` (`kitchen:db`) ayrı kanallara ayrıldı; `heartbeatIntervalMs: 15_000`, `CHANNEL_ERROR`/`TIMED_OUT`/`CLOSED` durumlarında artan bekleme (backoff) ile otomatik yeniden bağlanma, kanal `'joining'` aşamasındayken (12 sn takılma eşiği dışında) kanalı öldürmeyen güvenli `watchdog`, eski kanalı `await removeChannel()` ile temizledikten sonra yenisini kuran topic çakışmasız abonelik, iOS/Android `visibilitychange`/`pageshow`/`online` geri dönüş kurtarması ve çıkışta anlık `player_leave` yayını eklendi.
  - İstasyon açma/kapama anında gereksiz `channel.track()` çağrısı kaldırılarak Phoenix Presence `leave`+`join` dalgalanması giderildi; `reconcileOnlineProfiles` içinde cihazlar arası saat sapmasından (clock skew) etkilenmeyen **20 sn Broadcast-otoriter grace penceresi** ve 2s idle Broadcast kalp atışı (0 DB yazımı) kullanıldı; `RemotePlayer` ilk konumunu `useLayoutEffect` ile kurup 60fps konumu tamamen `useFrame`'e bıraktı; tüm 5 oyuncu `.glb` modeli `useGLTF.preload` ile önceden yüklenerek `Suspense` yanıp sönmesi engellendi.
- **Giriş Ekranı Canlı Doluluk Kilidi (`ProfilePinGate` + `lobbyOccupancy.ts`):**
  - İzole salt-okunur `anon` Supabase Presence gözlemcisi (`.track()` çağırmaz, mevcut oyunculara sahte katılım bildirimi göndermez) + yerel `BroadcastChannel` desteği.
  - Oyunda aktif olan oyuncu slotu (`🔒 Oyunda` / `🔒 Im Spiel`) ve seçili karakter (`🔒 <İsim>`) `disabled` edilip tıklanamaz hale getirilir; yeni giren oyuncunun seçimi otomatik boş slota ve boş karaktere kaydırılır; her iki slot doluysa giriş engellenir.
  - Giriş öncesi ve `updateMyProfile` öncesinde çift yarış durumu kontrolü yapılır.

### Arayüz, Tema, Dil ve Mobil PWA
- **Özel İsim, 5 Karakter & Evdeki Gardırop (`WardrobeModal`):** Giriş ekranında oyuncu adını yazıp Bubu, Dudu, Kedi, Köpek veya Civciv seçebilir (`update_my_profile` RPC mevcut tişörtü korur). Tişört seçimi tamamen Evimiz'deki 3D **Gardırop** (`home_wardrobe.glb`) üzerinden yapılır; gardıropta **yalnızca oyuncunun sahip olduğu tişörtler** (başlangıçtaki **Beyaz "Uğurcan"**, **Düz Siyah** ve AVM Kıyafet butik dükkanından satın alınanlar) listelenir ve giyilir (`update_my_tshirt` RPC). AVM'den alınan mobilya/çiçek/teknoloji eşyaları ise ev deposuna eklenir ve Evimiz sol üst **🛋️ Düzenle** (`HomeDecorToolbar`) çubuğundan yerleştirilir.
- **Canlı Açık Tema (Varsayılan) + Gece Modu:** `useThemeStore` + CSS `light-dark()` + Tailwind v4 özel `dark` varyantı.
- **Türkçe (`tr`) & Almanca (`de`) Dil Desteği:** Giriş ekranı, 6 alan/kapı, gardırop, sohbet, AVM, dekorasyon, ayarlar, market, buzdolabı, mini-oyunlar ve gerçek hayat tarifleri dahil tam çeviri (`src/i18n/translations.ts`).
- **Sadeleştirilmiş HUD, Sohbet, Siparişler & Ortalı Ayarlar (`TopHudBar`, `ChatModal`, `WardrobeModal`, `ServicePassModal`, `MallShopModal`, `HomeDecorToolbar`, `SettingsModal`, `ToastLayer`):**
  - Üst çubukta sol tarafta ortak coin (`🪙`) + yalnızca Evimiz içindeyken `🛋️ Düzenle` ve uyurken `☀️ Kalk`; sağ tarafta **💬 Sohbet**, **🔔 Siparişler**, **Tarif Defteri** ve tek **⚙️ Ayarlar** butonu bulunur (konum/harita butonu ve sabit çevrimiçi rozeti yoktur).
  - Partner mesajlarında tıklanabilir alt bildirim çıkar (`ToastLayer`, eşzamanlı en fazla 2 sohbet bildirimi); tıklandığında ortalı `ChatModal` açılır.
  - Ortalı Ayarlar penceresinde: Dil (TR/DE), Görünüm (Açık/Gece), Tam Ekran Modu (`src/domain/fullscreen.ts`), Ses Efektleri, Gerçek Hayat Tarifleri aç/kapa, otomatik açık Google Maps DB Konum Kaydı anahtarı (`cozy_kitchen_location_sharing_v2`) ve Çıkış Yap yer alır.
- **Android/iOS Tam Ekran PWA & WebKit Modal Uyumu:** Manifest `display: 'fullscreen'` (`display_override: ['fullscreen', 'standalone']`), `orientation: 'landscape'` ve iOS standalone meta etiketleri. `ModalDialog` içinde `<header shrink-0>` + `overflow-clip` ve `.modal-scroll-area` üzerinde `flex: 0 1 auto`, `min-block-size: 0`, safe-area uyumlu `max-block-size` kullanılarak iOS Safari PWA'da otomatik yükseklikli `<dialog>` pencerelerinin dikey çökmesi engellendi.

---

## 6. Geliştirme ve Doğrulama Komutları

Her değişiklik sonrası dağıtım öncesi aşağıdaki kontroller hatasız geçmelidir:

```bash
npm run typecheck     # TypeScript strict kontrolü (tsc -b --noEmit)
npm test              # Vitest birim testleri (şu an 10 dosya, 39 test)
npm run check:assets  # 138 .glb modelin Draco, pivot, klip ve <15 MB bütçe kontrolü
npm run build         # Üretim derlemesi + PWA Service Worker (GitHub Pages için VITE_BASE_PATH ile)
```

Diğer yardımcı komutlar:
- `npm run dev` — Yerel geliştirme sunucusu
- `npm run preview` — Üretim derlemesi yerel önizleme
- `npm run fetch:street-assets` — Quaternius CC0 dış mekan/ev-mutfak modelleri ile Poly Haven PBR dokuları indirir ve normalize eder
- `npm run fetch:kenney-assets` — Kenney CC0 Food Kit & Furniture Kit varlıklarını indirir/birleştirir ve Draco olarak dışa aktarır
- `npm run generate:models` — Prosedürel Draco `.glb` modellerini yeniden üretir

---

## 7. Güncelleme Günlüğü (Changelog)

| Tarih | Commit | Özet |
| :--- | :--- | :--- |
| 2026-11-25 | `429e714` | v1 temel sürüm: Vite + React 19 + R3F v9 (WebGL 2) + Zustand + PWA + 2D AABB/A* + 3 istasyon + 3 tarif + mini-oyunlar + Tarif Defteri (Gerçekte Yaptık) + Supabase şema/RPC/Realtime + GitHub Pages CI/CD. |
| 2026-11-25 | `eda9bcd` | Daha büyük mutfak kadrajı, engelsiz sağ duvara taşınan buzdolabı, canlı Açık Tema + Gece Modu, 9 heykelimsi yiyecek `.glb`, Bubu/Dudu/Kedi/Köpek karakterleri + özel isim seçimi, yürünebilir 3D Mahalle Marketi ve canlı Supabase Cloud kurulumu. |
| 2026-11-25 | `74b893d` | Geç katılan (Oyuncu 2) çok oyunculu senkronizasyon düzeltmesi (`sync_request` + Presence koordinatları + 3s idle heartbeat), TR/DE çoklu dil, ortalı `⚙️` Ayarlar penceresi, yürüyerek Market kapısı (HUD butonu/konum/ipucu temizliği), tam ekran 3 duvarlı Market iç mekanı. |
| 2026-11-25 | `1fa2926` | Ayarlara Gerçek Hayat Tarifleri aç/kapa eklendi, üst HUD'dan kendi çevrimiçi rozeti kaldırıldı, çapraz kamera açıları uygulandı. |
| 2026-11-25 | `55cd7bf` | PWA manifest `display: 'fullscreen'` ve Ayarlara Tam Ekran Modu (`fullscreen.ts`) eklendi; yüksek açılı kamera denendi. |
| 2026-11-25 | `51d9307` | Mutfak kamerası klasik izometrik açıya (`[10.5, 10.2, 13.0]`) döndürüldü; yüksek açılı kamera Market'e alındı. |
| 2026-11-25 | `cc15f26` | Market kamerası kullanıcı geri bildirimi üzerine önceki tam ekran çapraz iç mekan açısına (`[2.35, 5.0, 6.7]`) geri alındı. |
| 2026-11-25 | `5263954` | Giriş ekranında canlı Presence ile oyundaki oyuncu slotu ve karakterini tıklanamaz yapma, boş slota/karaktere otomatik geçiş ve `lobbyOccupancy` birim testleri eklendi. |
| 2026-11-25 | `b849492` | Proje özeti, teknoloji yığını, mimari ve değişiklik günlüğünü içeren `AGENTS.md` oluşturuldu; `.agents/rules/kitchen-game-rules.md` içine her güncellemede `AGENTS.md` güncelleme zorunluluğu eklendi. |
| 2026-11-25 | `cd46a52` | Mutfak'a bağlı yürünebilir **3D Restoran Salonu** (3 masa), yürüyen 3D müşteri NPC'leri, otomatik 3D **Garson NPC** (`waiter.glb`), zorluk bazlı teslim süreleri (90/120/150sn + tek kişi ×1.35 + Cozy Mod), manuel restoran açılışı, deterministik Host + sunucu cooldown/limit, `clockOffsetMs`, tüm odalarda canlı `OrderTicketBar`, `ServicePassModal`, `sell_cooked_dish` RPC, 8 yeni Draco `.glb` ve `005_restaurant_orders.sql` canlı Supabase Cloud kurulumu eklendi. |
| 2026-11-25 | `134bba2` | Mutfak (`KitchenRoom`) ve Restoran (`RestaurantRoom`) da Market gibi etrafında hiç boşluk bırakmayan 3 duvarlı tam ekran kapalı iç mekan `PerspectiveCamera` (`[1.45, 5.35, 7.45]`, `lookAt(-0.1, 0.65, -0.65)`) mimarisine geçirildi; Mutfak sağ duvarına servis penceresi ve tam boy bistro kapısı eklendi. |
| 2026-11-25 | `f5c90fa` | Aynı müşterinin/tarifin eşzamanlı iki masada çıkması engellendi (`pickNextSpawnCandidate` + `useGameStore` masa bazlı tekilleştirme); sabit `OrderTicketBar` ve üst HUD'daki sabit çevrimiçi rozeti kaldırıldı; yeni siparişlerde tıklanabilir bildirim (`ToastLayer`) + üst çubukta ortalı **Siparişler & Servis** popup'ını açan **🔔 Siparişler** butonu eklendi. |
| 2026-11-26 | `b9a51ef` | iOS Safari `<dialog>` modallarının dikey çökmesini (`flex: 0 1 auto` + safe-area `max-block-size` + `shrink-0` header + `overflow-clip`) düzelten layout güncellemesi; 2 oyunculu Realtime kararlılığı için `kitchen:home` / `kitchen:db` kanal ayrımı, backoff reconnect, `visibilitychange`/`pageshow` kurtarması, `partnerPresence.ts` 10s Broadcast grace penceresi (+4 test) ve unmount olmayan `<RemotePlayer>` uygulandı. |
| 2026-12-02 | `77d90ea` | **v2 Genişleme Paketi:** Canlı Sohbet (`ChatModal` + eşzamanlı maks 2 alt bildirim + `💬 Sohbet` HUD butonu), 5. karakter **Civciv** (`char_chick.glb`), 3D **Tişört Sistemi** (`Beyaz "Uğurcan"`, `Düz Siyah` + AVM tişörtleri), iki kişilik yataklı & `Sleep` animasyonlu **Evimiz (`HomeRoom`)**, yürünebilir **Mahalle Sokağı (`StreetRoom`)** (4 girilebilir bina + 4 kapalı dekoratif dükkan), 3 dükkanlı **AVM (`MallRoom`, `MallShopModal`)** ve 11 adet gerçekçi 3D eşya için 2D AABB ev dekorasyonu (`HomeDecorToolbar`), gizli Google Maps URL DB konum kaydı (`profile_locations`, `006_chat_home_mall_outfits.sql`) ve React 19 `SafeHtml.tsx` entegrasyonu. |
| 2026-12-02 | `affb072` | **Sokak Kamera & Gardırop Güncellemesi:** `StreetRoom` yukarıdan çapraz izometrik kamera açısına (`IsometricCamera`) geçirildi ve 60 m kesintisiz bulvar + avlu arka duvarı + kenar binalarla tüm boşluklar kapatıldı; konum DB kaydı (`locationSync` + `cozy_kitchen_location_sharing_v2`) girişte otomatik açık varsayılanına alındı; Evimiz'e 3D **Gardırop** (`home_wardrobe.glb`, `WardrobeModal`) eklenip tişört seçimi ve AVM'den alınan tişörtler gardıroba taşındı (`41 .glb / 0.375 MB`). |
| 2026-12-02 | `4dde44a` | **Gerçekçi Dış Dünya Mimarisi:** Sokaktaki tüm binalar CC0 Quaternius mimari `.glb` modelleriyle her işletmeye özel farklı yapılara (2 katlı ev, balkonlu kitapçı, yuvarlak çatılı kafe, sütunlu bistro restoran, fırın, geniş market, 4 katlı devasa AVM, kompakt eczane + 2 kenar bina) dönüştürüldü; Poly Haven 1K PBR asfalt/kaldırım/çim dokuları (`public/textures/`), özel dükkan tabelaları/tenteleri (`streetSignTextures.ts`), ışıklı `E` eczane tabelası, kafe masaları/şemsiyesi, manav kasaları, CC0 ağaçlar/sokak lambaları/trafik ışığı, 2 park etmiş araç ve park bankı eklendi (`60 .glb / 0.868 MB`). |
| 2026-12-02 | `f9fd4f0` | **Aydınlık Şehir, 1 Katlı Bistro, Gerçek AVM İç Mekanı & İki Parmak Kamera:** Tüm Quaternius binalarının koyu yeşil materyal tonları aydınlık/canlı renklere boyanıp gün ışığı artırıldı; **Bizim Dükkan** çizgili tenteli/ampullü **1 katlı gerçek bistroyu** ve kaldırım masalarını aldı; yatağın **sağ ve sol** yarısına tıklayarak ilgili tarafta yatma (`pickPreferredBedSlot`) eklendi; **AVM** içi 2 katlı mermer atrium + orta su çeşmesi/koltuklar + yürüyen merdiven + **3 ayrı cam vitrinli butik mağazaya** dönüştürüldü; yatak, buzdolabı, bitkiler, lamba, şifonyer ve ayna CC0 `house_interior_pack` varlıklarıyla yenilendi; **Gardırop** yalnızca sahip olunan tişörtleri gösterecek şekilde sadeleştirildi; sokağa yürüyen **5 NPC (`StreetNpcs`)**, arka/yan **şehir blokları & gökdelen silueti** ve tüm sahneler için **iki parmakla dokunup kamera açısı/zoom kontrolü** (`IsometricCamera`) eklendi (`66 .glb / 0.988 MB`). |
| 2026-12-02 | `ff30336` | **Hareketli Sokak Trafiği & Tek Renk Bölmeli Kaldırım:** Sabit park halindeki araçlar bulvarın iki şeridinde karşılıklı akan 4 araçlık sürekli trafik sistemine (`StreetTraffic.tsx`) dönüştürüldü, şerit çizgileri ve yaya geçidi hizalandı (`STREET_BOUNDS.maxZ = 1.15` ile oyuncular kaldırım sınırında tutulur); çok renkli Arnavut kaldırımı kaldırılıp tek renk taş-beton tonunda keskin ızgara bölmeli kaldırım dokuları (`getSidewalkTileTexture`, `getSidewalkBumpTexture`) uygulandı. |
| 2026-12-02 | `8dfad9d` | **Sipariş Teslimat RPC Düzeltmesi & Çoklu Adet Satın Alma:** `serve_restaurant_order` içinde `RETURNS TABLE(..., service_streak ...)` OUT değişkeni ile `home_state.service_streak` çakışmasından doğan `42702` belirsiz sütun hatası (`007_fix_serve_order_and_bulk_buy.sql`) giderilip canlı Supabase Cloud'a uygulandı; `ServicePassModal` hata kodlarını ayrıştırdı; `shopRules.ts` (+4 test) ve `buy_mall_item(..., p_qty)` desteğiyle hem `MarketModal` hem `MallShopModal` ürünlerine `− / adet / +` çoklu satın alma kontrolleri eklendi. |
| 2026-12-02 | `ebbfb9b` | **Partner Görünürlük Kararlılığı, 2. Kesme Tahtası/Ocak + Sıkı Kilitleme & 1–5 Rastgele Doğrama:** Watchdog'un `'joining'` aşamasındaki kanalı öldürmesi, istasyon açılışında gereksiz `channel.track()` Presence `leave`/`join` dalgalanması, cihazlar arası saat farkında eski Presence odasının Broadcast'i ezmesi, `<RemotePlayer>` render pozisyon sıfırlaması ve `.glb` Suspense yanıp sönmesi kökten düzeltildi (`20s` Broadcast-otoriter grace, `2s` heartbeat, `useGLTF.preload`); mutfağa `cutting_board_2` ve `stove_2` eklendi (`008_multi_stations_and_strict_locks.sql` canlı Supabase Cloud'a uygulandı); `SELECT ... FOR UPDATE` satır kilitli 45s TTL / 8s `boolean` heartbeat, `clockOffsetMs` hizalı istemci kilidi, `acquiringStationRef` mutex ve anlık kilit kaybı tahliyesiyle eşzamanlı istasyon kullanımı engellendi; `ChoppingMiniGame` hedef doğrama sayısı `rollChopTargetSlices` ile malzeme başına 1–5 arası rastgele yapıldı. |
| 2026-12-03 | *(yerel — push onayı bekleniyor)* | **360° 4 Cepheli Kare AVM Meydanı (1. Kat & 2. Kat) + Serbest 360° Kamera:** AVM (`mall` ve `mall_f2`) tek yönlü koridordan `16m × 16m` 4 taraflı kare meydana genişletildi (1. katta Kuzey'de 3 girilebilir mağaza + Doğu/Güney/Batı cephelerinde 7 kilitli dükkan; 2. katta açık orta atrium boşluğunu çevreleyen 4 taraflı galeri halkasında 11 kilitli dükkan); dış duvarlar 3.35m yüksekliğe indirildi ve `IsometricCamera` içine AVM'de sınırsız 360° yatay döndürme + X/Z oyuncu takibi eklendi. |
| 2026-12-03 | *(yerel — push onayı bekleniyor)* | **Kasa NPC'leri + Restoran Kasası + Girilebilir AVM Kafe, KFC & McDonald's:** Tüm girilebilir AVM mağazalarının (`florist`, `tech`, `clothing`) ve yeme-içme mekanlarının kasalarına girişte kafasında beyaz bulut içinde `"Hoş geldin!"` / `"Willkommen!"` selamlaması gösteren sabit `CashierNpc` eklendi; Restoran salonuna kasa bankosu (`restaurant_checkout_counter`) + `CashierNpc` konuldu; AVM 1. kat Güney cephesinde özgün logolu **AVM Kafe (`mall_cafe`)**, **KFC (`mall_kfc`)** ve **McDonald's (`mall_mcdonalds`)** mağazaları 17 yeni gerçekçi CC0 yemek/içecek/ekipman `.glb` modeli (`155 .glb / 2.068 MB`), `DiningMenuModal` ve masada oturup yeme-içme mekaniğiyle açıldı. |
| 2026-12-03 | *(yerel — push onayı bekleniyor)* | **Gerçek AVM Ölçeği (`36m × 22m`, Uzun Koridorlar, 41 Mağaza Vitrini) + Gezen AVM & Mağaza NPC'leri:** AVM 1. Kat ve 2. Kat (`mall` & `mall_f2`) `16m × 16m`'den `36m × 22m` gerçek alışveriş merkezi büyüklüğüne genişletildi (uzun pirinç promenat koridorları, orta atrium çeşmesi + Batı kahve kiosku + Doğu dinlenme salonu, 21m açık 2. kat atrium galerisi, 1. katta 14 + 2. katta 21 olmak üzere toplam 35 kilitli dekoratif mağaza + 6 girilebilir mağaza/restoran). `MallNpcs.tsx` ile AVM 1. katta 10, 2. katta 8 ve girilebilen tüm AVM mağaza ve yeme-içme mekanlarının içinde 2'şer gezen müşteri NPC'si eklendi. |
| 2026-12-03 | *(yerel — push onayı bekleniyor)* | **Girilebilir 2. Kat AVM Arcade (`mall_arcade`) + Gerçek `Sit` Oturma Animasyonu + Birlikte Yemek/Kahve Randevusu + Canlı Atmosfer & Saat Döngüsü:** Tüm 5 oyuncu karakterine (`char_*.glb`) gerçek `Sit` iskelet animasyonu eklendi (`2.080 MB / 15.000 MB`); AVM Kafe/KFC/McDonald's masalarına sol/sağ 2'li koltuk slotu + Realtime Broadcast `diningSeat` ile aynı masada yan yana 3D yemek & `💕 Birlikte Keyif!` randevu rozeti eklendi; AVM 2. kat Kuzey cephesinde 2 oynanabilir mini-oyunlu (**🧠 Hafıza Eşleştirme** & **⭐ Yıldız Yakala**) `MallArcadeInteriorRoom` + `ArcadeMiniGameModal` açıldı; `src/domain/atmosphere.ts` ile gerçek saate (veya Ayarlar seçimine) göre Sabah/Öğle/Gün Batımı/Akşam gökyüzü, gün ışığı ve akşam yanan sokak lambaları eklendi. |
| 2026-12-03 | *(yerel — push onayı bekleniyor)* | **KFC, McDonald's ve AVM Kafe İçin 3 Tamamen Özgün Gerçekçi İç Mekan Tasarımı:** Üç mekanın ortak şablonu kaldırılarak gerçek mimari referanslara göre ayrı yerleşim, malzeme ve mobilyalar oluşturuldu — **AVM Kafe** (dikey meşe akustik çıta duvar, biyofilik yeşil bitki duvarı, sağ köşe mermer L-espresso barı, kadife loca + yuvarlak mermer bistro + halılı kanepe köşesi), **KFC** (parlatılmış beton zemin, ikonik kırmızı-beyaz dikey şeritler, tuğla duvar, siyah çelik kirişler, endüstriyel sarkıt lambalar, yüksek ortak meşe masa + bar tabureleri + tuğla duvar köşesi), **McDonald's EOTF** (girişte 2 adet tıklanabilir siyah dijital self-order kiosk, huş akustik duvar, ışıklı sipariş takip ekranı, sağ duvarda 3D ışıklı Altın Kemerler `M` duvarı ve şarj barlı yüksek masa). |
