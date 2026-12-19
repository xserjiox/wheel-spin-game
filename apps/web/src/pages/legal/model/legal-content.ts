import type { Locale } from "@/shared/lib/i18n";
import { additionalLegalDocuments } from "./additional-legal-content";
import { vietnameseLegalDocuments } from "./vietnamese-legal-content";
import { malayLegalDocuments } from "./malay-legal-content";

type LegalLink = {
  label: string;
  href: string;
};

type LegalSection = {
  title: string;
  paragraphs?: string[];
  items?: string[];
  links?: LegalLink[];
};

export type LegalDocument = {
  eyebrow: string;
  title: string;
  summary: string;
  effectiveDateLabel: string;
  controllerTitle: string;
  contactLabel: string;
  controllerFallback: string;
  sections: LegalSection[];
};

const googleLinks: LegalLink[] = [
  {
    label: "How Google uses data from partner sites",
    href: "https://policies.google.com/technologies/partner-sites",
  },
  {
    label: "Google Privacy Policy",
    href: "https://policies.google.com/privacy",
  },
  {
    label: "Google Ads Data Processing Terms",
    href: "https://business.safety.google/adsprocessorterms/",
  },
];

const documents = {
  en: {
    privacy: {
      eyebrow: "LEGAL",
      title: "Privacy Policy",
      summary:
        "This policy explains how GatherWheel processes personal data, including optional Google Analytics data.",
      effectiveDateLabel: "Effective date",
      controllerTitle: "1. Controller and contact",
      contactLabel: "Privacy contact",
      controllerFallback:
        "The service operator is the controller. The production operator must publish its legal name and privacy contact here before launch.",
      sections: [
        {
          title: "2. Data we process",
          items: [
            "Room data you provide: display name, room title, wheel options, suggestions, optional password, permissions, timestamps, and shared spin results. Passwords are stored only as one-way Argon2 hashes. When a room is created, we also store the site language, so a shared link previews in that language, and one category of where the room came from: a new visitor, a returning host, a former guest, a browser with only expired room cookies, or the Create your own wheel button for guests. The category comes from the room-session cookies the browser already sends; earlier rooms are not linked to the new one.",
            "Session and security data: a random room-session token (only its hash is stored in the database), temporary in-memory IP records used to limit failed joins, and operational HTTP logs that the hosting provider may create.",
            "On-device data: language, saved room shortcuts, wheel templates, the spin sound and holiday snow settings, whether the feedback survey and the support card were shown and which coming-soon features you tapped, and your analytics-consent record.",
            "Google Fonts receives the IP address and ordinary HTTP metadata when your browser requests the interface fonts.",
          ],
        },
        {
          title: "3. Optional Google Analytics",
          items: [
            "Google Analytics 4 is not loaded and receives no analytics request until you actively allow analytics. Rejecting analytics does not restrict the service.",
            "After consent, we send normalized page views and the product events room_create, room_join_start, room_join, room_join_failed, spin_start, share_room, share_room_failed, preset_select, template_select, template_save, elimination_enable, round_reset, feature_interest, customize_step, room_save, survey_view, support_view, and support_click. Room creation and join events may include the fixed-category parameters entry_type, has_password, and reason, and room creation also includes origin (new, returning, returning_host, former_guest, guest_cta, or unknown); share events may include role and method (copy_link, system_share, or whatsapp); feature_interest includes feature (saved_group, permanent_room, split_teams, projector_mode, wheel_themes, pro, slot_reels, one_second_spin, or nothing_missing) and placement (settings, history, after_spin, or survey); customize_step includes action (apply, skip, or close) and quick_set (names, food, yes_no, tasks, or none); room_save includes role; survey_view includes survey_version; support_view and support_click include role and placement (after_spin or settings). These parameters do not contain user-provided content. Room URLs are replaced with /r/:room in every event; query strings are removed except utm_* campaign tags that show which link brought a visitor, and room codes, names, passwords, and wheel content are not sent.",
            "Google may process device/browser information, approximate location derived from the connection, IP address during transmission, referrer information, timestamps, and first-party analytics identifiers stored in _ga cookies.",
            "Advertising storage, ad user data, ad personalization, Google Signals, User-ID, and personalized advertising are disabled in our tag configuration.",
          ],
        },
        {
          title: "4. Purposes and legal bases",
          items: [
            "Provide, synchronize, and administer rooms you request — performance of a contract or pre-contract steps (GDPR Article 6(1)(b)).",
            "Prevent abuse, keep the service reliable, and present a consistent interface including fonts — our legitimate interests (Article 6(1)(f)), balanced against user rights.",
            "Measure aggregate visits and feature use to improve GatherWheel — your consent (Article 6(1)(a) and, where applicable, ePrivacy rules). You may withdraw it at any time.",
          ],
        },
        {
          title: "5. Recipients and international transfers",
          items: [
            "People in the same room see display names, room content, and shared results. Suggestions appear without the author's name, but the backend record remains linked to its participant.",
            "Railway processes application, database, and operational data as hosting provider under the production account configuration.",
            "Cloudflare delivers the site through its network and protects it from attacks; for this it processes IP addresses and request data. Cloudflare Web Analytics counts page visits for us without cookies or identifiers. This is based on our legitimate interests in a secure and reliable service (Article 6(1)(f)); Cloudflare may process data outside the EEA.",
            "Google receives font requests and, only after analytics consent, GA4 data as our analytics provider. The applicable Google contracting entity and subprocessors may process data outside the EEA.",
            "Where data leaves the EEA, safeguards may include adequacy decisions, the EU-US Data Privacy Framework where applicable, and the European Commission's Standard Contractual Clauses. You may request information about relevant safeguards from us.",
          ],
          links: googleLinks,
        },
        {
          title: "6. Retention",
          items: [
            "Rooms and related database records expire after 14 days without activity (a spin or a change in the room) and are removed by an hourly cleanup; a host may delete a room sooner. Room-session cookies expire 14 days after you last opened the room. Before an expired room is removed, it is added to anonymous daily totals: the creation day, whether a password was set, the number of participants, whether the wheel was spun and whether on more than one day, whether the spin time was below 5 seconds, where the room came from (the category above), whether the starting options were ever changed, and, for rooms from the finished starting-wheel test, its group (A, B, or none). These totals contain no codes, names, or wheel content.",
            "Failed-join records remain only in server memory. Hosting logs and backups follow the configured production-provider retention periods.",
            "Saved room shortcuts, language, and templates remain on the device until removed. The spin sound and holiday snow settings and the record of the feedback survey and coming-soon features you tapped remain until changed or until site data is cleared, including with the Clear data on this device button on the My rooms tab. The consent record expires after 180 days, after which we ask again.",
            "Analytics cookies are configured for no more than 180 days and do not have their expiry extended on later visits. Revoking consent asks the browser to delete GatherWheel's _ga cookies.",
            "GA4 user- and event-level data is intended to be retained for two months. Google may retain aggregated reports or data it must keep for security or legal reasons for longer under its terms.",
          ],
        },
        {
          title: "7. Your choices and rights",
          paragraphs: [
            "Use “Cookie settings” on any page to reject, allow, or withdraw analytics consent as easily as you gave it. Withdrawal does not affect processing that occurred before it.",
            "Depending on the GDPR, you may request access, correction, erasure, restriction, or portability; object to legitimate-interest processing; and withdraw consent. Contact us above. You may complain to the supervisory authority where you live, work, or believe an infringement occurred.",
            "Room Settings lets the current participant download or delete data tied to that room identity; a host can delete the room. For analytics requests, contact us because the application export does not contain Google Analytics data.",
          ],
        },
        {
          title: "8. Required data, security, and automated decisions",
          paragraphs: [
            "A display name and room content needed for a chosen feature are required to provide it; a password, saved shortcut, template, and analytics consent are optional. We use access tokens, hashing, rate limits, restricted cookies, and time-limited storage, but no online service is risk-free.",
            "GatherWheel does not make decisions producing legal or similarly significant effects. The random result occurs only when an authorized participant starts a spin. We do not sell personal data or use it for advertising or profiling.",
          ],
        },
        {
          title: "9. Changes",
          paragraphs: [
            "We will update this notice and its effective date when processing materially changes and request new consent where required.",
          ],
        },
      ],
    },
    cookies: {
      eyebrow: "LEGAL",
      title: "Cookie Policy",
      summary:
        "This policy lists GatherWheel cookies and browser storage, including optional Google Analytics.",
      effectiveDateLabel: "Effective date",
      controllerTitle: "1. Who operates this storage",
      contactLabel: "Privacy contact",
      controllerFallback:
        "The production operator must publish its legal name and privacy contact here before launch.",
      sections: [
        {
          title: "2. Necessary cookies and local storage",
          items: [
            "gatherwheel_session_<room-code> — secure HttpOnly room access token; strictly necessary; expires 14 days after you last opened the room. When you create a room, the server only checks whether these cookies belong to earlier rooms, to record where the new room came from.",
            "gatherwheel-locale — language preference; localStorage; remains until changed or cleared.",
            "gatherwheel-rooms and legacy gatherwheel-host-rooms — room shortcuts saved at your request; localStorage; until removed or the room expires.",
            "gatherwheel-templates — wheel templates saved on this device; localStorage; until removed.",
            "gatherwheel-feedback — whether the “What's missing?” survey was already shown and which “Coming soon” features you tapped, and whether the support card was shown, so you are not asked twice; localStorage; until cleared.",
            "gatherwheel-spin-sound - whether the spin sound is on or off, saved when you use the Spin sound switch in a room; localStorage; remains until changed or cleared.",
            "gatherwheel-holiday-snow - whether the holiday snow is on or off, saved when you use the snow button or switch during the holiday season; localStorage; remains until changed or cleared.",
            "gatherwheel-consent-v1 — analytics choice, decision time, and expiry; strictly necessary localStorage; 180 days.",
          ],
        },
        {
          title: "3. Optional analytics cookies",
          items: [
            "_ga — distinguishes a browser for GA4; first-party cookie; no more than 180 days.",
            "_ga_<container-id> — maintains GA4 session state; first-party cookie; no more than 180 days.",
            "Expiry is configured not to refresh on return visits. Google Analytics is not loaded and these cookies are not set before consent.",
          ],
        },
        {
          title: "4. Consent and deletion",
          paragraphs: [
            "The first banner offers equally available Allow and Reject actions. “Manage preferences” gives a separate analytics switch. Your choice does not block access.",
            "Use the persistent “Cookie settings” button to change or withdraw consent. On withdrawal, analytics is disabled and GatherWheel attempts to delete its _ga cookies. Browser controls can also delete cookies and localStorage, but removing necessary storage may sign you out of rooms or erase saved preferences.",
          ],
        },
        {
          title: "5. Third-party requests",
          paragraphs: [
            "Google Analytics requests occur only after consent. Google Fonts requests are currently necessary for interface fonts and can expose your IP address and request metadata to Google even if analytics is rejected; they do not form part of the GA consent.",
          ],
          links: googleLinks,
        },
      ],
    },
  },
  ru: {
    privacy: {
      eyebrow: "ПРАВОВАЯ ИНФОРМАЦИЯ",
      title: "Политика конфиденциальности",
      summary:
        "Эта политика объясняет обработку персональных данных GatherWheel, включая необязательные данные Google Analytics.",
      effectiveDateLabel: "Дата вступления в силу",
      controllerTitle: "1. Контролёр и контакты",
      contactLabel: "Контакт по вопросам данных",
      controllerFallback:
        "Оператор сервиса является контролёром. До запуска production оператор должен указать здесь юридическое имя и контакт по вопросам данных.",
      sections: [
        {
          title: "2. Какие данные мы обрабатываем",
          items: [
            'Данные комнаты: отображаемое имя, название, варианты колеса, предложения, необязательный пароль, права, временные метки и общие результаты. Пароль хранится только как односторонний Argon2-хеш. При создании комнаты также сохраняются язык сайта, чтобы ссылка показывала превью на этом языке, и одна категория того, откуда пришла комната: новый посетитель, вернувшийся организатор, бывший гость, браузер только с истекшими cookie комнат или кнопка "Создать своё колесо" для гостей. Категория определяется по cookie сессий комнат, которые браузер и так отправляет; прежние комнаты с новой не связываются.',
            "Сессия и безопасность: случайный токен комнаты (в базе — только хеш), временные записи IP в памяти для ограничения неудачных входов и возможные технические HTTP-логи хостинга.",
            "На устройстве: язык, сохранённые ссылки на комнаты, шаблоны колеса, настройки звука вращения и праздничного снега, отметка о показе опроса и карточки поддержки и о нажатых анонсах будущих функций, а также запись о согласии на аналитику.",
            "Google Fonts получает IP-адрес и обычные HTTP-метаданные при запросе шрифтов интерфейса.",
          ],
        },
        {
          title: "3. Необязательная Google Analytics",
          items: [
            "GA4 не загружается и не получает аналитических запросов до вашего явного согласия. Отказ не ограничивает сервис.",
            "После согласия отправляются нормализованные просмотры и продуктовые события room_create, room_join_start, room_join, room_join_failed, spin_start, share_room, share_room_failed, preset_select, template_select, template_save, elimination_enable, round_reset, feature_interest, customize_step, room_save, survey_view, support_view и support_click. События создания комнаты и присоединения могут содержать параметры с фиксированными категориями entry_type, has_password и reason, событие создания комнаты также содержит origin (new, returning, returning_host, former_guest, guest_cta или unknown), события отправки ссылки содержат role и method (copy_link, system_share или whatsapp), feature_interest содержит feature (saved_group, permanent_room, split_teams, projector_mode, wheel_themes, pro, slot_reels, one_second_spin или nothing_missing) и placement (settings, history, after_spin или survey), customize_step содержит action (apply, skip или close) и quick_set (names, food, yes_no, tasks или none), room_save содержит role, survey_view содержит survey_version, а support_view и support_click содержат role и placement (after_spin или settings). Эти параметры не содержат пользовательский контент. URL комнаты заменяется на /r/:room во всех событиях; из параметров запроса сохраняются только метки кампаний utm_*, показывающие, по какой ссылке пришёл посетитель, а коды, имена, пароли и содержимое колеса не отправляются.",
            "Google может обработать данные устройства и браузера, приблизительное местоположение, IP при передаче, источник перехода, время и идентификаторы в first-party cookies _ga.",
            "Рекламное хранилище, рекламные пользовательские данные, персонализация рекламы, Google Signals, User-ID и персонализированная реклама отключены.",
          ],
        },
        {
          title: "4. Цели и правовые основания",
          items: [
            "Создание, синхронизация и управление комнатами — исполнение договора или действия до него (статья 6(1)(b) GDPR).",
            "Защита от злоупотреблений, надёжность и единый интерфейс со шрифтами — законные интересы (статья 6(1)(f)) с учётом прав пользователей.",
            "Оценка общей посещаемости и использования функций для улучшения сервиса — ваше согласие (статья 6(1)(a) GDPR и применимые правила ePrivacy). Его можно отозвать в любое время.",
          ],
        },
        {
          title: "5. Получатели и международные передачи",
          items: [
            "Участники комнаты видят имена, содержимое и результаты. Предложение показывается без имени автора, но серверная запись связана с участником.",
            "Railway обрабатывает приложение, базу и технические данные как хостинг-провайдер.",
            "Cloudflare доставляет сайт через свою сеть и защищает его от атак, для этого обрабатывает IP-адреса и данные запросов. Cloudflare Web Analytics считает для нас посещения страниц без cookie и идентификаторов. Основание: наш законный интерес в безопасном и надёжном сервисе (ст. 6(1)(f)); Cloudflare может обрабатывать данные за пределами ЕЭЗ.",
            "Google получает запросы шрифтов и, только после согласия, данные GA4. Договорная организация Google и субобработчики могут обрабатывать данные за пределами ЕЭЗ.",
            "Для передач из ЕЭЗ могут применяться решения об адекватности, EU-US Data Privacy Framework и Стандартные договорные положения Еврокомиссии. Информацию о гарантиях можно запросить у нас.",
          ],
          links: googleLinks,
        },
        {
          title: "6. Сроки хранения",
          items: [
            "Комнаты и связанные записи удаляются после 14 дней без активности (вращения или изменения в комнате) ежечасной очисткой; организатор может удалить раньше. Cookie сессии действует 14 дней с последнего открытия комнаты. Перед удалением истекшая комната добавляется в анонимные суточные итоги: день создания, был ли пароль, число участников, было ли вращение и было ли оно в разные дни, было ли время вращения меньше 5 секунд, откуда пришла комната (категория выше), менялись ли стартовые варианты, а для комнат из завершённого теста стартового колеса и его группа (A, B или none). В итогах нет кодов, имён и содержимого колеса.",
            "Записи неудачных входов существуют только в памяти. Срок логов и резервных копий определяется production-настройками хостинга.",
            "Язык, ссылки и шаблоны остаются на устройстве до удаления. Настройки звука вращения и праздничного снега, отметка о показе опроса и нажатых анонсах хранятся до изменения или очистки данных сайта, в том числе кнопкой очистки данных на вкладке Мои комнаты. Согласие хранится 180 дней, затем запрашивается снова.",
            "Аналитические cookies ограничены 180 днями без продления при повторных визитах. При отзыве браузеру даётся команда удалить cookies _ga GatherWheel.",
            "Пользовательские данные и данные событий GA4 предполагается хранить два месяца. Агрегированные отчёты и данные, необходимые Google по закону или для безопасности, могут храниться дольше.",
          ],
        },
        {
          title: "7. Ваш выбор и права",
          paragraphs: [
            "Кнопка «Настройки cookies» на любой странице позволяет разрешить, отклонить или отозвать аналитику так же легко, как дать согласие. Отзыв не влияет на прошлую законную обработку.",
            "По GDPR вы можете запросить доступ, исправление, удаление, ограничение и переносимость; возразить против законного интереса; отозвать согласие и подать жалобу надзорному органу по месту жительства, работы или предполагаемого нарушения.",
            "В настройках комнаты текущий участник может скачать или удалить свои данные, а организатор — комнату. По данным аналитики обращайтесь по контакту выше: экспорт комнаты их не содержит.",
          ],
        },
        {
          title: "8. Обязательность, безопасность и автоматические решения",
          paragraphs: [
            "Имя и данные выбранной функции нужны для её работы; пароль, сохранение, шаблоны и аналитика необязательны. Используются токены, хеширование, rate limits, защищённые cookies и ограниченные сроки, но полностью безрисковых онлайн-сервисов не бывает.",
            "GatherWheel не принимает решений с юридическими или сходными существенными последствиями. Случайный результат появляется лишь после запуска уполномоченным участником. Данные не продаются и не используются для рекламы или профилирования.",
          ],
        },
        {
          title: "9. Изменения",
          paragraphs: [
            "При существенном изменении обработки мы обновим текст и дату, а при необходимости запросим новое согласие.",
          ],
        },
      ],
    },
    cookies: {
      eyebrow: "ПРАВОВАЯ ИНФОРМАЦИЯ",
      title: "Политика cookies",
      summary:
        "Здесь перечислены cookies и локальное хранилище GatherWheel, включая необязательную Google Analytics.",
      effectiveDateLabel: "Дата вступления в силу",
      controllerTitle: "1. Кто использует хранилище",
      contactLabel: "Контакт по вопросам данных",
      controllerFallback:
        "До запуска production оператор должен указать здесь юридическое имя и контакт по вопросам данных.",
      sections: [
        {
          title: "2. Необходимые cookies и localStorage",
          items: [
            "gatherwheel_session_<room-code> — защищённый HttpOnly-токен доступа к комнате; строго необходим; действует 14 дней с последнего открытия комнаты. При создании комнаты сервер только проверяет, относятся ли эти cookie к прежним комнатам, чтобы записать, откуда пришла новая.",
            "gatherwheel-locale — выбор языка; localStorage; до изменения или очистки.",
            "gatherwheel-rooms и legacy gatherwheel-host-rooms — сохранённые по вашему запросу ссылки; localStorage; до удаления или истечения комнаты.",
            "gatherwheel-templates — сохранённые на устройстве шаблоны; localStorage; до удаления.",
            "gatherwheel-feedback — показан ли уже опрос «Чего не хватает?» и какие функции из «Скоро» вы отметили, а также показана ли карточка поддержки, чтобы не спрашивать дважды; localStorage; до очистки.",
            "gatherwheel-spin-sound - включён ли звук вращения, сохраняется при переключении в комнате; localStorage; до изменения или очистки.",
            "gatherwheel-holiday-snow - включён ли праздничный снег, сохраняется при нажатии кнопки или переключателя снега в праздничный период; localStorage; до изменения или очистки.",
            "gatherwheel-consent-v1 — выбор аналитики, время и срок; необходимый localStorage; 180 дней.",
          ],
        },
        {
          title: "3. Необязательные аналитические cookies",
          items: [
            "_ga — отличает браузер для GA4; first-party cookie; не более 180 дней.",
            "_ga_<container-id> — состояние сессии GA4; first-party cookie; не более 180 дней.",
            "Срок не продлевается при новых визитах. GA не загружается и cookies не создаются до согласия.",
          ],
        },
        {
          title: "4. Согласие и удаление",
          paragraphs: [
            "Первый баннер одинаково доступно предлагает разрешить или отклонить аналитику; в настройках есть отдельный переключатель. Выбор не блокирует доступ.",
            "Постоянная кнопка «Настройки cookies» позволяет изменить выбор. При отзыве аналитика отключается и GatherWheel пытается удалить свои _ga cookies. Очистка cookies/localStorage в браузере может завершить сессии комнат и удалить настройки.",
          ],
        },
        {
          title: "5. Сторонние запросы",
          paragraphs: [
            "Запросы GA происходят только после согласия. Google Fonts сейчас необходим для шрифтов и передаёт Google IP и метаданные даже при отказе от аналитики; это не часть согласия GA.",
          ],
          links: googleLinks,
        },
      ],
    },
  },
  uk: {
    privacy: {
      eyebrow: "ПРАВОВА ІНФОРМАЦІЯ",
      title: "Політика конфіденційності",
      summary:
        "Політика пояснює обробку персональних даних GatherWheel, включно з необов’язковими даними Google Analytics.",
      effectiveDateLabel: "Дата набрання чинності",
      controllerTitle: "1. Контролер і контакти",
      contactLabel: "Контакт із питань даних",
      controllerFallback:
        "Оператор сервісу є контролером. До production-запуску він має вказати тут юридичне ім’я та контакт.",
      sections: [
        {
          title: "2. Дані, які ми обробляємо",
          items: [
            "Дані кімнати: відображуване ім’я, назва, варіанти, пропозиції, необов’язковий пароль, права, час і спільні результати. Пароль зберігається лише як Argon2-хеш. Під час створення кімнати також зберігаються мова сайту, щоб посилання показувало прев'ю цією мовою, і одна категорія того, звідки кімната: новий відвідувач, організатор, що повернувся, колишній гість, браузер лише з простроченими cookie кімнат або кнопка \"Створити своє колесо\" для гостей. Категорію визначаємо за cookie сесій кімнат, які браузер і так надсилає; попередні кімнати з новою не пов'язуються.",
            "Сесія й безпека: випадковий токен (у базі лише хеш), тимчасові IP-записи в пам’яті проти невдалих входів і можливі HTTP-логи хостингу.",
            "На пристрої: мова, збережені кімнати, шаблони, налаштування звуку обертання та святкового снігу, позначка про показ опитування й картки підтримки та натиснуті анонси майбутніх функцій та запис згоди. Google Fonts отримує IP й звичайні HTTP-метадані при запиті шрифтів.",
          ],
        },
        {
          title: "3. Необов’язкова Google Analytics",
          items: [
            "GA4 не завантажується до активної згоди; відмова не обмежує сервіс.",
            "Після згоди надсилаються нормалізовані перегляди та продуктові події room_create, room_join_start, room_join, room_join_failed, spin_start, share_room, share_room_failed, preset_select, template_select, template_save, elimination_enable, round_reset, feature_interest, customize_step, room_save, survey_view, support_view і support_click. Події створення кімнати та приєднання можуть містити параметри з фіксованими категоріями entry_type, has_password і reason, подія створення кімнати також містить origin (new, returning, returning_host, former_guest, guest_cta або unknown), події надсилання посилання містять role і method (copy_link, system_share або whatsapp), feature_interest містить feature (saved_group, permanent_room, split_teams, projector_mode, wheel_themes, pro, slot_reels, one_second_spin або nothing_missing) і placement (settings, history, after_spin або survey), customize_step містить action (apply, skip або close) і quick_set (names, food, yes_no, tasks або none), room_save містить role, survey_view містить survey_version, а support_view і support_click містять role і placement (after_spin або settings). Ці параметри не містять користувацького вмісту. URL кімнати стає /r/:room в усіх подіях; з параметрів запиту зберігаються лише мітки кампаній utm_*, що показують, за яким посиланням прийшов відвідувач, а коди, імена, паролі та вміст колеса не передаються.",
            "Google може обробити дані пристрою/браузера, приблизне місце, IP під час передачі, джерело, час та _ga-ідентифікатори. Рекламні режими, Google Signals, User-ID і персоналізацію вимкнено.",
          ],
        },
        {
          title: "4. Цілі та правові підстави",
          items: [
            "Надання й керування кімнатою — договір (стаття 6(1)(b) GDPR).",
            "Безпека, надійність і послідовний інтерфейс — законний інтерес (6(1)(f)).",
            "Вимірювання відвідувань і функцій — згода (6(1)(a) та правила ePrivacy), яку можна відкликати будь-коли.",
          ],
        },
        {
          title: "5. Одержувачі й міжнародні передачі",
          items: [
            "Учасники бачать імена, вміст і результати; пропозиція без імені все одно пов’язана з учасником у backend.",
            "Railway обробляє дані як хостинг. Google отримує запити шрифтів і після згоди GA4; його субобробники можуть працювати поза ЄЕЗ.",
            "Cloudflare доставляє сайт через свою мережу й захищає його від атак, для цього обробляє IP-адреси та дані запитів. Cloudflare Web Analytics рахує для нас відвідування сторінок без cookie та ідентифікаторів. Підстава: наш законний інтерес у безпечному й надійному сервісі (ст. 6(1)(f)); Cloudflare може обробляти дані поза ЄЕЗ.",
            "Передачі можуть спиратися на рішення про адекватність, EU-US Data Privacy Framework і Стандартні договірні положення Єврокомісії.",
          ],
          links: googleLinks,
        },
        {
          title: "6. Зберігання",
          items: [
            "Кімнати видаляються після 14 днів без активності (обертання чи змін у кімнаті); cookie сесії діє 14 днів від останнього відкриття кімнати. Перед видаленням кімната, строк якої минув, додається до анонімних добових підсумків: день створення, чи був пароль, кількість учасників, чи крутили колесо і чи в різні дні, чи був час обертання менший за 5 секунд, звідки кімната (категорія вище), чи змінювали стартові варіанти, а для кімнат із завершеного тесту стартового колеса ще й його група (A, B або none). Підсумки не містять кодів, імен і вмісту колеса. Логи та backups залежать від production-хостингу.",
            "Локальні налаштування — до видалення; згода — 180 днів. Налаштування звуку обертання та святкового снігу й позначка про опитування та анонси зберігаються до зміни або очищення даних сайту, зокрема кнопкою очищення даних на вкладці Мої кімнати. _ga cookies — до 180 днів без поновлення; при відкликанні їх видалення запитується.",
            "Дані користувачів і подій GA4 передбачено зберігати два місяці; агреговані звіти або законні/безпекові записи Google можуть існувати довше.",
          ],
        },
        {
          title: "7. Ваш вибір і права",
          paragraphs: [
            "«Налаштування cookies» дозволяє відмовити, погодитися або відкликати згоду. Ви можете вимагати доступу, виправлення, видалення, обмеження, перенесення, заперечити проти законного інтересу та поскаржитися наглядовому органу.",
            "Налаштування кімнати дає поточному учаснику експорт/видалення, а організатору — видалення кімнати. Щодо GA звертайтеся до контакту вище.",
          ],
        },
        {
          title: "8. Обов’язковість і автоматичні рішення",
          paragraphs: [
            "Ім’я та потрібний вміст необхідні для функції; пароль, збереження й аналітика — ні. Ми застосовуємо токени, хешування, ліміти та строки. Значущих автоматичних рішень, продажу даних, реклами чи профілювання немає.",
          ],
        },
        {
          title: "9. Зміни",
          paragraphs: [
            "Про суттєві зміни повідомимо й за потреби попросимо нову згоду.",
          ],
        },
      ],
    },
    cookies: {
      eyebrow: "ПРАВОВА ІНФОРМАЦІЯ",
      title: "Політика cookies",
      summary:
        "Перелік cookies і локального сховища GatherWheel, включно з необов’язковою Google Analytics.",
      effectiveDateLabel: "Дата набрання чинності",
      controllerTitle: "1. Хто використовує сховище",
      contactLabel: "Контакт із питань даних",
      controllerFallback:
        "До production-запуску оператор має вказати тут юридичне ім’я та контакт.",
      sections: [
        {
          title: "2. Необхідні cookies і localStorage",
          items: [
            "gatherwheel_session_<room-code> — захищений HttpOnly-токен кімнати; необхідний; діє 14 днів від останнього відкриття кімнати. Під час створення кімнати сервер лише перевіряє, чи належать ці cookie попереднім кімнатам, щоб записати, звідки нова.",
            "gatherwheel-locale — мова; до зміни/очищення. gatherwheel-rooms і legacy gatherwheel-host-rooms — збережені посилання; до видалення/завершення кімнати.",
            "gatherwheel-templates — шаблони до видалення. gatherwheel-consent-v1 — вибір, час і строк; необхідний; 180 днів.",
            "gatherwheel-feedback — чи вже показано опитування «Чого бракує?» і які функції з «Скоро» ви позначили, а також чи показано картку підтримки, щоб не питати двічі; localStorage; до очищення.",
            "gatherwheel-spin-sound - чи увімкнено звук обертання, зберігається при перемиканні в кімнаті; localStorage; до зміни або очищення.",
            "gatherwheel-holiday-snow - чи увімкнено святковий сніг, зберігається при натисканні кнопки або перемикача снігу у святковий період; localStorage; до зміни або очищення.",
          ],
        },
        {
          title: "3. Необов’язкові аналітичні cookies",
          items: [
            "_ga розрізняє браузер; _ga_<container-id> зберігає стан GA4. Обидва first-party, до 180 днів без поновлення.",
            "GA не завантажується і не встановлює їх до згоди.",
          ],
        },
        {
          title: "4. Керування",
          paragraphs: [
            "Банер дає рівні дії дозволити/відхилити, а налаштування — окремий перемикач. Постійна кнопка дозволяє відкликати згоду; GA вимикається, а _ga видаляються. Очищення localStorage може стерти налаштування й збережені кімнати.",
          ],
        },
        {
          title: "5. Сторонні запити",
          paragraphs: [
            "GA-запити — лише після згоди. Google Fonts передає IP і метадані для шрифтів навіть без GA та не входить до аналітичної згоди.",
          ],
          links: googleLinks,
        },
      ],
    },
  },
  de: {
    privacy: {
      eyebrow: "RECHTLICHES",
      title: "Datenschutzerklärung",
      summary:
        "Diese Erklärung beschreibt die Datenverarbeitung durch GatherWheel einschließlich optionaler Google-Analytics-Daten.",
      effectiveDateLabel: "Gültig ab",
      controllerTitle: "1. Verantwortlicher und Kontakt",
      contactLabel: "Datenschutzkontakt",
      controllerFallback:
        "Der Dienstbetreiber ist Verantwortlicher und muss vor dem Produktionsstart Namen und Kontakt veröffentlichen.",
      sections: [
        {
          title: "2. Verarbeitete Daten",
          items: [
            'Raumdaten: Anzeigename, Titel, Optionen, Vorschläge, optionales Passwort, Rechte, Zeitpunkte und Ergebnisse. Passwörter werden nur als Argon2-Hash gespeichert. Beim Erstellen eines Raums speichern wir außerdem die Sprache der Seite, damit geteilte Links in dieser Sprache angezeigt werden, und eine Kategorie, woher der Raum kommt: neuer Besuch, zurückkehrender Gastgeber, früherer Gast, ein Browser nur mit abgelaufenen Raum-Cookies oder die Schaltfläche "Eigenes Glücksrad erstellen" für Gäste. Die Kategorie ergibt sich aus den Raum-Sitzungscookies, die der Browser ohnehin sendet; frühere Räume werden nicht mit dem neuen verknüpft.',
            "Sitzung/Sicherheit: zufälliges Token (in der Datenbank nur der Hash), temporäre IP-Einträge gegen Fehlversuche und mögliche Hosting-HTTP-Logs.",
            "Auf dem Gerät: Sprache, gespeicherte Räume, Vorlagen, Drehrad-Sound an oder aus, festlicher Schnee an oder aus, ob die Feedback-Umfrage und die Unterstützungskarte schon angezeigt wurden und welche Demnächst-Funktionen angetippt wurden, sowie Einwilligung. Google Fonts erhält beim Schriftabruf IP-Adresse und übliche HTTP-Metadaten.",
          ],
        },
        {
          title: "3. Optionales Google Analytics",
          items: [
            "GA4 wird erst nach aktiver Einwilligung geladen; Ablehnung schränkt den Dienst nicht ein.",
            "Danach senden wir normalisierte Seitenaufrufe sowie die Produktereignisse room_create, room_join_start, room_join, room_join_failed, spin_start, share_room, share_room_failed, preset_select, template_select, template_save, elimination_enable, round_reset, feature_interest, customize_step, room_save, survey_view, support_view und support_click. Raumerstellungs- und Beitrittsereignisse können die Parameter entry_type, has_password und reason mit festen Kategorien enthalten, die Raumerstellung zusätzlich origin (new, returning, returning_host, former_guest, guest_cta oder unknown); Freigabeereignisse können role und method (copy_link, system_share oder whatsapp) enthalten; feature_interest enthält feature (saved_group, permanent_room, split_teams, projector_mode, wheel_themes, pro, slot_reels, one_second_spin oder nothing_missing) und placement (settings, history, after_spin oder survey); customize_step enthält action (apply, skip oder close) und quick_set (names, food, yes_no, tasks oder none); room_save enthält role; survey_view enthält survey_version; support_view und support_click enthalten role und placement (after_spin oder settings). Diese Parameter enthalten keine von Nutzern eingegebenen Inhalte. Raum-URLs werden in allen Ereignissen zu /r/:room; von Abfrageparametern bleiben nur utm_*-Kampagnenparameter erhalten, die zeigen, über welchen Link jemand kam. Codes, Namen, Passwörter und Radinhalte werden nicht gesendet.",
            "Google kann Geräte-/Browserdaten, ungefähren Ort, IP bei Übertragung, Referrer, Zeit und _ga-Kennungen verarbeiten. Werbespeicher, Google Signals, User-ID und Personalisierung sind deaktiviert.",
          ],
        },
        {
          title: "4. Zwecke und Rechtsgrundlagen",
          items: [
            "Bereitstellung und Verwaltung des Raums — Vertrag (Art. 6 Abs. 1 lit. b DSGVO).",
            "Sicherheit, Zuverlässigkeit und konsistente Darstellung — berechtigtes Interesse (lit. f).",
            "Messung von Besuchen und Funktionen — Einwilligung (lit. a und ePrivacy), jederzeit widerrufbar.",
          ],
        },
        {
          title: "5. Empfänger und Übermittlungen",
          items: [
            "Raumteilnehmer sehen Namen, Inhalte und Ergebnisse; ein namenloser Vorschlag bleibt serverseitig seinem Teilnehmer zugeordnet.",
            "Railway verarbeitet als Hoster. Google erhält Schriftanfragen und nach Einwilligung GA4-Daten; Unterauftragsverarbeiter können außerhalb des EWR sitzen.",
            "Cloudflare liefert die Seite über sein Netzwerk aus und schützt sie vor Angriffen; dafür verarbeitet Cloudflare IP-Adressen und Anfragedaten. Cloudflare Web Analytics zählt für uns Seitenaufrufe ohne Cookies oder Kennungen. Grundlage ist unser berechtigtes Interesse an einem sicheren, zuverlässigen Dienst (Art. 6 Abs. 1 lit. f DSGVO); Cloudflare kann Daten außerhalb des EWR verarbeiten.",
            "Übermittlungen können auf Angemessenheitsbeschlüssen, dem EU-US Data Privacy Framework und EU-Standardvertragsklauseln beruhen.",
          ],
          links: googleLinks,
        },
        {
          title: "6. Speicherdauer",
          items: [
            "Räume werden nach 14 Tagen ohne Aktivität (Drehen oder Änderung im Raum) gelöscht; Sitzungscookies gelten 14 Tage ab dem letzten Öffnen des Raums. Vor dem Löschen wird ein abgelaufener Raum in anonyme Tagessummen übernommen: Erstellungstag, ob ein Passwort gesetzt war, Teilnehmerzahl, ob gedreht wurde und ob an mehr als einem Tag, ob die Drehdauer unter 5 Sekunden lag, woher der Raum kam (Kategorie oben), ob die Startoptionen geändert wurden und bei Räumen aus dem beendeten Startrad-Test dessen Gruppe (A, B oder none). Diese Summen enthalten keine Codes, Namen oder Radinhalte. Logs/Backups richten sich nach dem Produktionshosting.",
            "Lokale Daten bleiben bis zur Löschung; Einwilligung 180 Tage. Drehrad-Sound- und Schnee-Einstellung und der Vermerk zu Umfrage und angetippten Demnächst-Funktionen bleiben bis zur Änderung oder Löschung der Websitedaten, auch über die Schaltfläche zum Löschen der Gerätedaten im Tab Meine Räume. _ga-Cookies höchstens 180 Tage ohne Verlängerung und werden beim Widerruf zu löschen versucht.",
            "GA4-Nutzer- und Ereignisdaten sollen zwei Monate gespeichert werden; aggregierte Berichte sowie gesetzlich/sicherheitsbedingt nötige Google-Daten können länger bestehen.",
          ],
        },
        {
          title: "7. Wahlmöglichkeiten und Rechte",
          paragraphs: [
            "Über „Cookie-Einstellungen“ kann Einwilligung erteilt, abgelehnt oder widerrufen werden. Rechte umfassen Auskunft, Berichtigung, Löschung, Einschränkung, Übertragbarkeit, Widerspruch und Beschwerde bei einer Aufsichtsbehörde.",
            "Raumeinstellungen ermöglichen Export/Löschung der aktuellen Identität; Hosts können den Raum löschen. Für GA-Daten bitte den Kontakt oben nutzen.",
          ],
        },
        {
          title: "8. Pflichtangaben und Automatisierung",
          paragraphs: [
            "Name und benötigter Rauminhalt sind erforderlich; Passwort, Speichern und Analytics sind optional. Tokens, Hashing, Limits und Fristen schützen Daten. Es gibt keine rechtlich erheblichen automatisierten Entscheidungen, keinen Verkauf, Werbung oder Profiling.",
          ],
        },
        {
          title: "9. Änderungen",
          paragraphs: [
            "Bei wesentlichen Änderungen aktualisieren wir Datum und Text und holen nötigenfalls neue Einwilligung ein.",
          ],
        },
      ],
    },
    cookies: {
      eyebrow: "RECHTLICHES",
      title: "Cookie-Richtlinie",
      summary:
        "Cookies und Browserspeicher von GatherWheel einschließlich optionalem Google Analytics.",
      effectiveDateLabel: "Gültig ab",
      controllerTitle: "1. Betreiber",
      contactLabel: "Datenschutzkontakt",
      controllerFallback:
        "Vor Produktionsstart muss der Betreiber Namen und Kontakt veröffentlichen.",
      sections: [
        {
          title: "2. Notwendige Cookies und localStorage",
          items: [
            "gatherwheel_session_<room-code> — sicheres HttpOnly-Raumtoken; notwendig; gilt 14 Tage ab dem letzten Öffnen des Raums. Beim Erstellen eines Raums prüft der Server nur, ob diese Cookies zu früheren Räumen gehören, um festzuhalten, woher der neue Raum kommt.",
            "gatherwheel-locale — Sprache bis Änderung/Löschung. gatherwheel-rooms und legacy gatherwheel-host-rooms — gespeicherte Räume bis Löschung/Ablauf.",
            "gatherwheel-templates — Vorlagen bis Löschung. gatherwheel-consent-v1 — Wahl, Zeitpunkt, Ablauf; notwendig; 180 Tage.",
            "gatherwheel-feedback — ob die Umfrage „Was fehlt?“ schon angezeigt wurde und welche „Demnächst“-Funktionen du angetippt hast und ob die Unterstützungskarte angezeigt wurde, damit wir nicht doppelt fragen; localStorage; bis zur Löschung.",
            "gatherwheel-spin-sound - ob der Drehrad-Sound an oder aus ist, gespeichert beim Umschalten im Raum; localStorage; bis zur Änderung oder Löschung.",
            "gatherwheel-holiday-snow - ob der festliche Schnee an oder aus ist, gespeichert beim Umschalten mit der Schnee-Taste oder dem Schnee-Schalter in der Festtagszeit; localStorage; bis zur Änderung oder Löschung.",
          ],
        },
        {
          title: "3. Optionale Analytics-Cookies",
          items: [
            "_ga unterscheidet Browser; _ga_<container-id> hält GA4-Sitzungsstatus. First-party, höchstens 180 Tage ohne Verlängerung.",
            "GA wird vor Einwilligung weder geladen noch setzt es diese Cookies.",
          ],
        },
        {
          title: "4. Steuerung",
          paragraphs: [
            "Das Banner bietet Erlauben und Ablehnen gleichwertig; Einstellungen enthalten einen separaten Schalter. Die dauerhafte Schaltfläche erlaubt Widerruf, deaktiviert GA und löscht möglichst _ga. Browser-Löschung kann Sitzungen und lokale Einstellungen entfernen.",
          ],
        },
        {
          title: "5. Drittanfragen",
          paragraphs: [
            "GA-Anfragen erfolgen nur nach Einwilligung. Google Fonts übermittelt IP und Metadaten für Schriften auch ohne GA und gehört nicht zur Analytics-Einwilligung.",
          ],
          links: googleLinks,
        },
      ],
    },
  },
  zh: {
    privacy: {
      eyebrow: "法律信息",
      title: "隐私政策",
      summary:
        "本政策说明 GatherWheel 如何处理个人数据，包括可选的 Google Analytics 数据。",
      effectiveDateLabel: "生效日期",
      controllerTitle: "1. 控制者与联系方式",
      contactLabel: "隐私联系方式",
      controllerFallback:
        "服务运营者为数据控制者，上线前必须在此公布法定名称和隐私联系方式。",
      sections: [
        {
          title: "2. 我们处理的数据",
          items: [
            "房间数据：显示名、标题、转盘选项、建议、可选密码、权限、时间和共享结果。密码仅保存为单向 Argon2 哈希。创建房间时，我们还会保存网站语言（让分享链接以该语言显示预览），以及房间来源的一个分类：新访客、回访的主持人、以前的参与者、只有过期房间 cookie 的浏览器，或参与者看到的“创建你自己的转盘”按钮。该分类根据浏览器本来就会发送的房间会话 cookie 判断，以前的房间不会与新房间关联。",
            "会话与安全：随机房间令牌（数据库仅存哈希）、用于限制失败登录的临时内存 IP 记录，以及托管方可能生成的 HTTP 日志。",
            "设备数据：语言、已保存房间、模板、转盘声音开关、节日雪花开关、反馈问卷和支持卡片是否已显示、你点过的即将推出功能和分析同意记录。浏览器请求界面字体时，Google Fonts 会收到 IP 和常规 HTTP 元数据。",
          ],
        },
        {
          title: "3. 可选 Google Analytics",
          items: [
            "你主动同意前不会加载 GA4，也不会发送分析请求；拒绝不会限制服务。",
            "同意后，我们会发送标准化页面浏览以及 room_create、room_join_start、room_join、room_join_failed、spin_start、share_room、share_room_failed、preset_select、template_select、template_save、elimination_enable、round_reset、feature_interest、customize_step、room_save、survey_view、support_view 和 support_click 产品事件。创建房间和加入事件可能包含采用固定分类值的 entry_type、has_password 和 reason 参数，创建房间事件还包含 origin（new、returning、returning_host、former_guest、guest_cta 或 unknown）；分享事件可能包含 role 和 method（copy_link、system_share 或 whatsapp）参数；feature_interest 包含 feature（saved_group、permanent_room、split_teams、projector_mode、wheel_themes、pro、slot_reels、one_second_spin 或 nothing_missing）和 placement（settings、history、after_spin 或 survey）；customize_step 包含 action（apply、skip 或 close）和 quick_set（names、food、yes_no、tasks 或 none）；room_save 包含 role；survey_view 包含 survey_version；support_view 和 support_click 包含 role 和 placement（after_spin 或 settings）。这些参数不含用户提供的内容。所有事件中的房间路径都改为 /r/:room；查询参数仅保留用于识别访问来源链接的 utm_* 推广参数，不发送房间代码、姓名、密码或转盘内容。",
            "Google 可能处理设备/浏览器、连接时 IP、推断的大致位置、来源、时间及 _ga 标识。广告存储、Google Signals、User-ID 和个性化均已关闭。",
          ],
        },
        {
          title: "4. 目的与法律依据",
          items: [
            "提供和管理房间——履行合同（GDPR 第 6(1)(b) 条）。",
            "防滥用、可靠性和一致界面——合法利益（第 6(1)(f) 条）。",
            "衡量访问和功能以改进服务——你的同意（第 6(1)(a) 条及适用 ePrivacy 规则），可随时撤回。",
          ],
        },
        {
          title: "5. 接收方与跨境传输",
          items: [
            "同房间参与者可见姓名、内容和结果；不显示作者姓名的建议在服务器仍与参与者关联。",
            "Railway 作为托管方处理数据。Google 接收字体请求，并仅在同意后接收 GA4 数据；其分处理者可能位于欧洲经济区外。",
            "Cloudflare 通过其网络提供本网站并防御攻击，为此会处理 IP 地址和请求数据。Cloudflare Web Analytics 在不使用 cookie 或标识符的情况下为我们统计页面访问。依据是我们对安全可靠服务的正当利益（第 6(1)(f) 条）；Cloudflare 可能在欧洲经济区外处理数据。",
            "跨境保障可包括充分性决定、EU-US Data Privacy Framework 和欧盟标准合同条款。",
          ],
          links: googleLinks,
        },
        {
          title: "6. 保留期限",
          items: [
            "房间在 14 天没有活动（转动或修改）后删除；会话 cookie 在最后一次打开房间后 14 天到期。过期房间删除前会计入匿名每日汇总：创建日期、是否设置密码、参与人数、是否转动过转盘以及是否在不同的日子转动过、转动时长是否少于 5 秒、房间来源（上述分类）、初始选项是否被修改过，以及已结束的初始转盘测试中房间所属的分组（A、B 或 none）。汇总不含房间代码、姓名或转盘内容。日志和备份期限取决于生产托管设置。",
            "本地设置保留至删除；同意记录 180 天。转盘声音开关、节日雪花开关以及问卷和即将推出功能的点击记录保留至更改或清除网站数据，包括在我的房间页中清除此设备上的数据。_ga cookies 最长 180 天且回访不延长；撤回时会尝试删除。",
            "GA4 用户和事件级数据计划保留两个月；汇总报告或 Google 因法律/安全需保留的数据可能更久。",
          ],
        },
        {
          title: "7. 你的选择与权利",
          paragraphs: [
            "任何页面的“Cookie 设置”均可允许、拒绝或撤回。你可依法请求访问、更正、删除、限制、可携带、反对合法利益处理，并向所在地监管机构投诉。",
            "房间设置可导出/删除当前身份数据，主持人可删除房间。分析数据请求请使用上方联系方式。",
          ],
        },
        {
          title: "8. 必要性、安全与自动决定",
          paragraphs: [
            "显示名和功能所需内容为必要；密码、保存和分析均可选。我们采用令牌、哈希、限流和期限。不存在产生法律或类似重大影响的自动决定，也不出售数据、不投放广告或进行画像。",
          ],
        },
        {
          title: "9. 变更",
          paragraphs: ["重大处理变化时会更新文本与日期，并在需要时重新征求同意。"],
        },
      ],
    },
    cookies: {
      eyebrow: "法律信息",
      title: "Cookie 政策",
      summary: "列出 GatherWheel 的 cookies 和浏览器存储，包括可选 Google Analytics。",
      effectiveDateLabel: "生效日期",
      controllerTitle: "1. 运营者",
      contactLabel: "隐私联系方式",
      controllerFallback: "上线前，运营者必须在此公布法定名称和隐私联系方式。",
      sections: [
        {
          title: "2. 必要 cookies 与 localStorage",
          items: [
            "gatherwheel_session_<room-code>——安全 HttpOnly 房间令牌；必要；在最后一次打开房间后 14 天到期。创建房间时，服务器只检查这些 cookie 是否属于以前的房间，用于记录新房间的来源。",
            "gatherwheel-locale——语言，至更改/清除。gatherwheel-rooms 与旧 gatherwheel-host-rooms——主动保存的房间，至删除/过期。",
            "gatherwheel-templates——模板，至删除。gatherwheel-consent-v1——选择、时间与到期；必要；180 天。",
            "gatherwheel-feedback——是否已显示“还缺什么？”问卷，你点过哪些“即将推出”功能，以及支持卡片是否已显示，以免重复询问；localStorage；至清除。",
            "gatherwheel-spin-sound - 转盘声音开或关，在房间中切换开关时保存；localStorage；至更改/清除。",
            "gatherwheel-holiday-snow - 节日雪花开或关，在节日期间切换雪花按钮或开关时保存；localStorage；至更改/清除。",
          ],
        },
        {
          title: "3. 可选分析 cookies",
          items: [
            "_ga 用于区分浏览器；_ga_<container-id> 保存 GA4 会话状态。均为第一方，最长 180 天且回访不延长。",
            "同意前不会加载 GA，也不会设置这些 cookies。",
          ],
        },
        {
          title: "4. 管理与删除",
          paragraphs: [
            "横幅同等提供允许和拒绝，设置中有单独开关。常驻按钮可撤回：GA 会停用并尝试删除 _ga。浏览器清除也可删除，但可能退出房间并清除本地设置。",
          ],
        },
        {
          title: "5. 第三方请求",
          paragraphs: [
            "仅同意后发送 GA 请求。Google Fonts 即使在拒绝 GA 时也会为字体接收 IP 和元数据，不属于分析同意。",
          ],
          links: googleLinks,
        },
      ],
    },
  },
  ...additionalLegalDocuments,
  vi: vietnameseLegalDocuments,
  ms: malayLegalDocuments,
} satisfies Record<Locale, { privacy: LegalDocument; cookies: LegalDocument }>;

export function getLegalDocument(
  locale: Locale,
  kind: "privacy" | "cookies",
): LegalDocument {
  return documents[locale][kind];
}
