// i18n.js — Shared translations for Radio Map (web) and ESP32-P4 Radio Alarm Clock (firmware).
// Firmware headers (src/i18n.h, src/i18n.cpp) are generated directly from this file via
// tools/build_i18n_and_fonts.py so both platforms stay in sync.
(function (root) {
    'use strict';

    const availableLanguages = [
        {code: "en", name: "English"},
        {code: "fr", name: "Français"},
        {code: "es", name: "Español"},
        {code: "de", name: "Deutsch"},
        {code: "it", name: "Italiano"},
        {code: "nl", name: "Nederlands"},
        {code: "pt", name: "Português"},
        {code: "ru", name: "Русский"},
        {code: "ja", name: "日本語"},
        {code: "zh", name: "中文"},
        {code: "ko", name: "한국어"},
        {code: "ar", name: "العربية", rtl: true},
        {code: "hi", name: "हिन्दी"},
        {code: "id", name: "Bahasa Indonesia"},
        {code: "tr", name: "Türkçe"},
        {code: "pl", name: "Polski"},
        {code: "sv", name: "Svenska"},
        {code: "da", name: "Dansk"},
        {code: "no", name: "Norsk"},
        {code: "cs", name: "Čeština"},
        {code: "hu", name: "Magyar"},
        {code: "vi", name: "Tiếng Việt"},
        {code: "uk", name: "Українська"},
        {code: "el", name: "Ελληνικά"},
        {code: "ro", name: "Română"},
        {code: "th", name: "ไทย"},
        {code: "fi", name: "Suomi"}
    ];

    const translations = {
        palette: {
            en: "Palette", fr: "Palette", es: "Paleta", de: "Palette", it: "Tavolozza",
            nl: "Palet", pt: "Paleta", ru: "Палитра", ja: "パレット", zh: "调色板",
            ko: "팔레트", ar: "لوحة الألوان", hi: "पैलेट", id: "Palet", tr: "Palet",
            pl: "Paleta", sv: "Palett", da: "Palette", no: "Palett", cs: "Paleta",
            hu: "Paletta", vi: "Bảng màu", uk: "Палітра", el: "Παλέτα", ro: "Paletă",
            th: "ชุดสี", fi: "Paletti"
        },
        language_label: {
            en: "Language", fr: "Langue", es: "Idioma", de: "Sprache", it: "Lingua",
            nl: "Taal", pt: "Idioma", ru: "Язык", ja: "言語", zh: "语言",
            ko: "언어", ar: "اللغة", hi: "भाषा", id: "Bahasa", tr: "Dil",
            pl: "Język", sv: "Språk", da: "Sprog", no: "Språk", cs: "Jazyk",
            hu: "Nyelv", vi: "Ngôn ngữ", uk: "Мова", el: "Γλώσσα", ro: "Limbă",
            th: "ภาษา", fi: "Kieli"
        },
        settings: {
            en: "Settings", fr: "Paramètres", es: "Ajustes", de: "Einstellungen", it: "Impostazioni",
            nl: "Instellingen", pt: "Configurações", ru: "Настройки", ja: "設定", zh: "设置",
            ko: "설정", ar: "الإعدادات", hi: "सेटिंग्स", id: "Pengaturan", tr: "Ayarlar",
            pl: "Ustawienia", sv: "Inställningar", da: "Indstillinger", no: "Innstillinger", cs: "Nastavení",
            hu: "Beállítások", vi: "Cài đặt", uk: "Налаштування", el: "Ρυθμίσεις", ro: "Setări",
            th: "การตั้งค่า", fi: "Asetukset"
        },
        back: {
            en: "Back", fr: "Retour", es: "Atrás", de: "Zurück", it: "Indietro",
            nl: "Terug", pt: "Voltar", ru: "Назад", ja: "戻る", zh: "返回",
            ko: "뒤로", ar: "رجوع", hi: "वापस", id: "Kembali", tr: "Geri",
            pl: "Wstecz", sv: "Tillbaka", da: "Tilbage", no: "Tilbake", cs: "Zpět",
            hu: "Vissza", vi: "Quay lại", uk: "Назад", el: "Πίσω", ro: "Înapoi",
            th: "กลับ", fi: "Takaisin"
        },
        cancel: {
            en: "Cancel", fr: "Annuler", es: "Cancelar", de: "Abbrechen", it: "Annulla",
            nl: "Annuleren", pt: "Cancelar", ru: "Отмена", ja: "キャンセル", zh: "取消",
            ko: "취소", ar: "إلغاء", hi: "रद्द करें", id: "Batal", tr: "İptal",
            pl: "Anuluj", sv: "Avbryt", da: "Annuller", no: "Avbryt", cs: "Zrušit",
            hu: "Mégse", vi: "Hủy", uk: "Скасувати", el: "Ακύρωση", ro: "Anulare",
            th: "ยกเลิก", fi: "Peruuta"
        },
        save_and_back: {
            en: "Save & Back", fr: "Enregistrer", es: "Guardar y volver", de: "Speichern", it: "Salva e torna",
            nl: "Opslaan", pt: "Salvar e voltar", ru: "Сохранить", ja: "保存して戻る", zh: "保存并返回",
            ko: "저장 후 뒤로", ar: "حفظ ورجوع", hi: "सहेजें और वापस", id: "Simpan & Kembali", tr: "Kaydet ve Dön",
            pl: "Zapisz i wróć", sv: "Spara & tillbaka", da: "Gem og tilbage", no: "Lagre og tilbake", cs: "Uložit a zpět",
            hu: "Mentés és vissza", vi: "Lưu & Quay lại", uk: "Зберегти", el: "Αποθήκευση", ro: "Salvează",
            th: "บันทึกและกลับ", fi: "Tallenna"
        },
        on: {
            en: "ON", fr: "ACTIF", es: "SÍ", de: "EIN", it: "ON",
            nl: "AAN", pt: "LIG.", ru: "ВКЛ", ja: "オン", zh: "开",
            ko: "켜짐", ar: "تشغيل", hi: "चालू", id: "NYALA", tr: "AÇIK",
            pl: "WŁ", sv: "PÅ", da: "TIL", no: "PÅ", cs: "ZAP",
            hu: "BE", vi: "BẬT", uk: "УВІМК", el: "ΝΑΙ", ro: "PORNIT",
            th: "เปิด", fi: "PÄÄLLÄ"
        },
        off: {
            en: "OFF", fr: "INACTIF", es: "NO", de: "AUS", it: "OFF",
            nl: "UIT", pt: "DESL.", ru: "ВЫКЛ", ja: "オフ", zh: "关",
            ko: "꺼짐", ar: "إيقاف", hi: "बंद", id: "MATI", tr: "KAPALI",
            pl: "WYŁ", sv: "AV", da: "FRA", no: "AV", cs: "VYP",
            hu: "KI", vi: "TẮT", uk: "ВИМК", el: "ΟΧΙ", ro: "OPRIT",
            th: "ปิด", fi: "POIS"
        },
        never: {
            en: "Never", fr: "Jamais", es: "Nunca", de: "Nie", it: "Mai",
            nl: "Nooit", pt: "Nunca", ru: "Никогда", ja: "しない", zh: "从不",
            ko: "안 함", ar: "أبداً", hi: "कभी नहीं", id: "Tidak pernah", tr: "Asla",
            pl: "Nigdy", sv: "Aldrig", da: "Aldrig", no: "Aldri", cs: "Nikdy",
            hu: "Soha", vi: "Không bao giờ", uk: "Ніколи", el: "Ποτέ", ro: "Niciodată",
            th: "ไม่เลย", fi: "Ei koskaan"
        },
        alarm: {
            en: "Alarm", fr: "Alarme", es: "Alarma", de: "Wecker", it: "Sveglia",
            nl: "Wekker", pt: "Alarme", ru: "Будильник", ja: "アラーム", zh: "闹钟",
            ko: "알람", ar: "المنبه", hi: "अलार्म", id: "Alarm", tr: "Alarm",
            pl: "Alarm", sv: "Alarm", da: "Alarm", no: "Alarm", cs: "Budík",
            hu: "Ébresztő", vi: "Báo thức", uk: "Будильник", el: "Ξυπνητήρι", ro: "Alarmă",
            th: "นาฬิกาปลุก", fi: "Herätys"
        },
        tap_to_edit: {
            en: "tap to edit", fr: "toucher pour éditer", es: "toca para editar", de: "zum Ändern tippen", it: "tocca per modificare",
            nl: "tik om te bewerken", pt: "toque para editar", ru: "нажмите для правки", ja: "タップして編集", zh: "点击编辑",
            ko: "탭하여 편집", ar: "انقر للتعديل", hi: "संपादन के लिए छुएं", id: "ketuk untuk edit", tr: "düzenlemek için dokun",
            pl: "dotknij, aby edytować", sv: "tryck för att ändra", da: "tryk for at redigere", no: "trykk for å endre", cs: "klepnutím upravte",
            hu: "érintse a szerkesztéshez", vi: "chạm để sửa", uk: "торкніться для змін", el: "πατήστε για αλλαγή", ro: "atingeți pt. editare",
            th: "แตะเพื่อแก้ไข", fi: "muokkaa napauttamalla"
        },
        hours: {
            en: "Hours", fr: "Heures", es: "Horas", de: "Stunden", it: "Ore",
            nl: "Uren", pt: "Horas", ru: "Часы", ja: "時", zh: "小时",
            ko: "시", ar: "الساعات", hi: "घंटे", id: "Jam", tr: "Saat",
            pl: "Godziny", sv: "Timmar", da: "Timer", no: "Timer", cs: "Hodiny",
            hu: "Óra", vi: "Giờ", uk: "Години", el: "Ώρες", ro: "Ore",
            th: "ชั่วโมง", fi: "Tunnit"
        },
        minutes: {
            en: "Minutes", fr: "Minutes", es: "Minutos", de: "Minuten", it: "Minuti",
            nl: "Minuten", pt: "Minutos", ru: "Минуты", ja: "分", zh: "分钟",
            ko: "분", ar: "الدقائق", hi: "मिनट", id: "Menit", tr: "Dakika",
            pl: "Minuty", sv: "Minuter", da: "Minutter", no: "Minutter", cs: "Minuty",
            hu: "Perc", vi: "Phút", uk: "Хвилини", el: "Λεπτά", ro: "Minute",
            th: "นาที", fi: "Minuutit"
        },
        alarm_volume: {
            en: "Alarm Volume", fr: "Volume d'alarme", es: "Volumen de alarma", de: "Weckerlautstärke", it: "Volume sveglia",
            nl: "Wekkervolume", pt: "Volume do alarme", ru: "Громкость будильника", ja: "アラーム音量", zh: "闹钟音量",
            ko: "알람 음량", ar: "صوت المنبه", hi: "अलार्म ध्वनि", id: "Volume Alarm", tr: "Alarm Sesi",
            pl: "Głośność alarmu", sv: "Alarmvolym", da: "Alarmlydstyrke", no: "Alarmvolum", cs: "Hlasitost budíku",
            hu: "Ébresztő hangereje", vi: "Âm lượng báo thức", uk: "Гучність будильника", el: "Ένταση ξυπνητηριού", ro: "Volum alarmă",
            th: "ระดับเสียงปลุก", fi: "Herätyksen voimakkuus"
        },
        volume: {
            en: "Volume", fr: "Volume", es: "Volumen", de: "Lautstärke", it: "Volume",
            nl: "Volume", pt: "Volume", ru: "Громкость", ja: "音量", zh: "音量",
            ko: "음량", ar: "مستوى الصوت", hi: "ध्वनि", id: "Volume", tr: "Ses",
            pl: "Głośność", sv: "Volym", da: "Lydstyrke", no: "Volum", cs: "Hlasitost",
            hu: "Hangerő", vi: "Âm lượng", uk: "Гучність", el: "Ένταση", ro: "Volum",
            th: "ระดับเสียง", fi: "Voimakkuus"
        },
        buffer: {
            en: "Buffer", fr: "Tampon", es: "Búfer", de: "Puffer", it: "Buffer",
            nl: "Buffer", pt: "Buffer", ru: "Буфер", ja: "バッファ", zh: "缓冲",
            ko: "버퍼", ar: "التخزين المؤقت", hi: "बफर", id: "Buffer", tr: "Tampon",
            pl: "Bufor", sv: "Buffert", da: "Buffer", no: "Buffer", cs: "Vyrovnávací paměť",
            hu: "Puffer", vi: "Bộ đệm", uk: "Буфер", el: "Ενδιάμεση μνήμη", ro: "Buffer",
            th: "บัฟเฟอร์", fi: "Puskuri"
        },
        nothing_playing: {
            en: "Nothing playing", fr: "Aucune lecture", es: "Nada sonando", de: "Nichts wird gespielt", it: "Nulla in riproduzione",
            nl: "Niets aan het spelen", pt: "Nada tocando", ru: "Ничего не играет", ja: "再生停止中", zh: "未在播放",
            ko: "재생 중인 항목 없음", ar: "لا يوجد تشغيل حالياً", hi: "कुछ नहीं चल रहा", id: "Tidak ada yang diputar", tr: "Hiçbir şey çalmıyor",
            pl: "Nic nie gra", sv: "Inget spelas", da: "Intet afspilles", no: "Ingenting spiller", cs: "Nic nehraje",
            hu: "Semmi nem szól", vi: "Không có gì đang phát", uk: "Нічого не грає", el: "Τίποτα δεν παίζει", ro: "Nimic nu se redă",
            th: "ไม่ได้เล่นสถานีใด", fi: "Ei toistoa"
        },
        pick_station_hint: {
            en: "Tap the globe, a list, or search", fr: "Touchez le globe, une liste ou recherchez", es: "Toca el globo, una lista o busca", de: "Globus, Liste oder Suche antippen", it: "Tocca il globo, un elenco o cerca",
            nl: "Tik op de wereldbol, lijst of zoek", pt: "Toque no globo, lista ou busque", ru: "Выберите карту, список или поиск", ja: "地図、リスト、検索から選択", zh: "点击地图、列表或搜索",
            ko: "지구본, 목록 또는 검색을 탭하세요", ar: "اختر الخريطة أو قائمة أو ابحث", hi: "ग्लोब, सूची या खोज चुनें", id: "Ketuk peta, daftar, atau cari", tr: "Harita, liste veya aramaya dokunun",
            pl: "Dotknij globus, listę lub szukaj", sv: "Tryck på globen, lista eller sök", da: "Tryk på globus, liste eller søg", no: "Trykk på globus, liste eller søk", cs: "Klepněte na mapu, seznam nebo hledání",
            hu: "Érintse a földgömböt, listát vagy keresést", vi: "Chạm quả địa cầu, danh sách hoặc tìm", uk: "Торкніться глобуса, списку або пошуку", el: "Πατήστε χάρτη, λίστα ή αναζήτηση", ro: "Atingeți globul, o listă sau căutați",
            th: "แตะแผนที่ รายการ หรือค้นหา", fi: "Napauta karttaa, listaa tai hakua"
        },
        stopped: {
            en: "Stopped", fr: "Arrêté", es: "Detenido", de: "Gestoppt", it: "Fermato",
            nl: "Gestopt", pt: "Parado", ru: "Остановлено", ja: "停止中", zh: "已停止",
            ko: "정지됨", ar: "متوقف", hi: "रुका हुआ", id: "Berhenti", tr: "Durduruldu",
            pl: "Zatrzymano", sv: "Stoppad", da: "Stoppet", no: "Stoppet", cs: "Zastaveno",
            hu: "Leállítva", vi: "Đã dừng", uk: "Зупинено", el: "Σταματημένο", ro: "Oprit",
            th: "หยุดแล้ว", fi: "Pysäytetty"
        },
        reconnecting_wifi: {
            en: "Reconnecting Wi-Fi", fr: "Reconnexion Wi-Fi", es: "Reconectando Wi-Fi", de: "Wi-Fi wird verbunden", it: "Riconnessione Wi-Fi",
            nl: "Wi-Fi opnieuw verbinden", pt: "Reconectando Wi-Fi", ru: "Переподключение Wi-Fi", ja: "Wi-Fi再接続中", zh: "正在重连 Wi-Fi",
            ko: "Wi-Fi 재연결 중", ar: "إعادة الاتصال بالواي فاي", hi: "Wi-Fi फिर से जुड़ रहा है", id: "Menyambung ulang Wi-Fi", tr: "Wi-Fi yeniden bağlanıyor",
            pl: "Ponowne łączenie z Wi-Fi", sv: "Återansluter Wi-Fi", da: "Genopretter Wi-Fi", no: "Kobler til Wi-Fi igjen", cs: "Připojování k Wi-Fi",
            hu: "Wi-Fi újracsatlakozás", vi: "Đang kết nối lại Wi-Fi", uk: "Перепідключення Wi-Fi", el: "Επανασύνδεση Wi-Fi", ro: "Reconectare Wi-Fi",
            th: "กำลังเชื่อมต่อ Wi-Fi ใหม่", fi: "Yhdistetään Wi-Fi-verkkoon"
        },
        search: {
            en: "Search", fr: "Rechercher", es: "Buscar", de: "Suchen", it: "Cerca",
            nl: "Zoeken", pt: "Buscar", ru: "Поиск", ja: "検索", zh: "搜索",
            ko: "검색", ar: "بحث", hi: "खोजें", id: "Cari", tr: "Ara",
            pl: "Szukaj", sv: "Sök", da: "Søg", no: "Søk", cs: "Hledat",
            hu: "Keresés", vi: "Tìm kiếm", uk: "Пошук", el: "Αναζήτηση", ro: "Căutare",
            th: "ค้นหา", fi: "Haku"
        },
        search_placeholder: {
            en: "Station, genre or tag… (e.g. metal, hip-hop, jazz)", fr: "Station, genre ou tag… (ex. jazz, rock)", es: "Emisora, género o etiqueta… (ej. jazz, rock)", de: "Sender, Genre oder Tag… (z. B. Jazz, Rock)", it: "Stazione, genere o tag… (es. jazz, rock)",
            nl: "Zender, genre of tag… (bijv. jazz, rock)", pt: "Estação, gênero ou tag… (ex. jazz, rock)", ru: "Станция, жанр или тег… (напр. джаз, рок)", ja: "局名、ジャンル、タグ… (例: jazz, rock)", zh: "电台、流派或标签…（如 jazz、rock）",
            ko: "방송국, 장르 또는 태그… (예: jazz, rock)", ar: "محطة أو نوع أو وسم… (مثل jazz, rock)", hi: "स्टेशन, शैली या टैग… (जैसे jazz, rock)", id: "Stasiun, genre, atau tag… (mis. jazz, rock)", tr: "İstasyon, tür veya etiket… (örn. jazz, rock)",
            pl: "Stacja, gatunek lub tag… (np. jazz, rock)", sv: "Station, genre eller tagg… (t.ex. jazz, rock)", da: "Station, genre eller tag… (f.eks. jazz, rock)", no: "Stasjon, sjanger eller tagg… (f.eks. jazz, rock)", cs: "Stanice, žánr nebo štítek… (např. jazz, rock)",
            hu: "Állomás, műfaj vagy címke… (pl. jazz, rock)", vi: "Đài, thể loại hoặc thẻ… (vd: jazz, rock)", uk: "Станція, жанр або тег… (напр. джаз, рок)", el: "Σταθμός, είδος ή ετικέτα… (π.χ. jazz, rock)", ro: "Stație, gen sau etichetă… (ex. jazz, rock)",
            th: "สถานี แนวเพลง หรือแท็ก… (เช่น jazz, rock)", fi: "Asema, tyyli tai tunniste… (esim. jazz, rock)"
        },
        tap_station_name: {
            en: "Tap to type a station name...", fr: "Touchez pour saisir un nom...", es: "Toca para escribir un nombre...", de: "Tippen für Sendernamen...", it: "Tocca per scrivere un nome...",
            nl: "Tik om een zendernaam te typen...", pt: "Toque para digitar um nome...", ru: "Нажмите для ввода названия...", ja: "タップして局名を入力...", zh: "点击输入电台名称...",
            ko: "탭하여 방송국 이름 입력...", ar: "انقر لكتابة اسم المحطة...", hi: "स्टेशन का नाम लिखने के लिए छुएं...", id: "Ketuk untuk mengetik nama stasiun...", tr: "İstasyon adı yazmak için dokunun...",
            pl: "Dotknij, aby wpisać nazwę...", sv: "Tryck för att skriva namn...", da: "Tryk for at skrive navn...", no: "Trykk for å skrive navn...", cs: "Klepněte pro zadání názvu...",
            hu: "Érintse név beírásához...", vi: "Chạm để nhập tên đài...", uk: "Торкніться для введення назви...", el: "Πατήστε για όνομα σταθμού...", ro: "Atingeți pentru a scrie numele...",
            th: "แตะเพื่อพิมพ์ชื่อสถานี...", fi: "Kirjoita aseman nimi..."
        },
        country: {
            en: "Country", fr: "Pays", es: "País", de: "Land", it: "Paese",
            nl: "Land", pt: "País", ru: "Страна", ja: "国", zh: "国家",
            ko: "국가", ar: "البلد", hi: "देश", id: "Negara", tr: "Ülke",
            pl: "Kraj", sv: "Land", da: "Land", no: "Land", cs: "Země",
            hu: "Ország", vi: "Quốc gia", uk: "Країна", el: "Χώρα", ro: "Țară",
            th: "ประเทศ", fi: "Maa"
        },
        any_country: {
            en: "Any Country", fr: "Tous les pays", es: "Cualquier país", de: "Alle Länder", it: "Ogni paese",
            nl: "Alle landen", pt: "Qualquer país", ru: "Любая страна", ja: "すべての国", zh: "所有国家",
            ko: "모든 국가", ar: "أي بلد", hi: "कोई भी देश", id: "Semua Negara", tr: "Tüm Ülkeler",
            pl: "Dowolny kraj", sv: "Alla länder", da: "Alle lande", no: "Alle land", cs: "Jakákoli země",
            hu: "Bármely ország", vi: "Mọi quốc gia", uk: "Будь-яка країна", el: "Κάθε χώρα", ro: "Orice țară",
            th: "ทุกประเทศ", fi: "Kaikki maat"
        },
        any_language: {
            en: "Any Language", fr: "Toutes les langues", es: "Cualquier idioma", de: "Alle Sprachen", it: "Ogni lingua",
            nl: "Alle talen", pt: "Qualquer idioma", ru: "Любой язык", ja: "すべての言語", zh: "所有语言",
            ko: "모든 언어", ar: "أي لغة", hi: "कोई भी भाषा", id: "Semua Bahasa", tr: "Tüm Diller",
            pl: "Dowolny język", sv: "Alla språk", da: "Alle sprog", no: "Alle språk", cs: "Jakýkoli jazyk",
            hu: "Bármely nyelv", vi: "Mọi ngôn ngữ", uk: "Будь-яка мова", el: "Κάθε γλώσσα", ro: "Orice limbă",
            th: "ทุกภาษา", fi: "Kaikki kielet"
        },
        play_all: {
            en: "Play All", fr: "Tout lire", es: "Reproducir todo", de: "Alle abspielen", it: "Riproduci tutto",
            nl: "Alles afspelen", pt: "Tocar tudo", ru: "Играть все", ja: "すべて再生", zh: "全部播放",
            ko: "모두 재생", ar: "تشغيل الكل", hi: "सभी चलाएं", id: "Putar Semua", tr: "Tümünü Çal",
            pl: "Odtwórz wszystko", sv: "Spela alla", da: "Afspil alle", no: "Spill alle", cs: "Přehrát vše",
            hu: "Összes lejátszása", vi: "Phát tất cả", uk: "Грати всі", el: "Αναπαραγωγή όλων", ro: "Redă tot",
            th: "เล่นทั้งหมด", fi: "Toista kaikki"
        },
        source: {
            en: "Source", fr: "Source", es: "Fuente", de: "Quelle", it: "Sorgente",
            nl: "Bron", pt: "Fonte", ru: "Источник", ja: "ソース", zh: "来源",
            ko: "소스", ar: "المصدر", hi: "स्रोत", id: "Sumber", tr: "Kaynak",
            pl: "Źródło", sv: "Källa", da: "Kilde", no: "Kilde", cs: "Zdroj",
            hu: "Forrás", vi: "Nguồn", uk: "Джерело", el: "Πηγή", ro: "Sursă",
            th: "แหล่งข้อมูล", fi: "Lähde"
        },
        play_preview: {
            en: "Play Preview", fr: "Écouter", es: "Vista previa", de: "Vorschau", it: "Anteprima",
            nl: "Voorbeeld", pt: "Prévia", ru: "Прослушать", ja: "試聴", zh: "试听",
            ko: "미리 듣기", ar: "معاينة", hi: "पूर्वावलोकन", id: "Pratinjau", tr: "Önizle",
            pl: "Podgląd", sv: "Förhandsvisning", da: "Forhåndsvis", no: "Forhåndsvis", cs: "Náhled",
            hu: "Előnézet", vi: "Nghe thử", uk: "Прослухати", el: "Προεπισκόπηση", ro: "Previzualizare",
            th: "ฟังตัวอย่าง", fi: "Esikuuntele"
        },
        stop: {
            en: "Stop", fr: "Arrêter", es: "Detener", de: "Stopp", it: "Stop",
            nl: "Stop", pt: "Parar", ru: "Стоп", ja: "停止", zh: "停止",
            ko: "정지", ar: "إيقاف", hi: "रोकें", id: "Berhenti", tr: "Durdur",
            pl: "Stop", sv: "Stopp", da: "Stop", no: "Stopp", cs: "Stop",
            hu: "Stop", vi: "Dừng", uk: "Стоп", el: "Διακοπή", ro: "Stop",
            th: "หยุด", fi: "Pysäytä"
        },
        add_to_list: {
            en: "Add to List", fr: "Ajouter", es: "Añadir a lista", de: "Zur Liste", it: "Aggiungi",
            nl: "Toevoegen", pt: "Adicionar", ru: "В избранное", ja: "リストに追加", zh: "添加到列表",
            ko: "목록에 추가", ar: "إضافة للقائمة", hi: "सूची में जोड़ें", id: "Tambah ke Daftar", tr: "Listeye Ekle",
            pl: "Dodaj do listy", sv: "Lägg till", da: "Tilføj", no: "Legg til", cs: "Přidat",
            hu: "Hozzáadás", vi: "Thêm vào danh sách", uk: "Додати", el: "Προσθήκη", ro: "Adaugă",
            th: "เพิ่มในรายการ", fi: "Lisää listaan"
        },
        likes: {
            en: "Likes", fr: "Favoris", es: "Favoritos", de: "Favoriten", it: "Preferiti",
            nl: "Favorieten", pt: "Favoritos", ru: "Избранное", ja: "お気に入り", zh: "收藏",
            ko: "즐겨찾기", ar: "المفضلة", hi: "पसंदीदा", id: "Favorit", tr: "Favoriler",
            pl: "Ulubione", sv: "Favoriter", da: "Favoritter", no: "Favoritter", cs: "Oblíbené",
            hu: "Kedvencek", vi: "Yêu thích", uk: "Улюблені", el: "Αγαπημένα", ro: "Favorite",
            th: "ถูกใจ", fi: "Suosikit"
        },
        edit_slots: {
            en: "Edit Slots", fr: "Modifier", es: "Editar ranuras", de: "Plätze ändern", it: "Modifica slot",
            nl: "Slots bewerken", pt: "Editar slots", ru: "Изменить слоты", ja: "スロット編集", zh: "编辑频道",
            ko: "슬롯 편집", ar: "تعديل القنوات", hi: "स्लॉट संपादित करें", id: "Edit Slot", tr: "Yuvaları Düzenle",
            pl: "Edytuj sloty", sv: "Ändra platser", da: "Rediger pladser", no: "Rediger plasser", cs: "Upravit sloty",
            hu: "Helyek szerkesztése", vi: "Sửa danh sách", uk: "Редагувати", el: "Επεξεργασία", ro: "Editează",
            th: "แก้ไขช่อง", fi: "Muokkaa paikkoja"
        },
        stations: {
            en: "Stations", fr: "Stations", es: "Emisoras", de: "Sender", it: "Stazioni",
            nl: "Zenders", pt: "Estações", ru: "Станции", ja: "放送局", zh: "电台",
            ko: "방송국", ar: "المحطات", hi: "स्टेशन", id: "Stasiun", tr: "İstasyonlar",
            pl: "Stacje", sv: "Stationer", da: "Stationer", no: "Stasjoner", cs: "Stanice",
            hu: "Állomások", vi: "Đài phát thanh", uk: "Станції", el: "Σταθμοί", ro: "Stații",
            th: "สถานี", fi: "Asemat"
        },
        prev: {
            en: "Prev", fr: "Préc.", es: "Ant.", de: "Zurück", it: "Prec.",
            nl: "Vorige", pt: "Ant.", ru: "Назад", ja: "前へ", zh: "上一页",
            ko: "이전", ar: "السابق", hi: "पिछला", id: "Seb.", tr: "Önceki",
            pl: "Poprz.", sv: "Föreg.", da: "Forrige", no: "Forrige", cs: "Předch.",
            hu: "Előző", vi: "Trước", uk: "Попер.", el: "Προηγ.", ro: "Înapoi",
            th: "ก่อนหน้า", fi: "Edell."
        },
        next: {
            en: "Next", fr: "Suiv.", es: "Sig.", de: "Weiter", it: "Succ.",
            nl: "Volgende", pt: "Próx.", ru: "Далее", ja: "次へ", zh: "下一页",
            ko: "다음", ar: "التالي", hi: "अगला", id: "Ber.", tr: "Sonraki",
            pl: "Nast.", sv: "Nästa", da: "Næste", no: "Neste", cs: "Další",
            hu: "Következő", vi: "Tiếp", uk: "Далі", el: "Επόμ.", ro: "Înainte",
            th: "ถัดไป", fi: "Seur."
        },
        remove: {
            en: "Remove", fr: "Supprimer", es: "Quitar", de: "Entfernen", it: "Rimuovi",
            nl: "Verwijder", pt: "Remover", ru: "Удалить", ja: "削除", zh: "删除",
            ko: "삭제", ar: "حذف", hi: "हटाएं", id: "Hapus", tr: "Kaldır",
            pl: "Usuń", sv: "Ta bort", da: "Fjern", no: "Fjern", cs: "Odebrat",
            hu: "Eltávolítás", vi: "Xóa", uk: "Видалити", el: "Αφαίρεση", ro: "Șterge",
            th: "ลบ", fi: "Poista"
        },
        sure: {
            en: "Sure?", fr: "Sûr ?", es: "¿Seguro?", de: "Sicher?", it: "Sicuro?",
            nl: "Zeker?", pt: "Certeza?", ru: "Точно?", ja: "確認?", zh: "确定?",
            ko: "확인?", ar: "متأكد؟", hi: "पक्का?", id: "Yakin?", tr: "Emin misin?",
            pl: "Na pewno?", sv: "Säker?", da: "Sikker?", no: "Sikker?", cs: "Jistě?",
            hu: "Biztos?", vi: "Chắc chắn?", uk: "Точно?", el: "Σίγουρα;", ro: "Sigur?",
            th: "แน่ใจ?", fi: "Varma?"
        },
        empty: {
            en: "(empty)", fr: "(vide)", es: "(vacío)", de: "(leer)", it: "(vuoto)",
            nl: "(leeg)", pt: "(vazio)", ru: "(пусто)", ja: "(空)", zh: "(空)",
            ko: "(비어 있음)", ar: "(فارغ)", hi: "(खाली)", id: "(kosong)", tr: "(boş)",
            pl: "(puste)", sv: "(tom)", da: "(tom)", no: "(tom)", cs: "(prázdné)",
            hu: "(üres)", vi: "(trống)", uk: "(порожньо)", el: "(κενό)", ro: "(gol)",
            th: "(ว่าง)", fi: "(tyhjä)"
        },
        trending: {
            en: "Trending", fr: "Tendances", es: "Tendencias", de: "Beliebt", it: "Di tendenza",
            nl: "Trending", pt: "Em alta", ru: "В тренде", ja: "急上昇", zh: "热门",
            ko: "인기 급상승", ar: "الرائج", hi: "ट्रेंडिंग", id: "Tren", tr: "Trendler",
            pl: "Na czasie", sv: "Trendar", da: "Trending", no: "Trender", cs: "Trendy",
            hu: "Felkapott", vi: "Thịnh hành", uk: "У тренді", el: "Δημοφιλή", ro: "Tendințe",
            th: "กำลังมาแรง", fi: "Trendaavat"
        },
        suggested: {
            en: "Suggested", fr: "Suggéré", es: "Sugerido", de: "Empfohlen", it: "Consigliati",
            nl: "Aanbevolen", pt: "Sugerido", ru: "Подборка", ja: "おすすめ", zh: "推荐",
            ko: "추천", ar: "مقترح", hi: "सुझाए गए", id: "Disarankan", tr: "Önerilen",
            pl: "Sugerowane", sv: "Förslag", da: "Foreslået", no: "Foreslått", cs: "Doporučené",
            hu: "Ajánlott", vi: "Gợi ý", uk: "Рекомендовані", el: "Προτεινόμενα", ro: "Sugerate",
            th: "แนะนำ", fi: "Ehdotetut"
        },
        similar: {
            en: "Similar", fr: "Similaires", es: "Similares", de: "Ähnliche", it: "Simili",
            nl: "Vergelijkbaar", pt: "Similares", ru: "Похожие", ja: "似ている局", zh: "相似",
            ko: "유사한 방송", ar: "مشابهة", hi: "समान", id: "Serupa", tr: "Benzer",
            pl: "Podobne", sv: "Liknande", da: "Lignende", no: "Lignende", cs: "Podobné",
            hu: "Hasonló", vi: "Tương tự", uk: "Схожі", el: "Παρόμοια", ro: "Similare",
            th: "คล้ายกัน", fi: "Samankaltaiset"
        },
        for_you: {
            en: "For You", fr: "Pour vous", es: "Para ti", de: "Für dich", it: "Per te",
            nl: "Voor jou", pt: "Para você", ru: "Для вас", ja: "あなた向け", zh: "为你推荐",
            ko: "맞춤 추천", ar: "لك", hi: "आपके लिए", id: "Untuk Anda", tr: "Senin İçin",
            pl: "Dla Ciebie", sv: "För dig", da: "Til dig", no: "For deg", cs: "Pro vás",
            hu: "Neked", vi: "Dành cho bạn", uk: "Для вас", el: "Για εσάς", ro: "Pentru tine",
            th: "สำหรับคุณ", fi: "Sinulle"
        },
        history: {
            en: "History", fr: "Historique", es: "Historial", de: "Verlauf", it: "Cronologia",
            nl: "Geschiedenis", pt: "Histórico", ru: "История", ja: "履歴", zh: "历史记录",
            ko: "재생 기록", ar: "السجل", hi: "इतिहास", id: "Riwayat", tr: "Geçmiş",
            pl: "Historia", sv: "Historik", da: "Historik", no: "Historikk", cs: "Historie",
            hu: "Előzmények", vi: "Lịch sử", uk: "Історія", el: "Ιστορικό", ro: "Istoric",
            th: "ประวัติ", fi: "Historia"
        },
        cast: {
            en: "Cast", fr: "Diffuser", es: "Enviar", de: "Streamen", it: "Trasmetti",
            nl: "Casten", pt: "Transmitir", ru: "Трансляция", ja: "キャスト", zh: "投射",
            ko: "캐스트", ar: "البث", hi: "कास्ट", id: "Cast", tr: "Yansıt",
            pl: "Prześlij", sv: "Casta", da: "Cast", no: "Cast", cs: "Odesílat",
            hu: "Átküldés", vi: "Truyền phát", uk: "Трансляція", el: "Μετάδοση", ro: "Difuzare",
            th: "แคสต์", fi: "Suoratoista"
        },
        disconnect: {
            en: "Disconnect", fr: "Déconnecter", es: "Desconectar", de: "Trennen", it: "Disconnetti",
            nl: "Verbreken", pt: "Desconectar", ru: "Отключить", ja: "切断", zh: "断开连接",
            ko: "연결 해제", ar: "قطع الاتصال", hi: "डिस्कनेक्ट", id: "Putuskan", tr: "Bağlantıyı Kes",
            pl: "Rozłącz", sv: "Koppla från", da: "Afbryd", no: "Koble fra", cs: "Odpojit",
            hu: "Leválasztás", vi: "Ngắt kết nối", uk: "Відключити", el: "Αποσύνδεση", ro: "Deconectare",
            th: "ตัดการเชื่อมต่อ", fi: "Katkaise"
        },
        scan: {
            en: "Scan", fr: "Scanner", es: "Buscar", de: "Suchen", it: "Cerca",
            nl: "Scannen", pt: "Buscar", ru: "Поиск", ja: "スキャン", zh: "扫描",
            ko: "검색", ar: "فحص", hi: "स्कैन", id: "Pindai", tr: "Tara",
            pl: "Skanuj", sv: "Skanna", da: "Scan", no: "Skann", cs: "Hledat",
            hu: "Keresés", vi: "Quét", uk: "Пошук", el: "Σάρωση", ro: "Scanare",
            th: "สแกน", fi: "Etsi"
        },
        wifi: {
            en: "Wi-Fi", fr: "Wi-Fi", es: "Wi-Fi", de: "WLAN", it: "Wi-Fi",
            nl: "Wi-Fi", pt: "Wi-Fi", ru: "Wi-Fi", ja: "Wi-Fi", zh: "Wi-Fi",
            ko: "Wi-Fi", ar: "واي فاي", hi: "वाई-फ़ाई", id: "Wi-Fi", tr: "Wi-Fi",
            pl: "Wi-Fi", sv: "Wi-Fi", da: "Wi-Fi", no: "Wi-Fi", cs: "Wi-Fi",
            hu: "Wi-Fi", vi: "Wi-Fi", uk: "Wi-Fi", el: "Wi-Fi", ro: "Wi-Fi",
            th: "Wi-Fi", fi: "Wi-Fi"
        },
        power: {
            en: "Power", fr: "Alimentation", es: "Energía", de: "Energie", it: "Energia",
            nl: "Energie", pt: "Energia", ru: "Питание", ja: "電源", zh: "电源",
            ko: "전원", ar: "الطاقة", hi: "पावर", id: "Daya", tr: "Güç",
            pl: "Zasilanie", sv: "Ström", da: "Strøm", no: "Strøm", cs: "Napájení",
            hu: "Energia", vi: "Nguồn", uk: "Живлення", el: "Ενέργεια", ro: "Energie",
            th: "พลังงาน", fi: "Virta"
        },
        power_display: {
            en: "Power & Display", fr: "Alimentation & Écran", es: "Energía y Pantalla", de: "Energie & Anzeige", it: "Energia e Schermo",
            nl: "Energie & Scherm", pt: "Energia e Tela", ru: "Питание и Экран", ja: "電源と画面", zh: "电源与显示",
            ko: "전원 및 디스플레이", ar: "الطاقة والشاشة", hi: "पावर और डिस्प्ले", id: "Daya & Layar", tr: "Güç ve Ekran",
            pl: "Zasilanie i Ekran", sv: "Ström & Skärm", da: "Strøm & Skærm", no: "Strøm og Skjerm", cs: "Napájení a Displej",
            hu: "Energia és Kijelző", vi: "Nguồn & Màn hình", uk: "Живлення та Екран", el: "Ενέργεια & Οθόνη", ro: "Energie și Ecran",
            th: "พลังงานและจอภาพ", fi: "Virta ja Näyttö"
        },
        telegram: {
            en: "Telegram", fr: "Telegram", es: "Telegram", de: "Telegram", it: "Telegram",
            nl: "Telegram", pt: "Telegram", ru: "Telegram", ja: "Telegram", zh: "Telegram",
            ko: "Telegram", ar: "تيليجرام", hi: "टेलीग्राम", id: "Telegram", tr: "Telegram",
            pl: "Telegram", sv: "Telegram", da: "Telegram", no: "Telegram", cs: "Telegram",
            hu: "Telegram", vi: "Telegram", uk: "Telegram", el: "Telegram", ro: "Telegram",
            th: "Telegram", fi: "Telegram"
        },
        system: {
            en: "System", fr: "Système", es: "Sistema", de: "System", it: "Sistema",
            nl: "Systeem", pt: "Sistema", ru: "Система", ja: "システム", zh: "系统",
            ko: "시스템", ar: "النظام", hi: "सिस्टम", id: "Sistem", tr: "Sistem",
            pl: "System", sv: "System", da: "System", no: "System", cs: "Systém",
            hu: "Rendszer", vi: "Hệ thống", uk: "Система", el: "Σύστημα", ro: "Sistem",
            th: "ระบบ", fi: "Järjestelmä"
        },
        system_log: {
            en: "System & Log", fr: "Système & Journal", es: "Sistema y Registro", de: "System & Protokoll", it: "Sistema e Log",
            nl: "Systeem & Log", pt: "Sistema e Log", ru: "Система и Журнал", ja: "システムとログ", zh: "系统与日志",
            ko: "시스템 및 로그", ar: "النظام والسجل", hi: "सिस्टम और लॉग", id: "Sistem & Log", tr: "Sistem ve Günlük",
            pl: "System i Dziennik", sv: "System & Logg", da: "System & Log", no: "System og Logg", cs: "Systém a Protokol",
            hu: "Rendszer és Napló", vi: "Hệ thống & Nhật ký", uk: "Система та Журнал", el: "Σύστημα & Αρχείο", ro: "Sistem și Jurnal",
            th: "ระบบและบันทึก", fi: "Järjestelmä ja Loki"
        },
        equaliser: {
            en: "Equaliser", fr: "Égaliseur", es: "Ecualizador", de: "Equalizer", it: "Equalizzatore",
            nl: "Equalizer", pt: "Equalizador", ru: "Эквалайзер", ja: "イコライザー", zh: "均衡器",
            ko: "이퀄라이저", ar: "المعادل", hi: "इक्वलाइज़र", id: "Ekualiser", tr: "Ekolayzer",
            pl: "Korektor", sv: "Equalizer", da: "Equalizer", no: "Equalizer", cs: "Ekvalizér",
            hu: "Hangszínszabályzó", vi: "Bộ cân bằng âm", uk: "Еквалайзер", el: "Ισοσταθμιστής", ro: "Egalizator",
            th: "อีควอไลเซอร์", fi: "Taajuuskorjain"
        },
        brightness: {
            en: "Brightness", fr: "Luminosité", es: "Brillo", de: "Helligkeit", it: "Luminosità",
            nl: "Helderheid", pt: "Brilho", ru: "Яркость", ja: "明るさ", zh: "亮度",
            ko: "밝기", ar: "السطوع", hi: "चमक", id: "Kecerahan", tr: "Parlaklık",
            pl: "Jasność", sv: "Ljusstyrka", da: "Lysstyrke", no: "Lysstyrke", cs: "Jas",
            hu: "Fényerő", vi: "Độ sáng", uk: "Яскравість", el: "Φωτεινότητα", ro: "Luminozitate",
            th: "ความสว่าง", fi: "Kirkkaus"
        },
        dim_after: {
            en: "Dim After", fr: "Assombrir après", es: "Atenuar tras", de: "Dimmen nach", it: "Attenua dopo",
            nl: "Dimmen na", pt: "Escurecer após", ru: "Затемнять через", ja: "減光までの時間", zh: "调暗延时",
            ko: "화면 어둡게", ar: "التعتيم بعد", hi: "इसके बाद धीमा करें", id: "Redup Setelah", tr: "Karartma Süresi",
            pl: "Przyciemnij po", sv: "Dimma efter", da: "Dæmp efter", no: "Demp etter", cs: "Ztlumit po",
            hu: "Halványítás", vi: "Làm mờ sau", uk: "Затемнити через", el: "Μείωση μετά από", ro: "Întunecare după",
            th: "หรี่จอหลัง", fi: "Himmennä"
        },
        screen_off_after: {
            en: "Screen Off After", fr: "Éteindre après", es: "Apagar pantalla", de: "Bildschirm aus", it: "Spegni schermo",
            nl: "Scherm uit na", pt: "Desligar tela", ru: "Выкл. экрана через", ja: "画面消灯", zh: "息屏延时",
            ko: "화면 끄기", ar: "إيقاف الشاشة بعد", hi: "स्क्रीन बंद", id: "Layar Mati Setelah", tr: "Ekran Kapanma",
            pl: "Wyłącz ekran po", sv: "Skärm av efter", da: "Skærm fra efter", no: "Skjerm av etter", cs: "Vypnout displej po",
            hu: "Kijelző ki", vi: "Tắt màn hình sau", uk: "Вимк. екрана", el: "Σβήσιμο οθόνης", ro: "Oprire ecran",
            th: "ปิดหน้าจอหลัง", fi: "Näyttö pois"
        },
        night_dimming: {
            en: "Night Dimming", fr: "Mode nuit", es: "Modo nocturno", de: "Nachtmodus", it: "Modalità notte",
            nl: "Nachtdimming", pt: "Modo noturno", ru: "Ночной режим", ja: "夜間減光", zh: "夜间调暗",
            ko: "야간 어둡게", ar: "التعتيم الليلي", hi: "रात्रि मोड", id: "Mode Malam", tr: "Gece Modu",
            pl: "Tryb nocny", sv: "Nattläge", da: "Nattilstand", no: "Nattmodus", cs: "Noční ztlumení",
            hu: "Éjszakai mód", vi: "Chế độ ban đêm", uk: "Нічний режим", el: "Νυχτερινή μείωση", ro: "Mod nocturn",
            th: "โหมดกลางคืน", fi: "Yöhimmennys"
        },
        night_hours: {
            en: "Night Hours", fr: "Heures de nuit", es: "Horario nocturno", de: "Nachtstunden", it: "Ore notturne",
            nl: "Nachturen", pt: "Horário noturno", ru: "Ночные часы", ja: "夜間時間帯", zh: "夜间时段",
            ko: "야간 시간", ar: "ساعات الليل", hi: "रात्रि समय", id: "Jam Malam", tr: "Gece Saatleri",
            pl: "Godziny nocne", sv: "Nattimmar", da: "Nattetimer", no: "Nattetimer", cs: "Noční hodiny",
            hu: "Éjszakai órák", vi: "Giờ ban đêm", uk: "Нічні години", el: "Νυχτερινές ώρες", ro: "Ore nocturne",
            th: "ช่วงเวลากลางคืน", fi: "Yötunnit"
        },
        night_brightness: {
            en: "Night Brightness", fr: "Luminosité nuit", es: "Brillo nocturno", de: "Nachthelligkeit", it: "Luminosità notte",
            nl: "Nachthelderheid", pt: "Brilho noturno", ru: "Ночная яркость", ja: "夜間の明るさ", zh: "夜间亮度",
            ko: "야간 밝기", ar: "سطوع الليل", hi: "रात्रि चमक", id: "Kecerahan Malam", tr: "Gece Parlaklığı",
            pl: "Jasność nocna", sv: "Nattljusstyrka", da: "Natlysstyrke", no: "Nattlysstyrke", cs: "Noční jas",
            hu: "Éjszakai fényerő", vi: "Độ sáng ban đêm", uk: "Нічна яскравість", el: "Νυχτερινή φωτ.", ro: "Luminozitate noapte",
            th: "ความสว่างกลางคืน", fi: "Yökirkkaus"
        },
        hide_controls_after: {
            en: "Hide Controls After", fr: "Masquer commandes", es: "Ocultar controles", de: "Steuerung ausblenden", it: "Nascondi controlli",
            nl: "Knoppen verbergen", pt: "Ocultar controles", ru: "Скрывать панель", ja: "パネル自動非表示", zh: "自动隐藏控制栏",
            ko: "컨트롤 자동 숨김", ar: "إخفاء التحكم بعد", hi: "नियंत्रण छुपाएं", id: "Sembunyikan Kontrol", tr: "Kontrolleri Gizle",
            pl: "Ukryj panel po", sv: "Dölj kontroller", da: "Skjul kontroller", no: "Skjul kontroller", cs: "Skrýt ovládání",
            hu: "Vezérlők elrejtése", vi: "Ẩn điều khiển sau", uk: "Ховати панель", el: "Απόκρυψη ελέγχου", ro: "Ascunde controale",
            th: "ซ่อนปุ่มควบคุมหลัง", fi: "Piilota säätimet"
        },
        saved: {
            en: "Saved", fr: "Enregistrés", es: "Guardados", de: "Gespeichert", it: "Salvati",
            nl: "Opgeslagen", pt: "Salvos", ru: "Сохранённые", ja: "保存済み", zh: "已保存",
            ko: "저장됨", ar: "محفوظة", hi: "सहेजे गए", id: "Tersimpan", tr: "Kayıtlı",
            pl: "Zapisane", sv: "Sparade", da: "Gemte", no: "Lagrede", cs: "Uložené",
            hu: "Mentett", vi: "Đã lưu", uk: "Збережені", el: "Αποθηκευμένα", ro: "Salvate",
            th: "ที่บันทึกไว้", fi: "Tallennetut"
        },
        nearby: {
            en: "Nearby", fr: "À proximité", es: "Cercanas", de: "In der Nähe", it: "Nelle vicinanze",
            nl: "In de buurt", pt: "Próximas", ru: "Рядом", ja: "周辺", zh: "附近",
            ko: "주변", ar: "قريبة", hi: "आस-पास", id: "Sekitar", tr: "Yakındaki",
            pl: "W pobliżu", sv: "I närheten", da: "I nærheden", no: "I nærheten", cs: "V okolí",
            hu: "Közeli", vi: "Gần đây", uk: "Поруч", el: "Κοντινά", ro: "În apropiere",
            th: "ใกล้เคียง", fi: "Lähellä"
        },
        forget: {
            en: "Forget", fr: "Oublier", es: "Olvidar", de: "Vergessen", it: "Dimentica",
            nl: "Vergeten", pt: "Esquecer", ru: "Забыть", ja: "削除", zh: "忘记",
            ko: "삭제", ar: "نسيان", hi: "भूल जाएं", id: "Lupakan", tr: "Unut",
            pl: "Zapomnij", sv: "Glöm", da: "Glem", no: "Glem", cs: "Zapomenout",
            hu: "Elfelejt", vi: "Quên", uk: "Забути", el: "Διαγραφή", ro: "Uită",
            th: "ลบออก", fi: "Unohda"
        },
        rescan: {
            en: "Rescan", fr: "Actualiser", es: "Reescanear", de: "Neu suchen", it: "Aggiorna",
            nl: "Opnieuw", pt: "Atualizar", ru: "Обновить", ja: "再スキャン", zh: "重新扫描",
            ko: "다시 검색", ar: "إعادة فحص", hi: "पुनः स्कैन", id: "Pindai Ulang", tr: "Yeniden Tara",
            pl: "Skanuj", sv: "Skanna om", da: "Scan igen", no: "Skann igjen", cs: "Znovu",
            hu: "Újrakeresés", vi: "Quét lại", uk: "Оновити", el: "Νέα σάρωση", ro: "Rescanează",
            th: "สแกนใหม่", fi: "Etsi uudelleen"
        },
        add_hidden_network: {
            en: "Add Hidden Network", fr: "Ajouter réseau caché", es: "Añadir red oculta", de: "Verstecktes Netz", it: "Aggiungi rete nascosta",
            nl: "Verborgen netwerk", pt: "Rede oculta", ru: "Скрытая сеть", ja: "非公開ネットワーク追加", zh: "添加隐藏网络",
            ko: "숨겨진 네트워크 추가", ar: "إضافة شبكة مخفية", hi: "छिपा नेटवर्क जोड़ें", id: "Tambah Jaringan Tersembunyi", tr: "Gizli Ağ Ekle",
            pl: "Dodaj ukrytą sieć", sv: "Lägg till dolt nät", da: "Tilføj skjult netværk", no: "Legg til skjult nett", cs: "Přidat skrytou síť",
            hu: "Rejtett hálózat", vi: "Thêm mạng ẩn", uk: "Прихована мережа", el: "Κρυφό δίκτυο", ro: "Rețea ascunsă",
            th: "เพิ่มเครือข่ายที่ซ่อน", fi: "Lisää piilotettu verkko"
        },
        enabled: {
            en: "Enabled", fr: "Activé", es: "Activado", de: "Aktiviert", it: "Attivo",
            nl: "Ingeschakeld", pt: "Ativado", ru: "Включено", ja: "有効", zh: "已启用",
            ko: "사용함", ar: "مُفعّل", hi: "सक्रिय", id: "Aktif", tr: "Etkin",
            pl: "Włączone", sv: "Aktiverad", da: "Aktiveret", no: "Aktivert", cs: "Zapnuto",
            hu: "Engedélyezve", vi: "Đã bật", uk: "Увімкнено", el: "Ενεργό", ro: "Activat",
            th: "เปิดใช้งาน", fi: "Käytössä"
        },
        disabled: {
            en: "Disabled", fr: "Désactivé", es: "Desactivado", de: "Deaktiviert", it: "Disattivo",
            nl: "Uitgeschakeld", pt: "Desativado", ru: "Выключено", ja: "無効", zh: "已禁用",
            ko: "사용 안 함", ar: "معطّل", hi: "निष्क्रिय", id: "Nonaktif", tr: "Devre Dışı",
            pl: "Wyłączone", sv: "Inaktiverad", da: "Deaktiveret", no: "Deaktivert", cs: "Vypnuto",
            hu: "Letiltva", vi: "Đã tắt", uk: "Вимкнено", el: "Ανενεργό", ro: "Dezactivat",
            th: "ปิดใช้งาน", fi: "Pois käytöstä"
        },
        edit: {
            en: "Edit", fr: "Modifier", es: "Editar", de: "Ändern", it: "Modifica",
            nl: "Bewerk", pt: "Editar", ru: "Изменить", ja: "編集", zh: "编辑",
            ko: "편집", ar: "تعديل", hi: "संपादित करें", id: "Edit", tr: "Düzenle",
            pl: "Edytuj", sv: "Ändra", da: "Rediger", no: "Rediger", cs: "Upravit",
            hu: "Szerkesztés", vi: "Sửa", uk: "Змінити", el: "Αλλαγή", ro: "Editează",
            th: "แก้ไข", fi: "Muokkaa"
        },
        clear: {
            en: "Clear", fr: "Effacer", es: "Borrar", de: "Löschen", it: "Cancella",
            nl: "Wissen", pt: "Limpar", ru: "Очистить", ja: "消去", zh: "清除",
            ko: "지우기", ar: "مسح", hi: "साफ़ करें", id: "Hapus", tr: "Temizle",
            pl: "Wyczyść", sv: "Rensa", da: "Ryd", no: "Tøm", cs: "Vymazat",
            hu: "Törlés", vi: "Xóa", uk: "Очистити", el: "Καθαρισμός", ro: "Șterge",
            th: "ล้าง", fi: "Tyhjennä"
        },
        reset: {
            en: "Reset", fr: "Réinitialiser", es: "Restablecer", de: "Zurücksetzen", it: "Ripristina",
            nl: "Herstellen", pt: "Redefinir", ru: "Сброс", ja: "リセット", zh: "重置",
            ko: "초기화", ar: "إعادة ضبط", hi: "रीसेट", id: "Reset", tr: "Sıfırla",
            pl: "Resetuj", sv: "Återställ", da: "Nulstil", no: "Tilbakestill", cs: "Obnovit",
            hu: "Visszaállítás", vi: "Đặt lại", uk: "Скинути", el: "Επαναφορά", ro: "Resetare",
            th: "รีเซ็ต", fi: "Nollaa"
        },
        status: {
            en: "Status", fr: "État", es: "Estado", de: "Status", it: "Stato",
            nl: "Status", pt: "Status", ru: "Статус", ja: "状態", zh: "状态",
            ko: "상태", ar: "الحالة", hi: "स्थिति", id: "Status", tr: "Durum",
            pl: "Status", sv: "Status", da: "Status", no: "Status", cs: "Stav",
            hu: "Állapot", vi: "Trạng thái", uk: "Статус", el: "Κατάσταση", ro: "Stare",
            th: "สถานะ", fi: "Tila"
        },
        clear_log: {
            en: "Clear Log", fr: "Effacer journal", es: "Borrar registro", de: "Log löschen", it: "Cancella log",
            nl: "Log wissen", pt: "Limpar log", ru: "Очистить лог", ja: "ログ消去", zh: "清除日志",
            ko: "로그 지우기", ar: "مسح السجل", hi: "लॉग साफ़ करें", id: "Hapus Log", tr: "Günlüğü Sil",
            pl: "Wyczyść log", sv: "Rensa logg", da: "Ryd log", no: "Tøm logg", cs: "Vymazat log",
            hu: "Napló törlése", vi: "Xóa nhật ký", uk: "Очистити лог", el: "Καθαρισμός", ro: "Șterge jurnal",
            th: "ล้างบันทึก", fi: "Tyhjennä loki"
        },
        recent_log: {
            en: "Recent Log", fr: "Journal récent", es: "Registro reciente", de: "Letztes Protokoll", it: "Log recenti",
            nl: "Recent logboek", pt: "Log recente", ru: "Последний журнал", ja: "最近のログ", zh: "最近日志",
            ko: "최근 로그", ar: "السجل الأخير", hi: "हालिया लॉग", id: "Log Terbaru", tr: "Son Günlük",
            pl: "Ostatni dziennik", sv: "Senaste logg", da: "Seneste log", no: "Siste logg", cs: "Poslední protokol",
            hu: "Legutóbbi napló", vi: "Nhật ký gần đây", uk: "Останній журнал", el: "Πρόσφατα αρχεία", ro: "Jurnal recent",
            th: "บันทึกล่าสุด", fi: "Viimeisin loki"
        },
        send_test_message: {
            en: "Send Test Message", fr: "Envoyer un test", es: "Enviar mensaje de prueba", de: "Testnachricht senden", it: "Invia messaggio di prova",
            nl: "Testbericht sturen", pt: "Enviar teste", ru: "Отправить тест", ja: "テスト送信", zh: "发送测试消息",
            ko: "테스트 메시지 보내기", ar: "إرسال رسالة تجريبية", hi: "परीक्षण संदेश भेजें", id: "Kirim Pesan Uji", tr: "Test Mesajı Gönder",
            pl: "Wyślij test", sv: "Skicka testmeddelande", da: "Send testbesked", no: "Send testmelding", cs: "Odeslat test",
            hu: "Tesztüzenet küldése", vi: "Gửi tin nhắn thử", uk: "Надіслати тест", el: "Δοκιμαστικό μήνυμα", ro: "Trimite mesaj test",
            th: "ส่งข้อความทดสอบ", fi: "Lähetä testiviesti"
        },
        bot_polling: {
            en: "Bot Polling", fr: "Écoute du bot", es: "Sondeo del bot", de: "Bot-Abfrage", it: "Polling bot",
            nl: "Bot-polling", pt: "Verificação do bot", ru: "Опрос бота", ja: "ボット監視", zh: "机器人轮询",
            ko: "봇 폴링", ar: "استطلاع البوت", hi: "बॉट पोलिंग", id: "Polling Bot", tr: "Bot Dinleme",
            pl: "Nasłuch bota", sv: "Bot-avfrågning", da: "Bot-polling", no: "Bot-polling", cs: "Dotazování bota",
            hu: "Bot lekérdezés", vi: "Kiểm tra bot", uk: "Опитування бота", el: "Έλεγχος bot", ro: "Interogare bot",
            th: "ตรวจสอบบอท", fi: "Botin kysely"
        },
        offline_database: {
            en: "Offline Database", fr: "Base hors ligne", es: "Base sin conexión", de: "Offline-Datenbank", it: "Database offline",
            nl: "Offline database", pt: "Base offline", ru: "Офлайн база", ja: "オフラインDB", zh: "离线数据库",
            ko: "오프라인 DB", ar: "قاعدة بيانات محلية", hi: "ऑफ़लाइन डेटाबेस", id: "Database Offline", tr: "Çevrimdışı DB",
            pl: "Baza offline", sv: "Offline-databas", da: "Offline database", no: "Offline database", cs: "Offline databáze",
            hu: "Offline adatbázis", vi: "CSDL ngoại tuyến", uk: "Офлайн база", el: "Βάση εκτός σύνδεσης", ro: "Bază offline",
            th: "ฐานข้อมูลออฟไลน์", fi: "Offline-tietokanta"
        },
        live_internet: {
            en: "Live (Internet)", fr: "En ligne (Internet)", es: "En vivo (Internet)", de: "Live (Internet)", it: "Live (Internet)",
            nl: "Live (Internet)", pt: "Online (Internet)", ru: "Онлайн (Интернет)", ja: "オンライン", zh: "在线（网络）",
            ko: "실시간 (인터넷)", ar: "مباشر (الإنترنت)", hi: "लाइव (इंटरनेट)", id: "Langsung (Internet)", tr: "Canlı (İnternet)",
            pl: "Na żywo (Internet)", sv: "Live (Internet)", da: "Live (Internet)", no: "Live (Internett)", cs: "Online (Internet)",
            hu: "Élő (Internet)", vi: "Trực tuyến (Internet)", uk: "Онлайн (Інтернет)", el: "Ζωντανά (Διαδίκτυο)", ro: "Live (Internet)",
            th: "ออนไลน์ (อินเทอร์เน็ต)", fi: "Live (Internet)"
        },
        similarity: {
            en: "Similarity", fr: "Similarité", es: "Similitud", de: "Ähnlichkeit", it: "Similarità",
            nl: "Gelijkenis", pt: "Similaridade", ru: "Сходство", ja: "類似マップ", zh: "相似度地图",
            ko: "유사도 맵", ar: "التشابه", hi: "समानता", id: "Kemiripan", tr: "Benzerlik",
            pl: "Podobieństwo", sv: "Likhet", da: "Lighed", no: "Likhet", cs: "Podobnost",
            hu: "Hasonlóság", vi: "Tương đồng", uk: "Схожість", el: "Ομοιότητα", ro: "Similaritate",
            th: "ความคล้ายคลึง", fi: "Samankaltaisuus"
        },
        geography: {
            en: "Geography", fr: "Géographie", es: "Geografía", de: "Weltkarte", it: "Geografia",
            nl: "Wereldkaart", pt: "Geografia", ru: "Карта мира", ja: "世界地図", zh: "世界地图",
            ko: "세계 지도", ar: "الخريطة", hi: "भूगोल", id: "Geografi", tr: "Coğrafya",
            pl: "Geografia", sv: "Geografi", da: "Geografi", no: "Geografi", cs: "Geografie",
            hu: "Térkép", vi: "Bản đồ thế giới", uk: "Карта світу", el: "Γεωγραφία", ro: "Geografie",
            th: "แผนที่โลก", fi: "Maantiede"
        },
        visualiser: {
            en: "Visualiser", fr: "Visualiseur", es: "Visualizador", de: "Visualisierer", it: "Visualizzatore",
            nl: "Visualisatie", pt: "Visualizador", ru: "Визуализатор", ja: "ビジュアライザー", zh: "可视化",
            ko: "시각화", ar: "المؤثرات البصرية", hi: "विज़ुअलाइज़र", id: "Visualiser", tr: "Görselleştirici",
            pl: "Wizualizator", sv: "Visualiserare", da: "Visualisering", no: "Visualisering", cs: "Vizualizér",
            hu: "Vizualizáló", vi: "Trình hiển thị nhạc", uk: "Візуалізатор", el: "Οπτικοποίηση", ro: "Vizualizator",
            th: "วิชวลไลเซอร์", fi: "Visualisointi"
        },
        legend: {
            en: "Legend", fr: "Légende", es: "Leyenda", de: "Legende", it: "Legenda",
            nl: "Legenda", pt: "Legenda", ru: "Легенда", ja: "凡例", zh: "图例",
            ko: "범례", ar: "دليل الألوان", hi: "संकेत", id: "Legenda", tr: "Açıklama",
            pl: "Legenda", sv: "Förklaring", da: "Forklaring", no: "Forklaring", cs: "Legenda",
            hu: "Jelmagyarázat", vi: "Chú giải", uk: "Легенда", el: "Υπόμνημα", ro: "Legendă",
            th: "คำอธิบาย", fi: "Selite"
        },
        loading_stations: {
            en: "Loading stations…", fr: "Chargement des stations…", es: "Cargando emisoras…", de: "Sender werden geladen…", it: "Caricamento stazioni…",
            nl: "Zenders laden…", pt: "Carregando estações…", ru: "Загрузка станций…", ja: "放送局を読み込み中…", zh: "正在加载电台…",
            ko: "방송국 불러오는 중…", ar: "جاري تحميل المحطات…", hi: "स्टेशन लोड हो रहे हैं…", id: "Memuat stasiun…", tr: "İstasyonlar yükleniyor…",
            pl: "Ładowanie stacji…", sv: "Laddar stationer…", da: "Indlæser stationer…", no: "Laster stasjoner…", cs: "Načítání stanic…",
            hu: "Állomások betöltése…", vi: "Đang tải các đài…", uk: "Завантаження станцій…", el: "Φόρτωση σταθμών…", ro: "Se încarcă stațiile…",
            th: "กำลังโหลดสถานี…", fi: "Ladataan asemia…"
        },
        settings_desc: {
            en: "Playback, sound, storage and your data. Everything stays on this device.", fr: "Lecture, son, stockage et données. Tout reste sur cet appareil.", es: "Reproducción, sonido, almacenamiento y datos. Todo permanece en este dispositivo.", de: "Wiedergabe, Klang, Speicher und Daten. Alles bleibt auf diesem Gerät.", it: "Riproduzione, audio, archiviazione e dati. Tutto resta su questo dispositivo.",
            nl: "Afspelen, geluid, opslag en gegevens. Alles blijft op dit apparaat.", pt: "Reprodução, som, armazenamento e dados. Tudo fica neste dispositivo.", ru: "Воспроизведение, звук, память и данные. Всё хранится на этом устройстве.", ja: "再生、音声、保存、データ設定。すべてこの端末に保存されます。", zh: "播放、声音、存储和数据设置。所有数据均保留在本设备。",
            ko: "재생, 사운드, 저장소 및 데이터. 모든 정보는 이 기기에만 저장됩니다.", ar: "التشغيل والصوت والتخزين وبياناتك. كل شيء يبقى على هذا الجهاز.", hi: "प्लेबैक, ध्वनि, स्टोरेज और डेटा। सब कुछ इसी डिवाइस पर रहता है।", id: "Pemutaran, suara, penyimpanan, dan data Anda. Semua tetap di perangkat ini.", tr: "Oynatma, ses, depolama ve verileriniz. Her şey bu cihazda kalır.",
            pl: "Odtwarzanie, dźwięk, pamięć i dane. Wszystko pozostaje na tym urządzeniu.", sv: "Uppspelning, ljud, lagring och data. Allt stannar på denna enhet.", da: "Afspilning, lyd, lager og data. Alt forbliver på denne enhed.", no: "Avspilling, lyd, lagring og data. Alt forblir på denne enheten.", cs: "Přehrávání, zvuk, úložiště a data. Vše zůstává v tomto zařízení.",
            hu: "Lejátszás, hang, tárhely és adatok. Minden ezen az eszközön marad.", vi: "Phát nhạc, âm thanh, lưu trữ và dữ liệu. Mọi thứ đều nằm trên thiết bị này.", uk: "Відтворення, звук, пам'ять і дані. Усе зберігається на цьому пристрої.", el: "Αναπαραγωγή, ήχος, αποθήκευση και δεδομένα. Όλα μένουν στη συσκευή.", ro: "Redare, sunet, stocare și date. Totul rămâne pe acest dispozitiv.",
            th: "การเล่น เสียง พื้นที่เก็บข้อมูล และข้อมูลของคุณ ทุกอย่างอยู่ในอุปกรณ์นี้", fi: "Toisto, ääni, tallennus ja tiedot. Kaikki pysyy tällä laitteella."
        },
        word_glosses: {
            en: "Word glosses", fr: "Traduction mot à mot", es: "Glosas de palabras", de: "Wortglossen", it: "Glosse parole",
            nl: "Woordvertalingen", pt: "Glossário ao vivo", ru: "Подстрочник слов", ja: "単語グロス", zh: "逐词释义",
            ko: "단어 해설", ar: "ترجمة الكلمات", hi: "शब्द व्याख्या", id: "Terjemahan kata", tr: "Kelime açıklamaları",
            pl: "Objaśnienia słów", sv: "Ordglosor", da: "Ordforklaringer", no: "Ordforklaringer", cs: "Slovní vysvětlivky",
            hu: "Szómagyarázatok", vi: "Chú thích từ", uk: "Підрядник слів", el: "Επεξηγήσεις λέξεων", ro: "Glose cuvinte",
            th: "คำแปลทีละคำ", fi: "Sanavihjeet"
        },
        sound: {
            en: "Sound", fr: "Son", es: "Sonido", de: "Klang", it: "Audio",
            nl: "Geluid", pt: "Som", ru: "Звук", ja: "サウンド", zh: "声音",
            ko: "사운드", ar: "الصوت", hi: "ध्वनि", id: "Suara", tr: "Ses",
            pl: "Dźwięk", sv: "Ljud", da: "Lyd", no: "Lyd", cs: "Zvuk",
            hu: "Hang", vi: "Âm thanh", uk: "Звук", el: "Ήχος", ro: "Sunet",
            th: "เสียง", fi: "Ääni"
        },
        storage: {
            en: "Storage", fr: "Stockage", es: "Almacenamiento", de: "Speicher", it: "Archiviazione",
            nl: "Opslag", pt: "Armazenamento", ru: "Хранилище", ja: "ストレージ", zh: "存储",
            ko: "저장소", ar: "التخزين", hi: "स्टोरेज", id: "Penyimpanan", tr: "Depolama",
            pl: "Pamięć", sv: "Lagring", da: "Lager", no: "Lagring", cs: "Úložiště",
            hu: "Tárhely", vi: "Lưu trữ", uk: "Сховище", el: "Αποθήκευση", ro: "Stocare",
            th: "พื้นที่เก็บข้อมูล", fi: "Tallennustila"
        },
        your_data: {
            en: "Your data", fr: "Vos données", es: "Tus datos", de: "Deine Daten", it: "I tuoi dati",
            nl: "Jouw gegevens", pt: "Seus dados", ru: "Ваши данные", ja: "データ管理", zh: "你的数据",
            ko: "내 데이터", ar: "بياناتك", hi: "आपका डेटा", id: "Data Anda", tr: "Verileriniz",
            pl: "Twoje dane", sv: "Dina data", da: "Dine data", no: "Dine data", cs: "Vaše data",
            hu: "Adataid", vi: "Dữ liệu của bạn", uk: "Ваші дані", el: "Τα δεδομένα σας", ro: "Datele tale",
            th: "ข้อมูลของคุณ", fi: "Omat tiedot"
        },
        export_backup: {
            en: "Export backup", fr: "Exporter sauvegarde", es: "Exportar copia", de: "Backup exportieren", it: "Esporta backup",
            nl: "Back-up exporteren", pt: "Exportar backup", ru: "Экспорт резервной копии", ja: "バックアップ出力", zh: "导出备份",
            ko: "백업 내보내기", ar: "تصدير نسخة احتياطية", hi: "बैकअप निर्यात करें", id: "Ekspor cadangan", tr: "Yedeği dışa aktar",
            pl: "Eksportuj kopię", sv: "Exportera säkerhetskopia", da: "Eksporter sikkerhedskopi", no: "Eksporter sikkerhetskopi", cs: "Exportovat zálohu",
            hu: "Mentés exportálása", vi: "Xuất sao lưu", uk: "Експорт копії", el: "Εξαγωγή αντιγράφου", ro: "Exportă backup",
            th: "ส่งออกข้อมูลสำรอง", fi: "Vie varmuuskopio"
        },
        import_backup: {
            en: "Import backup", fr: "Importer sauvegarde", es: "Importar copia", de: "Backup importieren", it: "Importa backup",
            nl: "Back-up importeren", pt: "Importar backup", ru: "Импорт резервной копии", ja: "バックアップ読込", zh: "导入备份",
            ko: "백업 가져오기", ar: "استيراد نسخة احتياطية", hi: "बैकअप आयात करें", id: "Impor cadangan", tr: "Yedeği içe aktar",
            pl: "Importuj kopię", sv: "Importera säkerhetskopia", da: "Importer sikkerhedskopi", no: "Importer sikkerhetskopi", cs: "Importovat zálohu",
            hu: "Mentés importálása", vi: "Nhập sao lưu", uk: "Імпорт копії", el: "Εισαγωγή αντιγράφου", ro: "Importă backup",
            th: "นำเข้าข้อมูลสำรอง", fi: "Tuo varmuuskopio"
        },
        export_log: {
            en: "Export log", fr: "Exporter journal", es: "Exportar registro", de: "Log exportieren", it: "Esporta log",
            nl: "Log exporteren", pt: "Exportar log", ru: "Экспорт журнала", ja: "ログ出力", zh: "导出日志",
            ko: "로그 내보내기", ar: "تصدير السجل", hi: "लॉग निर्यात करें", id: "Ekspor log", tr: "Günlüğü dışa aktar",
            pl: "Eksportuj dziennik", sv: "Exportera logg", da: "Eksporter log", no: "Eksporter logg", cs: "Exportovat protokol",
            hu: "Napló exportálása", vi: "Xuất nhật ký", uk: "Експорт журналу", el: "Εξαγωγή αρχείου", ro: "Exportă jurnal",
            th: "ส่งออกบันทึก", fi: "Vie loki"
        },
        reset_history: {
            en: "Reset history", fr: "Réinitialiser l'historique", es: "Borrar historial", de: "Verlauf löschen", it: "Azzera cronologia",
            nl: "Geschiedenis wissen", pt: "Limpar histórico", ru: "Сбросить историю", ja: "履歴をリセット", zh: "重置历史",
            ko: "기록 초기화", ar: "مسح السجل", hi: "इतिहास रीसेट करें", id: "Reset riwayat", tr: "Geçmişi sıfırla",
            pl: "Wyczyść historię", sv: "Rensa historik", da: "Nulstil historik", no: "Tilbakestill historikk", cs: "Vymazat historii",
            hu: "Előzmények törlése", vi: "Xóa lịch sử", uk: "Скинути історію", el: "Επαναφορά ιστορικού", ro: "Resetează istoricul",
            th: "ล้างประวัติ", fi: "Nollaa historia"
        },
        about_legal: {
            en: "About & Legal", fr: "À propos & Mentions", es: "Acerca de y Legal", de: "Über & Rechtliches", it: "Info e Note legali",
            nl: "Over & Juridisch", pt: "Sobre e Legal", ru: "О приложении", ja: "アプリ情報と法務", zh: "关于与法律信息",
            ko: "정보 및 법적 고지", ar: "حول والقانونية", hi: "परिचय और कानूनी", id: "Tentang & Hukum", tr: "Hakkında ve Yasal",
            pl: "O aplikacji", sv: "Om & Juridik", da: "Om & Juridisk", no: "Om og Juridisk", cs: "O aplikaci",
            hu: "Névjegy és jogi", vi: "Giới thiệu & Pháp lý", uk: "Про застосунок", el: "Σχετικά & Νομικά", ro: "Despre și Legal",
            th: "เกี่ยวกับและกฎหมาย", fi: "Tietoja"
        },
        support_project: {
            en: "Support this project", fr: "Soutenir ce projet", es: "Apoyar este proyecto", de: "Projekt unterstützen", it: "Sostieni il progetto",
            nl: "Steun dit project", pt: "Apoiar este projeto", ru: "Поддержать проект", ja: "このプロジェクトを支援", zh: "支持本项目",
            ko: "프로젝트 후원하기", ar: "ادعم هذا المشروع", hi: "इस प्रोजेक्ट का समर्थन करें", id: "Dukung proyek ini", tr: "Bu projeyi destekle",
            pl: "Wesprzyj projekt", sv: "Stöd projektet", da: "Støt projektet", no: "Støtt prosjektet", cs: "Podpořit projekt",
            hu: "Projekt támogatása", vi: "Ủng hộ dự án này", uk: "Підтримати проєкт", el: "Υποστηρίξτε το έργο", ro: "Susține proiectul",
            th: "สนับสนุนโปรเจกต์นี้", fi: "Tue projektia"
        },
        map_intro: {
            en: "Search, or tap a dot. Nearby dots play similar music.", fr: "Recherchez ou touchez un point. Les points proches jouent une musique similaire.", es: "Busca o toca un punto. Los puntos cercanos reproducen música similar.", de: "Suchen oder Punkt antippen. Nahe Punkte spielen ähnliche Musik.", it: "Cerca o tocca un punto. I punti vicini riproducono musica simile.",
            nl: "Zoek of tik op een stip. Nabije stippen spelen vergelijkbare muziek.", pt: "Busque ou toque em um ponto. Pontos próximos tocam músicas parecidas.", ru: "Ищите или нажмите на точку. Близкие точки играют похожую музыку.", ja: "検索するか点をタップ。近くの点は似た音楽を再生します。", zh: "搜索或点击圆点。相邻圆点播放风格相似的音乐。",
            ko: "검색하거나 점을 탭하세요. 가까운 점일수록 비슷한 음악을 재생합니다.", ar: "ابحث أو انقر على نقطة. النقاط القريبة تشغل موسيقى متشابهة.", hi: "खोजें या किसी बिंदु को छुएं। पास के बिंदु समान संगीत बजाते हैं।", id: "Cari atau ketuk titik. Titik berdekatan memutar musik serupa.", tr: "Arayın veya bir noktaya dokunun. Yakın noktalar benzer müzik çalar.",
            pl: "Szukaj lub dotknij punktu. Bliskie punkty grają podobną muzykę.", sv: "Sök eller tryck på en punkt. Nära punkter spelar liknande musik.", da: "Søg eller tryk på en prik. Nære prikker spiller lignende musik.", no: "Søk eller trykk på en prikk. Nære prikker spiller lignende musikk.", cs: "Hledejte nebo klepněte na bod. Blízké body hrají podobnou hudbu.",
            hu: "Keressen vagy érintsen meg egy pontot. A közeli pontok hasonló zenét játszanak.", vi: "Tìm kiếm hoặc chạm vào một điểm. Các điểm gần nhau phát nhạc tương tự.", uk: "Шукайте або торкніться точки. Близькі точки грають схожу музику.", el: "Αναζητήστε ή πατήστε μια κουκκίδα. Οι κοντινές παίζουν παρόμοια μουσική.", ro: "Căutați sau atingeți un punct. Punctele apropiate redau muzică similară.",
            th: "ค้นหาหรือแตะจุด จุดที่อยู่ใกล้กันจะเล่นเพลงแนวคล้ายกัน", fi: "Hae tai napauta pistettä. Läheiset pisteet soittavat samankaltaista musiikkia."
        }
    };

    // Web-only translations (kept separate from `translations` so ESP32-P4 flash tables generated by
    // tools/build_i18n_and_fonts.py stay compact while the web app gets full 27-language coverage).
    const webTranslations = {
        filters: {
            en: "Filters", fr: "Filtres", es: "Filtros", de: "Filter", it: "Filtri",
            nl: "Filters", pt: "Filtros", ru: "Фильтры", ja: "フィルター", zh: "筛选",
            ko: "필터", ar: "عوامل التصفية", hi: "फ़िल्टर", id: "Filter", tr: "Filtreler",
            pl: "Filtry", sv: "Filter", da: "Filtre", no: "Filtre", cs: "Filtry",
            hu: "Szűrők", vi: "Bộ lọc", uk: "Фільтри", el: "Φίλτρα", ro: "Filtre",
            th: "ตัวกรอง", fi: "Suodattimet"
        },
        talk_only: {
            en: "Talk only", fr: "Parole seule", es: "Solo hablada", de: "Nur Wort", it: "Solo parlato",
            nl: "Alleen spraak", pt: "Só falada", ru: "Только разговор", ja: "トークのみ", zh: "纯谈话",
            ko: "토크 전용", ar: "حوار فقط", hi: "केवल बातचीत", id: "Hanya bincang", tr: "Yalnızca konuşma",
            pl: "Tylko słowo", sv: "Endast tal", da: "Kun tale", no: "Kun tale", cs: "Jen mluvené",
            hu: "Csak beszéd", vi: "Chỉ nói chuyện", uk: "Лише розмовні", el: "Μόνο ομιλία", ro: "Doar vorbit",
            th: "เฉพาะรายการพูดคุย", fi: "Vain puhe"
        },
        news: {
            en: "News", fr: "Actualités", es: "Noticias", de: "Nachrichten", it: "Notizie",
            nl: "Nieuws", pt: "Notícias", ru: "Новости", ja: "ニュース", zh: "新闻",
            ko: "뉴스", ar: "أخبار", hi: "समाचार", id: "Berita", tr: "Haberler",
            pl: "Wiadomości", sv: "Nyheter", da: "Nyheder", no: "Nyheter", cs: "Zprávy",
            hu: "Hírek", vi: "Tin tức", uk: "Новини", el: "Ειδήσεις", ro: "Știri",
            th: "ข่าว", fi: "Uutiset"
        },
        sport: {
            en: "Sport", fr: "Sport", es: "Deporte", de: "Sport", it: "Sport",
            nl: "Sport", pt: "Esporte", ru: "Спорт", ja: "スポーツ", zh: "体育",
            ko: "스포츠", ar: "رياضة", hi: "खेल", id: "Olahraga", tr: "Spor",
            pl: "Sport", sv: "Sport", da: "Sport", no: "Sport", cs: "Sport",
            hu: "Sport", vi: "Thể thao", uk: "Спорт", el: "Αθλητικά", ro: "Sport",
            th: "กีฬา", fi: "Urheilu"
        },
        music: {
            en: "Music", fr: "Musique", es: "Música", de: "Musik", it: "Musica",
            nl: "Muziek", pt: "Música", ru: "Музыка", ja: "音楽", zh: "音乐",
            ko: "음악", ar: "موسيقى", hi: "संगीत", id: "Musik", tr: "Müzik",
            pl: "Muzyka", sv: "Musik", da: "Musik", no: "Musikk", cs: "Hudba",
            hu: "Zene", vi: "Âm nhạc", uk: "Музика", el: "Μουσική", ro: "Muzică",
            th: "ดนตรี", fi: "Musiikki"
        },
        clean_voice: {
            en: "Clean voice", fr: "Voix claire", es: "Voz clara", de: "Klare Stimme", it: "Voce chiara",
            nl: "Heldere stem", pt: "Voz clara", ru: "Чистая речь", ja: "クリア音声", zh: "清晰人声",
            ko: "선명한 음성", ar: "صوت واضح", hi: "स्पष्ट आवाज़", id: "Suara jernih", tr: "Temiz ses",
            pl: "Czysty głos", sv: "Klar röst", da: "Klar stemme", no: "Klar stemme", cs: "Čistý hlas",
            hu: "Tiszta beszéd", vi: "Giọng nói rõ", uk: "Чистий голос", el: "Καθαρή φωνή", ro: "Voce clară",
            th: "เสียงพูดชัด", fi: "Selkeä puhe"
        },
        easy: {
            en: "Easy", fr: "Facile", es: "Fácil", de: "Leicht", it: "Facile",
            nl: "Makkelijk", pt: "Fácil", ru: "Легко", ja: "やさしい", zh: "简单",
            ko: "쉬움", ar: "سهل", hi: "आसान", id: "Mudah", tr: "Kolay",
            pl: "Łatwe", sv: "Lätt", da: "Let", no: "Lett", cs: "Snadné",
            hu: "Könnyű", vi: "Dễ", uk: "Легко", el: "Εύκολο", ro: "Ușor",
            th: "ง่าย", fi: "Helppo"
        },
        easy_speech: {
            en: "Easy speech", fr: "Parole facile", es: "Habla fácil", de: "Leichte Sprache", it: "Parlato facile",
            nl: "Makkelijke spraak", pt: "Fala fácil", ru: "Простая речь", ja: "やさしい会話", zh: "简单语音",
            ko: "쉬운 말하기", ar: "كلام سهل", hi: "आसान भाषा", id: "Ucapan mudah", tr: "Kolay konuşma",
            pl: "Łatwa mowa", sv: "Lätt tal", da: "Let tale", no: "Lett tale", cs: "Snadná řeč",
            hu: "Könnyű beszéd", vi: "Nghe dễ", uk: "Проста мова", el: "Εύκολη ομιλία", ro: "Vorbire ușoară",
            th: "เสียงพูดฟังง่าย", fi: "Helppo puhe"
        },
        done: {
            en: "Done", fr: "Terminé", es: "Listo", de: "Fertig", it: "Fatto",
            nl: "Klaar", pt: "Concluído", ru: "Готово", ja: "完了", zh: "完成",
            ko: "완료", ar: "تم", hi: "पूर्ण", id: "Selesai", tr: "Bitti",
            pl: "Gotowe", sv: "Klar", da: "Færdig", no: "Ferdig", cs: "Hotovo",
            hu: "Kész", vi: "Xong", uk: "Готово", el: "Τέλος", ro: "Gata",
            th: "เสร็จสิ้น", fi: "Valmis"
        },
        no_match: {
            en: "No match", fr: "Aucun résultat", es: "Sin resultados", de: "Keine Treffer", it: "Nessun risultato",
            nl: "Geen resultaat", pt: "Sem resultados", ru: "Ничего не найдено", ja: "一致なし", zh: "无匹配项",
            ko: "일치 항목 없음", ar: "لا توجد نتائج", hi: "कोई मिलान नहीं", id: "Tidak ada hasil", tr: "Eşleşme yok",
            pl: "Brak wyników", sv: "Inga träffar", da: "Ingen resultater", no: "Ingen treff", cs: "Žádná shoda",
            hu: "Nincs találat", vi: "Không có kết quả", uk: "Немає збігів", el: "Κανένα αποτέλεσμα", ro: "Niciun rezultat",
            th: "ไม่พบรายการ", fi: "Ei tuloksia"
        },
        search_countries: {
            en: "Search {n} countries…", fr: "Chercher parmi {n} pays…", es: "Buscar en {n} países…", de: "{n} Länder durchsuchen…", it: "Cerca tra {n} paesi…",
            nl: "Zoek in {n} landen…", pt: "Buscar em {n} países…", ru: "Поиск среди {n} стран…", ja: "{n}か国を検索…", zh: "搜索 {n} 个国家…",
            ko: "{n}개 국가 검색…", ar: "ابحث في {n} دولة…", hi: "{n} देश खोजें…", id: "Cari {n} negara…", tr: "{n} ülkede ara…",
            pl: "Szukaj w {n} krajach…", sv: "Sök bland {n} länder…", da: "Søg i {n} lande…", no: "Søk i {n} land…", cs: "Hledat v {n} zemích…",
            hu: "Keresés {n} országban…", vi: "Tìm trong {n} quốc gia…", uk: "Пошук серед {n} країн…", el: "Αναζήτηση σε {n} χώρες…", ro: "Caută în {n} țări…",
            th: "ค้นหาใน {n} ประเทศ…", fi: "Hae {n} maasta…"
        },
        search_languages: {
            en: "Search {n} languages…", fr: "Chercher parmi {n} langues…", es: "Buscar en {n} idiomas…", de: "{n} Sprachen durchsuchen…", it: "Cerca tra {n} lingue…",
            nl: "Zoek in {n} talen…", pt: "Buscar em {n} idiomas…", ru: "Поиск среди {n} языков…", ja: "{n}言語を検索…", zh: "搜索 {n} 种语言…",
            ko: "{n}개 언어 검색…", ar: "ابحث في {n} لغة…", hi: "{n} भाषाएं खोजें…", id: "Cari {n} bahasa…", tr: "{n} dilde ara…",
            pl: "Szukaj w {n} językach…", sv: "Sök bland {n} språk…", da: "Søg i {n} sprog…", no: "Søk i {n} språk…", cs: "Hledat v {n} jazycích…",
            hu: "Keresés {n} nyelvben…", vi: "Tìm trong {n} ngôn ngữ…", uk: "Пошук серед {n} мов…", el: "Αναζήτηση σε {n} γλώσσες…", ro: "Caută în {n} limbi…",
            th: "ค้นหาใน {n} ภาษา…", fi: "Hae {n} kielestä…"
        },
        other: {
            en: "other", fr: "autre", es: "otros", de: "sonstige", it: "altro",
            nl: "overig", pt: "outros", ru: "другое", ja: "その他", zh: "其他",
            ko: "기타", ar: "أخرى", hi: "अन्य", id: "lainnya", tr: "diğer",
            pl: "inne", sv: "övrigt", da: "andet", no: "annet", cs: "ostatní",
            hu: "egyéb", vi: "khác", uk: "інше", el: "άλλο", ro: "altele",
            th: "อื่นๆ", fi: "muu"
        },
        show_panel: {
            en: "Show panel", fr: "Afficher le panneau", es: "Mostrar panel", de: "Panel anzeigen", it: "Mostra pannello",
            nl: "Paneel tonen", pt: "Mostrar painel", ru: "Показать панель", ja: "パネルを表示", zh: "显示面板",
            ko: "패널 표시", ar: "إظهار اللوحة", hi: "पैनल दिखाएं", id: "Tampilkan panel", tr: "Paneli göster",
            pl: "Pokaż panel", sv: "Visa panel", da: "Vis panel", no: "Vis panel", cs: "Zobrazit panel",
            hu: "Panel megjelenítése", vi: "Hiện bảng", uk: "Показати панель", el: "Εμφάνιση πίνακα", ro: "Afișează panoul",
            th: "แสดงแผง", fi: "Näytä paneeli"
        },
        play: {
            en: "Play", fr: "Lire", es: "Reproducir", de: "Abspielen", it: "Riproduci",
            nl: "Afspelen", pt: "Reproduzir", ru: "Играть", ja: "再生", zh: "播放",
            ko: "재생", ar: "تشغيل", hi: "चलाएं", id: "Putar", tr: "Çal",
            pl: "Odtwórz", sv: "Spela", da: "Afspil", no: "Spill av", cs: "Přehrát",
            hu: "Lejátszás", vi: "Phát", uk: "Грати", el: "Αναπαραγωγή", ro: "Redă",
            th: "เล่น", fi: "Toista"
        },
        play_first: {
            en: "Play first", fr: "Lire le premier", es: "Reproducir primero", de: "Ersten abspielen", it: "Riproduci primo",
            nl: "Eerste afspelen", pt: "Tocar primeiro", ru: "Играть первую", ja: "先頭を再生", zh: "播放第一个",
            ko: "첫 번째 재생", ar: "تشغيل الأول", hi: "पहला चलाएं", id: "Putar pertama", tr: "İlkini çal",
            pl: "Odtwórz pierwszą", sv: "Spela första", da: "Afspil første", no: "Spill første", cs: "Přehrát první",
            hu: "Első lejátszása", vi: "Phát đầu tiên", uk: "Грати першу", el: "Αναπαραγωγή πρώτου", ro: "Redă prima",
            th: "เล่นสถานีแรก", fi: "Toista ensimmäinen"
        },
        play_top_match: {
            en: "Play top match", fr: "Lire le meilleur", es: "Reproducir mejor", de: "Besten abspielen", it: "Riproduci migliore",
            nl: "Beste afspelen", pt: "Tocar melhor", ru: "Играть лучшую", ja: "最上位を再生", zh: "播放最佳匹配",
            ko: "최상위 재생", ar: "تشغيل الأفضل", hi: "शीर्ष चलाएं", id: "Putar teratas", tr: "En iyisini çal",
            pl: "Odtwórz najlepszą", sv: "Spela bästa", da: "Afspil bedste", no: "Spill beste", cs: "Přehrát nejlepší",
            hu: "Legjobb lejátszása", vi: "Phát khớp nhất", uk: "Грати найкращу", el: "Αναπαραγωγή κορυφαίου", ro: "Redă cea mai bună",
            th: "เล่นสถานีที่ตรงสุด", fi: "Toista paras"
        },
        show_on_map: {
            en: "Show on map", fr: "Voir sur la carte", es: "Ver en el mapa", de: "Auf Karte zeigen", it: "Mostra su mappa",
            nl: "Toon op kaart", pt: "Mostrar no mapa", ru: "Показать на карте", ja: "マップで表示", zh: "在地图上显示",
            ko: "지도에서 보기", ar: "عرض على الخريطة", hi: "मानचित्र पर दिखाएं", id: "Lihat di peta", tr: "Haritada göster",
            pl: "Pokaż na mapie", sv: "Visa på karta", da: "Vis på kort", no: "Vis på kart", cs: "Zobrazit na mapě",
            hu: "Térképen mutat", vi: "Xem trên bản đồ", uk: "Показати на карті", el: "Εμφάνιση στον χάρτη", ro: "Arată pe hartă",
            th: "แสดงบนแผนที่", fi: "Näytä kartalla"
        },
        start_mix: {
            en: "Start mix", fr: "Lancer mix", es: "Iniciar mix", de: "Mix starten", it: "Avvia mix",
            nl: "Start mix", pt: "Iniciar mix", ru: "Запустить микс", ja: "ミックス開始", zh: "开始混播",
            ko: "믹스 시작", ar: "بدء المزيج", hi: "मिक्स शुरू करें", id: "Mulai mix", tr: "Mix başlat",
            pl: "Uruchom miks", sv: "Starta mix", da: "Start mix", no: "Start miks", cs: "Spustit mix",
            hu: "Mix indítása", vi: "Bắt đầu mix", uk: "Запустити мікс", el: "Έναρξη mix", ro: "Pornește mix",
            th: "เริ่มมิกซ์", fi: "Aloita miksaus"
        },
        untagged_not_on_map: {
            en: "untagged · not on map", fr: "sans tag · hors carte", es: "sin etiquetas · fuera del mapa", de: "ohne Tags · nicht auf Karte", it: "senza tag · fuori mappa",
            nl: "zonder tags · niet op kaart", pt: "sem tags · fora do mapa", ru: "без тегов · нет на карте", ja: "タグなし・マップ外", zh: "无标签 · 不在地图上",
            ko: "태그 없음 · 지도 외", ar: "بلا وسوم · غير ظاهر على الخريطة", hi: "बिना टैग · मानचित्र पर नहीं", id: "tanpa tag · tidak di peta", tr: "etiketsiz · haritada yok",
            pl: "bez tagów · poza mapą", sv: "otaggad · ej på kartan", da: "uden tags · ikke på kortet", no: "uten tagger · ikke på kartet", cs: "bez štítků · mimo mapu",
            hu: "címke nélkül · nincs térképen", vi: "không nhãn · ngoài bản đồ", uk: "без тегів · не на карті", el: "χωρίς ετικέτες · εκτός χάρτη", ro: "fără etichete · nu e pe hartă",
            th: "ไม่มีแท็ก · ไม่อยู่บนแผนที่", fi: "ei tunnisteita · ei kartalla"
        },
        playing_status: {
            en: "Playing", fr: "Lecture", es: "Reproduciendo", de: "Wiedergabe", it: "In riproduzione",
            nl: "Afspelen", pt: "Tocando", ru: "Играет", ja: "再生中", zh: "正在播放",
            ko: "재생 중", ar: "قيد التشغيل", hi: "चल रहा है", id: "Memutar", tr: "Çalıyor",
            pl: "Odtwarzanie", sv: "Spelar", da: "Afspiller", no: "Spiller", cs: "Přehrává se",
            hu: "Lejátszás", vi: "Đang phát", uk: "Грає", el: "Αναπαραγωγή", ro: "Se redă",
            th: "กำลังเล่น", fi: "Toistetaan"
        },
        connecting_status: {
            en: "Connecting", fr: "Connexion", es: "Conectando", de: "Verbinden", it: "Connessione",
            nl: "Verbinden", pt: "Conectando", ru: "Подключение", ja: "接続中", zh: "正在连接",
            ko: "연결 중", ar: "جارٍ الاتصال", hi: "कनेक्ट हो रहा है", id: "Menghubungkan", tr: "Bağlanıyor",
            pl: "Łączenie", sv: "Ansluter", da: "Forbinder", no: "Kobler til", cs: "Připojování",
            hu: "Csatlakozás", vi: "Đang kết nối", uk: "Підключення", el: "Σύνδεση", ro: "Se conectează",
            th: "กำลังเชื่อมต่อ", fi: "Yhdistetään"
        },
        paused_status: {
            en: "Paused", fr: "En pause", es: "En pausa", de: "Pausiert", it: "In pausa",
            nl: "Gepauzeerd", pt: "Pausado", ru: "Пауза", ja: "一時停止", zh: "已暂停",
            ko: "일시정지", ar: "متوقف مؤقتاً", hi: "रुका हुआ", id: "Dijeda", tr: "Duraklatıldı",
            pl: "Wstrzymano", sv: "Pausad", da: "Sat på pause", no: "Satt på pause", cs: "Pozastaveno",
            hu: "Szüneteltetve", vi: "Tạm dừng", uk: "Пауза", el: "Σε παύση", ro: "În pauză",
            th: "หยุดชั่วคราว", fi: "Tauolla"
        },
        retrying_in: {
            en: "{err}, retrying in {s} s", fr: "{err}, nouvel essai dans {s} s", es: "{err}, reintentando en {s} s", de: "{err}, neuer Versuch in {s} s", it: "{err}, riprovo tra {s} s",
            nl: "{err}, opnieuw proberen over {s} s", pt: "{err}, tentando novamente em {s} s", ru: "{err}, повтор через {s} с", ja: "{err}、{s}秒後に再試行", zh: "{err}，{s} 秒后重试",
            ko: "{err}, {s}초 후 재시도", ar: "{err}، إعادة المحاولة خلال {s} ث", hi: "{err}, {s} सेकंड में पुनः प्रयास", id: "{err}, mencoba lagi dalam {s} dtk", tr: "{err}, {s} sn içinde yeniden deneniyor",
            pl: "{err}, ponowna próba za {s} s", sv: "{err}, försöker igen om {s} s", da: "{err}, prøver igen om {s} s", no: "{err}, prøver igjen om {s} s", cs: "{err}, nový pokus za {s} s",
            hu: "{err}, újrapróbálás {s} mp múlva", vi: "{err}, thử lại sau {s} giây", uk: "{err}, повтор через {s} с", el: "{err}, επανάληψη σε {s} δ", ro: "{err}, reîncercare în {s} s",
            th: "{err} กำลังลองใหม่ใน {s} วินาที", fi: "{err}, yritetään uudelleen {s} s"
        },
        skipping_suffix: {
            en: "{err}, skipping", fr: "{err}, suivant", es: "{err}, omitiendo", de: "{err}, überspringe", it: "{err}, passo al prossimo",
            nl: "{err}, overslaan", pt: "{err}, pulando", ru: "{err}, пропуск", ja: "{err}、スキップ中", zh: "{err}，已跳过",
            ko: "{err}, 건너뛰는 중", ar: "{err}، جارٍ التخطي", hi: "{err}, छोड़ रहे हैं", id: "{err}, melewati", tr: "{err}, atlanıyor",
            pl: "{err}, pomijanie", sv: "{err}, hoppar över", da: "{err}, springer over", no: "{err}, hopper over", cs: "{err}, přeskakuji",
            hu: "{err}, kihagyás", vi: "{err}, đang bỏ qua", uk: "{err}, пропуск", el: "{err}, παράλειψη", ro: "{err}, se sare peste",
            th: "{err} กำลังข้าม", fi: "{err}, ohitetaan"
        },
        tap_play_autoplay: {
            en: "tap play to start (browser blocked autoplay)", fr: "appuyez sur lecture (lecture auto bloquée)", es: "toca reproducir (reproducción automática bloqueada)", de: "zum Starten antippen (Autoplay blockiert)", it: "tocca riproduci (autoplay bloccato)",
            nl: "tik op afspelen (autoplay geblokkeerd)", pt: "toque em reproduzir (reprodução automática bloqueada)", ru: "нажмите «Играть» (автозапуск заблокирован)", ja: "再生をタップしてください（自動再生がブロックされました）", zh: "点击播放以开始（浏览器阻止了自动播放）",
            ko: "재생을 탭하세요 (자동 재생이 차단됨)", ar: "انقر على تشغيل للبدء (المتصفح منع التشغيل التلقائي)", hi: "शुरू करने के लिए चलाएं दबाएं (ऑटोप्ले अवरुद्ध)", id: "ketuk putar untuk mulai (putar otomatis diblokir)", tr: "başlatmak için çal'a dokunun (otomatik çalma engellendi)",
            pl: "dotknij Odtwórz (autoodtwarzanie zablokowane)", sv: "tryck på spela (automatisk uppspelning blockerad)", da: "tryk på afspil (autoafspilning blokeret)", no: "trykk på spill (autoavspilling blokkert)", cs: "klepněte na přehrát (automatické přehrávání blokováno)",
            hu: "koppintson a lejátszásra (automatikus lejátszás tiltva)", vi: "chạm phát để bắt đầu (trình duyệt chặn tự phát)", uk: "натисніть «Грати» (автовідтворення заблоковано)", el: "πατήστε αναπαραγωγή (αποκλείστηκε η αυτόματη αναπαραγωγή)", ro: "atinge redare (redarea automată a fost blocată)",
            th: "แตะเล่นเพื่อเริ่ม (เบราว์เซอร์บล็อกการเล่นอัตโนมัติ)", fi: "napauta toista (automaattitoisto estetty)"
        },
        custom_stream: {
            en: "Custom stream", fr: "Flux personnalisé", es: "Transmisión personalizada", de: "Eigener Stream", it: "Stream personalizzato",
            nl: "Aangepaste stream", pt: "Stream personalizado", ru: "Свой поток", ja: "カスタムストリーム", zh: "自定义流",
            ko: "사용자 지정 스트림", ar: "بث مخصص", hi: "कस्टम स्ट्रीम", id: "Siaran kustom", tr: "Özel yayın",
            pl: "Własny strumień", sv: "Anpassad ström", da: "Tilpasset stream", no: "Tilpasset strøm", cs: "Vlastní stream",
            hu: "Egyéni adatfolyam", vi: "Luồng tùy chỉnh", uk: "Власний потік", el: "Προσαρμοσμένη ροή", ro: "Flux personalizat",
            th: "สตรีมกำหนดเอง", fi: "Mukautettu virta"
        },
        add_favourite: {
            en: "Add to favourites", fr: "Ajouter aux favoris", es: "Añadir a favoritos", de: "Zu Favoriten hinzufügen", it: "Aggiungi ai preferiti",
            nl: "Toevoegen aan favorieten", pt: "Adicionar aos favoritos", ru: "Добавить в избранное", ja: "お気に入りに追加", zh: "添加到收藏",
            ko: "즐겨찾기에 추가", ar: "إضافة إلى المفضلة", hi: "पसंदीदा में जोड़ें", id: "Tambahkan ke favorit", tr: "Favorilere ekle",
            pl: "Dodaj do ulubionych", sv: "Lägg till i favoriter", da: "Føj til favoritter", no: "Legg til i favoritter", cs: "Přidat do oblíbených",
            hu: "Hozzáadás a kedvencekhez", vi: "Thêm vào yêu thích", uk: "Додати до вибраного", el: "Προσθήκη στα αγαπημένα", ro: "Adaugă la favorite",
            th: "เพิ่มในรายการโปรด", fi: "Lisää suosikkeihin"
        },
        remove_favourite: {
            en: "Remove from favourites", fr: "Retirer des favoris", es: "Quitar de favoritos", de: "Aus Favoriten entfernen", it: "Rimuovi dai preferiti",
            nl: "Verwijderen uit favorieten", pt: "Remover dos favoritos", ru: "Удалить из избранного", ja: "お気に入りから削除", zh: "从收藏移除",
            ko: "즐겨찾기에서 제거", ar: "إزالة من المفضلة", hi: "पसंदीदा से हटाएं", id: "Hapus dari favorit", tr: "Favorilerden çıkar",
            pl: "Usuń z ulubionych", sv: "Ta bort från favoriter", da: "Fjern fra favoritter", no: "Fjern fra favoritter", cs: "Odebrat z oblíbených",
            hu: "Eltávolítás a kedvencekből", vi: "Xóa khỏi yêu thích", uk: "Видалити з вибраного", el: "Αφαίρεση από τα αγαπημένα", ro: "Elimină de la favorite",
            th: "ลบออกจากรายการโปรด", fi: "Poista suosikeista"
        },
        previous_station: {
            en: "Previous station", fr: "Station précédente", es: "Emisora anterior", de: "Vorheriger Sender", it: "Stazione precedente",
            nl: "Vorige zender", pt: "Estação anterior", ru: "Предыдущая станция", ja: "前の放送局", zh: "上一个电台",
            ko: "이전 방송국", ar: "المحطة السابقة", hi: "पिछला स्टेशन", id: "Stasiun sebelumnya", tr: "Önceki istasyon",
            pl: "Poprzednia stacja", sv: "Föregående station", da: "Forrige station", no: "Forrige stasjon", cs: "Předchozí stanice",
            hu: "Előző állomás", vi: "Đài trước", uk: "Попередня станція", el: "Προηγούμενος σταθμός", ro: "Postul anterior",
            th: "สถานีก่อนหน้า", fi: "Edellinen asema"
        },
        next_station: {
            en: "Next station", fr: "Station suivante", es: "Emisora siguiente", de: "Nächster Sender", it: "Stazione successiva",
            nl: "Volgende zender", pt: "Próxima estação", ru: "Следующая станция", ja: "次の放送局", zh: "下一个电台",
            ko: "다음 방송국", ar: "المحطة التالية", hi: "अगला स्टेशन", id: "Stasiun berikutnya", tr: "Sonraki istasyon",
            pl: "Następna stacja", sv: "Nästa station", da: "Næste station", no: "Neste stasjon", cs: "Další stanice",
            hu: "Következő állomás", vi: "Đài tiếp theo", uk: "Наступна станція", el: "Επόμενος σταθμός", ro: "Postul următor",
            th: "สถานีถัดไป", fi: "Seuraava asema"
        },
        play_pause: {
            en: "Play/pause", fr: "Lecture/pause", es: "Reproducir/pausar", de: "Wiedergabe/Pause", it: "Riproduci/pausa",
            nl: "Afspelen/pauzeren", pt: "Reproduzir/pausar", ru: "Играть/пауза", ja: "再生/一時停止", zh: "播放/暂停",
            ko: "재생/일시정지", ar: "تشغيل/إيقاف مؤقت", hi: "चलाएं/रोकें", id: "Putar/jeda", tr: "Çal/duraklat",
            pl: "Odtwórz/pauza", sv: "Spela/pausa", da: "Afspil/pause", no: "Spill/pause", cs: "Přehrát/pozastavit",
            hu: "Lejátszás/szünet", vi: "Phát/tạm dừng", uk: "Грати/пауза", el: "Αναπαραγωγή/παύση", ro: "Redare/pauză",
            th: "เล่น/หยุดชั่วคราว", fi: "Toisto/tauko"
        },
        err_not_found: {
            en: "not found", fr: "introuvable", es: "no encontrada", de: "nicht gefunden", it: "non trovata",
            nl: "niet gevonden", pt: "não encontrada", ru: "не найдено", ja: "見つかりません", zh: "未找到",
            ko: "찾을 수 없음", ar: "غير موجود", hi: "नहीं मिला", id: "tidak ditemukan", tr: "bulunamadı",
            pl: "nie znaleziono", sv: "hittades inte", da: "ikke fundet", no: "ikke funnet", cs: "nenalezeno",
            hu: "nem található", vi: "không tìm thấy", uk: "не знайдено", el: "δεν βρέθηκε", ro: "negăsit",
            th: "ไม่พบ", fi: "ei löytynyt"
        },
        err_denied: {
            en: "access denied", fr: "accès refusé", es: "acceso denegado", de: "Zugriff verweigert", it: "accesso negato",
            nl: "toegang geweigerd", pt: "acesso negado", ru: "доступ запрещён", ja: "アクセス拒否", zh: "拒绝访问",
            ko: "접근 거부됨", ar: "تم رفض الوصول", hi: "पहुंच अस्वीकृत", id: "akses ditolak", tr: "erişim reddedildi",
            pl: "odmowa dostępu", sv: "åtkomst nekad", da: "adgang nægtet", no: "tilgang nektet", cs: "přístup odepřen",
            hu: "hozzáférés megtagadva", vi: "từ chối truy cập", uk: "доступ заборонено", el: "απαγορεύτηκε η πρόσβαση", ro: "acces refuzat",
            th: "ถูกปฏิเสธการเข้าถึง", fi: "pääsy estetty"
        },
        err_geo: {
            en: "not available in your region", fr: "indisponible dans votre région", es: "no disponible en tu región", de: "in deiner Region nicht verfügbar", it: "non disponibile nella tua area",
            nl: "niet beschikbaar in jouw regio", pt: "indisponível na sua região", ru: "недоступно в вашем регионе", ja: "お住まいの地域では利用不可", zh: "您所在地区不可用",
            ko: "해당 지역에서 이용 불가", ar: "غير متاح في منطقتك", hi: "आपके क्षेत्र में उपलब्ध नहीं", id: "tidak tersedia di wilayah Anda", tr: "bölgenizde kullanılamıyor",
            pl: "niedostępne w Twoim regionie", sv: "ej tillgänglig i din region", da: "ikke tilgængelig i din region", no: "ikke tilgjengelig i din region", cs: "ve vašem regionu nedostupné",
            hu: "az Ön régiójában nem érhető el", vi: "không khả dụng tại khu vực của bạn", uk: "недоступно у вашому регіоні", el: "μη διαθέσιμο στην περιοχή σας", ro: "indisponibil în regiunea ta",
            th: "ไม่พร้อมใช้งานในภูมิภาคของคุณ", fi: "ei saatavilla alueellasi"
        },
        err_unsupported: {
            en: "unplayable format", fr: "format non pris en charge", es: "formato no compatible", de: "nicht abspielbares Format", it: "formato non riproducibile",
            nl: "niet-afspeelbaar formaat", pt: "formato incompatível", ru: "неподдерживаемый формат", ja: "再生できない形式", zh: "不支持的格式",
            ko: "재생할 수 없는 형식", ar: "تنسيق غير مدعوم", hi: "असमर्थित प्रारूप", id: "format tidak didukung", tr: "oynatılamayan biçim",
            pl: "nieobsługiwany format", sv: "formatet kan inte spelas", da: "format kan ikke afspilles", no: "formatet kan ikke spilles", cs: "nepřehratelný formát",
            hu: "lejátszhatatlan formátum", vi: "định dạng không phát được", uk: "непідтримуваний формат", el: "μη υποστηριζόμενη μορφή", ro: "format incompatibil",
            th: "รูปแบบที่ไม่รองรับ", fi: "muotoa ei voi toistaa"
        },
        err_network: {
            en: "connection problem", fr: "problème de connexion", es: "problema de conexión", de: "Verbindungsproblem", it: "problema di connessione",
            nl: "verbindingsprobleem", pt: "problema de conexão", ru: "проблема с сетью", ja: "接続エラー", zh: "连接问题",
            ko: "연결 문제", ar: "مشكلة في الاتصال", hi: "कनेक्शन समस्या", id: "masalah koneksi", tr: "bağlantı sorunu",
            pl: "problem z połączeniem", sv: "anslutningsproblem", da: "forbindelsesproblem", no: "tilkoblingsproblem", cs: "problém s připojením",
            hu: "kapcsolati hiba", vi: "lỗi kết nối", uk: "проблема з підключенням", el: "πρόβλημα σύνδεσης", ro: "problemă de conexiune",
            th: "ปัญหาการเชื่อมต่อ", fi: "yhteysongelma"
        },
        err_timeout: {
            en: "no response", fr: "aucune réponse", es: "sin respuesta", de: "keine Antwort", it: "nessuna risposta",
            nl: "geen reactie", pt: "sem resposta", ru: "нет ответа", ja: "応答なし", zh: "无响应",
            ko: "응답 없음", ar: "لا توجد استجابة", hi: "कोई उत्तर नहीं", id: "tidak ada respons", tr: "yanıt yok",
            pl: "brak odpowiedzi", sv: "inget svar", da: "intet svar", no: "intet svar", cs: "žádná odpověď",
            hu: "nincs válasz", vi: "không phản hồi", uk: "немає відповіді", el: "καμία απόκριση", ro: "fără răspuns",
            th: "ไม่ตอบสนอง", fi: "ei vastausta"
        },
        err_offline: {
            en: "offline", fr: "hors ligne", es: "sin conexión", de: "offline", it: "offline",
            nl: "offline", pt: "offline", ru: "нет сети", ja: "オフライン", zh: "离线",
            ko: "오프라인", ar: "غير متصل", hi: "ऑफ़लाइन", id: "offline", tr: "çevrimdışı",
            pl: "offline", sv: "offline", da: "offline", no: "frakoblet", cs: "offline",
            hu: "offline", vi: "ngoại tuyến", uk: "офлайн", el: "εκτός σύνδεσης", ro: "offline",
            th: "ออฟไลน์", fi: "offline"
        },
        err_insecure: {
            en: "http stream blocked on an https page", fr: "flux http bloqué sur page https", es: "flujo http bloqueado en página https", de: "HTTP-Stream auf HTTPS-Seite blockiert", it: "stream http bloccato su pagina https",
            nl: "http-stream geblokkeerd op https-pagina", pt: "stream http bloqueado em página https", ru: "http-поток заблокирован на https-странице", ja: "httpsページではhttpストリームがブロックされます", zh: "https 页面阻止了 http 流",
            ko: "https 페이지에서 http 스트림이 차단됨", ar: "تم حظر بث http على صفحة https", hi: "https पृष्ठ पर http स्ट्रीम अवरुद्ध", id: "siaran http diblokir di halaman https", tr: "https sayfasında http yayını engellendi",
            pl: "strumień http zablokowany na stronie https", sv: "http-ström blockerad på https-sida", da: "http-stream blokeret på https-side", no: "http-strøm blokkert på https-side", cs: "http stream blokován na https stránce",
            hu: "http adatfolyam blokkolva https oldalon", vi: "luồng http bị chặn trên trang https", uk: "http-потік заблоковано на https-сторінці", el: "η ροή http αποκλείστηκε σε σελίδα https", ro: "flux http blocat pe pagină https",
            th: "สตรีม http ถูกบล็อกบนหน้า https", fi: "http-virta estetty https-sivulla"
        },
        err_unknown: {
            en: "cannot connect", fr: "connexion impossible", es: "no se puede conectar", de: "Verbindung fehlgeschlagen", it: "impossibile connettersi",
            nl: "kan geen verbinding maken", pt: "não foi possível conectar", ru: "не удалось подключиться", ja: "接続できません", zh: "无法连接",
            ko: "연결할 수 없음", ar: "تعذر الاتصال", hi: "कनेक्ट नहीं हो सका", id: "tidak dapat terhubung", tr: "bağlanılamıyor",
            pl: "nie można połączyć", sv: "kan inte ansluta", da: "kan ikke forbinde", no: "kan ikke koble til", cs: "nelze se připojit",
            hu: "nem lehet csatlakozni", vi: "không thể kết nối", uk: "не вдалося підключитися", el: "αδυναμία σύνδεσης", ro: "nu se poate conecta",
            th: "ไม่สามารถเชื่อมต่อได้", fi: "yhteyttä ei saada"
        },
        stations_count: {
            en: "{n} stations", fr: "{n} stations", es: "{n} emisoras", de: "{n} Sender", it: "{n} stazioni",
            nl: "{n} zenders", pt: "{n} estações", ru: "{n} станций", ja: "{n}局", zh: "{n} 个电台",
            ko: "{n}개 방송국", ar: "{n} محطة", hi: "{n} स्टेशन", id: "{n} stasiun", tr: "{n} istasyon",
            pl: "{n} stacji", sv: "{n} stationer", da: "{n} stationer", no: "{n} stasjoner", cs: "{n} stanic",
            hu: "{n} állomás", vi: "{n} đài", uk: "{n} станцій", el: "{n} σταθμοί", ro: "{n} posturi",
            th: "{n} สถานี", fi: "{n} asemaa"
        },
        best_matches: {
            en: "Best matches", fr: "Meilleurs résultats", es: "Mejores coincidencias", de: "Beste Treffer", it: "Migliori risultati",
            nl: "Beste resultaten", pt: "Melhores resultados", ru: "Лучшие совпадения", ja: "最適な一致", zh: "最佳匹配",
            ko: "최적 일치", ar: "أفضل النتائج", hi: "सर्वश्रेष्ठ परिणाम", id: "Hasil terbaik", tr: "En iyi eşleşmeler",
            pl: "Najlepsze dopasowania", sv: "Bästa träffar", da: "Bedste match", no: "Beste treff", cs: "Nejlepší shody",
            hu: "Legjobb találatok", vi: "Khớp nhất", uk: "Найкращі збіги", el: "Καλύτερα αποτελέσματα", ro: "Cele mai bune rezultate",
            th: "ผลลัพธ์ที่ตรงที่สุด", fi: "Parhaat osumat"
        },
        results: {
            en: "Results ({n})", fr: "Résultats ({n})", es: "Resultados ({n})", de: "Ergebnisse ({n})", it: "Risultati ({n})",
            nl: "Resultaten ({n})", pt: "Resultados ({n})", ru: "Результаты ({n})", ja: "結果 ({n})", zh: "结果 ({n})",
            ko: "결과 ({n})", ar: "النتائج ({n})", hi: "परिणाम ({n})", id: "Hasil ({n})", tr: "Sonuçlar ({n})",
            pl: "Wyniki ({n})", sv: "Resultat ({n})", da: "Resultater ({n})", no: "Resultater ({n})", cs: "Výsledky ({n})",
            hu: "Találatok ({n})", vi: "Kết quả ({n})", uk: "Результати ({n})", el: "Αποτελέσματα ({n})", ro: "Rezultate ({n})",
            th: "ผลลัพธ์ ({n})", fi: "Tulokset ({n})"
        },
        show_more: {
            en: "Show {n} more ({left} left)", fr: "Afficher {n} de plus ({left} restants)", es: "Mostrar {n} más (quedan {left})", de: "{n} weitere anzeigen ({left} übrig)", it: "Mostra altri {n} ({left} rimasti)",
            nl: "Toon nog {n} ({left} over)", pt: "Mostrar mais {n} ({left} restantes)", ru: "Показать ещё {n} (осталось {left})", ja: "さらに{n}件表示（残り{left}件）", zh: "再显示 {n} 个（剩余 {left} 个）",
            ko: "{n}개 더 보기 ({left}개 남음)", ar: "عرض {n} المزيد (المتبقي {left})", hi: "{n} और दिखाएं ({left} शेष)", id: "Tampilkan {n} lagi ({left} tersisa)", tr: "{n} tane daha göster ({left} kaldı)",
            pl: "Pokaż {n} więcej (zostało {left})", sv: "Visa {n} till ({left} kvar)", da: "Vis {n} mere ({left} tilbage)", no: "Vis {n} flere ({left} igjen)", cs: "Zobrazit dalších {n} (zbývá {left})",
            hu: "További {n} mutatása ({left} maradt)", vi: "Hiện thêm {n} (còn {left})", uk: "Показати ще {n} (залишилось {left})", el: "Εμφάνιση {n} ακόμα ({left} απομένουν)", ro: "Arată încă {n} ({left} rămase)",
            th: "แสดงเพิ่ม {n} (เหลือ {left})", fi: "Näytä {n} lisää ({left} jäljellä)"
        },
        show_all: {
            en: "Show all", fr: "Tout afficher", es: "Mostrar todo", de: "Alle anzeigen", it: "Mostra tutti",
            nl: "Alles tonen", pt: "Mostrar tudo", ru: "Показать все", ja: "すべて表示", zh: "显示全部",
            ko: "모두 보기", ar: "عرض الكل", hi: "सभी दिखाएं", id: "Tampilkan semua", tr: "Tümünü göster",
            pl: "Pokaż wszystkie", sv: "Visa alla", da: "Vis alle", no: "Vis alle", cs: "Zobrazit vše",
            hu: "Összes mutatása", vi: "Hiện tất cả", uk: "Показати всі", el: "Εμφάνιση όλων", ro: "Arată tot",
            th: "แสดงทั้งหมด", fi: "Näytä kaikki"
        },
        name_matches: {
            en: "Name matches ({n})", fr: "Par nom ({n})", es: "Por nombre ({n})", de: "Namenstreffer ({n})", it: "Per nome ({n})",
            nl: "Op naam ({n})", pt: "Por nome ({n})", ru: "По названию ({n})", ja: "局名一致 ({n})", zh: "名称匹配 ({n})",
            ko: "이름 일치 ({n})", ar: "تطابق الاسم ({n})", hi: "नाम मिलान ({n})", id: "Cocok nama ({n})", tr: "Ada göre ({n})",
            pl: "Wg nazwy ({n})", sv: "Namnträffar ({n})", da: "Navnematch ({n})", no: "Navnetreff ({n})", cs: "Shody názvu ({n})",
            hu: "Név egyezés ({n})", vi: "Khớp tên ({n})", uk: "За назвою ({n})", el: "Κατά όνομα ({n})", ro: "După nume ({n})",
            th: "ตรงตามชื่อ ({n})", fi: "Nimiosumat ({n})"
        },
        similar_to: {
            en: "Similar to {name}", fr: "Similaire à {name}", es: "Similar a {name}", de: "Ähnlich wie {name}", it: "Simile a {name}",
            nl: "Vergelijkbaar met {name}", pt: "Similar a {name}", ru: "Похожие на {name}", ja: "{name}に似た局", zh: "与 {name} 相似",
            ko: "{name}와 비슷한 방송", ar: "مشابه لـ {name}", hi: "{name} के समान", id: "Mirip {name}", tr: "{name} benzeri",
            pl: "Podobne do {name}", sv: "Liknar {name}", da: "Ligner {name}", no: "Ligner på {name}", cs: "Podobné {name}",
            hu: "Hasonló: {name}", vi: "Tương tự {name}", uk: "Схожі на {name}", el: "Παρόμοια με {name}", ro: "Similar cu {name}",
            th: "คล้ายกับ {name}", fi: "Samankaltaisia kuin {name}"
        },
        stations_like: {
            en: "Stations like {name}", fr: "Stations comme {name}", es: "Emisoras como {name}", de: "Sender wie {name}", it: "Stazioni come {name}",
            nl: "Zenders zoals {name}", pt: "Estações como {name}", ru: "Станции, похожие на {name}", ja: "{name}のような放送局", zh: "类似 {name} 的电台",
            ko: "{name} 같은 방송국", ar: "محطات مشابهة لـ {name}", hi: "{name} जैसे स्टेशन", id: "Stasiun seperti {name}", tr: "{name} gibi istasyonlar",
            pl: "Stacje podobne do {name}", sv: "Stationer som {name}", da: "Stationer som {name}", no: "Stasjoner som {name}", cs: "Stanice jako {name}",
            hu: "Hasonló állomások: {name}", vi: "Các đài giống {name}", uk: "Станції, схожі на {name}", el: "Σταθμοί σαν {name}", ro: "Posturi ca {name}",
            th: "สถานีคล้าย {name}", fi: "Asemia kuten {name}"
        },
        recommended: {
            en: "Recommended", fr: "Recommandées", es: "Recomendadas", de: "Empfohlen", it: "Consigliate",
            nl: "Aanbevolen", pt: "Recomendadas", ru: "Рекомендации", ja: "おすすめ", zh: "为你推荐",
            ko: "추천", ar: "موصى به", hi: "अनुशंसित", id: "Direkomendasikan", tr: "Önerilen",
            pl: "Polecane", sv: "Rekommenderat", da: "Anbefalet", no: "Anbefalt", cs: "Doporučené",
            hu: "Ajánlott", vi: "Đề xuất", uk: "Рекомендовані", el: "Προτεινόμενα", ro: "Recomandate",
            th: "แนะนำ", fi: "Suositellut"
        },
        for_you_empty: {
            en: "Listen to a few stations (10 s or more) and this fills in.", fr: "Écoutez quelques stations (10 s ou plus) pour remplir cette liste.", es: "Escucha algunas emisoras (10 s o más) y esta lista se completará.", de: "Höre ein paar Sender (mind. 10 s), dann füllt sich diese Liste.", it: "Ascolta alcune stazioni (almeno 10 s) e la lista si riempirà.",
            nl: "Luister naar een paar zenders (10 s of langer) om dit te vullen.", pt: "Ouça algumas estações (10 s ou mais) e esta lista será preenchida.", ru: "Послушайте несколько станций (от 10 с), и здесь появятся рекомендации.", ja: "いくつかの局を10秒以上聴くとおすすめが表示されます。", zh: "收听几个电台（10 秒以上）后这里会自动生成推荐。",
            ko: "몇 개의 방송국을 10초 이상 들으면 추천이 채워집니다.", ar: "استمع لبضع محطات (10 ثوانٍ أو أكثر) وستمتلئ هذه القائمة.", hi: "कुछ स्टेशन सुनें (10 सेकंड या अधिक) और यह सूची भर जाएगी।", id: "Dengarkan beberapa stasiun (10 detik atau lebih) dan daftar ini akan terisi.", tr: "Birkaç istasyon dinleyin (10 sn veya daha fazla), burası dolacaktır.",
            pl: "Posłuchaj kilku stacji (co najmniej 10 s), a lista się wypełni.", sv: "Lyssna på några stationer (10 s eller mer) så fylls listan på.", da: "Lyt til nogle få stationer (10 s eller mere), så fyldes listen op.", no: "Lytt til noen stasjoner (10 s eller mer), så fylles listen opp.", cs: "Poslechněte si pár stanic (10 s a více) a seznam se zaplní.",
            hu: "Hallgasson néhány állomást (legalább 10 mp-ig), és ez feltöltődik.", vi: "Nghe vài đài (10 giây trở lên) để danh sách này tự điền.", uk: "Послухайте кілька станцій (від 10 с), і список заповниться.", el: "Ακούστε μερικούς σταθμούς (10 δ ή περισσότερο) και θα γεμίσει.", ro: "Ascultă câteva posturi (10 s sau mai mult) și lista se va completa.",
            th: "ฟังสักสองสามสถานี (10 วินาทีขึ้นไป) แล้วรายการนี้จะแสดงขึ้น", fi: "Kuuntele muutamaa asemaa (vähintään 10 s), niin lista täyttyy."
        },
        history_empty: {
            en: "Nothing yet. Tap a station to play it.", fr: "Rien pour l'instant. Touchez une station pour l'écouter.", es: "Nada todavía. Toca una emisora para reproducirla.", de: "Noch nichts. Tippe einen Sender zum Abspielen an.", it: "Ancora nulla. Tocca una stazione per ascoltarla.",
            nl: "Nog niets. Tik op een zender om af te spelen.", pt: "Nada ainda. Toque em uma estação para ouvir.", ru: "Пока пусто. Нажмите на станцию для воспроизведения.", ja: "まだ履歴がありません。局をタップして再生してください。", zh: "暂无记录。点击任意电台即可播放。",
            ko: "아직 기록이 없습니다. 방송국을 탭해 재생하세요.", ar: "لا يوجد شيء بعد. انقر على محطة لتشغيلها.", hi: "अभी कुछ नहीं। चलाने के लिए किसी स्टेशन को छुएं।", id: "Belum ada. Ketuk stasiun untuk memutarnya.", tr: "Henüz bir şey yok. Çalmak için bir istasyona dokunun.",
            pl: "Jeszcze nic. Dotknij stacji, aby ją odtworzyć.", sv: "Inget än. Tryck på en station för att spela den.", da: "Intet endnu. Tryk på en station for at afspille den.", no: "Ingenting ennå. Trykk på en stasjon for å spille den.", cs: "Zatím nic. Klepnutím na stanici ji přehrajete.",
            hu: "Még nincs semmi. Érintsen meg egy állomást a lejátszáshoz.", vi: "Chưa có gì. Chạm vào một đài để phát.", uk: "Поки порожньо. Торкніться станції, щоб увімкнути.", el: "Τίποτα ακόμα. Πατήστε έναν σταθμό για αναπαραγωγή.", ro: "Nimic încă. Atinge un post pentru a-l asculta.",
            th: "ยังไม่มีประวัติ แตะสถานีเพื่อเริ่มเล่น", fi: "Ei vielä mitään. Napauta asemaa toistaaksesi."
        },
        liked_empty: {
            en: "No liked stations yet. Tap ♡ in the player or on a station to like it.", fr: "Aucune station aimée. Touchez ♡ dans le lecteur ou sur une station.", es: "Aún no hay favoritas. Toca ♡ en el reproductor o en una emisora.", de: "Noch keine Favoriten. Tippe im Player oder bei einem Sender auf ♡.", it: "Nessuna stazione preferita. Tocca ♡ nel player o su una stazione.",
            nl: "Nog geen favorieten. Tik op ♡ in de speler of bij een zender.", pt: "Nenhuma estação curtida. Toque em ♡ no player ou em uma estação.", ru: "Пока нет избранных. Нажмите ♡ в плеере или на станции.", ja: "お気に入りはまだありません。プレーヤーや局の♡をタップしてください。", zh: "还没有喜欢的电台。点击播放器或电台上的 ♡ 即可收藏。",
            ko: "좋아요한 방송국이 없습니다. 플레이어나 방송국에서 ♡를 탭하세요.", ar: "لا توجد محطات مفضلة بعد. انقر على ♡ في المشغل أو على محطة.", hi: "अभी कोई पसंदीदा स्टेशन नहीं। पसंद करने के लिए प्लेयर या स्टेशन पर ♡ दबाएं।", id: "Belum ada stasiun disukai. Ketuk ♡ di pemutar atau stasiun.", tr: "Henüz beğenilen istasyon yok. Beğenmek için oynatıcıdaki veya istasyondaki ♡ simgesine dokunun.",
            pl: "Brak polubionych stacji. Dotknij ♡ w odtwarzaczu lub na stacji.", sv: "Inga gillade stationer än. Tryck på ♡ i spelaren eller på en station.", da: "Ingen favoritter endnu. Tryk på ♡ i afspilleren eller på en station.", no: "Ingen likte stasjoner ennå. Trykk på ♡ i spilleren eller på en stasjon.", cs: "Zatím žádné oblíbené. Klepněte na ♡ v přehrávači nebo u stanice.",
            hu: "Még nincsenek kedvelt állomások. Koppintson a ♡ ikonra a lejátszóban vagy egy állomásnál.", vi: "Chưa có đài yêu thích. Chạm ♡ trong trình phát hoặc trên đài.", uk: "Поки немає вибраних. Натисніть ♡ у плеєрі або на станції.", el: "Δεν υπάρχουν αγαπημένοι σταθμοί. Πατήστε ♡ στον player ή σε έναν σταθμό.", ro: "Niciun post apreciat încă. Atinge ♡ în player sau pe un post.",
            th: "ยังไม่มีสถานีที่ถูกใจ แตะ ♡ ในเครื่องเล่นหรือบนสถานีเพื่อถูกใจ", fi: "Ei vielä tykättyjä asemia. Napauta ♡ soittimessa tai asemalla."
        },
        last_24h: {
            en: "Last 24 h", fr: "24 h", es: "Últimas 24 h", de: "Letzte 24 Std.", it: "Ultime 24 ore",
            nl: "Laatste 24 u", pt: "Últimas 24 h", ru: "За 24 ч", ja: "過去24時間", zh: "过去 24 小时",
            ko: "최근 24시간", ar: "آخر 24 ساعة", hi: "पिछले 24 घंटे", id: "24 jam terakhir", tr: "Son 24 saat",
            pl: "Ostatnie 24 h", sv: "Senaste 24 t", da: "Sidste 24 t", no: "Siste 24 t", cs: "Posledních 24 h",
            hu: "Elmúlt 24 óra", vi: "24 giờ qua", uk: "За 24 год", el: "Τελευταίες 24 ώρες", ro: "Ultimele 24 h",
            th: "24 ชม. ล่าสุด", fi: "Viimeiset 24 h"
        },
        last_7d: {
            en: "Last 7 days", fr: "7 jours", es: "Últimos 7 días", de: "Letzte 7 Tage", it: "Ultimi 7 giorni",
            nl: "Laatste 7 dagen", pt: "Últimos 7 dias", ru: "За 7 дней", ja: "過去7日間", zh: "过去 7 天",
            ko: "최근 7일", ar: "آخر 7 أيام", hi: "पिछले 7 दिन", id: "7 hari terakhir", tr: "Son 7 gün",
            pl: "Ostatnie 7 dni", sv: "Senaste 7 dagarna", da: "Sidste 7 dage", no: "Siste 7 dager", cs: "Posledních 7 dní",
            hu: "Elmúlt 7 nap", vi: "7 ngày qua", uk: "За 7 днів", el: "Τελευταίες 7 ημέρες", ro: "Ultimele 7 zile",
            th: "7 วันล่าสุด", fi: "Viimeiset 7 päivää"
        },
        loading: {
            en: "Loading…", fr: "Chargement…", es: "Cargando…", de: "Wird geladen…", it: "Caricamento…",
            nl: "Laden…", pt: "Carregando…", ru: "Загрузка…", ja: "読み込み中…", zh: "加载中…",
            ko: "불러오는 중…", ar: "جارٍ التحميل…", hi: "लोड हो रहा है…", id: "Memuat…", tr: "Yükleniyor…",
            pl: "Ładowanie…", sv: "Laddar…", da: "Indlæser…", no: "Laster…", cs: "Načítání…",
            hu: "Betöltés…", vi: "Đang tải…", uk: "Завантаження…", el: "Φόρτωση…", ro: "Se încarcă…",
            th: "กำลังโหลด…", fi: "Ladataan…"
        },
        trending_unavailable: {
            en: "Trending isn't available right now. Check back soon.", fr: "Les tendances sont indisponibles pour le moment.", es: "Tendencias no disponible ahora. Vuelve pronto.", de: "Trends sind gerade nicht verfügbar.", it: "Le tendenze non sono disponibili al momento.",
            nl: "Trending is nu niet beschikbaar. Probeer het later opnieuw.", pt: "Em alta indisponível no momento.", ru: "Тренды сейчас недоступны. Загляните позже.", ja: "トレンドは現在利用できません。", zh: "热门榜单暂时不可用，请稍后再试。",
            ko: "현재 인기 목록을 사용할 수 없습니다.", ar: "المتداول غير متاح الآن. عُد قريباً.", hi: "ट्रेंडिंग अभी उपलब्ध नहीं है।", id: "Tren sedang tidak tersedia. Coba lagi nanti.", tr: "Trendler şu anda kullanılamıyor.",
            pl: "Trendy są obecnie niedostępne.", sv: "Trender är inte tillgängliga just nu.", da: "Trending er ikke tilgængelig lige nu.", no: "Trender er ikke tilgjengelig akkurat nå.", cs: "Trendy nejsou momentálně dostupné.",
            hu: "A felkapottak most nem érhetők el.", vi: "Xu hướng hiện không khả dụng.", uk: "Тренди зараз недоступні.", el: "Οι τάσεις δεν είναι διαθέσιμες τώρα.", ro: "Tendințele nu sunt disponibile acum.",
            th: "ไม่สามารถดูรายการมาแรงได้ในขณะนี้", fi: "Nousussa ei ole nyt saatavilla."
        },
        trending_empty: {
            en: "Nothing trending yet. It fills in as people listen.", fr: "Aucune tendance pour l'instant.", es: "Nada en tendencia todavía.", de: "Noch keine Trends.", it: "Ancora nessuna tendenza.",
            nl: "Nog niets trending.", pt: "Nada em alta ainda.", ru: "В трендах пока пусто.", ja: "まだトレンドはありません。", zh: "暂无热门电台。",
            ko: "아직 인기 방송국이 없습니다.", ar: "لا يوجد محتوى متداول بعد.", hi: "अभी कुछ ट्रेंड नहीं कर रहा है।", id: "Belum ada yang tren.", tr: "Henüz trend yok.",
            pl: "Jeszcze brak trendów.", sv: "Inget trendar än.", da: "Intet trender endnu.", no: "Ingenting trender ennå.", cs: "Zatím žádné trendy.",
            hu: "Még nincs felkapott állomás.", vi: "Chưa có gì thịnh hành.", uk: "Поки нічого немає в трендах.", el: "Τίποτα στις τάσεις ακόμα.", ro: "Nimic în tendințe încă.",
            th: "ยังไม่มีรายการมาแรง", fi: "Ei vielä nousussa olevia asemia."
        },
        trending_meta: {
            en: "{n} stations by listening time · updated hourly", fr: "{n} stations par temps d'écoute · mis à jour chaque heure", es: "{n} emisoras por tiempo de escucha · cada hora", de: "{n} Sender nach Hörzeit · stündlich aktualisiert", it: "{n} stazioni per tempo di ascolto · ogni ora",
            nl: "{n} zenders op luistertijd · elk uur bijgewerkt", pt: "{n} estações por tempo de escuta · atualizado a cada hora", ru: "{n} станций по времени прослушивания · обновляется раз в час", ja: "聴取時間順 {n}局・毎時更新", zh: "按收听时长排序 {n} 个电台 · 每小时更新",
            ko: "청취 시간순 {n}개 방송국 · 매시간 업데이트", ar: "{n} محطة حسب وقت الاستماع · يُحدّث كل ساعة", hi: "सुनने के समय के अनुसार {n} स्टेशन · हर घंटे अपडेट", id: "{n} stasiun menurut waktu dengar · diperbarui tiap jam", tr: "Dinleme süresine göre {n} istasyon · saatlik güncellenir",
            pl: "{n} stacji wg czasu słuchania · co godzinę", sv: "{n} stationer efter lyssningstid · uppdateras varje timme", da: "{n} stationer efter lyttetid · opdateres hver time", no: "{n} stasjoner etter lyttetid · oppdateres hver time", cs: "{n} stanic podle doby poslechu · každou hodinu",
            hu: "{n} állomás hallgatási idő szerint · óránként frissítve", vi: "{n} đài theo thời gian nghe · cập nhật mỗi giờ", uk: "{n} станцій за часом прослуховування · щогодини", el: "{n} σταθμοί κατά χρόνο ακρόασης · ωριαία ενημέρωση", ro: "{n} posturi după timpul de ascultare · actualizat orar",
            th: "{n} สถานีตามเวลาฟัง · อัปเดตทุกชั่วโมง", fi: "{n} asemaa kuunteluajan mukaan · päivittyy tunneittain"
        },
        trending_meta_empty: {
            en: "Ranked by listening time across all listeners · updated hourly", fr: "Classé par temps d'écoute · mis à jour chaque heure", es: "Ordenado por tiempo de escucha · actualizado cada hora", de: "Sortiert nach Hörzeit aller Hörer · stündlich aktualisiert", it: "Classifica per tempo di ascolto · ogni ora",
            nl: "Gerangschikt op luistertijd · elk uur bijgewerkt", pt: "Classificado por tempo de escuta · atualizado a cada hora", ru: "Рейтинг по времени прослушивания · обновляется раз в час", ja: "全リスナーの聴取時間順・毎時更新", zh: "按所有听众的收听时长排名 · 每小时更新",
            ko: "전체 청취 시간 기준 순위 · 매시간 업데이트", ar: "مرتبة حسب وقت الاستماع · تُحدّث كل ساعة", hi: "सभी श्रोताओं के सुनने के समय के अनुसार · हर घंटे अपडेट", id: "Diurutkan berdasarkan waktu dengar · diperbarui tiap jam", tr: "Tüm dinleyicilerin süresine göre · saatlik güncellenir",
            pl: "Ranking wg czasu słuchania · co godzinę", sv: "Rankad efter lyssningstid · uppdateras varje timme", da: "Rangeret efter lyttetid · opdateres hver time", no: "Rangert etter lyttetid · oppdateres hver time", cs: "Řazeno podle doby poslechu · každou hodinu",
            hu: "Hallgatási idő szerinti rangsor · óránként frissítve", vi: "Xếp hạng theo thời gian nghe · cập nhật mỗi giờ", uk: "Рейтинг за часом прослуховування · щогодини", el: "Κατάταξη κατά χρόνο ακρόασης · ωριαία ενημέρωση", ro: "Clasat după timpul de ascultare · actualizat orar",
            th: "จัดอันดับตามเวลาฟังทั้งหมด · อัปเดตทุกชั่วโมง", fi: "Järjestetty kuunteluajan mukaan · päivittyy tunneittain"
        },
        loading_geo: {
            en: "Loading geography…", fr: "Chargement de la géographie…", es: "Cargando geografía…", de: "Geografie wird geladen…", it: "Caricamento geografia…",
            nl: "Geografie laden…", pt: "Carregando geografia…", ru: "Загрузка карты мира…", ja: "地理データを読み込み中…", zh: "正在加载地理数据…",
            ko: "지리 데이터 불러오는 중…", ar: "جارٍ تحميل الخريطة الجغرافية…", hi: "भूगोल लोड हो रहा है…", id: "Memuat geografi…", tr: "Coğrafya yükleniyor…",
            pl: "Ładowanie geografii…", sv: "Laddar geografi…", da: "Indlæser geografi…", no: "Laster geografi…", cs: "Načítání geografie…",
            hu: "Földrajz betöltése…", vi: "Đang tải bản đồ địa lý…", uk: "Завантаження географії…", el: "Φόρτωση γεωγραφίας…", ro: "Se încarcă geografia…",
            th: "กำลังโหลดแผนที่ภูมิศาสตร์…", fi: "Ladataan maantiedettä…"
        },
        geo_failed: {
            en: "Geography failed to load", fr: "Échec du chargement de la géographie", es: "Error al cargar la geografía", de: "Geografie konnte nicht geladen werden", it: "Impossibile caricare la geografia",
            nl: "Geografie kon niet worden geladen", pt: "Falha ao carregar geografia", ru: "Не удалось загрузить карту мира", ja: "地理データの読み込みに失敗", zh: "地理数据加载失败",
            ko: "지리 데이터 로드 실패", ar: "فشل تحميل الخريطة الجغرافية", hi: "भूगोल लोड नहीं हो सका", id: "Gagal memuat geografi", tr: "Coğrafya yüklenemedi",
            pl: "Nie udało się załadować geografii", sv: "Kunde inte ladda geografi", da: "Kunne ikke indlæse geografi", no: "Kunne ikke laste geografi", cs: "Načtení geografie selhalo",
            hu: "A földrajz betöltése sikertelen", vi: "Không thể tải bản đồ địa lý", uk: "Не вдалося завантажити географію", el: "Αποτυχία φόρτωσης γεωγραφίας", ro: "Încărcarea geografiei a eșuat",
            th: "โหลดแผนที่ภูมิศาสตร์ไม่สำเร็จ", fi: "Maantieteen lataus epäonnistui"
        },
        geo_status: {
            en: "{n} with a location · {c} countries", fr: "{n} localisées · {c} pays", es: "{n} con ubicación · {c} países", de: "{n} mit Standort · {c} Länder", it: "{n} con posizione · {c} paesi",
            nl: "{n} met locatie · {c} landen", pt: "{n} com localização · {c} países", ru: "{n} с координатами · {c} стран", ja: "位置情報あり {n}局・{c}か国", zh: "{n} 个有位置 · {c} 个国家",
            ko: "위치 있음 {n}개 · {c}개국", ar: "{n} بموقع جغرافي · {c} دولة", hi: "{n} स्थान सहित · {c} देश", id: "{n} dengan lokasi · {c} negara", tr: "Konumlu {n} · {c} ülke",
            pl: "{n} z lokalizacją · {c} krajów", sv: "{n} med plats · {c} länder", da: "{n} med placering · {c} lande", no: "{n} med sted · {c} land", cs: "{n} s polohou · {c} zemí",
            hu: "{n} hellyel · {c} ország", vi: "{n} có vị trí · {c} quốc gia", uk: "{n} з координатами · {c} країн", el: "{n} με τοποθεσία · {c} χώρες", ro: "{n} cu locație · {c} țări",
            th: "{n} ที่มีตำแหน่ง · {c} ประเทศ", fi: "{n} sijainnilla · {c} maata"
        },
        vis_status: {
            en: "Visualiser · {cur} · press again for {next}", fr: "Visualiseur · {cur} · appuyez encore pour {next}", es: "Visualizador · {cur} · pulsa otra vez para {next}", de: "Visualisierer · {cur} · erneut drücken für {next}", it: "Visualizzatore · {cur} · premi ancora per {next}",
            nl: "Visualisatie · {cur} · druk nogmaals voor {next}", pt: "Visualizador · {cur} · pressione novamente para {next}", ru: "Визуализатор · {cur} · нажмите ещё раз для {next}", ja: "ビジュアライザー・{cur}・もう一度押すと{next}", zh: "可视化 · {cur} · 再次点击切换为 {next}",
            ko: "비주얼라이저 · {cur} · 다시 누르면 {next}", ar: "المؤثرات البصرية · {cur} · اضغط مجدداً لـ {next}", hi: "विज़ुअलाइज़र · {cur} · {next} के लिए फिर दबाएं", id: "Visualisator · {cur} · tekan lagi untuk {next}", tr: "Görselleştirici · {cur} · {next} için tekrar basın",
            pl: "Wizualizator · {cur} · naciśnij ponownie dla {next}", sv: "Visualiserare · {cur} · tryck igen för {next}", da: "Visualisering · {cur} · tryk igen for {next}", no: "Visualisering · {cur} · trykk igjen for {next}", cs: "Vizualizér · {cur} · dalším stiskem {next}",
            hu: "Vizualizáció · {cur} · nyomja meg újra: {next}", vi: "Trình hiển thị · {cur} · nhấn lại cho {next}", uk: "Візуалізатор · {cur} · натисніть ще раз для {next}", el: "Οπτικοποίηση · {cur} · πατήστε ξανά για {next}", ro: "Vizualizator · {cur} · apasă din nou pentru {next}",
            th: "ภาพประกอบเสียง · {cur} · กดอีกครั้งเพื่อสลับเป็น {next}", fi: "Visualisoija · {cur} · paina uudelleen: {next}"
        },
        stored_on_device: {
            en: "stored only on this device", fr: "stocké uniquement sur cet appareil", es: "guardado solo en este dispositivo", de: "nur auf diesem Gerät gespeichert", it: "salvato solo su questo dispositivo",
            nl: "alleen op dit apparaat opgeslagen", pt: "armazenado apenas neste dispositivo", ru: "хранится только на этом устройстве", ja: "この端末のみに保存", zh: "仅保存在此设备上",
            ko: "이 기기에만 저장됨", ar: "محفوظ على هذا الجهاز فقط", hi: "केवल इस डिवाइस पर सहेजा गया", id: "hanya disimpan di perangkat ini", tr: "yalnızca bu cihazda saklanır",
            pl: "zapisane tylko na tym urządzeniu", sv: "lagras bara på denna enhet", da: "gemmes kun på denne enhed", no: "lagres bare på denne enheten", cs: "uloženo pouze v tomto zařízení",
            hu: "csak ezen az eszközön tárolva", vi: "chỉ lưu trên thiết bị này", uk: "зберігається лише на цьому пристрої", el: "αποθηκεύεται μόνο σε αυτή τη συσκευή", ro: "stocat doar pe acest dispozitiv",
            th: "จัดเก็บไว้ในอุปกรณ์นี้เท่านั้น", fi: "tallennettu vain tälle laitteelle"
        },
        history_meta: {
            en: "{n} stations · {t} listened · {h} ♥ · stored only on this device", fr: "{n} stations · {t} écoutées · {h} ♥ · stocké uniquement sur cet appareil", es: "{n} emisoras · {t} escuchadas · {h} ♥ · solo en este dispositivo", de: "{n} Sender · {t} gehört · {h} ♥ · nur auf diesem Gerät", it: "{n} stazioni · {t} ascoltate · {h} ♥ · solo su questo dispositivo",
            nl: "{n} zenders · {t} geluisterd · {h} ♥ · alleen op dit apparaat", pt: "{n} estações · {t} ouvidas · {h} ♥ · apenas neste dispositivo", ru: "{n} станций · {t} прослушано · {h} ♥ · только на этом устройстве", ja: "{n}局・{t}聴取・{h} ♥・この端末のみに保存", zh: "{n} 个电台 · 已听 {t} · {h} ♥ · 仅保存在此设备",
            ko: "{n}개 방송국 · {t} 청취 · {h} ♥ · 이 기기에만 저장됨", ar: "{n} محطة · استماع {t} · {h} ♥ · محفوظ على هذا الجهاز فقط", hi: "{n} स्टेशन · {t} सुना गया · {h} ♥ · केवल इस डिवाइस पर", id: "{n} stasiun · {t} didengarkan · {h} ♥ · hanya di perangkat ini", tr: "{n} istasyon · {t} dinlendi · {h} ♥ · yalnızca bu cihazda",
            pl: "{n} stacji · {t} odsłuchano · {h} ♥ · tylko na tym urządzeniu", sv: "{n} stationer · {t} lyssnat · {h} ♥ · bara på denna enhet", da: "{n} stationer · {t} lyttet · {h} ♥ · kun på denne enhed", no: "{n} stasjoner · {t} lyttet · {h} ♥ · bare på denne enheten", cs: "{n} stanic · {t} posloucháno · {h} ♥ · jen v tomto zařízení",
            hu: "{n} állomás · {t} hallgatva · {h} ♥ · csak ezen az eszközön", vi: "{n} đài · đã nghe {t} · {h} ♥ · chỉ lưu trên thiết bị này", uk: "{n} станцій · {t} прослухано · {h} ♥ · лише на цьому пристрої", el: "{n} σταθμοί · {t} ακρόαση · {h} ♥ · μόνο σε αυτή τη συσκευή", ro: "{n} posturi · {t} ascultate · {h} ♥ · doar pe acest dispozitiv",
            th: "{n} สถานี · ฟังแล้ว {t} · {h} ♥ · เก็บในเครื่องนี้เท่านั้น", fi: "{n} asemaa · {t} kuunneltu · {h} ♥ · vain tällä laitteella"
        },
        liked_meta: {
            en: "{n} liked · most recently liked first", fr: "{n} favoris · les plus récents d'abord", es: "{n} favoritas · más recientes primero", de: "{n} Favoriten · neueste zuerst", it: "{n} preferite · più recenti prima",
            nl: "{n} favorieten · nieuwste eerst", pt: "{n} curtidas · mais recentes primeiro", ru: "{n} избранных · сначала недавние", ja: "お気に入り {n}件・新しい順", zh: "{n} 个收藏 · 按最近收藏排序",
            ko: "좋아요 {n}개 · 최근순", ar: "{n} مفضلة · الأحدث أولاً", hi: "{n} पसंदीदा · नवीनतम पहले", id: "{n} disukai · terbaru lebih dulu", tr: "{n} beğenilen · en yeni önce",
            pl: "{n} polubionych · najnowsze najpierw", sv: "{n} gillade · senaste först", da: "{n} favoritter · nyeste først", no: "{n} likte · nyeste først", cs: "{n} oblíbených · nejnovější první",
            hu: "{n} kedvelt · legújabbak elöl", vi: "{n} yêu thích · mới nhất trước", uk: "{n} вибраних · спочатку останні", el: "{n} αγαπημένοι · νεότεροι πρώτα", ro: "{n} apreciate · cele mai recente primele",
            th: "ถูกใจ {n} สถานี · ล่าสุดก่อน", fi: "{n} tykättyä · uusimmat ensin"
        },
        liked_no_filters: {
            en: "showing all likes, your filters are not applied here", fr: "tous les favoris affichés, filtres non appliqués", es: "mostrando todas las favoritas, sin filtros", de: "alle Favoriten sichtbar, Filter hier inaktiv", it: "mostra tutti i preferiti, filtri non applicati",
            nl: "alle favorieten getoond, filters hier uit", pt: "mostrando todas as curtidas, sem filtros", ru: "показаны все избранные, фильтры не применяются", ja: "フィルターなしで全お気に入りを表示", zh: "显示全部收藏，此处不应用筛选",
            ko: "필터 없이 모든 좋아요 표시", ar: "عرض جميع المفضلات دون تطبيق الفلاتر", hi: "सभी पसंदीदा दिखाए जा रहे हैं, फ़िल्टर लागू नहीं", id: "menampilkan semua favorit tanpa filter", tr: "tüm beğeniler gösteriliyor, filtreler uygulanmıyor",
            pl: "wszystkie polubione, bez filtrów", sv: "visar alla gillade, filter används ej här", da: "viser alle favoritter uden filtre", no: "viser alle likte uten filtre", cs: "zobrazeny všechny oblíbené bez filtrů",
            hu: "minden kedvelt látható, szűrők nélkül", vi: "hiện tất cả yêu thích, không áp dụng bộ lọc", uk: "показано всі вибрані без фільтрів", el: "εμφάνιση όλων των αγαπημένων χωρίς φίλτρα", ro: "se afișează toate aprecierile, fără filtre",
            th: "แสดงรายการที่ถูกใจทั้งหมดโดยไม่ใช้ตัวกรอง", fi: "näytetään kaikki tykätyt ilman suodattimia"
        },
        for_you_meta: {
            en: "taste from {n} stations · played stations demoted", fr: "goûts issus de {n} stations · déjà écoutées abaissées", es: "gustos de {n} emisoras · ya escuchadas al final", de: "Geschmack aus {n} Sendern · gehörte weiter unten", it: "gusti da {n} stazioni · già ascoltate in basso",
            nl: "smaak uit {n} zenders · beluisterde lager", pt: "gosto de {n} estações · já ouvidas abaixo", ru: "вкус по {n} станциям · прослушанные ниже", ja: "{n}局の傾向から推薦・再生済みは下位", zh: "基于 {n} 个电台的偏好 · 已播电台靠后",
            ko: "{n}개 방송국 취향 기반 · 재생한 방송국 하향", ar: "حسب ذوقك من {n} محطة · المحطات المشغلة مؤخرة", hi: "{n} स्टेशनों की पसंद से · सुने गए नीचे", id: "selera dari {n} stasiun · yang sudah diputar diturunkan", tr: "{n} istasyondan zevk · dinlenenler aşağıda",
            pl: "gust z {n} stacji · odsłuchane niżej", sv: "smak från {n} stationer · spelade lägre", da: "smag fra {n} stationer · afspillede lavere", no: "smak fra {n} stasjoner · spilte lavere", cs: "vkus z {n} stanic · přehrané níže",
            hu: "ízlés {n} állomás alapján · hallgatottak hátrébb", vi: "gu từ {n} đài · đài đã nghe xếp dưới", uk: "смак за {n} станціями · прослухані нижче", el: "προτιμήσεις από {n} σταθμούς · ακουσμένοι χαμηλότερα", ro: "gusturi din {n} posturi · cele ascultate mai jos",
            th: "อ้างอิงจาก {n} สถานี · สถานีที่ฟังแล้วอยู่ด้านล่าง", fi: "maku {n} asemasta · kuunnellut alempana"
        },
        suggested_empty: {
            en: "Ranks stations by how they sound (voice, noise, compression, pauses), not by tags. Listen a while to a CORS-enabled https station so its sound can be measured. {n} stations profiled so far.",
            fr: "Classe les stations selon leur son (voix, bruit, compression, pauses), pas selon leurs tags. Écoutez une station https compatible CORS pour mesurer son son. {n} stations profilées.",
            es: "Ordena las emisoras por cómo suenan (voz, ruido, compresión, pausas), no por etiquetas. Escucha una emisora https con CORS para medir su sonido. {n} emisoras perfiladas.",
            de: "Sortiert Sender nach Klang (Stimme, Rauschen, Kompression, Pausen), nicht nach Tags. Höre kurz einen CORS-fähigen HTTPS-Sender zur Messung. {n} Sender profiliert.",
            it: "Classifica le stazioni in base al suono (voce, rumore, compressione, pause), non ai tag. Ascolta una stazione https con CORS per misurarla. {n} stazioni profilate.",
            nl: "Rangschikt zenders op klank (stem, ruis, compressie, pauzes), niet op tags. Luister even naar een https-zender met CORS om het geluid te meten. {n} zenders geprofileerd.",
            pt: "Classifica estações pelo som (voz, ruído, compressão, pausas), não por tags. Ouça uma estação https com CORS para medir o som. {n} estações perfiladas.",
            ru: "Ранжирует станции по звучанию (голос, шум, компрессия, паузы), а не по тегам. Послушайте https-станцию с CORS для замера звука. Профилей: {n}.",
            ja: "タグではなく音の特性（声・ノイズ・圧縮・間）で推薦します。CORS対応のhttps局を少し聴くと測定されます。現在{n}局を計測済み。",
            zh: "根据声音特征（人声、噪声、压缩、停顿）而非标签排序。收听支持 CORS 的 https 电台即可测量。目前已分析 {n} 个电台。",
            ko: "태그가 아닌 소리 특성(음성, 잡음, 압축, 휴지)으로 순위를 매깁니다. CORS 지원 https 방송국을 잠시 들으면 측정됩니다. 현재 {n}개 분석됨.",
            ar: "يرتب المحطات حسب طبيعة الصوت (الصوت، الضوضاء، الضغط، التوقفات) وليس الوسوم. استمع لمحطة https تدعم CORS لقياس صوتها. {n} محطة مقاسة.",
            hi: "टैग के बजाय ध्वनि (आवाज़, शोर, संपीड़न, विराम) के आधार पर रैंक करता है। मापने के लिए CORS-सक्षम https स्टेशन सुनें। अभी {n} स्टेशन प्रोफ़ाइल किए गए।",
            id: "Mengurutkan stasiun berdasarkan karakter suara, bukan tag. Dengarkan stasiun https berkemampuan CORS untuk mengukurnya. {n} stasiun sudah diprofilkan.",
            tr: "İstasyonları etiketlere göre değil ses özelliklerine göre sıralar. Ses ölçümü için CORS destekli bir https istasyonu dinleyin. Şu ana kadar {n} istasyon profillendi.",
            pl: "Szereguje stacje według brzmienia (głos, szum, kompresja, pauzy), nie tagów. Posłuchaj stacji https z CORS, aby zmierzyć dźwięk. Sprofilowano {n} stacji.",
            sv: "Rankar stationer efter hur de låter, inte taggar. Lyssna en stund på en CORS-kompatibel https-station för mätning. {n} stationer profilerade.",
            da: "Rangerer stationer efter lyd, ikke tags. Lyt lidt til en CORS-kompatibel https-station for at måle lyden. {n} stationer profileret.",
            no: "Rangerer stasjoner etter lyd, ikke tagger. Lytt litt til en CORS-kompatibel https-stasjon for å måle lyden. {n} stasjoner profilert.",
            cs: "Řadí stanice podle zvuku (hlas, šum, komprese, pauzy), ne podle štítků. Poslechněte si https stanici s CORS pro měření. {n} stanic profilováno.",
            hu: "Hangzás (beszéd, zaj, tömörítés, szünetek) alapján rangsorol, nem címkék szerint. Hallgasson CORS-kompatibilis https állomást a méréshez. {n} állomás profilozva.",
            vi: "Xếp hạng đài theo chất âm thay vì thẻ. Nghe một đài https hỗ trợ CORS để đo âm thanh. Đã phân tích {n} đài.",
            uk: "Ранжує станції за звучанням (голос, шум, компресія, паузи), а не за тегами. Послухайте https-станцію з CORS для вимірювання. Профілів: {n}.",
            el: "Κατατάσσει σταθμούς με βάση τον ήχο και όχι τις ετικέτες. Ακούστε έναν σταθμό https με CORS για μέτρηση. {n} σταθμοί με προφίλ.",
            ro: "Clasifică posturile după sunet, nu după etichete. Ascultă un post https cu CORS pentru măsurare. {n} posturi profilate.",
            th: "จัดอันดับตามลักษณะเสียง ไม่ใช่แท็ก ฟังสถานี https ที่รองรับ CORS สักครู่เพื่อวัดเสียง วิเคราะห์แล้ว {n} สถานี",
            fi: "Järjestää asemat äänenlaadun, ei tunnisteiden mukaan. Kuuntele CORS-tuettua https-asemaa mittausta varten. {n} asemaa profiloitu."
        },
        suggested_meta: {
            en: "sound match from {k} of your stations · {n} profiled · independent of tags", fr: "similarité sonore sur {k} de vos stations · {n} profilées · sans tags", es: "similitud sonora de {k} de tus emisoras · {n} perfiladas · sin etiquetas", de: "Klang-Match aus {k} deiner Sender · {n} profiliert · unabhängig von Tags", it: "affinità sonora da {k} tue stazioni · {n} profilate · senza tag",
            nl: "klankmatch uit {k} van jouw zenders · {n} geprofileerd · zonder tags", pt: "similaridade sonora de {k} das suas estações · {n} perfiladas · sem tags", ru: "по звуку из {k} ваших станций · профилей: {n} · без тегов", ja: "あなたの{k}局の音から一致・{n}局計測済み・タグ非依存", zh: "基于你收听的 {k} 个电台的声音匹配 · 已分析 {n} 个 · 与标签无关",
            ko: "내 방송국 {k}개 소리 매칭 · {n}개 분석됨 · 태그 무관", ar: "تطابق صوتي من {k} من محطاتك · {n} مقاسة · مستقل عن الوسوم", hi: "आपके {k} स्टेशनों से ध्वनि मिलान · {n} प्रोफ़ाइल · टैग से स्वतंत्र", id: "kecocokan suara dari {k} stasiun Anda · {n} diprofilkan · tanpa tag", tr: "{k} istasyonunuzdan ses eşleşmesi · {n} profillendi · etiketlerden bağımsız",
            pl: "dopasowanie brzmienia z {k} Twoich stacji · {n} profili · niezależnie od tagów", sv: "ljudmatch från {k} av dina stationer · {n} profilerade · oberoende av taggar", da: "lydmatch fra {k} af dine stationer · {n} profileret · uafhængigt af tags", no: "lydmatch fra {k} av dine stasjoner · {n} profilert · uavhengig av tagger", cs: "zvuková shoda z {k} vašich stanic · {n} profilováno · bez štítků",
            hu: "hangzás-egyezés {k} saját állomásból · {n} profilozva · címkéktől független", vi: "khớp âm thanh từ {k} đài của bạn · {n} đã phân tích · không phụ thuộc thẻ", uk: "за звучанням із {k} ваших станцій · профілів: {n} · без тегів", el: "ηχητική αντιστοίχιση από {k} σταθμούς σας · {n} προφίλ · χωρίς ετικέτες", ro: "potrivire sonoră din {k} posturi · {n} profilate · independent de etichete",
            th: "จับคู่เสียงจาก {k} สถานีของคุณ · วิเคราะห์แล้ว {n} สถานี · ไม่ขึ้นกับแท็ก", fi: "ääniosuma {k} asemastasi · {n} profiloitu · tunnisteista riippumaton"
        },
        clean_voice_meta: {
            en: "{n} stations score ≥ {min}% clean voice · {p} profiled", fr: "{n} stations ≥ {min}% voix claire · {p} profilées", es: "{n} emisoras ≥ {min}% voz clara · {p} perfiladas", de: "{n} Sender ≥ {min}% klare Stimme · {p} profiliert", it: "{n} stazioni ≥ {min}% voce chiara · {p} profilate",
            nl: "{n} zenders ≥ {min}% heldere stem · {p} geprofileerd", pt: "{n} estações ≥ {min}% voz clara · {p} perfiladas", ru: "{n} станций ≥ {min}% чистой речи · профилей: {p}", ja: "クリア音声 {min}%以上 {n}局・{p}局計測済み", zh: "{n} 个电台清晰人声 ≥ {min}% · 已分析 {p} 个",
            ko: "선명한 음성 {min}% 이상 {n}개 · {p}개 분석됨", ar: "{n} محطة بصوت واضح ≥ {min}% · {p} مقاسة", hi: "{n} स्टेशन ≥ {min}% स्पष्ट आवाज़ · {p} प्रोफ़ाइल", id: "{n} stasiun ≥ {min}% suara jernih · {p} diprofilkan", tr: "{n} istasyon ≥ %{min} temiz ses · {p} profillendi",
            pl: "{n} stacji ≥ {min}% czysty głos · {p} profili", sv: "{n} stationer ≥ {min}% klar röst · {p} profilerade", da: "{n} stationer ≥ {min}% klar stemme · {p} profileret", no: "{n} stasjoner ≥ {min}% klar stemme · {p} profilert", cs: "{n} stanic ≥ {min}% čistý hlas · {p} profilováno",
            hu: "{n} állomás ≥ {min}% tiszta beszéd · {p} profilozva", vi: "{n} đài ≥ {min}% giọng rõ · {p} đã phân tích", uk: "{n} станцій ≥ {min}% чистого голосу · профілів: {p}", el: "{n} σταθμοί ≥ {min}% καθαρή φωνή · {p} προφίλ", ro: "{n} posturi ≥ {min}% voce clară · {p} profilate",
            th: "{n} สถานีเสียงพูดชัด ≥ {min}% · วิเคราะห์แล้ว {p} สถานี", fi: "{n} asemaa ≥ {min}% selkeä puhe · {p} profiloitu"
        },
        clean_voice_empty: {
            en: "No profiled station passes these filters.", fr: "Aucune station profilée ne correspond à ces filtres.", es: "Ninguna emisora perfilada cumple estos filtros.", de: "Kein profilierter Sender erfüllt diese Filter.", it: "Nessuna stazione profilata corrisponde ai filtri.",
            nl: "Geen geprofileerde zender voldoet aan deze filters.", pt: "Nenhuma estação perfilada corresponde a estes filtros.", ru: "Ни одна профилированная станция не подходит под фильтры.", ja: "条件に合う計測済みの局がありません。", zh: "没有已分析的电台符合这些筛选条件。",
            ko: "이 필터에 맞는 분석된 방송국이 없습니다.", ar: "لا توجد محطة مقاسة تطابق هذه الفلاتر.", hi: "कोई भी प्रोफ़ाइल किया गया स्टेशन इन फ़िल्टर से मेल नहीं खाता।", id: "Tidak ada stasiun terprofil yang cocok dengan filter ini.", tr: "Bu filtrelere uyan profillenmiş istasyon yok.",
            pl: "Żadna sprofilowana stacja nie spełnia filtrów.", sv: "Ingen profilerad station matchar filtren.", da: "Ingen profileret station matcher disse filtre.", no: "Ingen profilert stasjon passer disse filtrene.", cs: "Žádná profilovaná stanice neodpovídá filtrům.",
            hu: "Egyetlen profilozott állomás sem felel meg a szűrőknek.", vi: "Không có đài đã phân tích nào khớp bộ lọc.", uk: "Жодна профільована станція не відповідає фільтрам.", el: "Κανένας σταθμός με προφίλ δεν ταιριάζει στα φίλτρα.", ro: "Niciun post profilat nu corespunde filtrelor.",
            th: "ไม่มีสถานีที่วิเคราะห์แล้วตรงกับตัวกรองนี้", fi: "Mikään profiloitu asema ei vastaa suodattimia."
        },
        easy_empty: {
            en: "No Easy speech score yet. Turn on RU, KO or ZH gloss while you listen.", fr: "Aucun score de parole facile. Activez le glossaire RU, KO ou ZH pendant l'écoute.", es: "Sin puntuación aún. Activa las glosas RU, KO o ZH mientras escuchas.", de: "Noch kein Wert. Aktiviere RU-, KO- oder ZH-Glossen beim Hören.", it: "Nessun punteggio ancora. Attiva le glosse RU, KO o ZH durante l'ascolto.",
            nl: "Nog geen score. Zet RU-, KO- of ZH-glossen aan tijdens het luisteren.", pt: "Nenhuma pontuação ainda. Ative glossas RU, KO ou ZH ao ouvir.", ru: "Оценок пока нет. Включите глоссы RU, KO или ZH во время прослушивания.", ja: "まだスコアがありません。聴取中にRU/KO/ZHグロスを有効にしてください。", zh: "暂无简单语音评分。请在收听时开启 RU、KO 或 ZH 词注。",
            ko: "아직 점수가 없습니다. 청취 중 RU, KO 또는 ZH 주석을 켜세요.", ar: "لا توجد نقاط بعد. فعّل شروح RU أو KO أو ZH أثناء الاستماع.", hi: "अभी कोई स्कोर नहीं। सुनते समय RU, KO या ZH शब्द-अर्थ चालू करें।", id: "Belum ada skor. Aktifkan glos RU, KO, atau ZH saat mendengarkan.", tr: "Henüz puan yok. Dinlerken RU, KO veya ZH açıklamalarını açın.",
            pl: "Brak jeszcze wyniku. Włącz glosy RU, KO lub ZH podczas słuchania.", sv: "Inget resultat än. Slå på RU-, KO- eller ZH-glosor medan du lyssnar.", da: "Ingen score endnu. Slå RU-, KO- eller ZH-gloser til mens du lytter.", no: "Ingen poengsum ennå. Slå på RU-, KO- eller ZH-gloser mens du lytter.", cs: "Zatím bez skóre. Při poslechu zapněte glosy RU, KO nebo ZH.",
            hu: "Még nincs pontszám. Kapcsolja be a RU, KO vagy ZH szójegyzéket hallgatás közben.", vi: "Chưa có điểm. Hãy bật chú giải RU, KO hoặc ZH khi nghe.", uk: "Ще немає оцінок. Увімкніть глоси RU, KO або ZH під час прослуховування.", el: "Δεν υπάρχει βαθμολογία ακόμα. Ενεργοποιήστε γλωσσάριο RU, KO ή ZH.", ro: "Niciun scor încă. Activează glosele RU, KO sau ZH în timp ce asculți.",
            th: "ยังไม่มีคะแนน เปิดคำอธิบายคำศัพท์ RU, KO หรือ ZH ขณะฟัง", fi: "Ei vielä pisteytystä. Ota RU-, KO- tai ZH-sanasto käyttöön kuunnellessa."
        },
        easy_no_match: {
            en: "No Russian, Korean or Mandarin talk station matches these filters.", fr: "Aucune station parlée russe, coréenne ou mandarine ne correspond.", es: "Ninguna emisora hablada en ruso, coreano o mandarín coincide.", de: "Kein russischer, koreanischer oder chinesischer Wortsender passt.", it: "Nessuna stazione parlata russa, coreana o mandarina corrisponde.",
            nl: "Geen Russische, Koreaanse of Mandarijnse praatzender past.", pt: "Nenhuma estação falada em russo, coreano ou mandarim corresponde.", ru: "Нет разговорных станций (RU/KO/ZH) под эти фильтры.", ja: "条件に合うロシア語・韓国語・中国語のトーク局がありません。", zh: "没有符合条件的俄语、韩语或中文谈话电台。",
            ko: "이 필터에 맞는 러시아어·한국어·중국어 토크 방송국이 없습니다.", ar: "لا توجد محطة حوار روسية أو كورية أو صينية تطابق هذه الفلاتر.", hi: "कोई रूसी, कोरियाई या मंदारिन टॉक स्टेशन इन फ़िल्टर से मेल नहीं खाता।", id: "Tidak ada stasiun bincang Rusia, Korea, atau Mandarin yang cocok.", tr: "Bu filtrelere uyan Rusça, Korece veya Çince konuşma istasyonu yok.",
            pl: "Brak stacji mówionych (RU/KO/ZH) spełniających te filtry.", sv: "Ingen rysk, koreansk eller kinesisk pratstation matchar.", da: "Ingen russisk, koreansk eller kinesisk talestation matcher.", no: "Ingen russisk, koreansk eller kinesisk talestasjon passer.", cs: "Žádná ruská, korejská ani čínská mluvená stanice neodpovídá.",
            hu: "Egyetlen orosz, koreai vagy mandarin beszédállomás sem felel meg.", vi: "Không có đài nói tiếng Nga, Hàn hoặc Trung nào khớp bộ lọc.", uk: "Жодна розмовна станція (RU/KO/ZH) не відповідає фільтрам.", el: "Κανένας ρωσικός, κορεατικός ή κινεζικός σταθμός ομιλίας δεν ταιριάζει.", ro: "Niciun post vorbit în rusă, coreeană sau mandarină nu corespunde.",
            th: "ไม่มีสถานีพูดคุยภาษารัสเซีย เกาหลี หรือจีนที่ตรงกับตัวกรองนี้", fi: "Mikään venäjän-, korean- tai kiinankielinen puheasema ei vastaa."
        },
        off_map: {
            en: "off-map", fr: "hors carte", es: "fuera del mapa", de: "außerhalb", it: "fuori mappa",
            nl: "buiten kaart", pt: "fora do mapa", ru: "вне карты", ja: "マップ外", zh: "不在地图",
            ko: "지도 외", ar: "خارج الخريطة", hi: "मानचित्र से बाहर", id: "di luar peta", tr: "harita dışı",
            pl: "poza mapą", sv: "utanför karta", da: "uden for kort", no: "utenfor kart", cs: "mimo mapu",
            hu: "térképen kívül", vi: "ngoài bản đồ", uk: "поза картою", el: "εκτός χάρτη", ro: "în afara hărții",
            th: "นอกแผนที่", fi: "kartan ulkop."
        },
        genre: {
            en: "genre", fr: "genre", es: "género", de: "Genre", it: "genere",
            nl: "genre", pt: "gênero", ru: "жанр", ja: "ジャンル", zh: "流派",
            ko: "장르", ar: "النوع", hi: "शैली", id: "genre", tr: "tür",
            pl: "gatunek", sv: "genre", da: "genre", no: "sjanger", cs: "žánr",
            hu: "műfaj", vi: "thể loại", uk: "жанр", el: "είδος", ro: "gen",
            th: "แนวเพลง", fi: "genre"
        },
        artist: {
            en: "artist", fr: "artiste", es: "artista", de: "Künstler", it: "artista",
            nl: "artiest", pt: "artista", ru: "исполнитель", ja: "アーティスト", zh: "艺人",
            ko: "아티스트", ar: "فنان", hi: "कलाकार", id: "artis", tr: "sanatçı",
            pl: "artysta", sv: "artist", da: "kunstner", no: "artist", cs: "interpret",
            hu: "előadó", vi: "nghệ sĩ", uk: "виконавець", el: "καλλιτέχνης", ro: "artist",
            th: "ศิลปิน", fi: "artisti"
        },
        play_this_address: {
            en: "Play this address", fr: "Lire cette adresse", es: "Reproducir esta dirección", de: "Diese Adresse abspielen", it: "Riproduci questo indirizzo",
            nl: "Dit adres afspelen", pt: "Reproduzir este endereço", ru: "Воспроизвести этот адрес", ja: "このアドレスを再生", zh: "播放此地址",
            ko: "이 주소 재생", ar: "تشغيل هذا العنوان", hi: "यह पता चलाएं", id: "Putar alamat ini", tr: "Bu adresi çal",
            pl: "Odtwórz ten adres", sv: "Spela denna adress", da: "Afspil denne adresse", no: "Spill denne adressen", cs: "Přehrát tuto adresu",
            hu: "Cím lejátszása", vi: "Phát địa chỉ này", uk: "Відтворити цю адресу", el: "Αναπαραγωγή αυτής της διεύθυνσης", ro: "Redă această adresă",
            th: "เล่นที่อยู่นี้", fi: "Toista tämä osoite"
        },
        custom_stream_meta: {
            en: "added to History, tap ♡ to keep it", fr: "ajouté à l'historique, touchez ♡ pour garder", es: "añadido al historial, toca ♡ para guardarlo", de: "zum Verlauf hinzugefügt, tippe ♡ zum Speichern", it: "aggiunto alla cronologia, tocca ♡ per salvarlo",
            nl: "toegevoegd aan geschiedenis, tik ♡ om te bewaren", pt: "adicionado ao histórico, toque em ♡ para manter", ru: "добавлено в историю, нажмите ♡ для сохранения", ja: "履歴に追加しました。♡で保存できます", zh: "已添加到历史，点击 ♡ 可收藏",
            ko: "기록에 추가됨, 유지하려면 ♡를 탭하세요", ar: "أُضيف إلى السجل، انقر ♡ للاحتفاظ به", hi: "इतिहास में जोड़ा गया, रखने के लिए ♡ दबाएं", id: "ditambahkan ke riwayat, ketuk ♡ untuk menyimpan", tr: "geçmişe eklendi, saklamak için ♡ simgesine dokunun",
            pl: "dodano do historii, dotknij ♡ aby zachować", sv: "tillagd i historik, tryck ♡ för att spara", da: "føjet til historik, tryk ♡ for at gemme", no: "lagt til i historikk, trykk ♡ for å beholde", cs: "přidáno do historie, klepnutím na ♡ uložíte",
            hu: "előzményekhez adva, koppintson a ♡ ikonra a mentéshez", vi: "đã thêm vào lịch sử, chạm ♡ để giữ lại", uk: "додано до історії, натисніть ♡ щоб зберегти", el: "προστέθηκε στο ιστορικό, πατήστε ♡ για αποθήκευση", ro: "adăugat la istoric, atinge ♡ pentru a păstra",
            th: "เพิ่มในประวัติแล้ว แตะ ♡ เพื่อเก็บไว้", fi: "lisätty historiaan, napauta ♡ tallentaaksesi"
        },
        tag_tap_hint: {
            en: "tap a chip to add/remove", fr: "touchez une puce pour ajouter/retirer", es: "toca una etiqueta para añadir/quitar", de: "Chip antippen zum Hinzufügen/Entfernen", it: "tocca un tag per aggiungere/rimuovere",
            nl: "tik op een label om toe te voegen/verwijderen", pt: "toque em uma tag para adicionar/remover", ru: "нажмите на тег, чтобы добавить/убрать", ja: "チップをタップして追加/削除", zh: "点击标签可添加或移除",
            ko: "칩을 탭하여 추가/제거", ar: "انقر على وسم للإضافة أو الإزالة", hi: "जोड़ने/हटाने के लिए टैग छुएं", id: "ketuk tag untuk menambah/menghapus", tr: "eklemek/kaldırmak için etikete dokunun",
            pl: "dotknij tag, aby dodać/usunąć", sv: "tryck på en tagg för att lägga till/ta bort", da: "tryk på et tag for at tilføje/fjerne", no: "trykk på en tagg for å legge til/fjerne", cs: "klepnutím na štítek přidáte/odeberete",
            hu: "koppintson egy címkére a hozzáadáshoz/eltávolításhoz", vi: "chạm thẻ để thêm/bớt", uk: "торкніться тегу, щоб додати/прибрати", el: "πατήστε ετικέτα για προσθήκη/αφαίρεση", ro: "atinge o etichetă pentru a adăuga/elimina",
            th: "แตะป้ายเพื่อเพิ่มหรือลบ", fi: "napauta tunnistetta lisätäksesi/poistaaksesi"
        },
        heard_on_stations: {
            en: "heard on {n} stations so far", fr: "entendu sur {n} stations jusqu'ici", es: "escuchado en {n} emisoras hasta ahora", de: "bisher auf {n} Sendern gehört", it: "ascoltato su {n} stazioni finora",
            nl: "tot nu toe op {n} zenders gehoord", pt: "ouvido em {n} estações até agora", ru: "звучал на {n} станциях", ja: "これまで{n}局で再生", zh: "目前已在 {n} 个电台播放过",
            ko: "지금까지 {n}개 방송국에서 재생됨", ar: "سُمع على {n} محطة حتى الآن", hi: "अब तक {n} स्टेशनों पर सुना गया", id: "terdengar di {n} stasiun sejauh ini", tr: "şimdiye kadar {n} istasyonda çalındı",
            pl: "słyszany w {n} stacjach", sv: "hörd på {n} stationer hittills", da: "hørt på {n} stationer indtil nu", no: "hørt på {n} stasjoner så langt", cs: "zatím slyšeno na {n} stanicích",
            hu: "eddig {n} állomáson hallható", vi: "đã phát trên {n} đài", uk: "лунав на {n} станціях", el: "ακούστηκε σε {n} σταθμούς μέχρι τώρα", ro: "auzit pe {n} posturi până acum",
            th: "ได้ยินใน {n} สถานีแล้ว", fi: "kuultu {n} asemalla tähän mennessä"
        },
        stations_that_played: {
            en: "Stations that played {name}", fr: "Stations ayant diffusé {name}", es: "Emisoras que pusieron a {name}", de: "Sender, die {name} spielten", it: "Stazioni che hanno trasmesso {name}",
            nl: "Zenders die {name} draaiden", pt: "Estações que tocaram {name}", ru: "Станции, где играл(а) {name}", ja: "{name}を再生した放送局", zh: "播放过 {name} 的电台",
            ko: "{name}을(를) 재생한 방송국", ar: "محطات شغّلت {name}", hi: "स्टेशन जिन्होंने {name} बजाया", id: "Stasiun yang memutar {name}", tr: "{name} çalan istasyonlar",
            pl: "Stacje, które grały {name}", sv: "Stationer som spelat {name}", da: "Stationer der spillede {name}", no: "Stasjoner som spilte {name}", cs: "Stanice, které hrály {name}",
            hu: "Állomások, amelyek játszották: {name}", vi: "Các đài đã phát {name}", uk: "Станції, де лунав(ла) {name}", el: "Σταθμοί που έπαιξαν {name}", ro: "Posturi care au difuzat {name}",
            th: "สถานีที่เคยเล่น {name}", fi: "Asemat, jotka soittivat artistia {name}"
        },
        measuring_sound: {
            en: "measuring sound…", fr: "mesure du son…", es: "midiendo sonido…", de: "Klang wird gemessen…", it: "misurazione suono…",
            nl: "geluid meten…", pt: "medindo som…", ru: "измерение звука…", ja: "音を測定中…", zh: "正在测量声音…",
            ko: "소리 측정 중…", ar: "جارٍ قياس الصوت…", hi: "ध्वनि मापी जा रही है…", id: "mengukur suara…", tr: "ses ölçülüyor…",
            pl: "pomiar dźwięku…", sv: "mäter ljud…", da: "måler lyd…", no: "måler lyd…", cs: "měření zvuku…",
            hu: "hang mérése…", vi: "đang đo âm thanh…", uk: "вимірювання звуку…", el: "μέτρηση ήχου…", ro: "se măsoară sunetul…",
            th: "กำลังวัดเสียง…", fi: "mitataan ääntä…"
        },
        live: {
            en: "live", fr: "en direct", es: "en vivo", de: "live", it: "live",
            nl: "live", pt: "ao vivo", ru: "эфир", ja: "ライブ", zh: "实时",
            ko: "실시간", ar: "مباشر", hi: "लाइव", id: "langsung", tr: "canlı",
            pl: "na żywo", sv: "live", da: "live", no: "direkte", cs: "živě",
            hu: "élő", vi: "trực tiếp", uk: "наживо", el: "ζωντανά", ro: "live",
            th: "สด", fi: "live"
        },
        gloss_shows_on: {
            en: "Gloss button shows on", fr: "Afficher le bouton glossaire sur", es: "Mostrar botón de glosas en", de: "Glossen-Taste anzeigen bei", it: "Mostra pulsante glosse su",
            nl: "Glossenknop tonen bij", pt: "Mostrar botão de glosas em", ru: "Кнопка глоссов отображается на", ja: "グロスボタンを表示する局", zh: "显示词注按钮的电台",
            ko: "주석 버튼 표시 대상", ar: "إظهار زر الشروح في", hi: "शब्द-अर्थ बटन दिखाएं", id: "Tombol glos tampil di", tr: "Açıklama düğmesini göster",
            pl: "Przycisk glos widoczny na", sv: "Glosknapp visas på", da: "Gloseknap vises på", no: "Gloseknapp vises på", cs: "Tlačítko glos zobrazit na",
            hu: "Szójegyzék gomb megjelenítése", vi: "Nút chú giải hiện trên", uk: "Кнопка глосів показується на", el: "Κουμπί γλωσσαρίου σε", ro: "Butonul glose apare la",
            th: "แสดงปุ่มคำอธิบายคำศัพท์บน", fi: "Sanastopainike näytetään"
        },
        every_station: {
            en: "Every station", fr: "Toutes les stations", es: "Todas las emisoras", de: "Allen Sendern", it: "Tutte le stazioni",
            nl: "Elke zender", pt: "Todas as estações", ru: "Всех станциях", ja: "すべての局", zh: "所有电台",
            ko: "모든 방송국", ar: "كل المحطات", hi: "हर स्टेशन", id: "Semua stasiun", tr: "Her istasyonda",
            pl: "Wszystkich stacjach", sv: "Alla stationer", da: "Alle stationer", no: "Alle stasjoner", cs: "Všech stanicích",
            hu: "Minden állomáson", vi: "Mọi đài", uk: "Усіх станціях", el: "Όλους τους σταθμούς", ro: "Toate posturile",
            th: "ทุกสถานี", fi: "Kaikilla asemilla"
        },
        lang_stations_only: {
            en: "{langs} stations only", fr: "Stations {langs} uniquement", es: "Solo emisoras en {langs}", de: "Nur {langs}-Sender", it: "Solo stazioni {langs}",
            nl: "Alleen {langs}-zenders", pt: "Apenas estações {langs}", ru: "Только станции: {langs}", ja: "{langs}の局のみ", zh: "仅限 {langs} 电台",
            ko: "{langs} 방송국만", ar: "محطات {langs} فقط", hi: "केवल {langs} स्टेशन", id: "Hanya stasiun {langs}", tr: "Yalnızca {langs} istasyonları",
            pl: "Tylko stacje {langs}", sv: "Endast {langs}-stationer", da: "Kun {langs}-stationer", no: "Kun {langs}-stasjoner", cs: "Pouze stanice {langs}",
            hu: "Csak {langs} állomások", vi: "Chỉ đài {langs}", uk: "Лише станції {langs}", el: "Μόνο σταθμοί {langs}", ro: "Doar posturi {langs}",
            th: "เฉพาะสถานี {langs}", fi: "Vain {langs}-asemat"
        },
        all: {
            en: "All", fr: "Toutes", es: "Todas", de: "Alle", it: "Tutte",
            nl: "Alle", pt: "Todas", ru: "Все", ja: "すべて", zh: "全部",
            ko: "전체", ar: "الكل", hi: "सभी", id: "Semua", tr: "Tümü",
            pl: "Wszystkie", sv: "Alla", da: "Alle", no: "Alle", cs: "Vše",
            hu: "Összes", vi: "Tất cả", uk: "Усі", el: "Όλα", ro: "Toate",
            th: "ทั้งหมด", fi: "Kaikki"
        },
        gloss_unsupported: {
            en: "Word glosses are not supported in this browser", fr: "Les gloses ne sont pas prises en charge dans ce navigateur", es: "Las glosas no son compatibles con este navegador", de: "Wortglossen werden in diesem Browser nicht unterstützt", it: "Le glosse non sono supportate in questo browser",
            nl: "Woordglossen worden niet ondersteund in deze browser", pt: "Glossas não são suportadas neste navegador", ru: "Глоссы не поддерживаются в этом браузере", ja: "このブラウザーでは語句グロスに対応していません", zh: "此浏览器不支持词语注释",
            ko: "이 브라우저에서는 단어 주석을 지원하지 않습니다", ar: "شروح الكلمات غير مدعومة في هذا المتصفح", hi: "इस ब्राउज़र में शब्द-अर्थ समर्थित नहीं हैं", id: "Glos kata tidak didukung di browser ini", tr: "Kelime açıklamaları bu tarayıcıda desteklenmiyor",
            pl: "Glosy nie są obsługiwane w tej przeglądarce", sv: "Ordglosor stöds inte i denna webbläsare", da: "Ordgloser understøttes ikke i denne browser", no: "Ordgloser støttes ikke i denne nettleseren", cs: "Slovní glosy nejsou v tomto prohlížeči podporovány",
            hu: "A szójegyzék nem támogatott ebben a böngészőben", vi: "Chú giải từ không được hỗ trợ trên trình duyệt này", uk: "Глоси слів не підтримуються в цьому браузері", el: "Το γλωσσάριο δεν υποστηρίζεται σε αυτόν τον περιηγητή", ro: "Glosele nu sunt acceptate în acest browser",
            th: "เบราว์เซอร์นี้ไม่รองรับคำอธิบายคำศัพท์", fi: "Sanasto ei ole tuettu tässä selaimessa"
        },
        auto_download_tx: {
            en: "Auto-download transcripts", fr: "Télécharger automatiquement les transcriptions", es: "Descargar transcripciones automáticamente", de: "Transkripte automatisch herunterladen", it: "Scarica automaticamente le trascrizioni",
            nl: "Transcripties automatisch downloaden", pt: "Baixar transcrições automaticamente", ru: "Автосохранение расшифровок", ja: "文字起こしを自動ダウンロード", zh: "自动下载字幕文本",
            ko: "자막 자동 다운로드", ar: "تنزيل النصوص تلقائياً", hi: "ट्रांसक्रिप्ट स्वतः डाउनलोड करें", id: "Unduh transkrip otomatis", tr: "Metin dökümlerini otomatik indir",
            pl: "Automatyczne pobieranie transkrypcji", sv: "Ladda ned transkriptioner automatiskt", da: "Download transskriptioner automatisk", no: "Last ned transkripsjoner automatisk", cs: "Automaticky stahovat přepisy",
            hu: "Átiratok automatikus letöltése", vi: "Tự động tải bản ghi", uk: "Автозавантаження розшифровок", el: "Αυτόματη λήψη απομαγνητοφωνήσεων", ro: "Descarcă automat transcrierile",
            th: "ดาวน์โหลดข้อความถอดเสียงอัตโนมัติ", fi: "Lataa tekstitykset automaattisesti"
        },
        tx_on_desc: {
            en: "Saves a UTF-8 text file when you turn glosses off", fr: "Enregistre un fichier texte UTF-8 lorsque vous désactivez les gloses", es: "Guarda un archivo de texto UTF-8 al desactivar las glosas", de: "Speichert eine UTF-8-Textdatei beim Ausschalten der Glossen", it: "Salva un file di testo UTF-8 quando disattivi le glosse",
            nl: "Slaat een UTF-8-tekstbestand op wanneer je glossen uitzet", pt: "Salva um arquivo de texto UTF-8 ao desativar glossas", ru: "Сохраняет текстовый файл UTF-8 при отключении глоссов", ja: "グロスをオフにするとUTF-8テキストを保存します", zh: "关闭词注时自动保存 UTF-8 文本文件",
            ko: "주석을 끌 때 UTF-8 텍스트 파일을 저장합니다", ar: "يحفظ ملف نصي UTF-8 عند إيقاف الشروح", hi: "शब्द-अर्थ बंद करने पर UTF-8 टेक्स्ट फ़ाइल सहेजता है", id: "Menyimpan file teks UTF-8 saat glos dimatikan", tr: "Açıklamaları kapattığınızda UTF-8 metin dosyası kaydeder",
            pl: "Zapisuje plik tekstowy UTF-8 po wyłączeniu glos", sv: "Sparar en UTF-8-textfil när du stänger av glosor", da: "Gemmer en UTF-8-tekstfil, når du slår gloser fra", no: "Lagrer en UTF-8-tekstfil når du slår av gloser", cs: "Uloží textový soubor UTF-8 při vypnutí glos",
            hu: "UTF-8 szövegfájlt ment a szójegyzék kikapcsolásakor", vi: "Lưu tệp văn bản UTF-8 khi bạn tắt chú giải", uk: "Зберігає текстовий файл UTF-8 при вимкненні глосів", el: "Αποθηκεύει αρχείο UTF-8 όταν κλείνετε το γλωσσάριο", ro: "Salvează un fișier text UTF-8 când dezactivezi glosele",
            th: "บันทึกไฟล์ข้อความ UTF-8 เมื่อปิดคำอธิบายคำศัพท์", fi: "Tallentaa UTF-8-tekstitiedoston kun suljet sanaston"
        },
        tx_off_desc: {
            en: "Off: nothing is downloaded when you turn glosses off", fr: "Désactivé : rien n'est téléchargé à l'arrêt des gloses", es: "Desactivado: no se descarga nada al apagar las glosas", de: "Aus: beim Ausschalten wird nichts heruntergeladen", it: "Disattivato: nulla viene scaricato alla chiusura",
            nl: "Uit: er wordt niets gedownload bij uitschakelen", pt: "Desligado: nada é baixado ao desativar glossas", ru: "Выкл: при отключении ничего не скачивается", ja: "オフ：グロス終了時にダウンロードしません", zh: "关闭：关闭词注时不下载任何文件",
            ko: "꺼짐: 주석을 끌 때 아무것도 다운로드하지 않음", ar: "متوقف: لا يتم تنزيل شيء عند إيقاف الشروح", hi: "बंद: शब्द-अर्थ बंद करने पर कुछ डाउनलोड नहीं होता", id: "Mati: tidak ada yang diunduh saat glos dimatikan", tr: "Kapalı: açıklamalar kapatıldığında hiçbir şey indirilmez",
            pl: "Wył.: nic nie jest pobierane po wyłączeniu glos", sv: "Av: inget laddas ned när glosor stängs av", da: "Fra: intet downloades når gloser slås fra", no: "Av: ingenting lastes ned når gloser slås av", cs: "Vypnuto: při vypnutí glos se nic nestahuje",
            hu: "Ki: semmi nem töltődik le kikapcsoláskor", vi: "Tắt: không tải gì khi tắt chú giải", uk: "Вимк.: нічого не завантажується при вимкненні", el: "Ανενεργό: δεν γίνεται λήψη", ro: "Oprit: nu se descarcă nimic la oprire",
            th: "ปิด: ไม่ดาวน์โหลดเมื่อปิดคำอธิบายคำศัพท์", fi: "Pois: mitään ei ladata suljettaessa"
        },
        sound_analysis: {
            en: "Sound analysis", fr: "Analyse sonore", es: "Análisis de sonido", de: "Klanganalyse", it: "Analisi sonora",
            nl: "Geluidsanalyse", pt: "Análise de som", ru: "Анализ звука", ja: "音響解析", zh: "声音分析",
            ko: "음향 분석", ar: "تحليل الصوت", hi: "ध्वनि विश्लेषण", id: "Analisis suara", tr: "Ses analizi",
            pl: "Analiza dźwięku", sv: "Ljudanalys", da: "Lydanalyse", no: "Lydanalyse", cs: "Analýza zvuku",
            hu: "Hangelemzés", vi: "Phân tích âm thanh", uk: "Аналіз звуку", el: "Ανάλυση ήχου", ro: "Analiză sonoră",
            th: "การวิเคราะห์เสียง", fi: "Äänianalyysi"
        },
        sound_analysis_desc: {
            en: "{k} stations profiled · {ok}/{tot} streams allow it · also drives the visualiser", fr: "{k} stations profilées · {ok}/{tot} flux compatibles · pilote aussi le visualiseur", es: "{k} emisoras perfiladas · {ok}/{tot} flujos compatibles · también impulsa el visualizador", de: "{k} Sender profiliert · {ok}/{tot} Streams erlauben es · steuert auch den Visualisierer", it: "{k} stazioni profilate · {ok}/{tot} stream compatibili · alimenta anche il visualizzatore",
            nl: "{k} zenders geprofileerd · {ok}/{tot} streams ondersteunen het · stuurt ook visualisatie aan", pt: "{k} estações perfiladas · {ok}/{tot} streams permitem · também aciona o visualizador", ru: "профилей: {k} · {ok}/{tot} потоков поддерживают · также питает визуализатор", ja: "{k}局計測済み・{ok}/{tot}ストリーム対応・ビジュアライザーにも使用", zh: "已分析 {k} 个电台 · {ok}/{tot} 个流允许 · 同时驱动可视化",
            ko: "{k}개 방송국 분석됨 · {ok}/{tot} 스트림 허용 · 비주얼라이저에도 사용", ar: "{k} محطة مقاسة · {ok}/{tot} بث يسمح بذلك · يشغّل المؤثرات البصرية أيضاً", hi: "{k} स्टेशन प्रोफ़ाइल · {ok}/{tot} स्ट्रीम समर्थित · विज़ुअलाइज़र भी चलाता है", id: "{k} stasiun diprofilkan · {ok}/{tot} siaran mendukung · juga untuk visualisator", tr: "{k} istasyon profillendi · {ok}/{tot} yayın izin veriyor · görselleştiriciyi de besler",
            pl: "{k} stacji sprofilowanych · {ok}/{tot} strumieni pozwala · zasila też wizualizator", sv: "{k} stationer profilerade · {ok}/{tot} strömmar tillåter · driver även visualiseraren", da: "{k} stationer profileret · {ok}/{tot} streams tillader · driver også visualiseringen", no: "{k} stasjoner profilert · {ok}/{tot} strømmer tillater · driver også visualiseringen", cs: "{k} profilovaných stanic · {ok}/{tot} streamů podporuje · pohání i vizualizér",
            hu: "{k} profilozott állomás · {ok}/{tot} adatfolyam engedi · a vizualizációt is hajtja", vi: "đã phân tích {k} đài · {ok}/{tot} luồng hỗ trợ · cũng dùng cho trình hiển thị", uk: "профілів: {k} · {ok}/{tot} потоків підтримують · також живить візуалізатор", el: "{k} σταθμοί με προφίλ · {ok}/{tot} ροές επιτρέπουν · τροφοδοτεί και την οπτικοποίηση", ro: "{k} posturi profilate · {ok}/{tot} fluxuri permit · alimentează și vizualizatorul",
            th: "วิเคราะห์แล้ว {k} สถานี · {ok}/{tot} สตรีมรองรับ · ใช้ขับเคลื่อนภาพประกอบเสียงด้วย", fi: "{k} asemaa profiloitu · {ok}/{tot} virtaa sallii · ohjaa myös visualisoijaa"
        },
        not_supported_browser: {
            en: "Not supported in this browser", fr: "Non pris en charge dans ce navigateur", es: "No compatible en este navegador", de: "In diesem Browser nicht unterstützt", it: "Non supportato in questo browser",
            nl: "Niet ondersteund in deze browser", pt: "Não suportado neste navegador", ru: "Не поддерживается в этом браузере", ja: "このブラウザーでは非対応", zh: "此浏览器不支持",
            ko: "이 브라우저에서 지원되지 않음", ar: "غير مدعوم في هذا المتصفح", hi: "इस ब्राउज़र में समर्थित नहीं", id: "Tidak didukung di browser ini", tr: "Bu tarayıcıda desteklenmiyor",
            pl: "Nieobsługiwane w tej przeglądarce", sv: "Stöds inte i denna webbläsare", da: "Ikke understøttet i denne browser", no: "Ikke støttet i denne nettleseren", cs: "V tomto prohlížeči nepodporováno",
            hu: "Nem támogatott ebben a böngészőben", vi: "Không hỗ trợ trên trình duyệt này", uk: "Не підтримується в цьому браузері", el: "Δεν υποστηρίζεται σε αυτόν τον περιηγητή", ro: "Neacceptat în acest browser",
            th: "เบราว์เซอร์นี้ไม่รองรับ", fi: "Ei tuettu tässä selaimessa"
        },
        persistent_storage: {
            en: "Persistent storage", fr: "Stockage persistant", es: "Almacenamiento persistente", de: "Dauerhafter Speicher", it: "Archiviazione persistente",
            nl: "Permanente opslag", pt: "Armazenamento persistente", ru: "Постоянное хранилище", ja: "永続ストレージ", zh: "持久化存储",
            ko: "영구 저장소", ar: "التخزين الدائم", hi: "स्थायी संग्रहण", id: "Penyimpanan persisten", tr: "Kalıcı depolama",
            pl: "Trwała pamięć", sv: "Beständig lagring", da: "Permanent lagring", no: "Vedvarende lagring", cs: "Trvalé úložiště",
            hu: "Tartós tárhely", vi: "Lưu trữ bền vững", uk: "Постійне сховище", el: "Μόνιμος χώρος αποθήκευσης", ro: "Stocare persistentă",
            th: "พื้นที่จัดเก็บถาวร", fi: "Pysyvä tallennustila"
        },
        request: {
            en: "Request", fr: "Demander", es: "Solicitar", de: "Anfordern", it: "Richiedi",
            nl: "Aanvragen", pt: "Solicitar", ru: "Запросить", ja: "リクエスト", zh: "请求",
            ko: "요청", ar: "طلب", hi: "अनुरोध करें", id: "Minta", tr: "İste",
            pl: "Poproś", sv: "Begär", da: "Anmod", no: "Be om", cs: "Požádat",
            hu: "Kérés", vi: "Yêu cầu", uk: "Запитати", el: "Αίτημα", ro: "Solicită",
            th: "ร้องขอ", fi: "Pyydä"
        },
        sto_persistent: {
            en: "persistent", fr: "persistant", es: "persistente", de: "dauerhaft", it: "persistente",
            nl: "permanent", pt: "persistente", ru: "постоянное", ja: "永続", zh: "持久化",
            ko: "영구", ar: "دائم", hi: "स्थायी", id: "persisten", tr: "kalıcı",
            pl: "trwała", sv: "beständig", da: "permanent", no: "vedvarende", cs: "trvalé",
            hu: "tartós", vi: "bền vững", uk: "постійне", el: "μόνιμο", ro: "persistentă",
            th: "ถาวร", fi: "pysyvä"
        },
        sto_best_effort: {
            en: "best-effort (the browser may clear it; Export backup saves everything)", fr: "temporaire (le navigateur peut l'effacer ; utilisez Exporter sauvegarde)", es: "temporal (el navegador puede borrarlo; Exportar copia guarda todo)", de: "Best-Effort (Browser kann es löschen; Backup exportieren sichert alles)", it: "best-effort (il browser può cancellarlo; Esporta backup salva tutto)",
            nl: "best-effort (browser kan dit wissen; Back-up exporteren bewaart alles)", pt: "melhor esforço (o navegador pode limpar; Exportar backup salva tudo)", ru: "не гарантировано (браузер может очистить; используйте экспорт копии)", ja: "一時的（ブラウザーが消去する場合あり。バックアップ保存を推奨）", zh: "尽力保存（浏览器可能会清除；导出备份可保存全部数据）",
            ko: "임시 저장 (브라우저가 삭제할 수 있음; 백업 내보내기로 모두 저장)", ar: "أفضل جهد (قد يمسحه المتصفح؛ تصدير النسخة يحفظ كل شيء)", hi: "अस्थायी (ब्राउज़र इसे मिटा सकता है; बैकअप निर्यात सब सहेजता है)", id: "sementara (browser dapat menghapusnya; Ekspor cadangan menyimpan semuanya)", tr: "geçici (tarayıcı silebilir; Yedeği dışa aktar her şeyi kaydeder)",
            pl: "tymczasowa (przeglądarka może wyczyścić; Eksport kopii zapisuje wszystko)", sv: "bästa ansträngning (webbläsaren kan rensa; Exportera sparar allt)", da: "bedste indsats (browseren kan rydde; Eksporter gemmer alt)", no: "beste innsats (nettleseren kan tømme; Eksporter lagrer alt)", cs: "dočasné (prohlížeč jej může smazat; Export zálohy uloží vše)",
            hu: "ideiglenes (a böngésző törölheti; a mentés exportálása mindent megőriz)", vi: "tạm thời (trình duyệt có thể xóa; Xuất sao lưu để giữ tất cả)", uk: "не гарантовано (браузер може очистити; Експорт копії зберігає все)", el: "προσωρινό (ο περιηγητής μπορεί να το διαγράψει· η εξαγωγή σώζει τα πάντα)", ro: "temporară (browserul o poate șterge; Exportă backup salvează tot)",
            th: "ชั่วคราว (เบราว์เซอร์อาจล้างได้ ควรส่งออกข้อมูลสำรอง)", fi: "tilapäinen (selain voi tyhjentää; Vie varmuuskopio tallentaa kaiken)"
        },
        sto_unsupported: {
            en: "unsupported", fr: "non pris en charge", es: "no compatible", de: "nicht unterstützt", it: "non supportato",
            nl: "niet ondersteund", pt: "não suportado", ru: "не поддерживается", ja: "非対応", zh: "不支持",
            ko: "지원 안 됨", ar: "غير مدعوم", hi: "असमर्थित", id: "tidak didukung", tr: "desteklenmiyor",
            pl: "nieobsługiwane", sv: "stöds ej", da: "ikke understøttet", no: "ikke støttet", cs: "nepodporováno",
            hu: "nem támogatott", vi: "không hỗ trợ", uk: "не підтримується", el: "μη υποστηριζόμενο", ro: "neacceptat",
            th: "ไม่รองรับ", fi: "ei tuettu"
        },
        sto_app: {
            en: "app storage, kept until the app is uninstalled", fr: "stockage de l'appli, conservé jusqu'à désinstallation", es: "almacenamiento de la app, conservado hasta desinstalar", de: "App-Speicher, bleibt bis zur Deinstallation erhalten", it: "archivio app, conservato fino alla disinstallazione",
            nl: "app-opslag, bewaard tot verwijdering", pt: "armazenamento do app, mantido até desinstalar", ru: "память приложения, хранится до удаления", ja: "アプリストレージ（アンインストールまで保持）", zh: "应用存储，卸载应用前一直保留",
            ko: "앱 저장소 (앱 삭제 전까지 유지)", ar: "تخزين التطبيق، يُحفظ حتى إلغاء التثبيت", hi: "ऐप संग्रहण, अनइंस्टॉल तक सुरक्षित", id: "penyimpanan aplikasi, disimpan hingga dihapus", tr: "uygulama depolaması, kaldırılana kadar saklanır",
            pl: "pamięć aplikacji, zachowana do odinstalowania", sv: "applagring, sparas tills appen avinstalleras", da: "app-lagring, gemmes indtil afinstallation", no: "applagring, lagres til appen avinstalleres", cs: "úložiště aplikace, uchováno do odinstalace",
            hu: "alkalmazástár, eltávolításig megőrizve", vi: "bộ nhớ ứng dụng, giữ đến khi gỡ cài đặt", uk: "сховище додатку, зберігається до видалення", el: "αποθήκευση εφαρμογής, έως την απεγκατάσταση", ro: "stocare aplicație, păstrată până la dezinstalare",
            th: "พื้นที่เก็บข้อมูลแอป คงอยู่จนกว่าจะถอนการติดตั้ง", fi: "sovellustallennus, säilyy poistoon asti"
        },
        your_data_meta: {
            en: "{n} stations in history · {h} ♥ · stored only on this device", fr: "{n} stations dans l'historique · {h} ♥ · uniquement sur cet appareil", es: "{n} emisoras en historial · {h} ♥ · solo en este dispositivo", de: "{n} Sender im Verlauf · {h} ♥ · nur auf diesem Gerät", it: "{n} stazioni in cronologia · {h} ♥ · solo su questo dispositivo",
            nl: "{n} zenders in geschiedenis · {h} ♥ · alleen op dit apparaat", pt: "{n} estações no histórico · {h} ♥ · apenas neste dispositivo", ru: "{n} станций в истории · {h} ♥ · только на этом устройстве", ja: "履歴に{n}局・{h} ♥・この端末のみに保存", zh: "历史记录中有 {n} 个电台 · {h} ♥ · 仅保存在此设备",
            ko: "기록에 {n}개 방송국 · {h} ♥ · 이 기기에만 저장됨", ar: "{n} محطة في السجل · {h} ♥ · محفوظة على هذا الجهاز فقط", hi: "इतिहास में {n} स्टेशन · {h} ♥ · केवल इस डिवाइस पर", id: "{n} stasiun di riwayat · {h} ♥ · hanya di perangkat ini", tr: "geçmişte {n} istasyon · {h} ♥ · yalnızca bu cihazda",
            pl: "{n} stacji w historii · {h} ♥ · tylko na tym urządzeniu", sv: "{n} stationer i historik · {h} ♥ · bara på denna enhet", da: "{n} stationer i historik · {h} ♥ · kun på denne enhed", no: "{n} stasjoner i historikk · {h} ♥ · bare på denne enheten", cs: "{n} stanic v historii · {h} ♥ · jen v tomto zařízení",
            hu: "{n} állomás az előzményekben · {h} ♥ · csak ezen az eszközön", vi: "{n} đài trong lịch sử · {h} ♥ · chỉ lưu trên thiết bị này", uk: "{n} станцій в історії · {h} ♥ · лише на цьому пристрої", el: "{n} σταθμοί στο ιστορικό · {h} ♥ · μόνο σε αυτή τη συσκευή", ro: "{n} posturi în istoric · {h} ♥ · doar pe acest dispozitiv",
            th: "{n} สถานีในประวัติ · {h} ♥ · เก็บในเครื่องนี้เท่านั้น", fi: "{n} asemaa historiassa · {h} ♥ · vain tällä laitteella"
        },
        privacy_policy: {
            en: "Privacy Policy", fr: "Politique de confidentialité", es: "Política de privacidad", de: "Datenschutz", it: "Informativa sulla privacy",
            nl: "Privacybeleid", pt: "Política de Privacidade", ru: "Политика конфиденциальности", ja: "プライバシーポリシー", zh: "隐私政策",
            ko: "개인정보 처리방침", ar: "سياسة الخصوصية", hi: "गोपनीयता नीति", id: "Kebijakan Privasi", tr: "Gizlilik Politikası",
            pl: "Polityka prywatności", sv: "Integritetspolicy", da: "Privatlivspolitik", no: "Personvernerklæring", cs: "Ochrana soukromí",
            hu: "Adatvédelmi irányelvek", vi: "Chính sách bảo mật", uk: "Політика конфіденційності", el: "Πολιτική απορρήτου", ro: "Politica de confidențialitate",
            th: "นโยบายความเป็นส่วนตัว", fi: "Tietosuojakäytäntö"
        },
        terms_of_use: {
            en: "Terms of Use", fr: "Conditions d'utilisation", es: "Términos de uso", de: "Nutzungsbedingungen", it: "Termini di utilizzo",
            nl: "Gebruiksvoorwaarden", pt: "Termos de Uso", ru: "Условия использования", ja: "利用規約", zh: "使用条款",
            ko: "이용약관", ar: "شروط الاستخدام", hi: "उपयोग की शर्तें", id: "Ketentuan Penggunaan", tr: "Kullanım Koşulları",
            pl: "Warunki korzystania", sv: "Användarvillkor", da: "Brugervilkår", no: "Bruksvilkår", cs: "Podmínky použití",
            hu: "Felhasználási feltételek", vi: "Điều khoản sử dụng", uk: "Умови використання", el: "Όροι χρήσης", ro: "Termeni de utilizare",
            th: "ข้อกำหนดการใช้งาน", fi: "Käyttöehdot"
        },
        warranty_disclaimer: {
            en: "Warranty disclaimer", fr: "Exclusion de garantie", es: "Exención de garantía", de: "Gewährleistungsausschluss", it: "Esclusione di garanzia",
            nl: "Garantie-uitsluiting", pt: "Isenção de garantia", ru: "Отказ от гарантий", ja: "保証の免責", zh: "免责声明",
            ko: "보증 면책", ar: "إخلاء المسؤولية عن الضمان", hi: "वारंटी अस्वीकरण", id: "Penafian garansi", tr: "Garanti reddi",
            pl: "Wyłączenie gwarancji", sv: "Garantifriskrivning", da: "Ansvarsfraskrivelse", no: "Garantifraskrivelse", cs: "Vyloučení záruky",
            hu: "Garanciális nyilatkozat", vi: "Miễn trừ bảo hành", uk: "Відмова від гарантій", el: "Αποποίηση εγγύησης", ro: "Exonerare de garanție",
            th: "ข้อจำกัดการรับประกัน", fi: "Takuun vastuuvapaus"
        },
        open_source_licences: {
            en: "Open-source licences", fr: "Licences open source", es: "Licencias de código abierto", de: "Open-Source-Lizenzen", it: "Licenze open source",
            nl: "Open-source licenties", pt: "Licenças open-source", ru: "Лицензии ПО с открытым кодом", ja: "オープンソースライセンス", zh: "开源许可证",
            ko: "오픈소스 라이선스", ar: "تراخيص المصدر المفتوح", hi: "ओपन-सोर्स लाइसेंस", id: "Lisensi sumber terbuka", tr: "Açık kaynak lisansları",
            pl: "Licencje open source", sv: "Licenser för öppen källkod", da: "Open source-licenser", no: "Åpen kildekode-lisenser", cs: "Open-source licence",
            hu: "Nyílt forráskódú licencek", vi: "Giấy phép mã nguồn mở", uk: "Ліцензії відкритого ПЗ", el: "Άδειες ανοικτού κώδικα", ro: "Licențe open-source",
            th: "สัญญาอนุญาตโอเพนซอร์ส", fi: "Avoimen lähdekoodin lisenssit"
        },
        close: {
            en: "Close", fr: "Fermer", es: "Cerrar", de: "Schließen", it: "Chiudi",
            nl: "Sluiten", pt: "Fechar", ru: "Закрыть", ja: "閉じる", zh: "关闭",
            ko: "닫기", ar: "إغلاق", hi: "बंद करें", id: "Tutup", tr: "Kapat",
            pl: "Zamknij", sv: "Stäng", da: "Luk", no: "Lukk", cs: "Zavřít",
            hu: "Bezárás", vi: "Đóng", uk: "Закрити", el: "Κλείσιμο", ro: "Închide",
            th: "ปิด", fi: "Sulje"
        },
        reset_confirm: {
            en: "Delete all listening history and hearts on this device?", fr: "Supprimer tout l'historique et les favoris sur cet appareil ?", es: "¿Eliminar todo el historial y favoritos de este dispositivo?", de: "Gesamten Hörverlauf und alle Favoriten auf diesem Gerät löschen?", it: "Eliminare tutta la cronologia e i preferiti su questo dispositivo?",
            nl: "Alle luistergeschiedenis en favorieten op dit apparaat verwijderen?", pt: "Excluir todo o histórico e favoritos neste dispositivo?", ru: "Удалить всю историю прослушивания и избранное на этом устройстве?", ja: "この端末の聴取履歴とお気に入りをすべて削除しますか？", zh: "删除此设备上的所有收听历史和收藏吗？",
            ko: "이 기기의 모든 청취 기록과 좋아요를 삭제할까요?", ar: "حذف كل سجل الاستماع والمفضلة على هذا الجهاز؟", hi: "क्या इस डिवाइस का सारा सुनने का इतिहास और पसंदीदा हटाएं?", id: "Hapus semua riwayat mendengarkan dan favorit di perangkat ini?", tr: "Bu cihazdaki tüm dinleme geçmişi ve beğeniler silinsin mi?",
            pl: "Usunąć całą historię odsłuchiwania i polubienia na tym urządzeniu?", sv: "Radera all lyssningshistorik och favoriter på denna enhet?", da: "Slet al lyttehistorik og favoritter på denne enhed?", no: "Slette all lyttehistorikk og favoritter på denne enheten?", cs: "Smazat veškerou historii poslechu a oblíbené v tomto zařízení?",
            hu: "Törli az összes hallgatási előzményt és kedvencet ezen az eszközön?", vi: "Xóa toàn bộ lịch sử nghe và yêu thích trên thiết bị này?", uk: "Видалити всю історію прослуховування та вибране на цьому пристрої?", el: "Διαγραφή όλου του ιστορικού και των αγαπημένων σε αυτή τη συσκευή;", ro: "Ștergi tot istoricul de ascultare și aprecierile de pe acest dispozitiv?",
            th: "ลบประวัติการฟังและรายการที่ถูกใจทั้งหมดในอุปกรณ์นี้หรือไม่?", fi: "Poistetaanko kaikki kuunteluhistoria ja suosikit tältä laitteelta?"
        },
        import_failed: {
            en: "Import failed: {err}", fr: "Échec de l'import : {err}", es: "Error al importar: {err}", de: "Import fehlgeschlagen: {err}", it: "Importazione non riuscita: {err}",
            nl: "Importeren mislukt: {err}", pt: "Falha ao importar: {err}", ru: "Ошибка импорта: {err}", ja: "読み込みに失敗しました: {err}", zh: "导入失败：{err}",
            ko: "가져오기 실패: {err}", ar: "فشل الاستيراد: {err}", hi: "आयात विफल: {err}", id: "Impor gagal: {err}", tr: "İçe aktarma başarısız: {err}",
            pl: "Import nie powiódł się: {err}", sv: "Import misslyckades: {err}", da: "Import mislykkedes: {err}", no: "Import mislyktes: {err}", cs: "Import selhal: {err}",
            hu: "Importálás sikertelen: {err}", vi: "Nhập thất bại: {err}", uk: "Помилка імпорту: {err}", el: "Αποτυχία εισαγωγής: {err}", ro: "Import eșuat: {err}",
            th: "นำเข้าไม่สำเร็จ: {err}", fi: "Tuonti epäonnistui: {err}"
        },
        imported_ok: {
            en: "Imported {fmt}: {n} stations merged.", fr: "{fmt} importé : {n} stations fusionnées.", es: "{fmt} importado: {n} emisoras combinadas.", de: "{fmt} importiert: {n} Sender zusammengeführt.", it: "Importato {fmt}: {n} stazioni unite.",
            nl: "{fmt} geïmporteerd: {n} zenders samengevoegd.", pt: "{fmt} importado: {n} estações mescladas.", ru: "Импортировано {fmt}: объединено {n} станций.", ja: "{fmt}を読み込みました: {n}局を統合しました。", zh: "已导入 {fmt}：合并了 {n} 个电台。",
            ko: "{fmt} 가져옴: {n}개 방송국 병합됨.", ar: "تم استيراد {fmt}: دمج {n} محطة.", hi: "{fmt} आयातित: {n} स्टेशन मर्ज किए गए।", id: "Diimpor {fmt}: {n} stasiun digabungkan.", tr: "{fmt} içe aktarıldı: {n} istasyon birleştirildi.",
            pl: "Zaimportowano {fmt}: scalono {n} stacji.", sv: "Importerade {fmt}: {n} stationer sammanslagna.", da: "Importerede {fmt}: {n} stationer flettet.", no: "Importerte {fmt}: {n} stasjoner slått sammen.", cs: "Importováno {fmt}: sloučeno {n} stanic.",
            hu: "{fmt} importálva: {n} állomás egyesítve.", vi: "Đã nhập {fmt}: hợp nhất {n} đài.", uk: "Імпортовано {fmt}: об'єднано {n} станцій.", el: "Εισήχθη {fmt}: συγχωνεύτηκαν {n} σταθμοί.", ro: "Importat {fmt}: {n} posturi îmbinate.",
            th: "นำเข้า {fmt} แล้ว: รวม {n} สถานี", fi: "Tuotiin {fmt}: {n} asemaa yhdistetty."
        },
        restored_ok: {
            en: "Restored {fmt}: {n} stations merged, {s} settings. Reloading to apply the settings.", fr: "{fmt} restauré : {n} stations fusionnées, {s} paramètres. Rechargement…", es: "{fmt} restaurado: {n} emisoras combinadas, {s} ajustes. Recargando…", de: "{fmt} wiederhergestellt: {n} Sender, {s} Einstellungen. Seite wird neu geladen…", it: "{fmt} ripristinato: {n} stazioni unite, {s} impostazioni. Ricaricamento…",
            nl: "{fmt} hersteld: {n} zenders, {s} instellingen. Opnieuw laden…", pt: "{fmt} restaurado: {n} estações mescladas, {s} configurações. Recarregando…", ru: "Восстановлено {fmt}: {n} станций, {s} настроек. Перезагрузка…", ja: "{fmt}を復元しました: {n}局、{s}件の設定。再読み込みします。", zh: "已恢复 {fmt}：合并 {n} 个电台、{s} 项设置。正在重新加载…",
            ko: "{fmt} 복원됨: {n}개 방송국, 설정 {s}개. 적용을 위해 새로고침합니다.", ar: "تمت استعادة {fmt}: دمج {n} محطة و{s} إعدادات. جارٍ إعادة التحميل…", hi: "{fmt} पुनर्स्थापित: {n} स्टेशन, {s} सेटिंग्स। लागू करने के लिए पुनः लोड हो रहा है।", id: "Dipulihkan {fmt}: {n} stasiun, {s} pengaturan. Memuat ulang…", tr: "{fmt} geri yüklendi: {n} istasyon, {s} ayar. Yeniden yükleniyor…",
            pl: "Przywrócono {fmt}: {n} stacji, {s} ustawień. Ponowne ładowanie…", sv: "Återställde {fmt}: {n} stationer, {s} inställningar. Laddar om…", da: "Gendannede {fmt}: {n} stationer, {s} indstillinger. Genindlæser…", no: "Gjenopprettet {fmt}: {n} stasjoner, {s} innstillinger. Laster inn på nytt…", cs: "Obnoveno {fmt}: {n} stanic, {s} nastavení. Znovu načítám…",
            hu: "{fmt} visszaállítva: {n} állomás, {s} beállítás. Újratöltés…", vi: "Đã khôi phục {fmt}: {n} đài, {s} cài đặt. Đang tải lại…", uk: "Відновлено {fmt}: {n} станцій, {s} налаштувань. Перезавантаження…", el: "Επαναφορά {fmt}: {n} σταθμοί, {s} ρυθμίσεις. Επαναφόρτωση…", ro: "Restaurat {fmt}: {n} posturi, {s} setări. Se reîncarcă…",
            th: "กู้คืน {fmt} แล้ว: {n} สถานี, {s} การตั้งค่า กำลังโหลดใหม่…", fi: "Palautettiin {fmt}: {n} asemaa, {s} asetusta. Ladataan uudelleen…"
        },
        failed_to_load: {
            en: "Failed to load: {err}", fr: "Échec du chargement : {err}", es: "Error al cargar: {err}", de: "Laden fehlgeschlagen: {err}", it: "Caricamento fallito: {err}",
            nl: "Laden mislukt: {err}", pt: "Falha ao carregar: {err}", ru: "Ошибка загрузки: {err}", ja: "読み込みに失敗しました: {err}", zh: "加载失败：{err}",
            ko: "불러오기 실패: {err}", ar: "فشل التحميل: {err}", hi: "लोड विफल: {err}", id: "Gagal memuat: {err}", tr: "Yükleme başarısız: {err}",
            pl: "Nie udało się załadować: {err}", sv: "Kunde inte ladda: {err}", da: "Kunne ikke indlæse: {err}", no: "Kunne ikke laste: {err}", cs: "Načtení selhalo: {err}",
            hu: "Betöltés sikertelen: {err}", vi: "Tải thất bại: {err}", uk: "Помилка завантаження: {err}", el: "Αποτυχία φόρτωσης: {err}", ro: "Încărcare eșuată: {err}",
            th: "โหลดไม่สำเร็จ: {err}", fi: "Lataus epäonnistui: {err}"
        },
        reload: {
            en: "Reload", fr: "Recharger", es: "Recargar", de: "Neu laden", it: "Ricarica",
            nl: "Herladen", pt: "Recarregar", ru: "Перезагрузить", ja: "再読み込み", zh: "重新加载",
            ko: "새로고침", ar: "إعادة التحميل", hi: "पुनः लोड करें", id: "Muat ulang", tr: "Yeniden yükle",
            pl: "Przeładuj", sv: "Ladda om", da: "Genindlæs", no: "Last inn på nytt", cs: "Znovu načíst",
            hu: "Újratöltés", vi: "Tải lại", uk: "Перезавантажити", el: "Επαναφόρτωση", ro: "Reîncarcă",
            th: "โหลดใหม่", fi: "Lataa uudelleen"
        },
        reload_hint: {
            en: "Reload fetches a fresh copy of the app. Your history and favourites stay on this device.", fr: "Recharger récupère une nouvelle copie. Votre historique et vos favoris restent sur cet appareil.", es: "Recargar obtiene una copia nueva. Tu historial y favoritos permanecen en este dispositivo.", de: "Neu laden holt eine frische Kopie. Verlauf und Favoriten bleiben auf diesem Gerät.", it: "Ricarica scarica una nuova copia. Cronologia e preferiti restano su questo dispositivo.",
            nl: "Herladen haalt een nieuwe versie op. Je geschiedenis en favorieten blijven bewaard.", pt: "Recarregar busca uma nova cópia. Seu histórico e favoritos continuam neste dispositivo.", ru: "Перезагрузка обновит приложение. История и избранное останутся на устройстве.", ja: "再読み込みで最新版を取得します。履歴とお気に入りはこの端末に残ります。", zh: "重新加载会获取应用的新副本。您的历史记录和收藏仍保留在此设备上。",
            ko: "새로고침하면 앱의 새 사본을 가져옵니다. 기록과 즐겨찾기는 이 기기에 유지됩니다.", ar: "إعادة التحميل تجلب نسخة جديدة من التطبيق. يبقى السجل والمفضلة على جهازك.", hi: "पुनः लोड करने से ऐप की नई कॉपी मिलती है। आपका इतिहास और पसंदीदा सुरक्षित रहते हैं।", id: "Muat ulang mengambil salinan baru. Riwayat dan favorit tetap di perangkat ini.", tr: "Yeniden yükleme uygulamanın yeni bir kopyasını alır. Geçmişiniz ve favorileriniz bu cihazda kalır.",
            pl: "Przeładowanie pobierze świeżą kopię. Historia i ulubione pozostaną na urządzeniu.", sv: "Ladda om hämtar en ny kopia. Historik och favoriter finns kvar på enheten.", da: "Genindlæs henter en frisk kopi. Historik og favoritter forbliver på enheden.", no: "Last på nytt henter en ny kopi. Historikk og favoritter blir værende på enheten.", cs: "Znovunačtení stáhne novou kopii. Historie a oblíbené zůstanou v zařízení.",
            hu: "Az újratöltés friss példányt tölt le. Az előzmények és kedvencek megmaradnak.", vi: "Tải lại lấy bản mới của ứng dụng. Lịch sử và yêu thích vẫn ở trên thiết bị này.", uk: "Перезавантаження завантажить свіжу копію. Історія та вибране залишаться на пристрої.", el: "Η επαναφόρτωση φέρνει νέο αντίγραφο. Ιστορικό και αγαπημένα παραμένουν στη συσκευή.", ro: "Reîncărcarea aduce o copie nouă. Istoricul și favoritele rămân pe dispozitiv.",
            th: "การโหลดใหม่จะดึงชุดแอปใหม่ ประวัติและรายการโปรดจะยังคงอยู่ในเครื่องนี้", fi: "Uudelleenlataus hakee uuden kopion. Historia ja suosikit säilyvät laitteella."
        },
        gloss_listening: {
            en: "{code} gloss: listening…", fr: "Glossaire {code} : écoute…", es: "Glosa {code}: escuchando…", de: "{code}-Glosse: hört zu…", it: "Glossa {code}: in ascolto…",
            nl: "{code}-glos: luisteren…", pt: "Glosa {code}: ouvindo…", ru: "{code} глосс: слушаю…", ja: "{code}グロス：聴き取り中…", zh: "{code} 词注：正在聆听…",
            ko: "{code} 주석: 듣는 중…", ar: "شرح {code}: جارٍ الاستماع…", hi: "{code} शब्द-अर्थ: सुन रहा है…", id: "Glos {code}: mendengarkan…", tr: "{code} açıklama: dinleniyor…",
            pl: "Glosa {code}: słuchanie…", sv: "{code}-glosa: lyssnar…", da: "{code}-glose: lytter…", no: "{code}-glose: lytter…", cs: "{code} glosa: naslouchám…",
            hu: "{code} szójegyzék: figyelés…", vi: "Chú giải {code}: đang nghe…", uk: "{code} глос: слухаю…", el: "Γλωσσάριο {code}: ακρόαση…", ro: "Glosă {code}: se ascultă…",
            th: "คำศัพท์ {code}: กำลังฟัง…", fi: "{code}-sanasto: kuunnellaan…"
        },
        gloss_loading: {
            en: "{code} gloss: loading…", fr: "Glossaire {code} : chargement…", es: "Glosa {code}: cargando…", de: "{code}-Glosse: wird geladen…", it: "Glossa {code}: caricamento…",
            nl: "{code}-glos: laden…", pt: "Glosa {code}: carregando…", ru: "{code} глосс: загрузка…", ja: "{code}グロス：読み込み中…", zh: "{code} 词注：正在加载…",
            ko: "{code} 주석: 불러오는 중…", ar: "شرح {code}: جارٍ التحميل…", hi: "{code} शब्द-अर्थ: लोड हो रहा है…", id: "Glos {code}: memuat…", tr: "{code} açıklama: yükleniyor…",
            pl: "Glosa {code}: ładowanie…", sv: "{code}-glosa: laddar…", da: "{code}-glose: indlæser…", no: "{code}-glose: laster…", cs: "{code} glosa: načítání…",
            hu: "{code} szójegyzék: betöltés…", vi: "Chú giải {code}: đang tải…", uk: "{code} глос: завантаження…", el: "Γλωσσάριο {code}: φόρτωση…", ro: "Glosă {code}: se încarcă…",
            th: "คำศัพท์ {code}: กำลังโหลด…", fi: "{code}-sanasto: ladataan…"
        },
        gloss_checking: {
            en: "{code} gloss: checking whether this station can be analysed…", fr: "Glossaire {code} : vérification de la station…", es: "Glosa {code}: comprobando si se puede analizar…", de: "{code}-Glosse: prüfe Analysierbarkeit…", it: "Glossa {code}: verifica compatibilità…",
            nl: "{code}-glos: controleren of analyse mogelijk is…", pt: "Glosa {code}: verificando compatibilidade…", ru: "{code} глосс: проверка доступности анализа…", ja: "{code}グロス：解析可能か確認中…", zh: "{code} 词注：正在检查该电台是否可分析…",
            ko: "{code} 주석: 분석 가능 여부 확인 중…", ar: "شرح {code}: جارٍ التحقق من إمكانية التحليل…", hi: "{code} शब्द-अर्थ: विश्लेषण जांच जारी…", id: "Glos {code}: memeriksa apakah stasiun bisa dianalisis…", tr: "{code} açıklama: istasyon analiz edilebilir mi kontrol ediliyor…",
            pl: "Glosa {code}: sprawdzanie możliwości analizy…", sv: "{code}-glosa: kontrollerar om stationen kan analyseras…", da: "{code}-glose: tjekker om stationen kan analyseres…", no: "{code}-glose: sjekker om stasjonen kan analyseres…", cs: "{code} glosa: ověřování možnosti analýzy…",
            hu: "{code} szójegyzék: elemzés ellenőrzése…", vi: "Chú giải {code}: đang kiểm tra khả năng phân tích…", uk: "{code} глос: перевірка можливості аналізу…", el: "Γλωσσάριο {code}: έλεγχος συμβατότητας…", ro: "Glosă {code}: se verifică analiza…",
            th: "คำศัพท์ {code}: กำลังตรวจสอบว่าวิเคราะห์สถานีนี้ได้หรือไม่…", fi: "{code}-sanasto: tarkistetaan analysoitavuus…"
        },
        gloss_audio_off: {
            en: "{code} gloss: audio engine not running", fr: "Glossaire {code} : moteur audio inactif", es: "Glosa {code}: motor de audio detenido", de: "{code}-Glosse: Audio-Engine läuft nicht", it: "Glossa {code}: motore audio fermo",
            nl: "{code}-glos: audio-engine draait niet", pt: "Glosa {code}: motor de áudio parado", ru: "{code} глосс: аудиодвижок не запущен", ja: "{code}グロス：オーディオ未稼働", zh: "{code} 词注：音频引擎未运行",
            ko: "{code} 주석: 오디오 엔진이 실행 중이 아님", ar: "شرح {code}: محرك الصوت لا يعمل", hi: "{code} शब्द-अर्थ: ऑडियो इंजन बंद है", id: "Glos {code}: mesin audio tidak berjalan", tr: "{code} açıklama: ses motoru çalışmıyor",
            pl: "Glosa {code}: silnik audio nie działa", sv: "{code}-glosa: ljudmotorn körs inte", da: "{code}-glose: lydmotoren kører ikke", no: "{code}-glose: lydmotoren kjører ikke", cs: "{code} glosa: zvukový engine neběží",
            hu: "{code} szójegyzék: a hangmotor nem fut", vi: "Chú giải {code}: bộ âm thanh chưa chạy", uk: "{code} глос: аудіорушій не запущено", el: "Γλωσσάριο {code}: η μηχανή ήχου δεν εκτελείται", ro: "Glosă {code}: motorul audio nu rulează",
            th: "คำศัพท์ {code}: ระบบเสียงไม่ได้ทำงาน", fi: "{code}-sanasto: äänimoottori ei ole käynnissä"
        },
        gloss_capture_fail: {
            en: "{code} gloss: capture failed", fr: "Glossaire {code} : échec de capture", es: "Glosa {code}: error de captura", de: "{code}-Glosse: Aufnahme fehlgeschlagen", it: "Glossa {code}: cattura non riuscita",
            nl: "{code}-glos: opname mislukt", pt: "Glosa {code}: falha na captura", ru: "{code} глосс: сбой захвата аудио", ja: "{code}グロス：音声取得に失敗", zh: "{code} 词注：音频捕获失败",
            ko: "{code} 주석: 오디오 캡처 실패", ar: "شرح {code}: فشل التقاط الصوت", hi: "{code} शब्द-अर्थ: कैप्चर विफल", id: "Glos {code}: gagal menangkap audio", tr: "{code} açıklama: yakalama başarısız",
            pl: "Glosa {code}: błąd przechwytywania", sv: "{code}-glosa: fångst misslyckades", da: "{code}-glose: optagelse mislykkedes", no: "{code}-glose: opptak mislyktes", cs: "{code} glosa: zachycení selhalo",
            hu: "{code} szójegyzék: rögzítés sikertelen", vi: "Chú giải {code}: thu âm thất bại", uk: "{code} глос: помилка захоплення", el: "Γλωσσάριο {code}: αποτυχία καταγραφής", ro: "Glosă {code}: captură eșuată",
            th: "คำศัพท์ {code}: จับสัญญาณเสียงไม่สำเร็จ", fi: "{code}-sanasto: kaappaus epäonnistui"
        }
    };

    const LANG_KEY = 'radiomap.lang';
    const validCodes = new Set(availableLanguages.map(l => l.code));
    const rtlCodes = new Set(availableLanguages.filter(l => l.rtl).map(l => l.code));

    function detectLang() {
        try {
            const saved = localStorage.getItem(LANG_KEY);
            if (saved && validCodes.has(saved)) return saved;
        } catch (e) {}
        const navs = (typeof navigator !== 'undefined' && navigator.languages && navigator.languages.length)
            ? navigator.languages
            : (typeof navigator !== 'undefined' && navigator.language ? [navigator.language] : []);
        for (const raw of navs) {
            const base = String(raw || '').toLowerCase().split(/[-_]/)[0];
            if (validCodes.has(base)) return base;
        }
        return 'en';
    }

    let currentLang = detectLang();

    function applyDocumentLang() {
        if (typeof document === 'undefined' || !document.documentElement) return;
        document.documentElement.lang = currentLang;
        document.documentElement.dir = rtlCodes.has(currentLang) ? 'rtl' : 'ltr';
    }

    function formatParams(str, params) {
        if (!params || typeof params !== 'object') return str;
        return String(str).replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? String(params[k]) : m));
    }

    function t(key, paramsOrFallback, fallback) {
        const entry = translations[key] || webTranslations[key];
        const hasParams = paramsOrFallback !== null && typeof paramsOrFallback === 'object';
        const fb = hasParams ? fallback : paramsOrFallback;
        const raw = entry ? (entry[currentLang] || entry.en || (fb !== undefined ? fb : key)) : (fb !== undefined ? fb : key);
        return hasParams ? formatParams(raw, paramsOrFallback) : raw;
    }

    function setLang(code) {
        if (!validCodes.has(code)) code = 'en';
        currentLang = code;
        try { localStorage.setItem(LANG_KEY, code); } catch (e) {}
        applyDocumentLang();
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            try { window.dispatchEvent(new CustomEvent('radiomap:langchange', {detail: {lang: code}})); } catch (e) {}
        }
        return currentLang;
    }

    function getLang() {
        return currentLang;
    }

    function isRtl(code) {
        return rtlCodes.has(code || currentLang);
    }

    applyDocumentLang();

    const api = {
        availableLanguages,
        translations,
        webTranslations,
        t,
        setLang,
        getLang,
        isRtl,
        LANG_KEY
    };

    root.I18N = api;
    root.availableLanguages = availableLanguages;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
