/* ============================================================
   Хранилище фотографий: локальный сервер / IndexedDB
   ============================================================ */
(() => {
  'use strict';

  const DB_NAME = 'love-site-photos';
  const STORE = 'photos';
  const MAX_SIDE = 1600;
  const MAX_ORIGINAL = 25 * 1024 * 1024;
  const MAX_DATAURL = 3.2 * 1024 * 1024;

  let mode = 'local'; // 'server' | 'local'
  let idbAvailable = true;
  let dbPromise = null;
  let memoryPhotos = [];

  /* ---------- Проверки и API ---------- */
  function hasIDB() {
    try { return 'indexedDB' in window && !!window.indexedDB; } catch (err) { return false; }
  }

  async function apiRequest(path, { method = 'GET', body } = {}) {
    const opts = { method, cache: 'no-store', headers: { Accept: 'application/json' } };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(path, opts);
    } catch (err) {
      throw new Error('Нет связи с локальным сервером. Запустите start.bat и обновите страницу.');
    }
    let data = null;
    try { data = await res.json(); } catch (err) { /* пустой ответ */ }
    if (!res.ok) throw new Error((data && data.error) || `Ошибка сервера (${res.status})`);
    return data;
  }

  async function detect() {
    // Локальный сервер бывает только на localhost / 127.0.0.1 — на внешнем хостинге
    // не дёргаем /api/health, чтобы не получать 404 в консоли.
    const host = location.hostname;
    const isLocalHost = host === '127.0.0.1' || host === 'localhost' || host === '::1' || host === '[::1]';
    if ((location.protocol === 'http:' || location.protocol === 'https:') && isLocalHost) {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 2500);
      try {
        const res = await fetch('/api/health', {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          signal: controller.signal
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok === true) {
            mode = 'server';
            clearTimeout(timer);
            return mode;
          }
        }
      } catch (err) { /* локальный сервер не запущен — работаем в локальном режиме */ }
      clearTimeout(timer);
    }
    mode = 'local';
    if (!hasIDB()) idbAvailable = false;
    return mode;
  }

  /* ---------- IndexedDB ---------- */
  function openDB() {
    if (!hasIDB()) return Promise.reject(new Error('IndexedDB недоступен'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      let req;
      try { req = indexedDB.open(DB_NAME, 1); } catch (err) { reject(err); return; }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Ошибка открытия хранилища'));
      req.onblocked = () => reject(new Error('Хранилище заблокировано'));
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
    return dbPromise;
  }

  async function idbGetAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      let tx;
      try { tx = db.transaction(STORE, 'readonly'); } catch (err) { reject(err); return; }
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error || new Error('Ошибка чтения фото'));
    });
  }

  async function idbPut(record) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      let tx;
      try { tx = db.transaction(STORE, 'readwrite'); } catch (err) { reject(err); return; }
      tx.objectStore(STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Ошибка сохранения фото'));
      tx.onabort = () => reject(tx.error || new Error('Сохранение отменено'));
    });
  }

  async function idbDelete(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      let tx;
      try { tx = db.transaction(STORE, 'readwrite'); } catch (err) { reject(err); return; }
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Ошибка удаления фото'));
      tx.onabort = () => reject(tx.error || new Error('Удаление отменено'));
    });
  }

  async function idbSetCaption(id, caption) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      let tx;
      try { tx = db.transaction(STORE, 'readwrite'); } catch (err) { reject(err); return; }
      const store = tx.objectStore(STORE);
      const req = store.get(id);
      req.onsuccess = () => {
        const record = req.result;
        if (record) {
          record.caption = caption;
          store.put(record);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Ошибка сохранения подписи'));
      tx.onabort = () => reject(tx.error || new Error('Сохранение отменено'));
    });
  }

  async function idbClear() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      let tx;
      try { tx = db.transaction(STORE, 'readwrite'); } catch (err) { reject(err); return; }
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Ошибка очистки'));
      tx.onabort = () => reject(tx.error || new Error('Очистка отменена'));
    });
  }

  /* ---------- Нормализация списков ---------- */
  function normalizeStatic(list) {
    if (!Array.isArray(list)) return [];
    const result = [];
    list.forEach((item, index) => {
      if (!item || typeof item.src !== 'string' || !item.src.trim()) return;
      result.push({
        key: `static-${index}`,
        id: typeof item.id === 'string' && item.id ? item.id : null,
        src: item.src.trim(),
        caption: typeof item.caption === 'string' ? item.caption : '',
        addedAt: typeof item.addedAt === 'string' ? item.addedAt : '',
        origin: 'static',
        managed: false
      });
    });
    return result;
  }

  function normalizeServer(list) {
    if (!Array.isArray(list)) return [];
    const result = [];
    list.forEach((item, index) => {
      if (!item || typeof item.src !== 'string' || !item.src.trim()) return;
      const id = typeof item.id === 'string' && item.id ? item.id : null;
      result.push({
        key: id || `server-${index}`,
        id,
        src: item.src.trim(),
        caption: typeof item.caption === 'string' ? item.caption : '',
        addedAt: typeof item.addedAt === 'string' ? item.addedAt : '',
        origin: 'server',
        managed: Boolean(item.uploaded && id)
      });
    });
    return result;
  }

  function normalizeLocal(list) {
    if (!Array.isArray(list)) return [];
    const result = [];
    list.forEach((item) => {
      if (!item || typeof item.id !== 'string' || typeof item.src !== 'string' || !item.src.trim()) return;
      result.push({
        key: item.id,
        id: item.id,
        src: item.src,
        caption: typeof item.caption === 'string' ? item.caption : '',
        addedAt: typeof item.addedAt === 'string' ? item.addedAt : '',
        origin: 'local',
        managed: true
      });
    });
    return result;
  }

  /* ---------- Публичные операции ---------- */
  async function loadAll() {
    if (mode === 'server') {
      try {
        const data = await apiRequest('/api/photos');
        return normalizeServer(data && data.photos);
      } catch (err) {
        console.warn('Сервер недоступен, показываю фото из photos.js:', err);
        mode = 'local';
      }
    }

    const staticPhotos = normalizeStatic(window.LOVE_PHOTOS);
    let localRecords = [];
    if (idbAvailable && hasIDB()) {
      try {
        localRecords = await idbGetAll();
      } catch (err) {
        idbAvailable = false;
        console.warn('IndexedDB недоступен, использую память до перезагрузки:', err);
        localRecords = memoryPhotos.slice();
      }
    } else {
      idbAvailable = false;
      localRecords = memoryPhotos.slice();
    }
    return [...staticPhotos, ...normalizeLocal(localRecords)];
  }

  async function add(dataUrl, caption) {
    if (mode === 'server') {
      await apiRequest('/api/photos', { method: 'POST', body: { dataUrl, caption } });
      return;
    }
    const record = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      src: dataUrl,
      caption,
      addedAt: new Date().toISOString()
    };
    if (idbAvailable && hasIDB()) {
      try {
        await idbPut(record);
        return;
      } catch (err) {
        idbAvailable = false;
        console.warn('Не удалось записать фото в IndexedDB:', err);
      }
    }
    memoryPhotos.push(record);
  }

  async function remove(photo) {
    if (!photo) return;
    if (photo.origin === 'server') {
      await apiRequest('/api/photos/delete', { method: 'POST', body: { id: photo.id } });
      return;
    }
    if (photo.origin === 'local') {
      memoryPhotos = memoryPhotos.filter((p) => p.id !== photo.id);
      if (idbAvailable && hasIDB()) {
        try {
          await idbDelete(photo.id);
        } catch (err) {
          idbAvailable = false;
          console.warn('Не удалось удалить фото из IndexedDB:', err);
        }
      }
    }
  }

  async function updateCaption(photo, caption) {
    if (!photo) return;
    if (photo.origin === 'server') {
      await apiRequest('/api/photos/update', { method: 'POST', body: { id: photo.id, caption } });
      return;
    }
    if (photo.origin === 'local') {
      const inMemory = memoryPhotos.find((p) => p.id === photo.id);
      if (inMemory) inMemory.caption = caption;
      if (idbAvailable && hasIDB()) {
        try {
          await idbSetCaption(photo.id, caption);
        } catch (err) {
          idbAvailable = false;
          console.warn('Не удалось сохранить подпись в IndexedDB:', err);
        }
      }
    }
  }

  async function clearManaged(managedPhotos) {
    if (mode === 'server') {
      for (const photo of managedPhotos) {
        if (photo.origin === 'server' && photo.managed) {
          try {
            await apiRequest('/api/photos/delete', { method: 'POST', body: { id: photo.id } });
          } catch (err) {
            console.warn('Не удалось удалить фото при сбросе:', err);
          }
        }
      }
      return;
    }
    memoryPhotos = [];
    if (idbAvailable && hasIDB()) {
      try {
        await idbClear();
      } catch (err) {
        idbAvailable = false;
        console.warn('Не удалось очистить IndexedDB:', err);
      }
    }
  }

  /* ---------- Обработка изображений ---------- */
  function readAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
      reader.readAsDataURL(file);
    });
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Браузер не смог открыть это изображение')); };
      img.src = url;
    });
  }

  async function processImage(file) {
    if (!file) throw new Error('Файл не выбран');
    const type = (file.type || '').toLowerCase();
    const name = file.name || '';
    if (type === 'image/heic' || type === 'image/heif' || /\.(heic|heif)$/i.test(name)) {
      throw new Error('Формат HEIC не поддерживается — сохраните фото как JPG');
    }
    if (!type.startsWith('image/')) throw new Error('Это не изображение');
    if (file.size > MAX_ORIGINAL) throw new Error('Файл больше 25 МБ');

    if (type === 'image/gif') {
      if (file.size > 5 * 1024 * 1024) throw new Error('GIF больше 5 МБ — уменьшите его или сохраните как JPG');
      return readAsDataURL(file);
    }

    const img = await loadImage(file);
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) throw new Error('Не удалось определить размер изображения');

    const scale = Math.min(1, MAX_SIDE / Math.max(iw, ih));
    const w = Math.max(1, Math.round(iw * scale));
    const h = Math.max(1, Math.round(ih * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Браузер не смог обработать изображение');
    ctx.fillStyle = '#fff7f2';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);

    let quality = 0.86;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > MAX_DATAURL && quality > 0.58) {
      quality -= 0.08;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }
    if (!dataUrl || dataUrl.length < 100) throw new Error('Не удалось подготовить изображение');
    return dataUrl;
  }

  window.LovePhotos = {
    detect,
    getMode: () => mode,
    isIdbAvailable: () => idbAvailable,
    loadAll,
    add,
    remove,
    updateCaption,
    clearManaged,
    processImage
  };
})();
