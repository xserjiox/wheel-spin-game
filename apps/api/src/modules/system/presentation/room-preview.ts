const SEO_HEAD_START = "    <!-- SEO_HEAD_START -->";
const DEFAULT_PREVIEW_LOCALE = "en";

// What a guest sees under the room title in a messenger, in the language the host used.
const PREVIEW_DESCRIPTIONS: Record<string, { description: string; ogLocale: string }> =
  {
    en: {
      description:
        "Join the room and spin one shared wheel together, right from your phone. No sign-up needed.",
      ogLocale: "en_US",
    },
    ru: {
      description:
        "Заходите в комнату и крутите одно общее колесо вместе, прямо с телефона. Без регистрации.",
      ogLocale: "ru_RU",
    },
    uk: {
      description:
        "Заходьте в кімнату й крутіть одне спільне колесо разом, просто з телефона. Без реєстрації.",
      ogLocale: "uk_UA",
    },
    de: {
      description:
        "Komm in den Raum und dreht gemeinsam ein Glücksrad, direkt vom Handy. Ohne Anmeldung.",
      ogLocale: "de_DE",
    },
    zh: {
      description: "加入房间，和大家一起转同一个转盘。用手机就能参与，无需注册。",
      ogLocale: "zh_CN",
    },
    "zh-Hant": {
      description: "加入房間，和大家一起轉同一個轉盤。用手機就能參與，免註冊。",
      ogLocale: "zh_TW",
    },
    es: {
      description:
        "Entra a la sala y giren juntos la misma ruleta, desde tu celular. Sin registro.",
      ogLocale: "es_MX",
    },
    pt: {
      description:
        "Entre na sala e girem juntos a mesma roleta, direto do celular. Sem cadastro.",
      ogLocale: "pt_BR",
    },
    ja: {
      description:
        "ルームに参加して、みんなで同じルーレットを回しましょう。スマホからすぐ参加でき、登録は不要です。",
      ogLocale: "ja_JP",
    },
    vi: {
      description:
        "Vào phòng và cùng quay chung một vòng quay, ngay trên điện thoại. Không cần đăng ký.",
      ogLocale: "vi_VN",
    },
    ms: {
      description:
        "Masuk ke bilik dan putar satu roda bersama-sama, terus dari telefon. Tanpa pendaftaran.",
      ogLocale: "ms_MY",
    },
  };
const SEO_HEAD_END = "    <!-- SEO_HEAD_END -->";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function renderRoomPreviewDocument(
  template: string,
  {
    roomTitle,
    roomUrl,
    imageUrl,
    locale,
  }: {
    roomTitle: string;
    roomUrl: string;
    imageUrl: string;
    // The host's language; rooms from before it was stored use English.
    locale?: string | null;
  },
): string {
  const start = template.indexOf(SEO_HEAD_START);
  const end = template.indexOf(SEO_HEAD_END);
  if (start < 0 || end < 0 || end < start) {
    throw new Error("The SEO head markers are missing from the app template");
  }

  const title = escapeHtml(`${roomTitle} | GatherWheel`);
  const preview =
    PREVIEW_DESCRIPTIONS[locale ?? DEFAULT_PREVIEW_LOCALE] ??
    PREVIEW_DESCRIPTIONS[DEFAULT_PREVIEW_LOCALE];
  const description = escapeHtml(preview.description);
  const safeRoomUrl = escapeHtml(roomUrl);
  const safeImageUrl = escapeHtml(imageUrl);
  const head = `${SEO_HEAD_START}
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${safeRoomUrl}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="GatherWheel" />
    <meta property="og:locale" content="${preview.ogLocale}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${safeRoomUrl}" />
    <meta property="og:image" content="${safeImageUrl}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="The colorful GatherWheel logo" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${safeImageUrl}" />
    <meta name="twitter:image:alt" content="The colorful GatherWheel logo" />
    <title>${title}</title>
    ${SEO_HEAD_END}`;

  return `${template.slice(0, start)}${head}${template.slice(end + SEO_HEAD_END.length)}`;
}
