import type { Locale } from "./locale";

// Texts for the invitation, the guest button and the save prompt (December 2026).
// Only characters people can type on their own keyboard layout.
const en = {
  inviteShareText: 'Join my wheel "{title}" on GatherWheel',
  waitingGuestsTitle: "Waiting for guests",
  waitingGuestsCopy: "Send the link and friends join from their phones.",
  inviteAction: "Invite",
  guestCtaAction: "Create your own wheel",
  guestCtaHint: "Free, no sign-up",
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
  },
  uk: {
    inviteShareText: 'Заходьте в моє колесо "{title}" на GatherWheel',
    waitingGuestsTitle: "Чекаємо на гостей",
    waitingGuestsCopy: "Надішліть посилання, і друзі зайдуть зі своїх телефонів.",
    inviteAction: "Запросити",
    guestCtaAction: "Створити своє колесо",
    guestCtaHint: "Безкоштовно, без реєстрації",
  },
  de: {
    inviteShareText: 'Macht mit bei meinem Glücksrad "{title}" auf GatherWheel',
    waitingGuestsTitle: "Warten auf Gäste",
    waitingGuestsCopy: "Schick den Link, dann kommen deine Freunde vom Handy dazu.",
    inviteAction: "Einladen",
    guestCtaAction: "Eigenes Glücksrad erstellen",
    guestCtaHint: "Kostenlos, ohne Anmeldung",
  },
  zh: {
    inviteShareText: "来 GatherWheel 一起转我的转盘“{title}”",
    waitingGuestsTitle: "等待参与者加入",
    waitingGuestsCopy: "发送链接，朋友用自己的手机就能加入。",
    inviteAction: "邀请",
    guestCtaAction: "创建你自己的转盘",
    guestCtaHint: "免费，无需注册",
  },
  "zh-Hant": {
    inviteShareText: "來 GatherWheel 一起轉我的轉盤「{title}」",
    waitingGuestsTitle: "等待參與者加入",
    waitingGuestsCopy: "傳送連結，朋友用自己的手機就能加入。",
    inviteAction: "邀請",
    guestCtaAction: "建立你自己的轉盤",
    guestCtaHint: "免費，免註冊",
  },
  es: {
    inviteShareText: 'Únete a mi ruleta "{title}" en GatherWheel',
    waitingGuestsTitle: "Esperando invitados",
    waitingGuestsCopy: "Envía el enlace y tus amigos entran desde su celular.",
    inviteAction: "Invitar",
    guestCtaAction: "Crea tu propia ruleta",
    guestCtaHint: "Gratis, sin registro",
  },
  pt: {
    inviteShareText: 'Entre na minha roleta "{title}" no GatherWheel',
    waitingGuestsTitle: "Aguardando convidados",
    waitingGuestsCopy: "Envie o link e seus amigos entram pelo celular.",
    inviteAction: "Convidar",
    guestCtaAction: "Crie sua própria roleta",
    guestCtaHint: "Grátis, sem cadastro",
  },
  ja: {
    inviteShareText: "GatherWheelでルーレット「{title}」を一緒に回そう",
    waitingGuestsTitle: "参加者を待っています",
    waitingGuestsCopy: "リンクを送れば、友だちは自分のスマホから参加できます。",
    inviteAction: "招待する",
    guestCtaAction: "自分のルーレットを作る",
    guestCtaHint: "無料、登録不要",
  },
  vi: {
    inviteShareText: 'Vào vòng quay "{title}" của mình trên GatherWheel nhé',
    waitingGuestsTitle: "Đang chờ khách",
    waitingGuestsCopy: "Gửi liên kết, bạn bè sẽ vào từ điện thoại của họ.",
    inviteAction: "Mời",
    guestCtaAction: "Tạo vòng quay của riêng bạn",
    guestCtaHint: "Miễn phí, không cần đăng ký",
  },
  ms: {
    inviteShareText: 'Sertai roda saya "{title}" di GatherWheel',
    waitingGuestsTitle: "Menunggu tetamu",
    waitingGuestsCopy:
      "Hantar pautan dan rakan boleh masuk dari telefon masing-masing.",
    inviteAction: "Jemput",
    guestCtaAction: "Cipta roda anda sendiri",
    guestCtaHint: "Percuma, tanpa pendaftaran",
  },
};
