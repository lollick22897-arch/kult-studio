/**
 * Vercel Serverless Function: POST /api/lead
 * Принимает заявку с формы бронирования и безопасно пересылает её в Telegram.
 *
 * Требуемые переменные окружения в Vercel:
 * - TELEGRAM_BOT_TOKEN — токен бота от @BotFather
 * - TELEGRAM_CHAT_ID   — ID чата или пользователя-администратора
 */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function cleanText(value, maxLen = 160) {
  return String(value ?? '').trim().slice(0, maxLen);
}

function normalizeRuPhoneDigits(phone) {
  let digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('8')) {
    digits = '7' + digits.slice(1);
  } else if (digits.length === 10) {
    digits = '7' + digits;
  }
  return digits;
}

export async function POST(request) {
  let payload;
  try {
    payload = await request.json();
  } catch (err) {
    console.error('[api/lead] Invalid JSON body:', err);
    return Response.json(
      { ok: false, error: 'invalid_json', message: 'Некорректный формат запроса.' },
      { status: 400 }
    );
  }

  // Простой антиспам-honeypot: боты часто заполняют скрытое поле
  if (cleanText(payload?.website, 50)) {
    return Response.json({ ok: true, filtered: true }, { status: 200 });
  }

  const name = cleanText(payload?.name, 80);
  const phone = cleanText(payload?.phone, 32);
  const service = cleanText(payload?.service, 140) || 'Не указана';
  const price = cleanText(payload?.price, 40);
  const duration = cleanText(payload?.duration, 40);
  const master = cleanText(payload?.master, 80) || 'Любой свободный мастер';
  const time = cleanText(payload?.time, 160) || 'Ближайшее свободное окно';

  const phoneDigits = phone.replace(/\D/g, '');
  if (name.length < 2 || phoneDigits.length < 10) {
    return Response.json(
      { ok: false, error: 'validation_failed', message: 'Проверьте имя и номер телефона.' },
      { status: 400 }
    );
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    console.error('[api/lead] Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID env variables.');
    return Response.json(
      {
        ok: false,
        error: 'telegram_not_configured',
        message: 'Сервер приёма заявок ещё не подключён к Telegram.'
      },
      { status: 503 }
    );
  }

  const priceLine = [price, duration].filter(Boolean).join(' • ');
  const normalizedPhone = normalizeRuPhoneDigits(phone);
  const clickablePhone = normalizedPhone ? `+${normalizedPhone}` : phone;

  const lines = [
    '✂️ <b>Новая заявка с сайта KULT</b>',
    '',
    `👤 <b>Клиент:</b> ${escapeHtml(name)}`,
    `📞 <b>Телефон:</b> ${escapeHtml(clickablePhone)}`,
    `💈 <b>Услуга:</b> ${escapeHtml(service)}`,
    priceLine ? `💳 <b>Прайс:</b> ${escapeHtml(priceLine)}` : null,
    `👩 <b>Мастер:</b> ${escapeHtml(master)}`,
    `🕒 <b>Время:</b> ${escapeHtml(time)}`
  ].filter((line) => line !== null);

  const replyText = `Здравствуйте, ${name}! Вы оставляли заявку в KULT Studio (${service}, желаемое время: ${time}). Подскажите, на какой точный час вас записать?`;

  const inlineKeyboard =
    normalizedPhone.length === 11
      ? [
          [
            {
              text: '💬 Ответить в WhatsApp',
              url: `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(replyText)}`
            },
            {
              text: '✈️ Написать в Telegram',
              url: `https://t.me/+${normalizedPhone}`
            }
          ]
        ]
      : [];

  try {
    const body = {
      chat_id: chatId,
      text: lines.join('\n'),
      parse_mode: 'HTML',
      disable_web_page_preview: true
    };

    if (inlineKeyboard.length > 0) {
      body.reply_markup = { inline_keyboard: inlineKeyboard };
    }

    const tgResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!tgResponse.ok) {
      const errorText = await tgResponse.text();
      console.error('[api/lead] Telegram API error:', tgResponse.status, errorText);
      return Response.json(
        { ok: false, error: 'telegram_api_error', message: 'Не удалось доставить заявку в Telegram.' },
        { status: 502 }
      );
    }

    return Response.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error('[api/lead] Failed to reach Telegram API:', err);
    return Response.json(
      { ok: false, error: 'network_error', message: 'Ошибка соединения с сервером уведомлений.' },
      { status: 502 }
    );
  }
}
