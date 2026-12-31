/**
 * ============================================================================
 * KOD ADI (CODENAMES) — RENDER NODE.JS + SOCKET.IO + GEMINI AI SUNUCUSU
 * ============================================================================
 * - 4 haneli oda kodu ile gerçek zamanlı çoklu oda (Socket.io)
 * - Başkan / Tahminci rol koruması (kapalı kart renkleri tahmincilere gönderilmez)
 * - Sunucu saati senkronlu süre takibi (süre bitince otomatik tur geçmez)
 * - Güvenli /api/ai-words ucu (GEMINI_API_KEY sadece Render ortam değişkeninde kalır)
 * - Tek dosyalık kod_adi.html (veya index.html) arayüzünü doğrudan sunar
 */

const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(express.json({ limit: '1mb' }));

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = 'gemini-3-flash-preview';

// ============================================================================
// 1. VARSAYILAN TÜRKÇE KELİME HAVUZU & HAZIR KONU DESTELERİ
// ============================================================================
const TURKISH_WORDS = [
  "ANKARA", "İSTANBUL", "İZMİR", "BOĞAZ", "KAPADOKYA", "GALATA", "KAHVE", "ÇAY", "SİMİT", "BAKLAVA",
  "KEBAP", "DÖNER", "LAHMACUN", "AYRAN", "TAVLA", "OKEY", "FUTBOL", "KALECİ", "HAKEM", "STADYUM",
  "GOL", "PENALTI", "BASKETBOL", "VOLEYBOL", "YÜZME", "SATRANÇ", "PİYON", "VEZİR", "ŞAH", "KALE",
  "KÖPRÜ", "TÜNEL", "METRO", "TRAMVAY", "VAPUR", "UÇAK", "HELİKOPTER", "ROKET", "UYDU", "GEZEGEN",
  "MARS", "GÜNEŞ", "AY", "YILDIZ", "GALAKSİ", "KARA DELİK", "ASTRONOT", "TELESKOP", "MİKROSKOP", "ATOM",
  "ELEKTRON", "MIKNATIS", "PİL", "ELEKTRİK", "LAZER", "ROBOT", "YAPAY ZEKA", "ALGORİTMA", "KLAVYE", "EKRAN",
  "FARE", "ŞİFRE", "VİRÜS", "BULUT", "İNTERNET", "RADYO", "TELEVİZYON", "SİNEMA", "TİYATRO", "SAHNE",
  "PERDE", "KAMERA", "SENARYO", "YÖNETMEN", "OSKAR", "MÜZİK", "GİTAR", "PİYANO", "KEMAN", "DAVUL",
  "BAĞLAMA", "NEY", "ORKESTRA", "KONSER", "NOTA", "RİTİM", "ŞARKI", "ROMAN", "ŞİİR", "MASAL",
  "KÜTÜPHANE", "SÖZLÜK", "GAZETE", "DERGİ", "MEKTUP", "POSTA", "PUL", "ZARF", "KALEM", "DEFTER",
  "SİLGİ", "CETVEL", "PERGEL", "HARİTA", "PUSULA", "DÜRBÜN", "ÇADIR", "KAMP", "ATEŞ", "KIVILCIM",
  "DUMAN", "KÜL", "ORMAN", "AĞAÇ", "YAPRAK", "KÖK", "DAL", "ÇİÇEK", "GÜL", "LALE",
  "PAPATYA", "KAKTÜS", "MANTAR", "TOHUM", "MEYVE", "ELMA", "ARMUT", "KİRAZ", "ÇİLEK", "KARPUZ",
  "LİMON", "PORTAKAL", "MUZ", "ÜZÜM", "ZEYTİN", "CEVİZ", "FINDIK", "FISTIK", "BAL", "PEYNİR",
  "EKMEK", "UN", "TUZ", "ŞEKER", "BİBER", "SARIMSAK", "SOĞAN", "DOMATES", "PATATES", "ÇORBA",
  "ASLAN", "KAPLAN", "KURT", "AYI", "TİLKİ", "GEYİK", "FİL", "ZÜRAFA", "MAYMUN", "PENGUEN",
  "KARTAL", "ŞAHİN", "BAYKUŞ", "PAPAĞAN", "MARTI", "KEDİ", "KÖPEK", "AT", "EŞEK", "DEVE",
  "KÖPEKBALIĞI", "BALİNA", "YUNUS", "AHTAPOT", "YENGEÇ", "KAPLUMBAĞA", "YILAN", "TİMSAH", "KURBAĞA", "KELEBEK",
  "ARI", "KARINCA", "ÖRÜMCEK", "AKREP", "DİNOZOR", "EJDERHA", "VAMPİR", "HAYALET", "CADI", "BÜYÜCÜ",
  "ŞÖVALYE", "KORSAN", "NİNJA", "SAMURAY", "AJAN", "DEDEKTİF", "HIRSIZ", "POLİS", "ASKER", "PİLOT",
  "KAPTAN", "DOKTOR", "HEMŞİRE", "AVUKAT", "HAKİM", "ÖĞRETMEN", "MÜHENDİS", "MİMAR", "RESSAM", "HEYKEL",
  "AŞÇI", "TERZİ", "BERBER", "KASAP", "MANAV", "BAKKAL", "BANKA", "ALTIN", "GÜMÜŞ", "ELMAS",
  "YAKUT", "ZÜMRÜT", "İNCİ", "TAÇ", "YÜZÜK", "KOLYE", "SAAT", "GÖZLÜK", "ŞAPKA", "ŞEMSİYE",
  "ÇANTA", "BAVUL", "ANAHTAR", "KİLİT", "KASA", "AYNA", "LAMBA", "MUM", "FENER", "HALI",
  "YASTIK", "YORGAN", "KOLTUK", "MASA", "SANDALYE", "DOLAP", "PENCERE", "KAPI", "BALKON", "ÇATI",
  "BACA", "MERDİVEN", "ASANSÖR", "HAVUZ", "PLAJ", "DENİZ", "OKYANUS", "DALGA", "ADA", "LİMAN",
  "DENİZ FENERİ", "NEHİR", "ŞELALE", "GÖL", "DAĞ", "VOLKAN", "MAĞARA", "ÇÖL", "BUZUL", "KUTUP",
  "YAĞMUR", "KAR", "DOLU", "FIRTINA", "ŞİMŞEK", "GÖKKUŞAĞI", "SİS", "RÜZGAR", "DEPREM", "GÖLGE",
  "KERVAN", "SARAY", "KUBBE", "MİNARE", "HAMAM", "PAZAR", "TEZGAH", "TERAZİ", "FİNCAN", "TEPSİ",
  "ÇEKİÇ", "TESTERE", "TORNAVİDA", "ÇİVİ", "HALAT", "ZİNCİR", "KALKAN", "KILIÇ", "OK", "YAY"
];

// ============================================================================
// 2. YARDIMCI FONKSİYONLAR
// ============================================================================
function sanitizeText(str, maxLen = 20) {
  if (typeof str !== 'string') return '';
  return str.replace(/[.#$\/\[\]<>]/g, '').trim().slice(0, maxLen);
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRoomCode(existingRooms) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  let attempts = 0;
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    attempts++;
  } while (existingRooms.has(code) && attempts < 100);
  return code;
}

function buildBoardCards(customWords = null) {
  const startingTeam = Math.random() < 0.5 ? 'red' : 'blue';
  const secondTeam = startingTeam === 'red' ? 'blue' : 'red';

  let wordsPool = [];
  if (Array.isArray(customWords) && customWords.length >= 25) {
    wordsPool = shuffleArray(customWords).slice(0, 25);
  } else {
    wordsPool = shuffleArray(TURKISH_WORDS).slice(0, 25);
  }

  const colors = [
    ...Array(9).fill(startingTeam),
    ...Array(8).fill(secondTeam),
    ...Array(7).fill('neutral'),
    'black'
  ];
  const shuffledColors = shuffleArray(colors);

  const cards = wordsPool.map((word, idx) => ({
    index: idx,
    word: String(word).toLocaleUpperCase('tr-TR').slice(0, 22),
    color: shuffledColors[idx],
    revealed: false,
    revealedBy: null
  }));

  return { cards, startingTeam };
}

// ============================================================================
// 3. BELLEK İÇİ ODA YÖNETİMİ
// ============================================================================
/** @type {Map<string, object>} */
const rooms = new Map();
/** @type {Map<string, { roomCode: string, playerId: string }>} */
const socketToSession = new Map();
/** @type {Map<string, NodeJS.Timeout>} */
const disconnectTimers = new Map();

function createInitialRoom(roomCode, hostPlayer) {
  return {
    code: roomCode,
    status: 'lobby', // 'lobby' | 'playing' | 'ended'
    hostId: hostPlayer.id,
    createdAt: Date.now(),
    players: [hostPlayer],
    settings: {
      clueDuration: 60,
      guessDuration: 60,
      bonusGuess: false
    },
    deck: {
      words: null,
      sourceLabel: '🎲 Rastgele Deste'
    },
    game: null
  };
}

function getTeamCounts(cards) {
  let redLeft = 0;
  let blueLeft = 0;
  for (const c of cards) {
    if (!c.revealed) {
      if (c.color === 'red') redLeft++;
      if (c.color === 'blue') blueLeft++;
    }
  }
  return { redLeft, blueLeft };
}

/**
 * Her oyuncuya sadece yetkisi olduğu bilgileri gönderir:
 * - Oyun devam ederken tahminciler kapalı kartların renklerini göremez (hile önleme).
 * - Başkanlar ve oyun bittiğinde herkes tüm renkleri görür.
 */
function buildRoomPayloadForPlayer(room, playerId) {
  const player = room.players.find(p => p.id === playerId);
  const canSeeFullMap = Boolean(
    room.status === 'ended' || (player && player.isSpymaster)
  );

  let safeGame = null;
  if (room.game) {
    safeGame = {
      ...room.game,
      cards: room.game.cards.map(c => ({
        index: c.index,
        word: c.word,
        revealed: c.revealed,
        revealedBy: c.revealedBy,
        color: (c.revealed || canSeeFullMap) ? c.color : 'hidden'
      }))
    };
  }

  return {
    code: room.code,
    status: room.status,
    hostId: room.hostId,
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      team: p.team,
      isSpymaster: p.isSpymaster,
      connected: p.connected
    })),
    settings: room.settings,
    deck: {
      hasCustomWords: Boolean(room.deck.words),
      sourceLabel: room.deck.sourceLabel
    },
    game: safeGame,
    serverNow: Date.now()
  };
}

function broadcastRoom(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;

  for (const player of room.players) {
    if (player.socketId) {
      const targetSocket = io.sockets.sockets.get(player.socketId);
      if (targetSocket) {
        targetSocket.emit('room:state', buildRoomPayloadForPlayer(room, player.id));
      }
    }
  }
}

function startNewRoundInRoom(room) {
  const { cards, startingTeam } = buildBoardCards(room.deck.words);
  room.status = 'playing';
  room.game = {
    cards,
    startingTeam,
    currentTurn: startingTeam,
    phase: 'clue', // 'clue' | 'guess'
    phaseStartedAt: Date.now(),
    currentClue: null,
    guessesRemaining: 0,
    clueHistory: [],
    winner: null,
    winReason: '',
    lastEvent: null
  };
}

function switchTurnInRoom(room) {
  if (!room.game) return;
  room.game.currentTurn = room.game.currentTurn === 'red' ? 'blue' : 'red';
  room.game.phase = 'clue';
  room.game.phaseStartedAt = Date.now();
  room.game.currentClue = null;
  room.game.guessesRemaining = 0;
}

// Periyodik eski/boş oda temizliği (her 15 dakikada bir)
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const anyConnected = room.players.some(p => p.connected);
    if (!anyConnected && now - room.createdAt > 1000 * 60 * 30) {
      rooms.delete(code);
    }
  }
}, 1000 * 60 * 15);

// ============================================================================
// 4. HTTP ROTALARI (STATİK HTML + SAĞLIK + GEMINI AI 25 KELİME ÜRETİCİ)
// ============================================================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    activeRooms: rooms.size,
    aiEnabled: Boolean(GEMINI_API_KEY)
  });
});

/**
 * Gemini API ile temaya uygun 25 Türkçe kelime üretir.
 * GEMINI_API_KEY Render Environment Variables üzerinden okunur.
 */
app.post('/api/ai-words', async (req, res) => {
  const rawTheme = typeof req.body?.theme === 'string' ? req.body.theme.trim() : '';
  const theme = rawTheme.slice(0, 50);

  if (!theme) {
    return res.status(400).json({ error: 'Lütfen geçerli bir konu yazın.' });
  }

  if (!GEMINI_API_KEY) {
    return res.json({
      error: 'NO_API_KEY',
      message: 'Render ortam değişkenlerine GEMINI_API_KEY eklenmemiş.'
    });
  }

  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const prompt = `Codenames (Kod Adı) oyunu için "${theme}" temasına uygun tam 25 adet benzersiz, akılda kalıcı, tercihen tek kelimelik (en fazla 2 kelimelik) Türkçe kelime veya kavram üret. Hepsi BÜYÜK HARF olsun, noktalama işareti içermesin.`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          words: {
            type: 'ARRAY',
            items: { type: 'STRING' }
          }
        },
        required: ['words']
      }
    }
  };

  // Exponential backoff ile 3 deneme
  const delays = [1000, 2000, 4000];
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        if ((response.status === 429 || response.status >= 500) && attempt < delays.length) {
          await new Promise(r => setTimeout(r, delays[attempt]));
          continue;
        }
        return res.status(502).json({ error: `Gemini API hatası (${response.status})` });
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        return res.status(502).json({ error: 'Yapay zekadan boş yanıt döndü.' });
      }

      const parsed = JSON.parse(rawText);
      const list = Array.isArray(parsed?.words) ? parsed.words : [];

      const uniqueWords = [];
      const seen = new Set();
      for (const w of list) {
        const clean = String(w || '')
          .replace(/[^a-zA-ZçÇğĞıİöÖşŞüÜ0-9\s-]/g, '')
          .trim()
          .toLocaleUpperCase('tr-TR')
          .slice(0, 22);
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          uniqueWords.push(clean);
        }
        if (uniqueWords.length === 25) break;
      }

      // Eksik kalırsa varsayılan Türkçe havuzdan tamamla
      if (uniqueWords.length < 25) {
        for (const fallbackWord of shuffleArray(TURKISH_WORDS)) {
          if (!seen.has(fallbackWord)) {
            seen.add(fallbackWord);
            uniqueWords.push(fallbackWord);
          }
          if (uniqueWords.length === 25) break;
        }
      }

      return res.json({ words: uniqueWords, source: 'ai' });
    } catch (err) {
      if (attempt < delays.length) {
        await new Promise(r => setTimeout(r, delays[attempt]));
        continue;
      }
      return res.status(500).json({ error: 'Yapay zeka sunucusuna ulaşılamadı.' });
    }
  }
});

// Ana sayfada kod_adi.html (veya kullanıcı adını değiştirdiyse index.html) dosyasını sun
app.get('/', (req, res) => {
  const kodAdiPath = path.join(__dirname, 'kod_adi.html');
  const indexPath = path.join(__dirname, 'index.html');
  if (fs.existsSync(kodAdiPath)) {
    return res.sendFile(kodAdiPath);
  }
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  return res.status(404).send('kod_adi.html veya index.html bulunamadı!');
});

// ============================================================================
// 5. SOCKET.IO GERÇEK ZAMANLI OYUN OLAYLARI
// ============================================================================
io.on('connection', (socket) => {
  // Yeni oda oluştur
  socket.on('room:create', ({ playerName, playerId }, ack) => {
    try {
      const cleanName = sanitizeText(playerName, 20) || 'Oyuncu';
      const pid = sanitizeText(playerId, 40) || `p_${socket.id}`;
      const roomCode = generateRoomCode(rooms);

      const hostPlayer = {
        id: pid,
        socketId: socket.id,
        name: cleanName,
        team: 'red',
        isSpymaster: false,
        connected: true
      };

      const room = createInitialRoom(roomCode, hostPlayer);
      rooms.set(roomCode, room);
      socketToSession.set(socket.id, { roomCode, playerId: pid });
      socket.join(roomCode);

      if (typeof ack === 'function') {
        ack({ ok: true, roomCode, playerId: pid });
      }
      broadcastRoom(roomCode);
    } catch (e) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Oda oluşturulamadı.' });
    }
  });

  // Mevcut odaya katıl (veya kopan bağlantıyla geri dön)
  socket.on('room:join', ({ roomCode, playerName, playerId }, ack) => {
    try {
      const code = sanitizeText(String(roomCode || '').toUpperCase(), 6);
      const room = rooms.get(code);
      if (!room) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Bu oda kodu bulunamadı!' });
        return;
      }

      const cleanName = sanitizeText(playerName, 20) || 'Oyuncu';
      const pid = sanitizeText(playerId, 40) || `p_${socket.id}`;

      // Daha önce odada olan oyuncu yeniden bağlanıyorsa
      const existing = room.players.find(p => p.id === pid);
      if (existing) {
        const timerKey = `${code}:${pid}`;
        if (disconnectTimers.has(timerKey)) {
          clearTimeout(disconnectTimers.get(timerKey));
          disconnectTimers.delete(timerKey);
        }
        existing.socketId = socket.id;
        existing.connected = true;
        if (cleanName) existing.name = cleanName;
      } else {
        // Dengeli takım ataması
        const redCount = room.players.filter(p => p.team === 'red').length;
        const blueCount = room.players.filter(p => p.team === 'blue').length;
        const assignedTeam = redCount <= blueCount ? 'red' : 'blue';

        room.players.push({
          id: pid,
          socketId: socket.id,
          name: cleanName,
          team: assignedTeam,
          isSpymaster: false,
          connected: true
        });
      }

      socketToSession.set(socket.id, { roomCode: code, playerId: pid });
      socket.join(code);

      if (typeof ack === 'function') {
        ack({ ok: true, roomCode: code, playerId: pid });
      }
      broadcastRoom(code);
    } catch (e) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Odaya katılınamadı.' });
    }
  });

  // Lobide isim değiştir
  socket.on('lobby:updateName', ({ name }) => {
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room) return;

    const cleanName = sanitizeText(name, 20);
    if (!cleanName) return;

    const player = room.players.find(p => p.id === sess.playerId);
    if (!player) return;
    player.name = cleanName;
    broadcastRoom(sess.roomCode);
  });

  // Lobide takım değiştir
  socket.on('lobby:switchTeam', ({ team }) => {
    if (team !== 'red' && team !== 'blue') return;
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room || room.status !== 'lobby') return;

    const player = room.players.find(p => p.id === sess.playerId);
    if (!player) return;

    player.team = team;
    player.isSpymaster = false;
    broadcastRoom(sess.roomCode);
  });

  // Lobide Başkan seç / kaldır (Her takımda en fazla 1 Başkan)
  socket.on('lobby:toggleSpymaster', ({ targetPlayerId }) => {
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room || room.status !== 'lobby') return;

    const target = room.players.find(p => p.id === targetPlayerId);
    if (!target) return;

    const willBeSpy = !target.isSpymaster;
    for (const p of room.players) {
      if (p.team === target.team) {
        p.isSpymaster = (p.id === target.id) ? willBeSpy : false;
      }
    }
    broadcastRoom(sess.roomCode);
  });

  // Oyun ayarlarını güncelle
  socket.on('room:updateSettings', ({ clueDuration, guessDuration, bonusGuess }) => {
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room) return;

    const cDur = Math.min(600, Math.max(10, parseInt(clueDuration, 10) || 60));
    const gDur = Math.min(600, Math.max(10, parseInt(guessDuration, 10) || 60));
    room.settings = {
      clueDuration: cDur,
      guessDuration: gDur,
      bonusGuess: Boolean(bonusGuess)
    };
    broadcastRoom(sess.roomCode);
  });

  // Kelime destesini değiştir (Rastgele / Hazır Konu / AI 25 Kelime)
  socket.on('room:setDeck', ({ words, sourceLabel, applyToActiveGame }) => {
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room) return;

    if (Array.isArray(words) && words.length >= 25) {
      room.deck.words = words.slice(0, 25).map(w => String(w).toLocaleUpperCase('tr-TR').slice(0, 22));
      room.deck.sourceLabel = sanitizeText(sourceLabel, 40) || '🤖 AI Destesi';
    } else {
      room.deck.words = null;
      room.deck.sourceLabel = '🎲 Rastgele Deste';
    }

    if (applyToActiveGame && (room.status === 'playing' || room.status === 'ended')) {
      startNewRoundInRoom(room);
    }
    broadcastRoom(sess.roomCode);
  });

  // Oyunu başlat
  socket.on('game:start', (_, ack) => {
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room) return;

    const redSpy = room.players.find(p => p.team === 'red' && p.isSpymaster);
    const blueSpy = room.players.find(p => p.team === 'blue' && p.isSpymaster);
    if (!redSpy || !blueSpy) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: 'Her iki takımda da 1\'er 👑 Başkan seçilmelidir!' });
      }
      return;
    }

    startNewRoundInRoom(room);
    if (typeof ack === 'function') ack({ ok: true });
    broadcastRoom(sess.roomCode);
  });

  // Başkan ipucu verir
  socket.on('game:submitClue', ({ word, count }, ack) => {
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room || room.status !== 'playing' || !room.game) return;

    const player = room.players.find(p => p.id === sess.playerId);
    if (!player || !player.isSpymaster || player.team !== room.game.currentTurn) {
      if (typeof ack === 'function') ack({ ok: false, error: 'İpucu verme yetkin yok!' });
      return;
    }
    if (room.game.phase !== 'clue') return;

    const cleanWord = sanitizeText(String(word || '').replace(/\s+/g, ''), 24).toLocaleUpperCase('tr-TR');
    const num = Math.min(9, Math.max(1, parseInt(count, 10) || 1));
    if (!cleanWord) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Tek kelimelik geçerli bir ipucu yaz!' });
      return;
    }

    const clueObj = {
      team: room.game.currentTurn,
      word: cleanWord,
      count: num,
      by: player.name,
      timestamp: Date.now()
    };

    room.game.currentClue = clueObj;
    room.game.clueHistory.push(clueObj);
    room.game.phase = 'guess';
    room.game.phaseStartedAt = Date.now();
    room.game.guessesRemaining = num + (room.settings.bonusGuess ? 1 : 0);

    if (typeof ack === 'function') ack({ ok: true });
    broadcastRoom(sess.roomCode);
  });

  // Tahminci kart açar
  socket.on('game:revealCard', ({ index }, ack) => {
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room || room.status !== 'playing' || !room.game) return;

    const player = room.players.find(p => p.id === sess.playerId);
    if (!player || player.isSpymaster || player.team !== room.game.currentTurn) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Şu an sadece sıradaki takımın tahmincileri kart açabilir!' });
      return;
    }
    if (room.game.phase !== 'guess') return;

    const card = room.game.cards[index];
    if (!card || card.revealed) return;

    const activeTeam = room.game.currentTurn;
    const opponentTeam = activeTeam === 'red' ? 'blue' : 'red';

    card.revealed = true;
    card.revealedBy = activeTeam;

    const { redLeft, blueLeft } = getTeamCounts(room.game.cards);

    if (card.color === 'black') {
      room.status = 'ended';
      room.game.winner = opponentTeam;
      room.game.winReason = `${activeTeam === 'red' ? '🔴 GERİZEKALILAR' : '🔵 ZEKALILAR'} siyah kartı (${card.word}) açtığı için anında kaybetti!`;
      room.game.lastEvent = {
        id: Date.now(),
        type: 'black',
        cardWord: card.word,
        actorTeam: activeTeam
      };
    } else if (card.color === 'neutral') {
      room.game.lastEvent = {
        id: Date.now(),
        type: 'neutral',
        cardWord: card.word,
        actorTeam: activeTeam
      };
      switchTurnInRoom(room);
    } else if (card.color === opponentTeam) {
      room.game.lastEvent = {
        id: Date.now(),
        type: 'opponent',
        cardWord: card.word,
        actorTeam: activeTeam
      };
      if ((opponentTeam === 'red' && redLeft === 0) || (opponentTeam === 'blue' && blueLeft === 0)) {
        room.status = 'ended';
        room.game.winner = opponentTeam;
        room.game.winReason = `${opponentTeam === 'red' ? '🔴 GERİZEKALILAR' : '🔵 ZEKALILAR'} tüm kartları tamamlandığı için kazandı!`;
      } else {
        switchTurnInRoom(room);
      }
    } else {
      // Kendi takımının doğru kartı
      room.game.guessesRemaining = Math.max(0, room.game.guessesRemaining - 1);
      if ((activeTeam === 'red' && redLeft === 0) || (activeTeam === 'blue' && blueLeft === 0)) {
        room.status = 'ended';
        room.game.winner = activeTeam;
        room.game.winReason = `${activeTeam === 'red' ? '🔴 GERİZEKALILAR' : '🔵 ZEKALILAR'} kendi tüm kartlarını başarıyla buldu!`;
      } else if (room.game.guessesRemaining <= 0) {
        switchTurnInRoom(room);
      }
    }

    if (typeof ack === 'function') ack({ ok: true });
    broadcastRoom(sess.roomCode);
  });

  // Turu erken geç (⏭️ Turu Geç)
  socket.on('game:passTurn', () => {
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room || room.status !== 'playing' || !room.game) return;

    const player = room.players.find(p => p.id === sess.playerId);
    if (!player || player.team !== room.game.currentTurn) return;

    // Tahmin aşamasında tahminciler (veya süre bittiyse takım oyuncusu) turu geçebilir
    if (room.game.phase === 'guess' || !player.isSpymaster || room.game.phase === 'clue') {
      switchTurnInRoom(room);
      broadcastRoom(sess.roomCode);
    }
  });

  // Yeni el başlat
  socket.on('game:newRound', () => {
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room) return;

    startNewRoundInRoom(room);
    broadcastRoom(sess.roomCode);
  });

  // Lobiye dön
  socket.on('game:returnToLobby', () => {
    const sess = socketToSession.get(socket.id);
    if (!sess) return;
    const room = rooms.get(sess.roomCode);
    if (!room) return;

    room.status = 'lobby';
    room.game = null;
    broadcastRoom(sess.roomCode);
  });

  // Odadan isteyerek ayrıl
  socket.on('room:leave', () => {
    handlePlayerLeave(socket, true);
  });

  // Bağlantı koptuğunda 45 sn bekle (ekran kilidi/yenileme koruması)
  socket.on('disconnect', () => {
    handlePlayerLeave(socket, false);
  });
});

function handlePlayerLeave(socket, immediate) {
  const sess = socketToSession.get(socket.id);
  if (!sess) return;
  socketToSession.delete(socket.id);

  const { roomCode, playerId } = sess;
  const room = rooms.get(roomCode);
  if (!room) return;

  const player = room.players.find(p => p.id === playerId);
  if (!player) return;

  socket.leave(roomCode);

  const removeNow = () => {
    const currentRoom = rooms.get(roomCode);
    if (!currentRoom) return;
    currentRoom.players = currentRoom.players.filter(p => p.id !== playerId);
    if (currentRoom.players.length === 0) {
      rooms.delete(roomCode);
      return;
    }
    if (currentRoom.hostId === playerId) {
      currentRoom.hostId = currentRoom.players[0].id;
    }
    broadcastRoom(roomCode);
  };

  if (immediate) {
    removeNow();
  } else {
    player.connected = false;
    player.socketId = null;
    broadcastRoom(roomCode);

    const timerKey = `${roomCode}:${playerId}`;
    if (disconnectTimers.has(timerKey)) {
      clearTimeout(disconnectTimers.get(timerKey));
    }
    const timer = setTimeout(() => {
      disconnectTimers.delete(timerKey);
      const latestRoom = rooms.get(roomCode);
      if (!latestRoom) return;
      const latestPlayer = latestRoom.players.find(p => p.id === playerId);
      if (latestPlayer && !latestPlayer.connected) {
        removeNow();
      }
    }, 45000);
    disconnectTimers.set(timerKey, timer);
  }
}

server.listen(PORT, () => {
  console.log(`🚀 Kod Adı (Codenames) sunucusu http://localhost:${PORT} adresinde çalışıyor!`);
  console.log(`🤖 Gemini AI Durumu: ${GEMINI_API_KEY ? 'AKTİF' : 'PASİF (GEMINI_API_KEY eklenmemiş)'}`);
});
