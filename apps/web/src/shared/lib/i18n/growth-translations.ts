import type { Locale } from "./locale";

// Texts for iteration 4 (December 2026): invitation, guest button, save prompt, home form,
// survey answers and the support card.
// Only characters people can type on their own keyboard layout.
const en = {
  inviteShareText: 'Join my wheel "{title}" on GatherWheel',
  waitingGuestsTitle: "Waiting for guests",
  waitingGuestsCopy: "Send the link and friends join from their phones.",
  inviteAction: "Invite",
  guestCtaAction: "Create your own wheel",
  guestCtaHint: "Free, no sign-up",
  moreSettings: "More settings",
  moreSettingsHint: "Title, options, password",
  continueRoom: "Continue",
  featureSlotReels: "Slot machine reels instead of a wheel",
  surveyNothingMissing: "Nothing, it has everything",
  supportTitle: "Enjoying GatherWheel?",
  supportCopy:
    "It is free and has no ads. If you like it, you can support the project.",
  supportAction: "Support the project",
  supportThanks:
    "Thank you! Support is not set up yet. The best help right now is to tell your friends about GatherWheel.",
  supportShare: "Share GatherWheel",
  supportShareText:
    "A free shared wheel for groups: everyone spins one wheel from their own phone",
};

type GrowthKey = keyof typeof en;

export const growthUi: Record<Locale, Record<GrowthKey, string>> = {
  en,
  ru: {
    inviteShareText: 'Заходите в моё колесо "{title}" на GatherWheel',
    waitingGuestsTitle: "Ждём гостей",
    waitingGuestsCopy: "Отправьте ссылку, и друзья зайдут со своих телефонов.",
    inviteAction: "Пригласить",
    guestCtaAction: "Создать своё колесо",
    guestCtaHint: "Бесплатно, без регистрации",
    moreSettings: "Ещё настройки",
    moreSettingsHint: "Название, варианты, пароль",
    continueRoom: "Продолжить",
    featureSlotReels: "Барабаны вместо колеса",
    surveyNothingMissing: "Всё есть",
    supportTitle: "Нравится GatherWheel?",
    supportCopy:
      "Сайт бесплатный и без рекламы. Если он вам нравится, можно поддержать проект.",
    supportAction: "Поддержать проект",
    supportThanks:
      "Спасибо! Приём поддержки ещё не настроен. Лучшая помощь сейчас: рассказать о GatherWheel друзьям.",
    supportShare: "Поделиться GatherWheel",
    supportShareText:
      "Бесплатное общее колесо для компании: все крутят одно колесо со своих телефонов",
  },
  uk: {
    inviteShareText: 'Заходьте в моє колесо "{title}" на GatherWheel',
    waitingGuestsTitle: "Чекаємо на гостей",
    waitingGuestsCopy: "Надішліть посилання, і друзі зайдуть зі своїх телефонів.",
    inviteAction: "Запросити",
    guestCtaAction: "Створити своє колесо",
    guestCtaHint: "Безкоштовно, без реєстрації",
    moreSettings: "Більше налаштувань",
    moreSettingsHint: "Назва, варіанти, пароль",
    continueRoom: "Продовжити",
    featureSlotReels: "Барабани замість колеса",
    surveyNothingMissing: "Усього вистачає",
    supportTitle: "Подобається GatherWheel?",
    supportCopy:
      "Сайт безкоштовний і без реклами. Якщо він вам подобається, можна підтримати проєкт.",
    supportAction: "Підтримати проєкт",
    supportThanks:
      "Дякуємо! Прийом підтримки ще не налаштований. Найкраща допомога зараз: розповісти про GatherWheel друзям.",
    supportShare: "Поділитися GatherWheel",
    supportShareText:
      "Безкоштовне спільне колесо для компанії: усі крутять одне колесо зі своїх телефонів",
  },
  de: {
    inviteShareText: 'Macht mit bei meinem Glücksrad "{title}" auf GatherWheel',
    waitingGuestsTitle: "Warten auf Gäste",
    waitingGuestsCopy: "Schick den Link, dann kommen deine Freunde vom Handy dazu.",
    inviteAction: "Einladen",
    guestCtaAction: "Eigenes Glücksrad erstellen",
    guestCtaHint: "Kostenlos, ohne Anmeldung",
    moreSettings: "Weitere Einstellungen",
    moreSettingsHint: "Titel, Optionen, Passwort",
    continueRoom: "Weiter",
    featureSlotReels: "Walzen wie beim Spielautomaten statt Rad",
    surveyNothingMissing: "Nichts, es ist alles da",
    supportTitle: "Gefällt dir GatherWheel?",
    supportCopy:
      "Die Seite ist kostenlos und ohne Werbung. Wenn sie dir gefällt, kannst du das Projekt unterstützen.",
    supportAction: "Projekt unterstützen",
    supportThanks:
      "Danke! Unterstützung ist noch nicht eingerichtet. Am meisten hilft es gerade, GatherWheel deinen Freunden zu empfehlen.",
    supportShare: "GatherWheel teilen",
    supportShareText:
      "Ein kostenloses gemeinsames Glücksrad: alle drehen ein Rad vom eigenen Handy",
  },
  zh: {
    inviteShareText: "来 GatherWheel 一起转我的转盘“{title}”",
    waitingGuestsTitle: "等待参与者加入",
    waitingGuestsCopy: "发送链接，朋友用自己的手机就能加入。",
    inviteAction: "邀请",
    guestCtaAction: "创建你自己的转盘",
    guestCtaHint: "免费，无需注册",
    moreSettings: "更多设置",
    moreSettingsHint: "标题、选项、密码",
    continueRoom: "继续",
    featureSlotReels: "用老虎机滚轮代替转盘",
    surveyNothingMissing: "什么都不缺",
    supportTitle: "喜欢 GatherWheel 吗？",
    supportCopy: "本站免费且没有广告。如果你喜欢，可以支持这个项目。",
    supportAction: "支持这个项目",
    supportThanks:
      "谢谢！支持功能还没有开通。现在最好的帮助是把 GatherWheel 分享给朋友。",
    supportShare: "分享 GatherWheel",
    supportShareText: "免费的多人共享转盘：每个人都能用自己的手机转同一个转盘",
  },
  "zh-Hant": {
    inviteShareText: "來 GatherWheel 一起轉我的轉盤「{title}」",
    waitingGuestsTitle: "等待參與者加入",
    waitingGuestsCopy: "傳送連結，朋友用自己的手機就能加入。",
    inviteAction: "邀請",
    guestCtaAction: "建立你自己的轉盤",
    guestCtaHint: "免費，免註冊",
    moreSettings: "更多設定",
    moreSettingsHint: "標題、選項、密碼",
    continueRoom: "繼續",
    featureSlotReels: "用拉霸滾輪代替轉盤",
    surveyNothingMissing: "什麼都不缺",
    supportTitle: "喜歡 GatherWheel 嗎？",
    supportCopy: "本站免費且沒有廣告。如果你喜歡，可以支持這個專案。",
    supportAction: "支持這個專案",
    supportThanks:
      "謝謝！支持功能還沒有開通。現在最好的幫助是把 GatherWheel 分享給朋友。",
    supportShare: "分享 GatherWheel",
    supportShareText: "免費的多人共享轉盤：每個人都能用自己的手機轉同一個轉盤",
  },
  es: {
    inviteShareText: 'Únete a mi ruleta "{title}" en GatherWheel',
    waitingGuestsTitle: "Esperando invitados",
    waitingGuestsCopy: "Envía el enlace y tus amigos entran desde su celular.",
    inviteAction: "Invitar",
    guestCtaAction: "Crea tu propia ruleta",
    guestCtaHint: "Gratis, sin registro",
    moreSettings: "Más opciones",
    moreSettingsHint: "Título, opciones, contraseña",
    continueRoom: "Continuar",
    featureSlotReels: "Rodillos de tragamonedas en lugar de ruleta",
    surveyNothingMissing: "Nada, ya tiene todo",
    supportTitle: "¿Te gusta GatherWheel?",
    supportCopy:
      "Es gratis y no tiene anuncios. Si te gusta, puedes apoyar el proyecto.",
    supportAction: "Apoyar el proyecto",
    supportThanks:
      "¡Gracias! Todavía no recibimos apoyos. Lo que más ayuda ahora es contarles a tus amigos sobre GatherWheel.",
    supportShare: "Compartir GatherWheel",
    supportShareText:
      "Una ruleta compartida gratis: todos giran la misma ruleta desde su celular",
  },
  pt: {
    inviteShareText: 'Entre na minha roleta "{title}" no GatherWheel',
    waitingGuestsTitle: "Aguardando convidados",
    waitingGuestsCopy: "Envie o link e seus amigos entram pelo celular.",
    inviteAction: "Convidar",
    guestCtaAction: "Crie sua própria roleta",
    guestCtaHint: "Grátis, sem cadastro",
    moreSettings: "Mais opções",
    moreSettingsHint: "Título, opções, senha",
    continueRoom: "Continuar",
    featureSlotReels: "Rolos de caça-níquel no lugar da roleta",
    surveyNothingMissing: "Nada, já tem tudo",
    supportTitle: "Está gostando do GatherWheel?",
    supportCopy: "É grátis e não tem anúncios. Se você gosta, pode apoiar o projeto.",
    supportAction: "Apoiar o projeto",
    supportThanks:
      "Obrigado! O apoio ainda não está disponível. O que mais ajuda agora é contar aos seus amigos sobre o GatherWheel.",
    supportShare: "Compartilhar o GatherWheel",
    supportShareText:
      "Uma roleta compartilhada grátis: todos giram a mesma roleta pelo próprio celular",
  },
  ja: {
    inviteShareText: "GatherWheelでルーレット「{title}」を一緒に回そう",
    waitingGuestsTitle: "参加者を待っています",
    waitingGuestsCopy: "リンクを送れば、友だちは自分のスマホから参加できます。",
    inviteAction: "招待する",
    guestCtaAction: "自分のルーレットを作る",
    guestCtaHint: "無料、登録不要",
    moreSettings: "その他の設定",
    moreSettingsHint: "タイトル、候補、パスワード",
    continueRoom: "続ける",
    featureSlotReels: "ルーレットの代わりにスロットのリール",
    surveyNothingMissing: "特にない、十分です",
    supportTitle: "GatherWheelは気に入りましたか？",
    supportCopy: "無料で、広告もありません。気に入ったら、プロジェクトを応援できます。",
    supportAction: "プロジェクトを応援する",
    supportThanks:
      "ありがとうございます！応援の受け付けはまだ準備中です。今いちばん助かるのは、GatherWheelを友だちに紹介していただくことです。",
    supportShare: "GatherWheelをシェア",
    supportShareText:
      "無料の共有ルーレット：みんなが自分のスマホから同じルーレットを回せます",
  },
  vi: {
    inviteShareText: 'Vào vòng quay "{title}" của mình trên GatherWheel nhé',
    waitingGuestsTitle: "Đang chờ khách",
    waitingGuestsCopy: "Gửi liên kết, bạn bè sẽ vào từ điện thoại của họ.",
    inviteAction: "Mời",
    guestCtaAction: "Tạo vòng quay của riêng bạn",
    guestCtaHint: "Miễn phí, không cần đăng ký",
    moreSettings: "Thêm cài đặt",
    moreSettingsHint: "Tiêu đề, lựa chọn, mật khẩu",
    continueRoom: "Tiếp tục",
    featureSlotReels: "Cuộn quay kiểu máy xèng thay cho vòng quay",
    surveyNothingMissing: "Không thiếu gì cả",
    supportTitle: "Bạn thích GatherWheel chứ?",
    supportCopy:
      "Trang miễn phí và không có quảng cáo. Nếu bạn thích, bạn có thể ủng hộ dự án.",
    supportAction: "Ủng hộ dự án",
    supportThanks:
      "Cảm ơn bạn! Tính năng ủng hộ chưa được thiết lập. Cách giúp tốt nhất lúc này là giới thiệu GatherWheel cho bạn bè.",
    supportShare: "Chia sẻ GatherWheel",
    supportShareText:
      "Vòng quay chung miễn phí: mọi người cùng quay một vòng quay từ điện thoại của mình",
  },
  ms: {
    inviteShareText: 'Sertai roda saya "{title}" di GatherWheel',
    waitingGuestsTitle: "Menunggu tetamu",
    waitingGuestsCopy:
      "Hantar pautan dan rakan boleh masuk dari telefon masing-masing.",
    inviteAction: "Jemput",
    guestCtaAction: "Cipta roda anda sendiri",
    guestCtaHint: "Percuma, tanpa pendaftaran",
    moreSettings: "Tetapan lain",
    moreSettingsHint: "Tajuk, pilihan, kata laluan",
    continueRoom: "Teruskan",
    featureSlotReels: "Gelendong mesin slot sebagai ganti roda",
    surveyNothingMissing: "Tiada, semuanya sudah ada",
    supportTitle: "Suka GatherWheel?",
    supportCopy:
      "Laman ini percuma dan tanpa iklan. Jika anda suka, anda boleh menyokong projek ini.",
    supportAction: "Sokong projek ini",
    supportThanks:
      "Terima kasih! Sokongan belum disediakan. Bantuan terbaik sekarang ialah memberitahu rakan anda tentang GatherWheel.",
    supportShare: "Kongsi GatherWheel",
    supportShareText:
      "Roda kongsi percuma: semua orang memutar satu roda dari telefon masing-masing",
  },
};
