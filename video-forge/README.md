# VideoForge AI

Публичный интерфейс генератора видео на AITUNNEL API. Frontend предназначен для GitHub Pages, API-ключ хранится только в Cloudflare Worker Secret.

## Что есть

- Text-to-video и image-to-video (загрузка изображения до 8 МБ)
- Выбор модели из публичного каталога AITUNNEL
- Формат кадра и длительность
- Асинхронный статус, MP4 preview и скачивание
- Локальная история в браузере
- Адаптивный тёмный интерфейс

## Важно: ключ API

**Никогда не добавляйте AITUNNEL API key в HTML, JavaScript, GitHub Pages или публичный репозиторий.** Ключ, опубликованный в чате, следует отозвать и заменить новым.

## Развёртывание backend (Cloudflare Worker)

1. Создайте Worker в Cloudflare и вставьте содержимое `worker/worker.js`.
2. В настройках Worker → Settings → Variables and Secrets добавьте secret:
   - Name: `AITUNNEL_API_KEY`
   - Value: ваш новый ключ AITUNNEL.
3. (Рекомендуется) добавьте переменную `ALLOWED_ORIGIN` со значением точного URL GitHub Pages, например `https://mcmickyy.github.io`.
4. Опубликуйте Worker и скопируйте его URL.

## Подключение интерфейса

Откройте страницу VideoForge AI, раскройте «Подключение генератора», вставьте URL Worker и сохраните. URL хранится только в localStorage этого браузера; секретного ключа там нет.

## GitHub Pages

Файл интерфейса находится в `video-forge/index.html`. Если репозиторий `Cybersecurity` уже публикуется через GitHub Pages из ветки `main`, папка доступна по адресу:

`https://mcmickyy.github.io/Cybersecurity/video-forge/`

Если Pages настроен через Actions или другой каталог, добавьте `video-forge/` в публикуемую сборку.

## API

Worker проксирует:
- `GET /api/models`
- `POST /api/videos`
- `GET /api/videos/{id}`
- `GET /api/videos/{id}/content`

Схема основана на официальной документации: https://aitunnel.ru/docs/videos

## Ограничения

GitHub Pages — статический хостинг и сам по себе не запускает серверный код. Для реальной генерации необходим отдельно развёрнутый Worker и действующий ключ AITUNNEL с балансом. Совместимость параметров зависит от выбранной модели и её capabilities.
