/* Nutri Scan — application principale */
(function () {
  'use strict';

  // ---------------------------------------------------------------- Config
  const OFF = 'https://world.openfoodfacts.org';
  const OFF_FIELDS = [
    'code', 'product_name', 'product_name_fr', 'generic_name_fr', 'brands', 'quantity',
    'image_front_small_url', 'image_front_url', 'nutriscore_grade', 'nova_group',
    'ecoscore_grade', 'environmental_score_grade', 'nutriments', 'nutrient_levels',
    'ingredients_text_fr', 'ingredients_text', 'allergens_tags', 'traces_tags',
    'additives_tags', 'labels_tags', 'categories_tags', 'serving_quantity',
    'serving_size', 'origins', 'ingredients_analysis_tags'
  ].join(',');
  const CDN = {
    zxing: 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js',
    tf: 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js',
    mobilenet: 'https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js'
  };
  // Apports de référence (adulte, règlement UE 1169/2011)
  const RI = { kcal: 2000, fat: 70, saturated: 20, carbohydrates: 260, sugars: 90, proteins: 50, salt: 6, fiber: 25 };
  const NUTRIENTS = [
    ['kcal', 'Énergie', 'kcal'],
    ['fat', 'Matières grasses', 'g'],
    ['saturated', 'dont acides gras saturés', 'g', true],
    ['carbohydrates', 'Glucides', 'g'],
    ['sugars', 'dont sucres', 'g', true],
    ['fiber', 'Fibres', 'g'],
    ['proteins', 'Protéines', 'g'],
    ['salt', 'Sel', 'g']
  ];
  const MICRO = {
    'vitamin-a': 'Vitamine A', 'vitamin-b1': 'Vitamine B1', 'vitamin-b2': 'Vitamine B2',
    'vitamin-pp': 'Vitamine B3 (PP)', 'vitamin-b6': 'Vitamine B6', 'vitamin-b9': 'Vitamine B9',
    'vitamin-b12': 'Vitamine B12', 'vitamin-c': 'Vitamine C', 'vitamin-d': 'Vitamine D',
    'vitamin-e': 'Vitamine E', 'vitamin-k': 'Vitamine K', calcium: 'Calcium', iron: 'Fer',
    magnesium: 'Magnésium', potassium: 'Potassium', zinc: 'Zinc', phosphorus: 'Phosphore',
    sodium: 'Sodium', cholesterol: 'Cholestérol', 'omega-3-fat': 'Oméga-3', 'trans-fat': 'Acides gras trans'
  };
  const ALLERGENS = {
    gluten: 'Gluten', milk: 'Lait', eggs: 'Œufs', nuts: 'Fruits à coque', peanuts: 'Arachides',
    soybeans: 'Soja', fish: 'Poisson', crustaceans: 'Crustacés', molluscs: 'Mollusques',
    celery: 'Céleri', mustard: 'Moutarde', 'sesame-seeds': 'Sésame', lupin: 'Lupin',
    'sulphur-dioxide-and-sulphites': 'Sulfites'
  };
  // Additifs souvent controversés (liste indicative)
  const RISKY_ADDITIVES = ['e102', 'e104', 'e110', 'e122', 'e124', 'e129', 'e150c', 'e150d', 'e171', 'e249', 'e250', 'e251', 'e252', 'e320', 'e321', 'e951', 'e950', 'e955', 'e407', 'e433', 'e466', 'e471'];

  // ---------------------------------------------------------------- Utils
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').trim();
  const num = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);
  const fmt = (v, d) => {
    if (v == null) return '—';
    d = d == null ? (Math.abs(v) >= 10 ? 0 : 1) : d;
    return (+v).toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  };
  const dayKey = (d) => {
    const z = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  };
  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2500);
  }
  function setMsg(el, text, isError) {
    el.innerHTML = text;
    el.classList.toggle('error', !!isError);
  }
  const loaded = {};
  function loadScript(src) {
    if (!loaded[src]) {
      loaded[src] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src; s.async = true; s.crossOrigin = 'anonymous';
        s.onload = resolve;
        s.onerror = () => { delete loaded[src]; reject(new Error('Impossible de charger ' + src)); };
        document.head.appendChild(s);
      });
    }
    return loaded[src];
  }
  async function fetchJSON(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok && r.status !== 404) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------------------------------------------------------------- Stockage
  const store = {
    get(k, def) { try { const v = localStorage.getItem('nutriscan:' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set(k, v) { localStorage.setItem('nutriscan:' + k, JSON.stringify(v)); }
  };

  // ---------------------------------------------------------------- Modèle "item"
  // Un item unifié : { source: 'off'|'local', id, name, brand, image, emoji, isDrink,
  //   unit, portion, n: {kcal, fat, ...par 100}, product (OFF brut), food (local) }
  function fromLocal(food) {
    return {
      source: 'local', id: food.id, name: food.name, brand: '', image: '', emoji: food.emoji,
      isDrink: food.cat === 'boire', unit: food.unit, portion: food.portion,
      n: Object.assign({}, food.nutriments), food: food
    };
  }
  function fromOFF(p) {
    const nm = p.nutriments || {};
    const g = (k) => num(nm[k + '_100g']);
    let kcal = g('energy-kcal');
    if (kcal == null && g('energy') != null) kcal = g('energy') / 4.184;
    const cats = p.categories_tags || [];
    const isDrink = cats.some((c) => /^en:(beverages|drinks|waters|sodas|juices|alcoholic-beverages|teas|coffees)/.test(c)) ||
      /\b(cl|ml|l)\b/i.test(p.quantity || '');
    const alcohol = num(nm['alcohol_100g']) != null ? num(nm['alcohol_100g']) : num(nm['alcohol']);
    let caffeine = g('caffeine');
    if (caffeine != null && caffeine < 1) caffeine *= 1000; // OFF stocke en g
    return {
      source: 'off', id: p.code, name: p.product_name_fr || p.product_name || p.generic_name_fr || 'Produit sans nom',
      brand: (p.brands || '').split(',')[0].trim(), image: p.image_front_small_url || p.image_front_url || '',
      emoji: isDrink ? '🥤' : '🍽️', isDrink: isDrink, unit: isDrink ? 'ml' : 'g',
      portion: num(p.serving_quantity) || (isDrink ? 250 : 100),
      n: {
        kcal: kcal, fat: g('fat'), saturated: g('saturated-fat'), carbohydrates: g('carbohydrates'),
        sugars: g('sugars'), fiber: g('fiber'), proteins: g('proteins'), salt: g('salt'),
        caffeine: caffeine, alcohol: alcohol
      },
      product: p
    };
  }

  // ---------------------------------------------------------------- Open Food Facts
  const cacheOFF = store.get('offcache', {});
  async function getProduct(code) {
    code = String(code).replace(/\D/g, '');
    if (cacheOFF[code]) return cacheOFF[code];
    const data = await fetchJSON(OFF + '/api/v2/product/' + code + '.json?fields=' + OFF_FIELDS + '&lc=fr');
    if (!data || data.status !== 1 || !data.product) return null;
    data.product.code = data.product.code || code;
    const keys = Object.keys(cacheOFF);
    if (keys.length > 60) delete cacheOFF[keys[0]];
    cacheOFF[code] = data.product;
    store.set('offcache', cacheOFF);
    return data.product;
  }
  async function searchOFF(q) {
    const url = OFF + '/cgi/search.pl?search_terms=' + encodeURIComponent(q) +
      '&search_simple=1&action=process&json=1&page_size=24&lc=fr&cc=fr&sort_by=unique_scans_n&fields=' + OFF_FIELDS;
    const data = await fetchJSON(url);
    return (data && data.products) || [];
  }
  function searchLocal(q) {
    const nq = norm(q);
    if (!nq) return [];
    return FOODS.filter((f) => {
      const hay = [f.name, f.id].concat(f.aliases).map(norm);
      return hay.some((h) => h.includes(nq) || nq.includes(h));
    });
  }

  // ---------------------------------------------------------------- Onglets
  let currentTab = 'scan';
  function showTab(name) {
    if (name === currentTab) return;
    if (currentTab === 'scan') stopScan();
    if (currentTab === 'photo') stopPhotoCam();
    currentTab = name;
    $$('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + name));
    $$('.tabbar button').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === name);
      b.setAttribute('aria-selected', b.dataset.tab === name);
    });
    if (name === 'journal') renderJournal();
    if (name === 'search') setTimeout(() => $('#search-input').focus(), 50);
    window.scrollTo(0, 0);
  }
  $$('.tabbar button').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));

  // ---------------------------------------------------------------- Caméra
  function cameraSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }
  function cameraError(e) {
    if (!window.isSecureContext) return 'La caméra nécessite une connexion sécurisée (https).';
    if (e && e.name === 'NotAllowedError') return 'Accès à la caméra refusé. Autorisez-le dans les réglages du navigateur.';
    if (e && e.name === 'NotFoundError') return 'Aucune caméra trouvée sur cet appareil.';
    return 'Impossible d\'ouvrir la caméra' + (e && e.message ? ' : ' + esc(e.message) : '.');
  }
  // Demande l'accès à la caméra ARRIÈRE (repli sur n'importe quelle caméra si
  // l'appareil n'en a pas, ex. ordinateur portable).
  async function getRearStream() {
    const size = { width: { ideal: 1280 }, height: { ideal: 960 } };
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: false, video: Object.assign({ facingMode: { exact: 'environment' } }, size) });
    } catch (e) {
      if (e && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
        return navigator.mediaDevices.getUserMedia({ audio: false, video: Object.assign({ facingMode: { ideal: 'environment' } }, size) });
      }
      throw e;
    }
  }
  async function openCamera(video) {
    const stream = await getRearStream();
    video.srcObject = stream;
    await video.play();
    return stream;
  }
  function closeStream(stream) {
    if (stream) stream.getTracks().forEach((t) => t.stop());
  }
  let barcodeDetector = null;
  async function getBarcodeDetector() {
    if (barcodeDetector !== null) return barcodeDetector;
    barcodeDetector = false;
    if ('BarcodeDetector' in window) {
      try {
        const wanted = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'];
        const supported = await window.BarcodeDetector.getSupportedFormats();
        const formats = wanted.filter((f) => supported.includes(f));
        if (formats.length) barcodeDetector = new window.BarcodeDetector({ formats: formats });
      } catch (e) { /* non supporté */ }
    }
    return barcodeDetector;
  }

  // ---------------------------------------------------------------- Scan code-barres
  const scanVideo = $('#scan-video');
  const scanBox = scanVideo.parentElement;
  const scanMsg = $('#scan-msg');
  let scanStream = null, scanLoop = null, zxingReader = null, scanBusy = false;

  let scanStarting = false;
  async function startScan() {
    if (scanStarting || scanLoop || zxingReader) return;
    if (!cameraSupported()) return setMsg(scanMsg, cameraError(), true);
    scanStarting = true;
    setMsg(scanMsg, '<span class="spinner"></span>Ouverture de la caméra arrière… Autorisez l\'accès à la caméra si le téléphone le demande.');
    $('#scan-start').hidden = true;
    $('#scan-stop').hidden = false;
    try {
      // 1) D'abord la caméra arrière : c'est ici que le téléphone demande l'autorisation
      scanStream = await getRearStream();
      if (!scanStarting) { closeStream(scanStream); scanStream = null; return; } // arrêté entre-temps
      const detector = await getBarcodeDetector();
      if (detector) {
        // 2a) Lecteur de code-barres intégré au navigateur (Android / Chrome)
        scanVideo.srcObject = scanStream;
        await scanVideo.play();
        scanLoop = true;
        const tick = async () => {
          if (!scanLoop) return;
          if (!scanBusy && scanVideo.readyState >= 2) {
            try {
              const codes = await detector.detect(scanVideo);
              if (codes.length && scanLoop) return onBarcode(codes[0].rawValue);
            } catch (e) { /* frame ignorée */ }
          }
          setTimeout(tick, 150);
        };
        tick();
      } else {
        // 2b) Repli : bibliothèque ZXing (iPhone / Firefox)
        scanVideo.srcObject = scanStream;
        scanVideo.play().catch(() => {});
        $('#scan-placeholder').hidden = true;
        try {
          await loadScript(CDN.zxing);
        } catch (e) {
          throw new Error('le lecteur de code-barres n\'a pas pu être téléchargé (connexion internet requise la première fois). Vous pouvez taper le code à la main');
        }
        if (!scanStarting) return; // arrêté pendant le chargement
        const hints = new Map();
        hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [
          ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.UPC_E
        ]);
        zxingReader = new ZXing.BrowserMultiFormatReader(hints, 200);
        await zxingReader.decodeFromStream(
          scanStream,
          scanVideo,
          (result) => { if (result && zxingReader) onBarcode(result.getText()); }
        );
      }
      scanBox.classList.add('scanning');
      $('#scan-placeholder').hidden = true;
      setMsg(scanMsg, 'Placez le code-barres dans le cadre…');
    } catch (e) {
      stopScan();
      setMsg(scanMsg, cameraError(e), true);
    } finally {
      scanStarting = false;
    }
  }
  function stopScan() {
    scanStarting = false;
    scanLoop = null;
    if (zxingReader) { try { zxingReader.reset(); } catch (e) { /* */ } zxingReader = null; }
    closeStream(scanStream || scanVideo.srcObject);
    scanStream = null;
    scanVideo.srcObject = null;
    scanBox.classList.remove('scanning');
    $('#scan-placeholder').hidden = false;
    $('#scan-start').hidden = false;
    $('#scan-stop').hidden = true;
  }
  async function onBarcode(code) {
    if (scanBusy) return;
    scanBusy = true;
    if (navigator.vibrate) navigator.vibrate(80);
    stopScan();
    await lookupBarcode(code, scanMsg);
    scanBusy = false;
  }
  async function lookupBarcode(code, msgEl) {
    setMsg(msgEl, '<span class="spinner"></span>Code ' + esc(code) + ' détecté, recherche du produit…');
    try {
      const p = await getProduct(code);
      if (!p) {
        setMsg(msgEl, 'Produit ' + esc(code) + ' introuvable dans la base Open Food Facts. Essayez l\'onglet Recherche.', true);
        return false;
      }
      setMsg(msgEl, '✅ ' + esc(p.product_name_fr || p.product_name || code));
      addHistory(p);
      openDetail(fromOFF(p));
      return true;
    } catch (e) {
      setMsg(msgEl, navigator.onLine ? 'Erreur réseau, réessayez.' : 'Vous êtes hors ligne : impossible d\'interroger la base produits.', true);
      return false;
    }
  }
  function addHistory(p) {
    const h = store.get('history', []).filter((x) => x.code !== p.code);
    h.unshift({ code: p.code, name: p.product_name_fr || p.product_name, image: p.image_front_small_url || '' });
    store.set('history', h.slice(0, 20));
  }
  $('#scan-start').addEventListener('click', startScan);
  $('#scan-stop').addEventListener('click', () => { stopScan(); setMsg(scanMsg, ''); });
  $('#manual-code').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#manual-code-input').value.replace(/\D/g, '');
    if (v.length < 6) return setMsg(scanMsg, 'Code-barres invalide.', true);
    stopScan();
    lookupBarcode(v, scanMsg);
  });

  // ---------------------------------------------------------------- Photo + reconnaissance
  const photoVideo = $('#photo-video');
  const photoPreview = $('#photo-preview');
  const photoMsg = $('#photo-msg');
  const photoResults = $('#photo-results');
  let photoStream = null, modelPromise = null;

  function loadModel() {
    if (!modelPromise) {
      modelPromise = (async () => {
        await loadScript(CDN.tf);
        await loadScript(CDN.mobilenet);
        return window.mobilenet.load({ version: 2, alpha: 1.0 });
      })().catch((e) => { modelPromise = null; throw e; });
    }
    return modelPromise;
  }
  async function startPhotoCam() {
    if (!cameraSupported()) return setMsg(photoMsg, cameraError(), true);
    try {
      photoPreview.hidden = true;
      photoStream = await openCamera(photoVideo);
      $('#photo-placeholder').hidden = true;
      $('#photo-cam').hidden = true;
      $('#photo-shoot').hidden = false;
      setMsg(photoMsg, 'Cadrez l\'aliment puis prenez la photo.');
      loadModel().catch(() => {}); // préchargement
    } catch (e) {
      setMsg(photoMsg, cameraError(e) + ' Vous pouvez aussi importer une photo.', true);
    }
  }
  function stopPhotoCam() {
    closeStream(photoStream);
    photoStream = null;
    photoVideo.srcObject = null;
    $('#photo-cam').hidden = false;
    $('#photo-shoot').hidden = true;
    if (photoPreview.hidden) $('#photo-placeholder').hidden = false;
  }
  function shoot() {
    const c = $('#snap');
    c.width = photoVideo.videoWidth;
    c.height = photoVideo.videoHeight;
    c.getContext('2d').drawImage(photoVideo, 0, 0);
    photoPreview.src = c.toDataURL('image/jpeg', 0.9);
    photoPreview.hidden = false;
    stopPhotoCam();
    photoPreview.onload = () => analyzeImage(photoPreview);
  }
  function onFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    stopPhotoCam();
    const url = URL.createObjectURL(file);
    photoPreview.onload = () => { analyzeImage(photoPreview); };
    photoPreview.src = url;
    photoPreview.hidden = false;
    $('#photo-placeholder').hidden = true;
    e.target.value = '';
  }
  function matchFoods(predictions) {
    // Associe les classes ImageNet aux aliments de la base locale
    const scores = new Map();
    predictions.forEach((p) => {
      const terms = p.className.toLowerCase().split(',').map((s) => s.trim());
      FOODS.forEach((f) => {
        if (f.labels.some((l) => terms.includes(l))) {
          scores.set(f, Math.max(scores.get(f) || 0, p.probability));
        }
      });
    });
    return Array.from(scores.entries()).sort((a, b) => b[1] - a[1]);
  }
  async function analyzeImage(img) {
    photoResults.innerHTML = '';
    // 1) Un code-barres est-il visible sur la photo ?
    const detector = await getBarcodeDetector();
    if (detector) {
      try {
        const codes = await detector.detect(img);
        if (codes.length) {
          const ok = await lookupBarcode(codes[0].rawValue, photoMsg);
          if (ok) return;
        }
      } catch (e) { /* pas de code-barres */ }
    }
    // 2) Reconnaissance visuelle de l'aliment
    setMsg(photoMsg, '<span class="spinner"></span>Analyse de l\'image… (le premier chargement du modèle peut prendre quelques secondes)');
    let preds;
    try {
      const model = await loadModel();
      preds = await model.classify(img, 10);
    } catch (e) {
      setMsg(photoMsg, 'Impossible de charger le modèle de reconnaissance (connexion internet requise la première fois). Utilisez l\'onglet Recherche.', true);
      return;
    }
    const matches = matchFoods(preds);
    if (!matches.length) {
      setMsg(photoMsg, 'Je n\'ai pas reconnu d\'aliment ou de boisson avec certitude. Essayez une photo plus nette, plus proche, avec un seul aliment — ou cherchez-le par son nom :', true);
      const guess = preds[0] ? preds[0].className.split(',')[0] : '';
      photoResults.innerHTML = '<button class="btn primary" id="photo-to-search">🔎 Chercher par nom</button>' +
        (guess ? '<p class="sub" style="color:var(--muted)">Le modèle voit plutôt : « ' + esc(guess) + ' » (' + Math.round(preds[0].probability * 100) + ' %)</p>' : '');
      $('#photo-to-search').onclick = () => showTab('search');
      return;
    }
    setMsg(photoMsg, matches[0][1] > 0.5 ? 'Aliment reconnu ! Touchez-le pour voir toutes ses informations.' :
      'Voici ce que je pense voir. Touchez le bon aliment :');
    photoResults.innerHTML = '';
    matches.slice(0, 5).forEach(([food, prob]) => {
      const btn = itemButton(fromLocal(food), Math.round(food.nutriments.kcal) + ' kcal/100' + food.unit);
      const bar = document.createElement('div');
      bar.className = 'confidence';
      bar.innerHTML = '<i style="width:' + Math.round(prob * 100) + '%"></i>';
      $('.info', btn).appendChild(bar);
      $('.sub', btn).textContent += ' · confiance ' + Math.round(prob * 100) + ' %';
      photoResults.appendChild(btn);
    });
    const other = document.createElement('button');
    other.className = 'btn';
    other.textContent = '🔎 Ce n\'est pas ça ? Chercher par nom';
    other.onclick = () => showTab('search');
    photoResults.appendChild(other);
    if (matches[0][1] > 0.6) openDetail(fromLocal(matches[0][0]));
  }
  $('#photo-cam').addEventListener('click', startPhotoCam);
  $('#photo-shoot').addEventListener('click', shoot);
  $('#photo-file').addEventListener('change', onFile);

  // ---------------------------------------------------------------- Recherche
  let searchFilter = 'all', lastSearch = [];
  function itemButton(item, right) {
    const b = document.createElement('button');
    b.className = 'item';
    b.type = 'button';
    const thumb = item.image ? '<img src="' + esc(item.image) + '" alt="" loading="lazy">' : esc(item.emoji);
    const sub = item.source === 'off'
      ? [item.brand, item.product && item.product.quantity].filter(Boolean).join(' · ') || 'Produit emballé'
      : (item.isDrink ? 'Boisson' : 'Aliment') + ' · valeurs moyennes';
    b.innerHTML = '<div class="thumb">' + thumb + '</div><div class="info"><div class="name">' + esc(item.name) +
      '</div><div class="sub">' + esc(sub) + '</div></div><div class="right">' + esc(right || '') + '</div>';
    b.addEventListener('click', () => openDetail(item));
    return b;
  }
  function renderSearch() {
    const box = $('#search-results');
    box.innerHTML = '';
    const items = lastSearch.filter((it) => searchFilter === 'all' || (searchFilter === 'boire') === it.isDrink);
    items.forEach((it) => {
      const k = it.n.kcal;
      box.appendChild(itemButton(it, k != null ? Math.round(k) + ' kcal' : ''));
    });
    if (!items.length && lastSearch.length) box.innerHTML = '<div class="empty">Aucun résultat dans cette catégorie.</div>';
  }
  async function doSearch(q) {
    q = q.trim();
    if (!q) return;
    if (/^\d{8,14}$/.test(q)) return lookupBarcode(q, $('#search-msg'));
    const local = searchLocal(q).map(fromLocal);
    lastSearch = local;
    renderSearch();
    setMsg($('#search-msg'), '<span class="spinner"></span>Recherche dans Open Food Facts…');
    try {
      const prods = await searchOFF(q);
      lastSearch = local.concat(prods.filter((p) => p.product_name || p.product_name_fr).map(fromOFF));
      setMsg($('#search-msg'), lastSearch.length ? lastSearch.length + ' résultat(s)' : 'Aucun résultat pour « ' + esc(q) + ' ».');
    } catch (e) {
      setMsg($('#search-msg'), (local.length ? 'Résultats locaux uniquement : ' : '') +
        (navigator.onLine ? 'la base Open Food Facts ne répond pas.' : 'vous êtes hors ligne.'), !local.length);
    }
    renderSearch();
  }
  function renderSearchHome() {
    const box = $('#search-results');
    box.innerHTML = '';
    const hist = store.get('history', []);
    if (hist.length) {
      const h = document.createElement('h3');
      h.textContent = 'Derniers produits scannés';
      box.appendChild(h);
      hist.slice(0, 6).forEach((x) => {
        const b = itemButton({ source: 'off', name: x.name || x.code, image: x.image, emoji: '🛒', n: {}, brand: x.code, product: {} }, '');
        b.onclick = () => lookupBarcode(x.code, $('#search-msg'));
        box.appendChild(b);
      });
    }
    const h = document.createElement('h3');
    h.textContent = 'Aliments et boissons courants';
    box.appendChild(h);
    FOODS.forEach((f) => {
      if (searchFilter !== 'all' && f.cat !== searchFilter) return;
      box.appendChild(itemButton(fromLocal(f), f.nutriments.kcal + ' kcal'));
    });
  }
  $('#search-form').addEventListener('submit', (e) => { e.preventDefault(); $('#search-input').blur(); doSearch($('#search-input').value); });
  $('#search-input').addEventListener('input', (e) => {
    if (!e.target.value.trim()) { lastSearch = []; setMsg($('#search-msg'), ''); renderSearchHome(); }
  });
  $$('#search-filter .chip').forEach((c) => c.addEventListener('click', () => {
    searchFilter = c.dataset.f;
    $$('#search-filter .chip').forEach((x) => x.classList.toggle('active', x === c));
    if (lastSearch.length) renderSearch(); else renderSearchHome();
  }));

  // ---------------------------------------------------------------- Fiche détail
  const dlg = $('#detail');
  function level(nutrient, v, isDrink) {
    // Seuils "feux tricolores" (FSA / Nutri-Score), pour 100 g ou 100 ml
    const T = isDrink
      ? { fat: [1.5, 8.75], saturated: [0.75, 2.5], sugars: [2.5, 11.25], salt: [0.3, 0.75] }
      : { fat: [3, 17.5], saturated: [1.5, 5], sugars: [5, 22.5], salt: [0.3, 1.5] };
    if (v == null) return null;
    return v <= T[nutrient][0] ? 'low' : v > T[nutrient][1] ? 'high' : 'moderate';
  }
  const LEVEL_TXT = { low: 'faible', moderate: 'modéré', high: 'élevé' };
  function scoreBox(title, value, cls) {
    return '<div class="score">' + title + '<b class="' + cls + '">' + esc(value) + '</b></div>';
  }
  function cleanTag(t) { return t.replace(/^[a-z]{2}:/, '').replace(/-/g, ' '); }

  function openDetail(item) {
    const n = item.n, u = item.unit, p = item.product || {};
    let html = '<div class="detail-head"><div class="thumb">' +
      (item.image ? '<img src="' + esc((p.image_front_url || item.image)) + '" alt="">' : esc(item.emoji)) +
      '</div><div><h2>' + esc(item.name) + '</h2><div class="sub">' +
      esc([item.brand, p.quantity, item.source === 'off' ? 'EAN ' + item.id : (item.isDrink ? 'Boisson' : 'Aliment')].filter(Boolean).join(' · ')) +
      '</div></div><button class="btn icon close" aria-label="Fermer">×</button></div><div class="detail-content">';

    // Scores
    if (item.source === 'off') {
      const ns = (p.nutriscore_grade || '').toLowerCase();
      const eco = (p.environmental_score_grade || p.ecoscore_grade || '').toLowerCase();
      const nova = p.nova_group;
      html += '<h3>Scores</h3><div class="scores">' +
        scoreBox('Nutri-Score', /^[a-e]$/.test(ns) ? ns.toUpperCase() : '?', /^[a-e]$/.test(ns) ? 'g-' + ns : 'g-x') +
        scoreBox('NOVA (transformation)', nova || '?', nova ? 'n-' + nova : 'g-x') +
        scoreBox('Éco-score', /^[a-e]$/.test(eco) ? eco.toUpperCase() : '?', /^[a-e]$/.test(eco) ? 'g-' + eco : 'g-x') +
        '</div>';
      if (nova) {
        const NOVA = { 1: 'Aliment non ou peu transformé', 2: 'Ingrédient culinaire transformé', 3: 'Aliment transformé', 4: 'Produit ultra-transformé' };
        html += '<p class="msg">NOVA ' + nova + ' : ' + NOVA[nova] + '.</p>';
      }
    } else if (item.food.facts) {
      html += '<div class="alert">💡 ' + esc(item.food.facts) + '</div>';
    }

    // Repères (feux)
    const lv = ['fat', 'saturated', 'sugars', 'salt'].map((k) => [k, level(k, n[k], item.isDrink)]).filter((x) => x[1]);
    if (lv.length) {
      const names = { fat: 'Matières grasses', saturated: 'Graisses saturées', sugars: 'Sucres', salt: 'Sel' };
      html += '<h3>Repères pour 100 ' + u + '</h3><div class="levels">' + lv.map(([k, l]) =>
        '<div class="level"><span class="dot ' + l + '"></span><span>' + names[k] + ' <b>' + LEVEL_TXT[l] + '</b><br><small>' + fmt(n[k]) + ' g</small></span></div>').join('') + '</div>';
    }

    // Alcool / caféine
    if (n.alcohol) {
      html += '<div class="alert">🍷 Contient de l\'alcool : ' + fmt(n.alcohol) + ' % vol. Une portion de ' + item.portion + ' ml ≈ ' +
        fmt(item.portion * n.alcohol / 100 * 0.8, 1) + ' g d\'alcool (' + fmt(item.portion * n.alcohol / 100 * 0.8 / 10, 1) +
        ' verre standard). Déconseillé aux mineurs et aux femmes enceintes.</div>';
    }
    if (n.caffeine) {
      html += '<div class="alert">☕ Contient de la caféine : ' + fmt(n.caffeine) + ' mg/100 ' + u + ' (≈ ' +
        fmt(n.caffeine * item.portion / 100) + ' mg par portion, limite conseillée 400 mg/jour).</div>';
    }

    // Tableau nutritionnel
    const portion = item.portion;
    html += '<h3>Valeurs nutritionnelles</h3><table class="nutri"><thead><tr><th></th><th>100 ' + u + '</th><th>Portion ' +
      fmt(portion) + ' ' + u + '</th><th>% AR*</th></tr></thead><tbody>';
    NUTRIENTS.forEach(([k, label, unit, sub]) => {
      const v = n[k];
      const vp = v == null ? null : v * portion / 100;
      const pct = vp == null || !RI[k] ? '' : Math.round(vp / RI[k] * 100) + ' %';
      html += '<tr class="' + (sub ? 'sub' : '') + '"><td>' + label + '</td><td>' + fmt(v) + ' ' + (v == null ? '' : unit) +
        '</td><td>' + fmt(vp) + ' ' + (vp == null ? '' : unit) + '</td><td>' + pct + '</td></tr>';
    });
    // Vitamines & minéraux (OFF)
    if (p.nutriments) {
      Object.keys(MICRO).forEach((k) => {
        let v = num(p.nutriments[k + '_100g']);
        if (v == null || v === 0) return;
        // Les valeurs *_100g d'Open Food Facts sont toujours en grammes
        let shown = v, su = 'g';
        if (v < 1) { shown = v * 1000; su = 'mg'; }
        if (shown < 1) { shown *= 1000; su = 'µg'; }
        html += '<tr><td>' + MICRO[k] + '</td><td>' + fmt(shown, 2) + ' ' + su + '</td><td>' + fmt(shown * portion / 100, 2) + ' ' + su + '</td><td></td></tr>';
      });
    }
    html += '</tbody></table><p class="msg"><small>* % des apports de référence pour un adulte (2000 kcal).' +
      (item.source === 'local' ? ' Valeurs moyennes indicatives.' : '') + '</small></p>';

    if (item.source === 'off') {
      // Allergènes
      const all = (p.allergens_tags || []).map((t) => ALLERGENS[t.replace(/^en:/, '')] || cleanTag(t));
      const traces = (p.traces_tags || []).map((t) => ALLERGENS[t.replace(/^en:/, '')] || cleanTag(t));
      html += '<h3>Allergènes</h3>';
      html += all.length ? '<div class="tags">' + all.map((a) => '<span class="tag bad">⚠️ ' + esc(a) + '</span>').join('') + '</div>'
        : '<p class="msg">Aucun allergène déclaré.</p>';
      if (traces.length) html += '<p class="msg">Traces éventuelles : ' + esc(traces.join(', ')) + '</p>';

      // Additifs
      const adds = p.additives_tags || [];
      html += '<h3>Additifs (' + adds.length + ')</h3>';
      html += adds.length ? '<div class="tags">' + adds.map((a) => {
        const code = a.replace(/^en:/, '');
        const risky = RISKY_ADDITIVES.includes(code);
        return '<span class="tag ' + (risky ? 'warn' : '') + '">' + esc(code.toUpperCase()) + (risky ? ' ⚠️' : '') + '</span>';
      }).join('') + '</div><p class="msg"><small>⚠️ = additif controversé ou à limiter selon certaines études.</small></p>'
        : '<p class="msg">Aucun additif.</p>';

      // Régimes
      const an = p.ingredients_analysis_tags || [];
      const diet = [];
      if (an.includes('en:vegan')) diet.push('🌱 Végan'); else if (an.includes('en:vegetarian')) diet.push('🥕 Végétarien');
      if (an.includes('en:palm-oil-free')) diet.push('Sans huile de palme');
      if (an.includes('en:palm-oil')) diet.push('⚠️ Contient de l\'huile de palme');
      const labels = (p.labels_tags || []).slice(0, 8).map(cleanTag);
      if (diet.length || labels.length) {
        html += '<h3>Labels et régimes</h3><div class="tags">' + diet.concat(labels).map((l) => '<span class="tag">' + esc(l) + '</span>').join('') + '</div>';
      }

      // Ingrédients
      const ing = p.ingredients_text_fr || p.ingredients_text;
      if (ing) html += '<h3>Ingrédients</h3><div class="text-block">' + esc(ing) + '</div>';
      if (p.origins) html += '<p class="msg">Origine : ' + esc(p.origins) + '</p>';
      html += '<p class="msg"><small>Source : <a href="' + OFF + '/product/' + encodeURIComponent(item.id) + '" target="_blank" rel="noopener">Open Food Facts</a> (base collaborative, données sous licence ODbL).</small></p>';
    }

    // Ajout au journal
    html += '<div class="add-box"><b>' + (item.isDrink ? '🥤 J\'ai bu' : '🍽️ J\'ai mangé') + '</b><div class="row">' +
      '<input id="add-qty" type="number" inputmode="decimal" min="1" step="1" value="' + Math.round(portion) + '" aria-label="Quantité"> ' + u +
      '<button id="add-btn" class="btn primary">Ajouter au journal</button></div><div class="preview" id="add-preview"></div></div>';
    html += '</div>';

    $('#detail-body').innerHTML = html;
    $('.close', dlg).onclick = () => dlg.close();
    const qty = $('#add-qty');
    const upd = () => {
      const q = num(qty.value) || 0;
      $('#add-preview').textContent = n.kcal != null ? '= ' + fmt(n.kcal * q / 100, 0) + ' kcal' : 'Calories inconnues';
    };
    qty.oninput = upd; upd();
    $('#add-btn').onclick = () => {
      const q = num(qty.value);
      if (!q || q <= 0) return qty.focus();
      addEntry(item, q);
      dlg.close();
      toast('Ajouté au journal ✔');
    };
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  // Fiche fermée : on relance le scan pour enchaîner les produits
  dlg.addEventListener('close', () => { if (currentTab === 'scan' && !document.hidden) startScan(); });

  // ---------------------------------------------------------------- Journal
  let journalDate = new Date();
  function getDay(key) { return store.get('day:' + key, []); }
  function setDay(key, list) { store.set('day:' + key, list); }
  function addEntry(item, qty) {
    const key = dayKey(new Date());
    const list = getDay(key);
    list.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      time: new Date().toISOString(), name: item.name, brand: item.brand, emoji: item.emoji,
      image: item.image, isDrink: item.isDrink, unit: item.unit, qty: qty, n: item.n,
      ref: item.source + ':' + item.id
    });
    setDay(key, list);
    journalDate = new Date();
    if (currentTab === 'journal') renderJournal();
  }
  function totals(list) {
    const t = { kcal: 0, fat: 0, saturated: 0, carbohydrates: 0, sugars: 0, fiber: 0, proteins: 0, salt: 0, caffeine: 0, alcoholG: 0, water: 0 };
    list.forEach((e) => {
      const r = e.qty / 100;
      Object.keys(t).forEach((k) => { if (e.n[k] != null) t[k] += e.n[k] * r; });
      if (e.n.alcohol) t.alcoholG += e.qty * e.n.alcohol / 100 * 0.8;
      if (e.isDrink && !e.n.alcohol) t.water += e.qty;
    });
    return t;
  }
  function bar(value, goal, cls) {
    const pct = goal ? Math.min(100, value / goal * 100) : 0;
    return '<div class="bar ' + (cls || '') + (value > goal && cls !== 'water' ? ' over' : '') + '"><i style="width:' + pct + '%"></i></div>';
  }
  function renderJournal() {
    const key = dayKey(journalDate);
    const today = dayKey(new Date());
    const yest = dayKey(new Date(Date.now() - 864e5));
    $('#day-label').textContent = key === today ? 'Aujourd\'hui' : key === yest ? 'Hier' :
      journalDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    $('#day-next').disabled = key >= today;
    const list = getDay(key);
    const t = totals(list);
    const goal = store.get('goalKcal', 2000), goalW = store.get('goalWater', 1500);
    const rest = goal - t.kcal;
    const macro = (label, v, ri) => '<div><small>' + label + '</small><div><b>' + fmt(v) + ' g</b> <small>/ ' + ri + ' g</small></div>' + bar(v, ri) + '</div>';
    $('#day-summary').innerHTML =
      '<div class="kcal-big"><b>' + fmt(t.kcal, 0) + '</b><span>/ ' + goal + ' kcal</span></div>' + bar(t.kcal, goal) +
      '<small class="msg">' + (rest >= 0 ? 'Il reste ' + fmt(rest, 0) + ' kcal' : 'Dépassement de ' + fmt(-rest, 0) + ' kcal') + '</small>' +
      '<div class="macro-grid">' +
      macro('Protéines', t.proteins, RI.proteins) + macro('Glucides', t.carbohydrates, RI.carbohydrates) +
      macro('dont sucres', t.sugars, RI.sugars) + macro('Lipides', t.fat, RI.fat) +
      macro('dont saturés', t.saturated, RI.saturated) + macro('Fibres', t.fiber, RI.fiber) +
      macro('Sel', t.salt, RI.salt) +
      '<div><small>Boissons (hors alcool)</small><div><b>' + fmt(t.water, 0) + ' ml</b> <small>/ ' + goalW + ' ml</small></div>' + bar(t.water, goalW, 'water') + '</div>' +
      '</div>' +
      (t.caffeine > 0 ? '<p class="msg">☕ Caféine : <b>' + fmt(t.caffeine, 0) + ' mg</b> / 400 mg' + (t.caffeine > 400 ? ' — ⚠️ au-delà de la limite conseillée' : '') + '</p>' : '') +
      (t.alcoholG > 0 ? '<p class="msg">🍷 Alcool : <b>' + fmt(t.alcoholG, 0) + ' g</b> (' + fmt(t.alcoholG / 10, 1) + ' verre(s) standard)' + (t.alcoholG > 20 ? ' — ⚠️ au-delà du repère de 2 verres/jour' : '') + '</p>' : '');

    const box = $('#journal-list');
    box.innerHTML = '';
    if (!list.length) {
      box.innerHTML = '<div class="empty">Rien pour l\'instant.<br>Scannez un produit ou prenez une photo de votre repas pour l\'ajouter ici.</div>';
      return;
    }
    list.slice().reverse().forEach((e) => {
      const row = document.createElement('div');
      row.className = 'item';
      const time = new Date(e.time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      row.innerHTML = '<div class="thumb">' + (e.image ? '<img src="' + esc(e.image) + '" alt="">' : esc(e.emoji)) + '</div>' +
        '<div class="info"><div class="name">' + esc(e.name) + '</div><div class="sub">' + time + ' · ' + fmt(e.qty) + ' ' + esc(e.unit) +
        (e.brand ? ' · ' + esc(e.brand) : '') + '</div></div><div class="right">' + (e.n.kcal != null ? fmt(e.n.kcal * e.qty / 100, 0) + ' kcal' : '') +
        '</div><button class="del" aria-label="Supprimer">🗑</button>';
      $('.del', row).onclick = (ev) => {
        ev.stopPropagation();
        setDay(key, getDay(key).filter((x) => x.id !== e.id));
        renderJournal();
      };
      box.appendChild(row);
    });
  }
  $('#day-prev').onclick = () => { journalDate = new Date(journalDate.getTime() - 864e5); renderJournal(); };
  $('#day-next').onclick = () => { journalDate = new Date(journalDate.getTime() + 864e5); renderJournal(); };
  $('#goal-kcal').value = store.get('goalKcal', 2000);
  $('#goal-water').value = store.get('goalWater', 1500);
  $('#goal-kcal').onchange = (e) => { const v = num(e.target.value); if (v) { store.set('goalKcal', v); renderJournal(); } };
  $('#goal-water').onchange = (e) => { const v = num(e.target.value); if (v) { store.set('goalWater', v); renderJournal(); } };
  $('#clear-day').onclick = () => {
    if (confirm('Supprimer toutes les entrées de cette journée ?')) { setDay(dayKey(journalDate), []); renderJournal(); }
  };

  // ---------------------------------------------------------------- Divers
  function updateNet() { $('#net-status').hidden = navigator.onLine; }
  window.addEventListener('online', updateNet);
  window.addEventListener('offline', updateNet);
  updateNet();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopScan(); stopPhotoCam(); }
    else if (currentTab === 'scan' && !dlg.open && !scanBusy) startScan(); // retour dans l'app
  });
  renderSearchHome();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // Accès rapide via l'URL : #search, #photo, #journal
  const h = location.hash.replace('#', '');
  if (['scan', 'photo', 'search', 'journal'].includes(h)) showTab(h);

  // Au lancement : demande tout de suite l'accès à la caméra arrière et
  // démarre le scan (sauf si l'accès a déjà été refusé).
  (async () => {
    if (currentTab !== 'scan' || !cameraSupported() || !window.isSecureContext) {
      if (currentTab === 'scan' && !window.isSecureContext) setMsg(scanMsg, cameraError(), true);
      return;
    }
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const st = await navigator.permissions.query({ name: 'camera' });
        if (st.state === 'denied') {
          return setMsg(scanMsg, 'L\'accès à la caméra est bloqué. Autorisez-le dans les réglages du navigateur (icône 🔒 à côté de l\'adresse), puis touchez « Lancer le scan ».', true);
        }
      }
    } catch (e) { /* API Permissions indisponible (ex. iPhone) : on demande directement */ }
    startScan();
  })();

  // Exposé pour les tests
  window.NutriScan = { openDetail, fromOFF, fromLocal, matchFoods, totals, showTab };
})();
