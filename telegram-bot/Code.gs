// Бот @iloyou070bot: каждый email, отправленный боту, добавляется строкой на лист «Задача 2».
// Токен бота хранится в свойствах скрипта под именем BOT_TOKEN, в коде его нет.

const SHEET_ID = '1WhKO3BBMxxRS54b49V99VwhNHIldYBc7lxY4J3vh4XU';
const SHEET_NAME = 'Задача 2';
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

function doPost(e) {
  try {
    const update = JSON.parse(e.postData.contents);
    // Telegram может прислать одно и то же обновление повторно, поэтому запоминаем update_id
    const cache = CacheService.getScriptCache();
    const key = 'u' + update.update_id;
    if (cache.get(key)) return ok_();
    cache.put(key, '1', 21600);

    const msg = update.message || update.edited_message;
    if (!msg || !msg.text) return ok_();
    const chatId = msg.chat.id;
    const text = msg.text.trim();

    if (text === '/start') {
      reply_(chatId, 'Здравствуйте! Отправьте email, и я сохраню его в таблицу.');
      return ok_();
    }
    const found = text.match(EMAIL_RE);
    if (!found) {
      reply_(chatId, 'Не нашёл email в сообщении. Пример: name@example.com');
      return ok_();
    }

    const email = found[0].toLowerCase();
    const from = msg.from || {};
    const user = from.username ? '@' + from.username : [from.first_name, from.last_name].filter(Boolean).join(' ');
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME).appendRow([
        email,
        Utilities.formatDate(new Date(), 'Asia/Almaty', 'dd.MM.yyyy HH:mm:ss'),
        user,
        String(chatId)
      ]);
    } finally {
      lock.releaseLock();
    }
    reply_(chatId, 'Готово, ' + email + ' сохранён в таблицу.');
  } catch (err) {
    console.error(err);
  }
  return ok_();
}

function doGet() {
  return ContentService.createTextOutput('Бот @iloyou070bot работает');
}

// Запустить один раз после развёртывания: привязывает бота к этому веб-приложению
function setWebhook() {
  const url = PropertiesService.getScriptProperties().getProperty('WEBAPP_URL');
  const res = UrlFetchApp.fetch(
    'https://api.telegram.org/bot' + token_() + '/setWebhook?drop_pending_updates=true&url=' + encodeURIComponent(url),
    { muteHttpExceptions: true }
  );
  Logger.log(res.getContentText());
}

function token_() {
  return PropertiesService.getScriptProperties().getProperty('BOT_TOKEN');
}

function reply_(chatId, text) {
  const t = token_();
  if (!t) return;
  UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ chat_id: chatId, text: text }),
    muteHttpExceptions: true
  });
}

function ok_() {
  return ContentService.createTextOutput('ok');
}
