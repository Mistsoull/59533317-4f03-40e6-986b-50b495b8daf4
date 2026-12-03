import type { CharacterId } from '../config/characters';
import type { DiningVenueId } from '../config/diningCatalog';
import type { RoomId, StationId } from '../config/kitchenLayout';
import type { MallShopId } from '../config/mallCatalog';
import type { MarketStallId } from '../config/marketLayout';
import type { RecipeId } from '../config/recipes';
import type { Language } from '../store/useLanguageStore';

export interface LocalizedRecipeIrl {
  name: string;
  tagline: string;
  cookActionLabel: string;
  prepTime: string;
  servings: string;
  difficulty: string;
  ingredients: readonly string[];
  steps: readonly string[];
  chefTip: string;
}

interface TranslationBundle {
  appTitle: string;
  loadingKitchen: string;
  rotateTitle: string;
  rotateDesc: string;

  // Auth / Login
  cloudActive: string;
  localMode: (pin: string) => string;
  playerSlot: (idx: number) => string;
  namePlaceholder: string;
  nameAriaLabel: string;
  chooseCharacter: string;
  chooseTshirtLabel: string;
  inGameBadge: string;
  takenBadge: string;
  allSlotsOccupiedError: string;
  slotOrCharTakenError: string;
  sharedPin: string;
  enterBtn: string;
  supabaseSetupTitle: string;
  supabaseSetupDesc: string;
  saveBtn: string;
  cancelBtn: string;
  closeLabel: string;

  // HUD & Settings
  online: string;
  offline: string;
  localTag: string;
  recipeBook: string;
  settingsTitle: string;
  settingsSubtitle: string;
  settingsAria: string;
  languageLabel: string;
  themeLabel: string;
  lightTheme: string;
  darkTheme: string;
  soundLabel: string;
  soundOn: string;
  soundOff: string;
  realLifeRecipesLabel: string;
  fullscreenLabel: string;
  fullscreenEnter: string;
  fullscreenExit: string;
  enabledLabel: string;
  disabledLabel: string;
  locationRecordingLabel: string;
  locationRecordingHint: string;
  signOutBtn: string;

  // T-Shirts & Wardrobe
  tshirtUpdatedToast: (name: string) => string;
  ownedBadge: string;
  wornBadge: string;
  wearBtn: string;
  wardrobeLabel: string;
  wardrobeTitle: string;
  wardrobeSubtitle: string;
  wardrobeUnlockedHeading: string;
  wardrobeLockedHeading: string;
  wardrobeLockedMallHint: string;
  inWardrobeBadge: string;
  mallBoughtTshirtWardrobeToast: (name: string) => string;

  // Rooms & Doors
  doors: Record<RoomId, string>;
  goToMarketDoor: string;
  goToRestaurantDoor: string;
  backToKitchenDoor: string;
  backToMallDoor: string;
  enteredHomeToast: string;
  enteredStreetToast: string;
  enteredMallToast: string;
  enteredMallF2Toast: string;
  mallEscalatorUp: string;
  mallEscalatorDown: string;
  mallShopSoonToast: (shopName: string) => string;
  enteredMallFloristToast: string;
  enteredMallTechToast: string;
  enteredMallClothingToast: string;
  enteredMallCafeToast: string;
  enteredMallKfcToast: string;
  enteredMallMcdonaldsToast: string;
  diningVenues: Record<DiningVenueId, { label: string; subtitle: string; counterLabel: string; sitLabel: string }>;
  diningOrderBtn: string;
  diningOrderedToast: (itemName: string) => string;
  diningEnjoyToast: (itemName: string) => string;
  enteredMarketToast: string;
  enteredRestaurantToast: string;
  enteredKitchenToast: string;
  decorativeShopClosedToast: (shopName: string) => string;

  // Home, Bed & Decor
  lieInBedBtn: string;
  wakeUpBtn: string;
  wentToSleepToast: string;
  wokeUpToast: string;
  decorBtn: string;
  decorToolbarTitle: string;
  decorPlaceHint: string;
  decorRotateBtn: string;
  decorRemoveBtn: string;
  decorDoneBtn: string;
  decorInventoryHeading: string;
  decorNoUnplacedItems: string;
  decorPlacedToast: (name: string) => string;
  decorMovedToast: (name: string) => string;
  decorRemovedToast: (name: string) => string;
  decorBlockedToast: string;

  // Live Chat
  chatHudBtn: string;
  chatTitle: string;
  chatSubtitle: string;
  chatPlaceholder: string;
  chatSendBtn: string;
  chatEmptyHint: string;
  tapToOpenChatHint: string;
  chatPartnerToast: (senderName: string, body: string) => string;

  // Mall & Shops
  mallAllTab: string;
  mallTitle: string;
  mallSubtitle: string;
  mallShops: Record<MallShopId, { label: string; subtitle: string }>;
  mallInHomeCount: (n: number) => string;
  mallBoughtFurnitureToast: (name: string, qty?: number) => string;
  mallBoughtTshirtToast: (name: string) => string;

  // Restaurant, Orders, Waiter & Service Pass
  ordersHudBtn: string;
  newOrderToast: (
    tableNum: number,
    icon: string,
    dishName: string,
    customerName: string,
    diffLabel: string,
  ) => string;
  tapToOpenOrdersHint: string;
  waiterLabel: string;
  waiterDeliveringShort: string;
  servicePassLabel: string;
  servicePassTitle: string;
  servicePassSubtitle: string;
  restaurantOpenBadge: string;
  restaurantClosedBadge: string;
  openRestaurantBtn: string;
  closeRestaurantBtn: string;
  restaurantOpenedToast: string;
  restaurantClosedToast: string;
  tableLabel: (num: number) => string;
  tableShort: (num: number) => string;
  difficultyLabels: Record<'easy' | 'medium' | 'hard', string>;
  sendToWaiterBtn: string;
  needCookedBtn: string;
  orderDispatchedToast: (tableNum: number, dishName: string, totalCoins: number, tipCoins: number) => string;
  orderExpiredToast: string;
  orderAlreadyHandledToast: string;
  missingCookedDishToast: string;
  orderServeFailedToast: string;
  noActiveOrdersHint: string;
  restaurantClosedHint: string;
  waitingOrdersHeading: string;
  readyDishesHeading: string;
  readyCountLabel: (n: number) => string;
  sellTakeoutBtn: (price: number) => string;
  soldTakeoutToast: (dishName: string, coins: number) => string;
  servedStatsLabel: (served: number, streak: number) => string;
  ordersWaitingBadge: (n: number) => string;
  cookedReadyToast: (icon: string, name: string) => string;
  cookedInStockShort: (n: number) => string;

  // Stations & Locks
  stations: Record<StationId, { label: string; subtitle: string }>;
  stationUsingBadge: (name: string) => string;
  stationLockedToast: (name: string, stationLabel: string) => string;
  stationLockLostToast: string;

  // Market
  marketAllTab: string;
  marketTitle: string;
  marketSubtitle: string;
  marketStalls: Record<MarketStallId, { label: string; subtitle: string }>;
  inFridgeCount: (n: number) => string;
  buying: string;
  buyOne: (price: number) => string;
  buyQty: (qty: number, totalPrice: number) => string;
  decreaseQtyAria: string;
  increaseQtyAria: string;
  notEnoughCoins: string;
  boughtToast: (name: string, qty?: number) => string;
  buyFailedToast: string;
  pantrySupportText: string;
  pantrySupportBtn: string;
  pantrySupportToast: string;

  // Fridge
  fridgeTitle: string;
  fridgeSubtitle: string;
  rawIngredients: string;
  preppedIngredients: string;
  chopHint: string;
  fridgeCoopTip: string;
  walkToMarketHint: string;

  // Chopping Mini-Game
  choppingSelectSub: string;
  choppingActiveSub: (name: string) => string;
  rawShort: (n: number) => string;
  readyShort: (n: number) => string;
  chopBtn: string;
  noRawToChop: string;
  chopGreat: string;
  chopMiss: string;
  chopReadyPrompt: string;
  chopActionBtn: (done: number, total: number) => string;
  saving: string;
  preppedToast: (icon: string, name: string) => string;
  missingRawToast: string;

  // Cooking Mini-Game
  stoveSelectSub: string;
  stoveActiveSub: (name: string) => string;
  startCooking: string;
  prepareIngredients: string;
  stoveMarketHint: string;
  cookProgressLabel: (icon: string, name: string) => string;
  stoveHeatLabel: string;
  heatGolden: string;
  heatLow: string;
  heatHigh: string;
  holdFlameBtn: string;
  nowActionBtn: (action: string) => string;
  waitingActionBtn: (action: string) => string;
  cookedToast: (icon: string, name: string, coins: number) => string;
  missingIngredientsToast: string;

  // Recipe Book & IRL
  recipeBookSubtitle: string;
  inGameCount: (n: number) => string;
  irlCount: (n: number) => string;
  inGameIngredients: string;
  rewardLabel: (coins: number) => string;
  realLifeRecipeTitle: (name: string) => string;
  ingredientsHeading: string;
  stepsHeading: string;
  chefTipHeading: string;
  madeItIrlTitle: string;
  notePlaceholder: string;
  madeItAgainBtn: string;
  confirmedWaitingPartner: string;
  confirmPartnerBtn: string;
  confirmFirstBtn: string;
  bothConfirmedToast: (name: string) => string;
  singleConfirmedToast: (name: string) => string;

  // Presence toasts
  partnerJoinedToast: (name: string) => string;
  partnerLeftToast: (name: string) => string;

  // Entities
  characters: Record<CharacterId, { name: string; tagline: string }>;
  ingredients: Record<string, string>;
  recipes: Record<RecipeId, LocalizedRecipeIrl>;
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  tr: {
    appTitle: 'Bizim Mutfak',
    loadingKitchen: '🍳 Mutfak hazırlanıyor...',
    rotateTitle: 'Telefonunu Yatay Çevir',
    rotateDesc:
      'Bizim Mutfak yalnızca yatay (landscape) modda oynanır. Cihazını yan çevirdiğinde mutfak otomatik açılacak.',

    cloudActive: 'Bulut Aktif',
    localMode: (pin) => `Yerel (${pin})`,
    playerSlot: (idx) => `Oyuncu ${idx}`,
    namePlaceholder: 'İsmini yaz (örn: Uğur)...',
    nameAriaLabel: 'Oyuncu İsmi',
    chooseCharacter: 'Karakterini Seç',
    chooseTshirtLabel: 'Tişört Seç',
    inGameBadge: 'Oyunda',
    takenBadge: 'Seçili',
    allSlotsOccupiedError:
      'Her iki oyuncu da şu an oyunda. Bir oyuncu çıktığında giriş yapabilirsin.',
    slotOrCharTakenError:
      'Seçtiğin oyuncu veya karakter şu an başka biri tarafından kullanılıyor.',
    sharedPin: 'Ortak PIN',
    enterBtn: 'GİR',
    supabaseSetupTitle: 'Supabase Bağlantısı',
    supabaseSetupDesc:
      'Project URL ve public Anon Key ayarını buradan değiştirebilirsiniz.',
    saveBtn: 'Kaydet',
    cancelBtn: 'Vazgeç',
    closeLabel: 'Kapat',

    online: 'çevrimiçi',
    offline: 'çevrimdışı',
    localTag: 'Yerel',
    recipeBook: 'Tarif Defteri',
    settingsTitle: 'Ayarlar',
    settingsSubtitle: 'Dil, tema, ses ve hesap ayarları',
    settingsAria: 'Ayarlar',
    languageLabel: 'Dil / Sprache',
    themeLabel: 'Görünüm (Tema)',
    lightTheme: 'Açık Tema',
    darkTheme: 'Gece Modu',
    soundLabel: 'Ses Efektleri',
    soundOn: 'Ses Açık',
    soundOff: 'Ses Kapalı',
    realLifeRecipesLabel: 'Gerçek Hayat Tarifleri',
    fullscreenLabel: 'Tam Ekran Modu',
    fullscreenEnter: 'Tam Ekran Yap',
    fullscreenExit: 'Tam Ekrandan Çık',
    enabledLabel: 'Açık',
    disabledLabel: 'Kapalı',
    locationRecordingLabel: 'Konum Kaydı (Google Maps DB)',
    locationRecordingHint: 'Yalnızca veritabanına kaydeder; ekranda gösterilmez',
    signOutBtn: 'Çıkış Yap / Profil Değiştir',

    tshirtUpdatedToast: (name) => `👕 Tişört değiştirildi: ${name}`,
    ownedBadge: 'Sahipsin',
    wornBadge: 'Giydin',
    wearBtn: 'Giy',
    wardrobeLabel: 'Gardırop',
    wardrobeTitle: 'Evdeki Gardırobun',
    wardrobeSubtitle: "Başlangıç tişörtlerin ve AVM'den aldığın tüm tişörtler burada.",
    wardrobeUnlockedHeading: 'Gardırobumdaki Tişörtler',
    wardrobeLockedHeading: 'AVM Kıyafet Dükkanında',
    wardrobeLockedMallHint: 'AVM → Kıyafet',
    inWardrobeBadge: 'Gardırobunda',
    mallBoughtTshirtWardrobeToast: (name) =>
      `🧥 ${name} alındı ve evdeki gardırobuna gönderildi!`,

    doors: {
      home: 'Evimiz',
      street: 'Sokağa Çık',
      mall: 'AVM',
      mall_f2: '2. Kat',
      mall_florist: 'Çiçekçi',
      mall_tech: 'Teknoloji',
      mall_clothing: 'Kıyafet',
      mall_cafe: 'AVM Kafe',
      mall_kfc: 'KFC',
      mall_mcdonalds: "McDonald's",
      mall_arcade: 'Oyun & Arcade',
      restaurant: 'Bizim Dükkan',
      kitchen: 'Mutfak',
      market: 'Market',
    },
    goToMarketDoor: 'Markete Git',
    goToRestaurantDoor: 'Restorana Git',
    backToKitchenDoor: 'Mutfağa Dön',
    backToMallDoor: "AVM'ye Dön",
    enteredHomeToast: '🏡 Evimize geldin!',
    enteredStreetToast: '🌳 Mahalle sokağına çıktın!',
    enteredMallToast: '🛍️ AVM 1. Kattasın!',
    enteredMallF2Toast: '🛗 AVM 2. Kata çıktın!',
    mallEscalatorUp: '2. Kata Çık',
    mallEscalatorDown: '1. Kata İn',
    mallShopSoonToast: (shopName) => `🔒 ${shopName} yakında açılacak!`,
    enteredMallFloristToast: '🌸 Botanik Çiçekçi içindesin!',
    enteredMallTechToast: '💻 Tech Zone mağazasındasın!',
    enteredMallClothingToast: '👕 Moda Butik içindesin!',
    enteredMallCafeToast: '☕ AVM Kafe içindesin — kahve alıp oturabilirsin!',
    enteredMallKfcToast: '🍗 KFC içindesin — çıtır tavuk kovası seni bekliyor!',
    enteredMallMcdonaldsToast: "🍔 McDonald's içindesin — menünü seçip oturabilirsin!",
    diningVenues: {
      cafe: {
        label: 'AVM Kafe',
        subtitle: 'Taze kahve, kruvasan ve pasta keyfi',
        counterLabel: 'Kahve & Pasta Siparişi',
        sitLabel: 'Otur & İç',
      },
      kfc: {
        label: 'KFC',
        subtitle: "It's Finger Lickin' Good",
        counterLabel: 'KFC Kasa / Sipariş',
        sitLabel: 'Masaya Otur',
      },
      mcdonalds: {
        label: "McDonald's",
        subtitle: "I'm Lovin' It",
        counterLabel: "McDonald's Kasa / Sipariş",
        sitLabel: 'Masaya Otur',
      },
    },
    diningOrderBtn: 'Sipariş Ver',
    diningOrderedToast: (itemName) => `🍽️ ${itemName} hazır! Masana oturup keyfini çıkar!`,
    diningEnjoyToast: (itemName) => `😋 ${itemName} masanda — afiyet olsun!`,
    enteredMarketToast: '🛒 Mahalle Marketine geldin!',
    enteredRestaurantToast: '🍽️ Restoran salonuna geçtin!',
    enteredKitchenToast: '🍳 Mutfağa döndün!',
    decorativeShopClosedToast: (shopName) => `🔒 ${shopName} şu an kapalı.`,

    lieInBedBtn: 'Yatağa Yat',
    wakeUpBtn: 'Kalk',
    wentToSleepToast: '💤 İki kişilik yatağa uzandın...',
    wokeUpToast: '☀️ Yataktan kalktın!',
    decorBtn: 'Düzenle',
    decorToolbarTitle: 'Ev Dekorasyonu',
    decorPlaceHint: 'Yerleştirmek için zemine dokun veya listeden eşya seç',
    decorRotateBtn: 'Döndür (90°)',
    decorRemoveBtn: 'Depoya Al',
    decorDoneBtn: 'Bitti',
    decorInventoryHeading: 'Depodaki Eşyaların',
    decorNoUnplacedItems: 'Yerleştirilecek eşya yok — AVM dükkanlarından yeni eşya alabilirsin!',
    decorPlacedToast: (name) => `🏡 ${name} eve yerleştirildi!`,
    decorMovedToast: (name) => `✨ ${name} yeni yerine taşındı!`,
    decorRemovedToast: (name) => `📦 ${name} depoya kaldırıldı.`,
    decorBlockedToast: 'Bu noktada yatak, kapı veya başka bir eşya var!',

    chatHudBtn: 'Sohbet',
    chatTitle: 'Canlı Sohbet',
    chatSubtitle: 'Partnerinle anlık mesajlaş ve geçmişi gör.',
    chatPlaceholder: 'Bir mesaj yaz...',
    chatSendBtn: 'Gönder',
    chatEmptyHint: 'Henüz mesaj yok — ilk tatlı mesajı sen gönder!',
    tapToOpenChatHint: 'Sohbet',
    chatPartnerToast: (senderName, body) => `💬 ${senderName}: ${body}`,

    mallAllTab: '🛍️ Tümü',
    mallTitle: 'AVM Dükkanları',
    mallSubtitle: 'Aldığın mobilya ve çiçekleri eve yerleştirebilir, tişörtleri hemen giyebilirsin.',
    mallShops: {
      florist: { label: 'Çiçekçi', subtitle: 'Salon Bitkileri & Çiçekler' },
      tech: { label: 'Teknoloji', subtitle: 'TV, PC & Ses Sistemleri' },
      clothing: { label: 'Kıyafet', subtitle: 'Tişörtler & Yatak Odası' },
    },
    mallInHomeCount: (n) => `Sende: ×${n}`,
    mallBoughtFurnitureToast: (name, qty = 1) =>
      qty > 1
        ? `🛍️ ${qty}× ${name} alındı! Evde "Düzenle" ile yerleştirebilirsin.`
        : `🛍️ ${name} alındı! Evde "Düzenle" ile yerleştirebilirsin.`,
    mallBoughtTshirtToast: (name) => `👕 ${name} alındı ve üstüne giyildi!`,

    ordersHudBtn: 'Siparişler',
    newOrderToast: (tableNum, icon, dishName, customerName, diffLabel) =>
      `🔔 Yeni Sipariş (M${tableNum}): ${icon} ${dishName} — ${customerName} (${diffLabel})`,
    tapToOpenOrdersHint: 'Aç',
    waiterLabel: 'Garson',
    waiterDeliveringShort: 'Garson yolda',
    servicePassLabel: 'Servis Zili',
    servicePassTitle: 'Servis Bankosu & Garson',
    servicePassSubtitle: 'Hazır tabakları garsona ver veya fazla tabakları paket sat.',
    restaurantOpenBadge: 'Servis Açık',
    restaurantClosedBadge: 'Restoran Kapalı',
    openRestaurantBtn: 'Servisi Aç',
    closeRestaurantBtn: 'Mola Ver',
    restaurantOpenedToast: '🔔 Restoran açıldı! Müşteriler birazdan gelmeye başlayacak.',
    restaurantClosedToast: '☕ Restoran mola modunda. Yeni müşteri gelmeyecek.',
    tableLabel: (num) => `Masa ${num}`,
    tableShort: (num) => `M${num}`,
    difficultyLabels: {
      easy: 'Kolay',
      medium: 'Orta',
      hard: 'Zor',
    },
    sendToWaiterBtn: 'Hazır / Gönder',
    needCookedBtn: 'Pişir',
    orderDispatchedToast: (tableNum, dishName, totalCoins, tipCoins) =>
      tipCoins > 0
        ? `🤵 Garson Masa ${tableNum} için ${dishName} götürüyor! +${totalCoins} 🪙 (+${tipCoins} bahşiş)`
        : `🤵 Garson Masa ${tableNum} için ${dishName} götürüyor! +${totalCoins} 🪙`,
    orderExpiredToast: '😔 Bir müşteri beklemekten yorulup masadan kalktı.',
    orderAlreadyHandledToast: 'Bu sipariş az önce teslim edildi veya süresi doldu.',
    missingCookedDishToast: 'Bu yemekten hazır tabak kalmadı.',
    orderServeFailedToast: 'Sipariş şu an gönderilemedi, lütfen tekrar dene.',
    noActiveOrdersHint: 'Şu an bekleyen müşteri yok — yeni misafir kapıda!',
    restaurantClosedHint: 'Müşteri kabul etmek için "Servisi Aç" butonuna dokun.',
    waitingOrdersHeading: 'Bekleyen Müşteri Siparişleri',
    readyDishesHeading: 'Hazır Tabaklar & Paket Satış',
    readyCountLabel: (n) => `Hazır: ×${n}`,
    sellTakeoutBtn: (price) => `Paket Sat · +🪙 ${price}`,
    soldTakeoutToast: (dishName, coins) => `📦 ${dishName} paket satıldı! +${coins} 🪙`,
    servedStatsLabel: (served, streak) => `Teslim: ${served} · Seri: 🔥 ${streak}`,
    ordersWaitingBadge: (n) => `🔔 ${n} Sipariş`,
    cookedReadyToast: (icon, name) =>
      `${icon} ${name} hazır! Siparişler ekranından veya Servis Zili'nden garsona gönderebilirsin.`,
    cookedInStockShort: (n) => `Hazır tabak: ×${n}`,

    stations: {
      fridge: { label: 'Buzdolabı', subtitle: 'Ortak Ev Stoğu' },
      cutting_board: { label: 'Kesme Tahtası 1', subtitle: 'Malzeme Hazırlığı' },
      cutting_board_2: { label: 'Kesme Tahtası 2', subtitle: 'Malzeme Hazırlığı' },
      stove: { label: 'Ocak 1', subtitle: 'Yemek Pişirme' },
      stove_2: { label: 'Ocak 2', subtitle: 'Yemek Pişirme' },
    },
    stationUsingBadge: (name) => `🔒 ${name} kullanıyor`,
    stationLockedToast: (name, st) => `🔒 ${name} şu an ${st} istasyonunu kullanıyor!`,
    stationLockLostToast: 'İstasyon bağlantısı zaman aşımına uğradı, lütfen tekrar dokun.',

    marketAllTab: '🛒 Tümü',
    marketTitle: 'Mahalle Marketi',
    marketSubtitle: 'Alınan malzemeler anında ortak buzdolabına gider.',
    marketStalls: {
      produce: { label: 'Manav Tezgahı', subtitle: 'Taze Sebze & Meyve' },
      dairy: { label: 'Süt & Yumurta', subtitle: 'Soğuk Kahvaltılık' },
      pantry: { label: 'Kuru Gıda Rafı', subtitle: 'Makarna & Un' },
    },
    inFridgeCount: (n) => `Dolapta: ×${n}`,
    buying: 'Alınıyor...',
    buyOne: (price) => `+1 Al · 🪙 ${price}`,
    buyQty: (qty, totalPrice) => `+${qty} Al · 🪙 ${totalPrice}`,
    decreaseQtyAria: 'Adeti azalt',
    increaseQtyAria: 'Adeti artır',
    notEnoughCoins: 'Yeterli coin yok! Yemek pişirerek coin kazanabilirsin.',
    boughtToast: (name, qty = 1) =>
      qty > 1
        ? `${qty}× ${name} alındı ve evdeki buzdolabına gönderildi!`
        : `${name} alındı ve evdeki buzdolabına gönderildi!`,
    buyFailedToast: 'Satın alma tamamlanamadı.',
    pantrySupportText: 'Kasa ve dolap neredeyse boş! Ücretsiz destek paketi alabilirsin.',
    pantrySupportBtn: '+50 Coin Al',
    pantrySupportToast: '+50 Coin Mutfak Destek Paketi eklendi!',

    fridgeTitle: 'Ortak Buzdolabı',
    fridgeSubtitle: 'Evdeki tüm ham ve doğranmış malzemeler anlık senkronize olur.',
    rawIngredients: 'Ham Malzemeler',
    preppedIngredients: 'Hazırlanmış (Ocak İçin Hazır)',
    chopHint: 'Kesme tahtasında doğranır',
    fridgeCoopTip:
      '💡 İpucu: Biriniz Kesme Tahtasında doğrama yaparken diğeriniz Ocakta yemeği pişirebilir!',
    walkToMarketHint: '🛒 Malzeme almak için sol duvardaki Market kapısından yürüyerek çıkabilirsin.',

    choppingSelectSub: 'Hazırlamak istediğin malzemeyi seç',
    choppingActiveSub: (name) => `${name} doğranıyor — imleç yeşil alandayken dokun!`,
    rawShort: (n) => `Ham: ×${n}`,
    readyShort: (n) => `Hazır: ×${n}`,
    chopBtn: 'Doğra',
    noRawToChop: 'Doğranacak ham malzeme kalmadı. Market kapısından yürüyerek yeni malzeme alabilirsin.',
    chopGreat: 'Harika kesim! ✨',
    chopMiss: 'Yeşil bölgede dokun!',
    chopReadyPrompt: 'Hazır olduğunda dokun!',
    chopActionBtn: (done, total) => `🔪 DOĞRA! (${done}/${total})`,
    saving: 'Kaydediliyor...',
    preppedToast: (icon, name) => `${icon} ${name} hazır!`,
    missingRawToast: 'Ham malzeme stoğu kalmadı.',

    stoveSelectSub: 'Pişirmek istediğin tarifi seç',
    stoveActiveSub: (name) => `${name} pişiyor — ısıyı altın bölgede tut!`,
    startCooking: '🔥 Pişirmeye Başla',
    prepareIngredients: 'Malzeme Hazırla',
    stoveMarketHint:
      'Eksik malzeme için sol kapıdan Markete yürüyebilir, sebzeleri Kesme Tahtasında doğrayabilirsin.',
    cookProgressLabel: (icon, name) => `${icon} ${name} Pişme İlerlemesi`,
    stoveHeatLabel: 'Ocak Isısı',
    heatGolden: '✨ Altın Pişirme Bölgesi!',
    heatLow: 'Isı Düşük',
    heatHigh: 'Çok Sıcak!',
    holdFlameBtn: 'ATEŞİ AÇ (Basılı Tut)',
    nowActionBtn: (action) => `✨ ŞİMDİ ${action.toUpperCase()}! (+18%)`,
    waitingActionBtn: (action) => `${action} Bekleniyor...`,
    cookedToast: (icon, name, coins) => `${icon} ${name} nefis oldu! +${coins} Coin`,
    missingIngredientsToast: 'Malzeme eksik — pişirme tamamlanamadı.',

    recipeBookSubtitle: '3 tarifin gerçek hayat reçetesi ve Gerçekte Yaptık onayı',
    inGameCount: (n) => `Oyunda: ${n}×`,
    irlCount: (n) => `Gerçekte: ${n}×`,
    inGameIngredients: 'Oyun İçi Malzemeler',
    rewardLabel: (coins) => `Ödül: +🪙 ${coins}`,
    realLifeRecipeTitle: (name) => `Gerçek Hayat Tarifi — ${name}`,
    ingredientsHeading: 'Malzemeler',
    stepsHeading: 'Hazırlanışı',
    chefTipHeading: 'Şef Notu:',
    madeItIrlTitle: 'Gerçekte Yaptık!',
    notePlaceholder: 'Kısa anı notu (isteğe bağlı)...',
    madeItAgainBtn: 'Tekrar Yaptık (+30 🪙)',
    confirmedWaitingPartner: 'Onayladın ✓ (Partner bekleniyor)',
    confirmPartnerBtn: 'Ben de Onaylıyorum (+50 🪙)',
    confirmFirstBtn: 'Gerçekte Yaptık! (+30 🪙)',
    bothConfirmedToast: (name) =>
      `🎉 İkiniz de ${name} tarifini gerçekte onayladınız! +50 Bonus Coin`,
    singleConfirmedToast: (name) =>
      `🍽️ ${name} "Gerçekte Yaptık" olarak kaydedildi! +30 Coin`,

    partnerJoinedToast: (name) => `${name} oyuna katıldı!`,
    partnerLeftToast: (name) => `${name} ayrıldı.`,

    characters: {
      bubu: { name: 'Bubu', tagline: 'Minnoş Panda' },
      dudu: { name: 'Dudu', tagline: 'Sıcak Ayıcık' },
      cat: { name: 'Kedi', tagline: 'Tatlı Tekir' },
      dog: { name: 'Köpek', tagline: 'Neşeli Golden' },
      chick: { name: 'Civciv', tagline: 'Pofuduk Sarı' },
    },

    ingredients: {
      domates: 'Domates',
      biber: 'Yeşil Biber',
      yumurta: 'Yumurta',
      mantar: 'Kültür Mantarı',
      makarna: 'Makarna',
      krema: 'Sıvı Krema',
      cilek: 'Taze Çilek',
      un: 'Buğday Unu',
      sut: 'Günlük Süt',
      domates_dogranmis: 'Doğranmış Domates',
      biber_dogranmis: 'Doğranmış Biber',
      mantar_dilim: 'Dilimlenmiş Mantar',
      cilek_dilim: 'Dilimlenmiş Çilek',
      dish_menemen: 'Hazır Menemen',
      dish_mantarli_makarna: 'Hazır Mantarlı Makarna',
      dish_pankek: 'Hazır Çilekli Pankek',
    },

    recipes: {
      menemen: {
        name: 'Menemen',
        tagline: 'Sıcak kahvaltı klasiği — domates ve biberi doğra, ocakta harmanla.',
        cookActionLabel: 'Karıştır',
        prepTime: '15 dk',
        servings: '2 kişilik',
        difficulty: 'Kolay',
        ingredients: [
          '3 adet olgun orta boy domates (kabuğu soyulup küp doğranmış)',
          '2 adet yeşil sivri veya çarliston biber (ince doğranmış)',
          '3 adet yumurta',
          '2 yemek kaşığı zeytinyağı + 1 tatlı kaşığı tereyağı',
          '1 çay kaşığı tuz, yarım çay kaşığı karabiber ve pul biber',
        ],
        steps: [
          'Geniş tavada zeytinyağı ve tereyağını orta ateşte ısıtıp ince doğranmış biberleri 3-4 dakika yumuşayana kadar soteleyin.',
          'Küp doğranmış domatesleri ekleyip kapağını kapatarak 6-7 dakika suyunu hafifçe çekene kadar pişirin.',
          'Tuz ve baharatları ilave edip karıştırın.',
          'Yumurtaları doğrudan tavaya kırın; hafifçe dağıtarak (çok kurutmadan) 2 dakika pişirin.',
          'Sıcakken taze ekmekle servis edin.',
        ],
        chefTip:
          'Yumurtayı tamamen çırpmadan beyazları hafif pişince sarıları dağıtırsanız lokanta kıvamı yakalarsınız.',
      },
      mantarli_makarna: {
        name: 'Kremalı Mantarlı Makarna',
        tagline: 'İpeksi mantar soslu akşam yemeği — mantarı dilimle, krema ile bağla.',
        cookActionLabel: 'Harmanla',
        prepTime: '25 dk',
        servings: '2 kişilik',
        difficulty: 'Orta',
        ingredients: [
          '250 g penne veya tagliatelle makarna',
          '250 g kültür mantarı (nemli bezle silinip dilimlenmiş)',
          '200 ml sıvı krema',
          '2 diş ince doğranmış sarımsak',
          '1 yemek kaşığı tereyağı + 1 yemek kaşığı zeytinyağı',
          'Yarım kepçe makarna haşlama suyu, tuz, karabiber, isteğe bağlı parmesan',
        ],
        steps: [
          'Makarnayı bol tuzlu kaynar suda paketteki süreden 1 dakika eksik (al dente) haşlayın; yarım kepçe suyunu ayırın.',
          'Geniş tavada yağları kızdırıp dilimlenmiş mantarları yüksek ateşte altın rengi alana kadar soteleyin.',
          'Sarımsakları ekleyip 30 saniye çevirin, ardından kremayı döküp kısık ateşte 3 dakika kaynatın.',
          'Haşlanan makarnayı ve makarna suyunu tavaya ekleyip 1-2 dakika sosla harmanlayın.',
          'Taze karabiber ve parmesan ile hemen servis edin.',
        ],
        chefTip:
          'Mantarları yıkamak yerine nemli bezle silip yüksek ateşte sotelemek suyunu salmadan karamelize olmasını sağlar.',
      },
      pankek: {
        name: 'Çilekli Pankek',
        tagline: 'Yumuşacık tatlı mola — çilekleri dilimle, tavada altın gibi çevir.',
        cookActionLabel: 'Çevir',
        prepTime: '20 dk',
        servings: '2 kişilik',
        difficulty: 'Kolay',
        ingredients: [
          '1 su bardağı un',
          '1 su bardağı süt',
          '1 adet yumurta',
          '2 yemek kaşığı toz şeker + 1 paket vanilin + 1 çay kaşığı kabartma tozu',
          '1 yemek kaşığı sıvı yağ + 1 kase dilimlenmiş taze çilek',
        ],
        steps: [
          'Yumurta ve şekeri çırpın; süt ve sıvı yağı ekleyip karıştırın.',
          'Un, kabartma tozu ve vanilini eleyerek ekleyin; pürüzsüz akışkan bir hamur elde edin.',
          'Hafifçe yağlanmış yapışmaz tavayı orta-kısık ateşte ısıtıp kepçe ile küçük daireler dökün.',
          'Üzerinde kabarcıklar çıkıp kenarları matlaştığında spatula ile çevirip diğer yüzünü 1 dakika pişirin.',
          'Dilimlenmiş çilekler ve bal ile üst üste dizip servis edin.',
        ],
        chefTip:
          'Hamuru fazla çırpmayıp 5 dakika dinlendirirseniz pankekler çok daha kabarık ve süngerimsi olur.',
      },
    },
  },

  de: {
    appTitle: 'Unsere Küche',
    loadingKitchen: '🍳 Küche wird vorbereitet...',
    rotateTitle: 'Bitte drehe dein Gerät',
    rotateDesc:
      'Unsere Küche wird im Querformat (Landscape) gespielt. Drehe dein Gerät waagerecht, um weiterzuspielen.',

    cloudActive: 'Cloud aktiv',
    localMode: (pin) => `Lokal (${pin})`,
    playerSlot: (idx) => `Spieler ${idx}`,
    namePlaceholder: 'Dein Name (z.B. Anna)...',
    nameAriaLabel: 'Spielername',
    chooseCharacter: 'Charakter wählen',
    chooseTshirtLabel: 'T-Shirt wählen',
    inGameBadge: 'Im Spiel',
    takenBadge: 'Belegt',
    allSlotsOccupiedError:
      'Beide Spieler sind gerade im Spiel. Sobald jemand geht, kannst du beitreten.',
    slotOrCharTakenError:
      'Dieser Spieler oder Charakter wird gerade von jemand anderem benutzt.',
    sharedPin: 'Gemeinsame PIN',
    enterBtn: 'LOS',
    supabaseSetupTitle: 'Supabase-Verbindung',
    supabaseSetupDesc:
      'Hier kannst du Projekt-URL und öffentlichen Anon-Key anpassen.',
    saveBtn: 'Speichern',
    cancelBtn: 'Abbrechen',
    closeLabel: 'Schließen',

    online: 'online',
    offline: 'offline',
    localTag: 'Lokal',
    recipeBook: 'Rezeptbuch',
    settingsTitle: 'Einstellungen',
    settingsSubtitle: 'Sprache, Design, Ton und Profil',
    settingsAria: 'Einstellungen',
    languageLabel: 'Sprache / Dil',
    themeLabel: 'Design (Modus)',
    lightTheme: 'Hell',
    darkTheme: 'Nachtmodus',
    soundLabel: 'Soundeffekte',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    realLifeRecipesLabel: 'Echte Rezepte',
    fullscreenLabel: 'Vollbildmodus',
    fullscreenEnter: 'Vollbild an',
    fullscreenExit: 'Vollbild aus',
    enabledLabel: 'An',
    disabledLabel: 'Aus',
    locationRecordingLabel: 'Standort-Link (Google Maps DB)',
    locationRecordingHint: 'Nur in Datenbank speichern; nicht im HUD sichtbar',
    signOutBtn: 'Abmelden / Profil wechseln',

    tshirtUpdatedToast: (name) => `👕 T-Shirt gewechselt: ${name}`,
    ownedBadge: 'Im Besitz',
    wornBadge: 'Angezogen',
    wearBtn: 'Anziehen',
    wardrobeLabel: 'Kleiderschrank',
    wardrobeTitle: 'Dein Kleiderschrank',
    wardrobeSubtitle: 'Deine Starter-Shirts und alle gekauften AVM-T-Shirts.',
    wardrobeUnlockedHeading: 'Deine T-Shirts',
    wardrobeLockedHeading: 'Im AVM-Modegeschäft',
    wardrobeLockedMallHint: 'AVM → Mode',
    inWardrobeBadge: 'Im Schrank',
    mallBoughtTshirtWardrobeToast: (name) =>
      `🧥 ${name} gekauft und in deinen Kleiderschrank gelegt!`,

    doors: {
      home: 'Unser Zuhause',
      street: 'Auf die Straße',
      mall: 'Einkaufszentrum',
      mall_f2: '2. Etage',
      mall_florist: 'Blumenladen',
      mall_tech: 'Technik-Shop',
      mall_clothing: 'Mode-Boutique',
      mall_cafe: 'Mall-Café',
      mall_kfc: 'KFC',
      mall_mcdonalds: "McDonald's",
      mall_arcade: 'Oyun & Arcade',
      restaurant: 'Unser Laden',
      kitchen: 'Küche',
      market: 'Markt',
    },
    goToMarketDoor: 'Zum Markt',
    goToRestaurantDoor: 'Zum Restaurant',
    backToKitchenDoor: 'Zur Küche',
    backToMallDoor: 'Zurück zur Mall',
    enteredHomeToast: '🏡 Willkommen zu Hause!',
    enteredStreetToast: '🌳 Auf der Nachbarschaftsstraße!',
    enteredMallToast: '🛍️ Im Erdgeschoss der Mall!',
    enteredMallF2Toast: '🛗 Im 2. Obergeschoss der Mall!',
    mallEscalatorUp: 'Ins 2. OG',
    mallEscalatorDown: 'Ins EG',
    mallShopSoonToast: (shopName) => `🔒 ${shopName} öffnet bald!`,
    enteredMallFloristToast: '🌸 Willkommen im Blumenladen!',
    enteredMallTechToast: '💻 Willkommen in der Tech Zone!',
    enteredMallClothingToast: '👕 Willkommen in der Mode-Boutique!',
    enteredMallCafeToast: '☕ Im Mall-Café — bestelle einen Kaffee und nimm Platz!',
    enteredMallKfcToast: '🍗 Willkommen bei KFC!',
    enteredMallMcdonaldsToast: "🍔 Willkommen bei McDonald's!",
    diningVenues: {
      cafe: {
        label: 'Mall-Café',
        subtitle: 'Frischer Kaffee, Croissants & Kuchen',
        counterLabel: 'Kaffee & Kuchen bestellen',
        sitLabel: 'Hinsetzen',
      },
      kfc: {
        label: 'KFC',
        subtitle: "It's Finger Lickin' Good",
        counterLabel: 'KFC Bestelltheke',
        sitLabel: 'Hinsetzen',
      },
      mcdonalds: {
        label: "McDonald's",
        subtitle: "I'm Lovin' It",
        counterLabel: "McDonald's Kasse",
        sitLabel: 'Hinsetzen',
      },
    },
    diningOrderBtn: 'Bestellen',
    diningOrderedToast: (itemName) => `🍽️ ${itemName} ist fertig! Nimm am Tisch Platz!`,
    diningEnjoyToast: (itemName) => `😋 ${itemName} serviert — guten Appetit!`,
    enteredMarketToast: '🛒 Willkommen im Nachbarschaftsmarkt!',
    enteredRestaurantToast: '🍽️ Im Restaurant-Gastraum!',
    enteredKitchenToast: '🍳 Zurück in der Küche!',
    decorativeShopClosedToast: (shopName) => `🔒 ${shopName} ist derzeit geschlossen.`,

    lieInBedBtn: 'Hinlegen',
    wakeUpBtn: 'Aufstehen',
    wentToSleepToast: '💤 Du hast dich ins Doppelbett gelegt...',
    wokeUpToast: '☀️ Du bist aufgestanden!',
    decorBtn: 'Einrichten',
    decorToolbarTitle: 'Wohnung einrichten',
    decorPlaceHint: 'Tippe auf den Boden zum Platzieren oder wähle ein Möbelstück',
    decorRotateBtn: 'Drehen (90°)',
    decorRemoveBtn: 'Einlagern',
    decorDoneBtn: 'Fertig',
    decorInventoryHeading: 'Deine Möbel im Lager',
    decorNoUnplacedItems: 'Keine Möbel im Lager — schau in den AVM-Läden vorbei!',
    decorPlacedToast: (name) => `🏡 ${name} zu Hause platziert!`,
    decorMovedToast: (name) => `✨ ${name} verschoben!`,
    decorRemovedToast: (name) => `📦 ${name} eingelagert.`,
    decorBlockedToast: 'Hier steht bereits das Bett, eine Tür oder ein anderes Möbelstück!',

    chatHudBtn: 'Chat',
    chatTitle: 'Live-Chat',
    chatSubtitle: 'Chattet in Echtzeit und seht euren Verlauf.',
    chatPlaceholder: 'Nachricht schreiben...',
    chatSendBtn: 'Senden',
    chatEmptyHint: 'Noch keine Nachrichten — schreib die erste liebe Nachricht!',
    tapToOpenChatHint: 'Chat',
    chatPartnerToast: (senderName, body) => `💬 ${senderName}: ${body}`,

    mallAllTab: '🛍️ Alle',
    mallTitle: 'Einkaufszentrum (AVM)',
    mallSubtitle: 'Kaufe Pflanzen, Technik & Möbel für euer Zuhause oder neue T-Shirts.',
    mallShops: {
      florist: { label: 'Blumenladen', subtitle: 'Zimmerpflanzen & Blumen' },
      tech: { label: 'Technik-Shop', subtitle: 'TV, PC & Audio' },
      clothing: { label: 'Mode & Möbel', subtitle: 'T-Shirts & Schlafzimmer' },
    },
    mallInHomeCount: (n) => `Besitz: ×${n}`,
    mallBoughtFurnitureToast: (name, qty = 1) =>
      qty > 1
        ? `🛍️ ${qty}× ${name} gekauft! Zu Hause über „Einrichten“ platzieren.`
        : `🛍️ ${name} gekauft! Zu Hause über „Einrichten“ platzieren.`,
    mallBoughtTshirtToast: (name) => `👕 ${name} gekauft und direkt angezogen!`,

    ordersHudBtn: 'Bestellungen',
    newOrderToast: (tableNum, icon, dishName, customerName, diffLabel) =>
      `🔔 Neue Bestellung (T${tableNum}): ${icon} ${dishName} — ${customerName} (${diffLabel})`,
    tapToOpenOrdersHint: 'Öffnen',
    waiterLabel: 'Kellner',
    waiterDeliveringShort: 'Kellner unterwegs',
    servicePassLabel: 'Serviceglocke',
    servicePassTitle: 'Ausgabe & Kellner',
    servicePassSubtitle: 'Fertige Gerichte an den Kellner übergeben oder außer Haus verkaufen.',
    restaurantOpenBadge: 'Geöffnet',
    restaurantClosedBadge: 'Geschlossen',
    openRestaurantBtn: 'Öffnen',
    closeRestaurantBtn: 'Pause',
    restaurantOpenedToast: '🔔 Restaurant geöffnet! Gleich kommen die ersten Gäste.',
    restaurantClosedToast: '☕ Restaurant in Pause. Es kommen keine neuen Gäste.',
    tableLabel: (num) => `Tisch ${num}`,
    tableShort: (num) => `T${num}`,
    difficultyLabels: {
      easy: 'Leicht',
      medium: 'Mittel',
      hard: 'Schwer',
    },
    sendToWaiterBtn: 'Fertig / Senden',
    needCookedBtn: 'Kochen',
    orderDispatchedToast: (tableNum, dishName, totalCoins, tipCoins) =>
      tipCoins > 0
        ? `🤵 Kellner bringt ${dishName} an Tisch ${tableNum}! +${totalCoins} 🪙 (+${tipCoins} Trinkgeld)`
        : `🤵 Kellner bringt ${dishName} an Tisch ${tableNum}! +${totalCoins} 🪙`,
    orderExpiredToast: '😔 Ein Gast hat zu lange gewartet und ist gegangen.',
    orderAlreadyHandledToast: 'Diese Bestellung wurde bereits erledigt oder ist abgelaufen.',
    missingCookedDishToast: 'Kein fertiger Teller mehr vorhanden.',
    orderServeFailedToast: 'Bestellung konnte gerade nicht gesendet werden, bitte erneut versuchen.',
    noActiveOrdersHint: 'Gerade keine offenen Bestellungen — Gäste sind gleich da!',
    restaurantClosedHint: 'Tippe auf „Öffnen“, um Gäste ins Restaurant einzuladen.',
    waitingOrdersHeading: 'Offene Gästebestellungen',
    readyDishesHeading: 'Fertige Teller & Verkauf außer Haus',
    readyCountLabel: (n) => `Fertig: ×${n}`,
    sellTakeoutBtn: (price) => `Verkaufen · +🪙 ${price}`,
    soldTakeoutToast: (dishName, coins) => `📦 ${dishName} verkauft! +${coins} 🪙`,
    servedStatsLabel: (served, streak) => `Serviert: ${served} · Serie: 🔥 ${streak}`,
    ordersWaitingBadge: (n) => `🔔 ${n} offen`,
    cookedReadyToast: (icon, name) =>
      `${icon} ${name} ist fertig! Über „Bestellungen“ oder die Serviceglocke an den Kellner senden.`,
    cookedInStockShort: (n) => `Fertige Teller: ×${n}`,

    stations: {
      fridge: { label: 'Kühlschrank', subtitle: 'Gemeinsamer Vorrat' },
      cutting_board: { label: 'Schneidebrett 1', subtitle: 'Zutaten vorbereiten' },
      cutting_board_2: { label: 'Schneidebrett 2', subtitle: 'Zutaten vorbereiten' },
      stove: { label: 'Herd 1', subtitle: 'Kochen & Braten' },
      stove_2: { label: 'Herd 2', subtitle: 'Kochen & Braten' },
    },
    stationUsingBadge: (name) => `🔒 ${name} benutzt gerade`,
    stationLockedToast: (name, st) => `🔒 ${name} benutzt gerade: ${st}!`,
    stationLockLostToast: 'Stationssperre abgelaufen, bitte erneut tippen.',

    marketAllTab: '🛒 Alle',
    marketTitle: 'Nachbarschaftsmarkt',
    marketSubtitle: 'Gekaufte Zutaten landen direkt im gemeinsamen Kühlschrank.',
    marketStalls: {
      produce: { label: 'Gemüsestand', subtitle: 'Frisches Obst & Gemüse' },
      dairy: { label: 'Milch & Eier', subtitle: 'Frisch aus der Kühlung' },
      pantry: { label: 'Vorratsregal', subtitle: 'Pasta & Mehl' },
    },
    inFridgeCount: (n) => `Im Kühlschrank: ×${n}`,
    buying: 'Kauft...',
    buyOne: (price) => `+1 Kaufen · 🪙 ${price}`,
    buyQty: (qty, totalPrice) => `+${qty} Kaufen · 🪙 ${totalPrice}`,
    decreaseQtyAria: 'Menge verringern',
    increaseQtyAria: 'Menge erhöhen',
    notEnoughCoins: 'Nicht genug Münzen! Koche ein Gericht, um Münzen zu verdienen.',
    boughtToast: (name, qty = 1) =>
      qty > 1
        ? `${qty}× ${name} gekauft und in den Kühlschrank gelegt!`
        : `${name} gekauft und in den Kühlschrank gelegt!`,
    buyFailedToast: 'Kauf fehlgeschlagen.',
    pantrySupportText: 'Kasse und Kühlschrank sind fast leer! Hol dir ein gratis Hilfspaket.',
    pantrySupportBtn: '+50 Münzen',
    pantrySupportToast: '+50 Münzen Küchenhilfe erhalten!',

    fridgeTitle: 'Gemeinsamer Kühlschrank',
    fridgeSubtitle: 'Alle frischen und geschnittenen Zutaten synchronisieren in Echtzeit.',
    rawIngredients: 'Frische Zutaten',
    preppedIngredients: 'Vorbereitet (Bereit für den Herd)',
    chopHint: 'Auf dem Schneidebrett schneiden',
    fridgeCoopTip:
      '💡 Tipp: Einer kann am Schneidebrett schnippeln, während der andere am Herd kocht!',
    walkToMarketHint: '🛒 Gehe durch die Markttür links, um neue Zutaten einzukaufen.',

    choppingSelectSub: 'Wähle eine Zutat zum Schneiden',
    choppingActiveSub: (name) => `${name} schneiden — tippe im grünen Bereich!`,
    rawShort: (n) => `Roh: ×${n}`,
    readyShort: (n) => `Fertig: ×${n}`,
    chopBtn: 'Schneiden',
    noRawToChop: 'Keine rohen Zutaten mehr da. Gehe durch die Markttür zum Einkaufen.',
    chopGreat: 'Perfekter Schnitt! ✨',
    chopMiss: 'Im grünen Bereich tippen!',
    chopReadyPrompt: 'Tippe, wenn du bereit bist!',
    chopActionBtn: (done, total) => `🔪 SCHNEIDEN! (${done}/${total})`,
    saving: 'Speichert...',
    preppedToast: (icon, name) => `${icon} ${name} ist fertig!`,
    missingRawToast: 'Keine rohen Zutaten mehr vorhanden.',

    stoveSelectSub: 'Wähle ein Gericht zum Kochen',
    stoveActiveSub: (name) => `${name} kocht — halte die Hitze im goldenen Bereich!`,
    startCooking: '🔥 Kochen starten',
    prepareIngredients: 'Zutaten fehlen',
    stoveMarketHint:
      'Für fehlende Zutaten gehe durch die linke Tür in den Markt oder schneide Gemüse vor.',
    cookProgressLabel: (icon, name) => `${icon} ${name} Kochfortschritt`,
    stoveHeatLabel: 'Herdhitze',
    heatGolden: '✨ Perfekte Hitze!',
    heatLow: 'Zu kalt',
    heatHigh: 'Zu heiß!',
    holdFlameBtn: 'HITZE GEBEN (Halten)',
    nowActionBtn: (action) => `✨ JETZT ${action.toUpperCase()}! (+18%)`,
    waitingActionBtn: (action) => `Warte auf ${action}...`,
    cookedToast: (icon, name, coins) => `${icon} ${name} ist köstlich geworden! +${coins} Münzen`,
    missingIngredientsToast: 'Zutaten fehlen — Kochen abgebrochen.',

    recipeBookSubtitle: 'Echte Rezepte zum Nachkochen & „In echt gekocht“-Bestätigung',
    inGameCount: (n) => `Im Spiel: ${n}×`,
    irlCount: (n) => `In echt: ${n}×`,
    inGameIngredients: 'Zutaten im Spiel',
    rewardLabel: (coins) => `Belohnung: +🪙 ${coins}`,
    realLifeRecipeTitle: (name) => `Echtes Rezept — ${name}`,
    ingredientsHeading: 'Zutaten',
    stepsHeading: 'Zubereitung',
    chefTipHeading: 'Küchentipp:',
    madeItIrlTitle: 'In echt gekocht!',
    notePlaceholder: 'Kurze Erinnerung (optional)...',
    madeItAgainBtn: 'Nochmal gekocht (+30 🪙)',
    confirmedWaitingPartner: 'Bestätigt ✓ (Warte auf Partner)',
    confirmPartnerBtn: 'Ich bestätige auch (+50 🪙)',
    confirmFirstBtn: 'In echt gekocht! (+30 🪙)',
    bothConfirmedToast: (name) =>
      `🎉 Ihr habt ${name} beide in echt bestätigt! +50 Bonus-Münzen`,
    singleConfirmedToast: (name) =>
      `🍽️ ${name} als „In echt gekocht“ gespeichert! +30 Münzen`,

    partnerJoinedToast: (name) => `${name} ist beigetreten!`,
    partnerLeftToast: (name) => `${name} hat die Küche verlassen.`,

    characters: {
      bubu: { name: 'Bubu', tagline: 'Süßer Panda' },
      dudu: { name: 'Dudu', tagline: 'Kleiner Bär' },
      cat: { name: 'Katze', tagline: 'Tigerkatze' },
      dog: { name: 'Hund', tagline: 'Golden Welpe' },
      chick: { name: 'Küken', tagline: 'Flauschig Gelb' },
    },

    ingredients: {
      domates: 'Tomate',
      biber: 'Grüne Paprika',
      yumurta: 'Ei',
      mantar: 'Champignons',
      makarna: 'Pasta',
      krema: 'Sahne',
      cilek: 'Erdbeere',
      un: 'Weizenmehl',
      sut: 'Frische Milch',
      domates_dogranmis: 'Gewürfelte Tomaten',
      biber_dogranmis: 'Geschnittene Paprika',
      mantar_dilim: 'Champignonscheiben',
      cilek_dilim: 'Erdbeerscheiben',
      dish_menemen: 'Fertiges Menemen',
      dish_mantarli_makarna: 'Fertige Pilzpasta',
      dish_pankek: 'Fertige Pancakes',
    },

    recipes: {
      menemen: {
        name: 'Menemen',
        tagline: 'Türkischer Frühstücksklassiker — Tomaten & Paprika schneiden und anbraten.',
        cookActionLabel: 'Rühren',
        prepTime: '15 Min.',
        servings: '2 Personen',
        difficulty: 'Einfach',
        ingredients: [
          '3 reife mittelgroße Tomaten (geschält und gewürfelt)',
          '2 grüne Spitzpaprika (fein geschnitten)',
          '3 Eier',
          '2 EL Olivenöl + 1 TL Butter',
          '1 TL Salz, je ½ TL schwarzer Pfeffer & Chiliflocken',
        ],
        steps: [
          'Olivenöl und Butter in einer weiten Pfanne erhitzen und die Paprika 3–4 Minuten weich dünsten.',
          'Tomatenwürfel dazugeben und zugedeckt 6–7 Minuten sanft köcheln lassen.',
          'Mit Salz, Pfeffer und Chiliflocken abschmecken.',
          'Die Eier direkt in die Pfanne schlagen und sanft unterheben, ca. 2 Minuten cremig stocken lassen.',
          'Sofort heiß mit frischem Brot servieren.',
        ],
        chefTip:
          'Erst das Eiweiß leicht stocken lassen und dann das Eigelb vorsichtig einrühren — so wird es herrlich saftig.',
      },
      mantarli_makarna: {
        name: 'Cremige Pilzpasta',
        tagline: 'Samtige Pilz-Sahne-Soße — Champignons schneiden und mit Pasta vermengen.',
        cookActionLabel: 'Schwenken',
        prepTime: '25 Min.',
        servings: '2 Personen',
        difficulty: 'Mittel',
        ingredients: [
          '250 g Penne oder Tagliatelle',
          '250 g frische Champignons (geputzt und in Scheiben)',
          '200 ml Kochsahne',
          '2 Knoblauchzehen (fein gehackt)',
          '1 EL Butter + 1 EL Olivenöl',
          '½ Kelle Pastawasser, Salz, frisch gemahlener Pfeffer, optional Parmesan',
        ],
        steps: [
          'Pasta in reichlich Salzwasser 1 Minute kürzer als angegeben (al dente) kochen; ½ Kelle Kochwasser aufheben.',
          'Butter und Öl stark erhitzen und Champignons goldbraun anbraten.',
          'Knoblauch 30 Sekunden mitbraten, dann mit Sahne ablöschen und 3 Minuten sanft einkochen.',
          'Pasta und etwas Pastawasser in die Pfanne geben und 1–2 Minuten cremig schwenken.',
          'Mit Pfeffer und Parmesan direkt servieren.',
        ],
        chefTip:
          'Champignons nicht waschen, sondern trocken abreiben und heiß anbraten — so bräunen sie aromatisch statt zu verwässern.',
      },
      pankek: {
        name: 'Erdbeer-Pancakes',
        tagline: 'Fluffige süße Pause — Erdbeeren schneiden und Pancakes goldbraun wenden.',
        cookActionLabel: 'Wenden',
        prepTime: '20 Min.',
        servings: '2 Personen',
        difficulty: 'Einfach',
        ingredients: [
          '150 g Weizenmehl',
          '200 ml Milch',
          '1 Ei',
          '2 EL Zucker + 1 Pck. Vanillezucker + 1 TL Backpulver',
          '1 EL neutrales Öl + 1 Schale geschnittene Erdbeeren',
        ],
        steps: [
          'Ei und Zucker schaumig schlagen; Milch und Öl einrühren.',
          'Mehl, Backpulver und Vanillezucker dazugeben und zu einem glatten Teig verrühren.',
          'Beschichtete Pfanne leicht einfetten und bei mittlerer Hitze kleine Teigkreise ausbacken.',
          'Sobald Bläschen an der Oberfläche erscheinen, wenden und 1 weitere Minute goldbraun backen.',
          'Mit frischen Erdbeerscheiben und Honig oder Ahornsirup stapeln und genießen.',
        ],
        chefTip:
          'Den Teig nur kurz verrühren und 5 Minuten ruhen lassen — das macht die Pancakes besonders luftig.',
      },
    },
  },
};

export function getTranslations(lang: Language): TranslationBundle {
  return TRANSLATIONS[lang];
}
