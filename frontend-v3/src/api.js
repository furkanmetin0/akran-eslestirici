// Backend ile konuşan tek dosya. Uçların açıklaması: backend-v3/API.md
export const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8001/api'

// Öğretmen PIN'i (backend'de OGRETMEN_PIN tanımlıysa öğrenci eklemek/silmek ister).
// Yalnızca bu sekme açıkken saklanır.
export const ogretmenPin = {
  oku: () => sessionStorage.getItem('ogretmenPin') || '',
  yaz: (pin) => sessionStorage.setItem('ogretmenPin', pin),
}

async function istek(yol, { method = 'GET', body, pin } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (pin && ogretmenPin.oku()) headers['X-Ogretmen-Pin'] = ogretmenPin.oku()
  let yanit
  try {
    yanit = await fetch(API_URL + yol, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Sunucuya ulaşılamadı. Backend çalışıyor mu? (uvicorn main:app --reload)')
  }
  const veri = await yanit.json().catch(() => ({}))
  if (!yanit.ok) {
    const d = veri.detail
    const hata = new Error(
      typeof d === 'string' ? d : Array.isArray(d) ? 'Bilgileri kontrol edin.' : 'Bir şey ters gitti. Tekrar deneyebilirsin.',
    )
    hata.durum = yanit.status
    throw hata
  }
  return veri
}

const get = (yol) => istek(yol)
const post = (yol, body = {}) => istek(yol, { method: 'POST', body })
const put = (yol, body = {}) => istek(yol, { method: 'PUT', body })

export const api = {
  // ortak
  saglik: () => get('/health'),
  sifirla: () => post('/reset'),
  sinif: () => get('/class'),
  konu: () => get('/topic'),
  teshis: (ogrenci_id, cevaplar) => post('/diagnose', { ogrenci_id, cevaplar }),

  // öğrenci
  ogrenci: (id) => get(`/students/${id}`),
  tercihKaydet: (id, tercih) => put(`/students/${id}/preferences`, tercih),
  hazirim: (id, hazirim = true) => put(`/students/${id}/ready`, { hazirim }),

  // ısınma ve alıştırma
  asamalar: () => get('/warmup/stages'),
  akranRehberi: () => get('/warmup/peer-guide'),
  oyunlar: (tema) => get('/warmup/games' + (tema ? `?tema=${tema}` : '')),
  checkin: (duygu) => post('/warmup/checkin', { duygu }),
  prova: (ogrenci_id, adim, metin) => post('/warmup/rehearsal', { ogrenci_id, adim, metin }),
  yolHaritasi: (id) => get(`/warmup/${id}/roadmap`),
  bugun: (id) => get(`/warmup/${id}/today`),
  asamaDegistir: (id, asama) => put(`/warmup/${id}/stage`, { asama }),

  // oturumlar
  oturumAc: (ogrenci_a, ogrenci_b, tip) => post('/sessions', { ogrenci_a, ogrenci_b, ...(tip ? { tip } : {}) }),
  oturum: (oid, ogrenci) => get(`/sessions/${oid}?ogrenci=${ogrenci}`),
  hamle: (oid, ogrenci, tur, deger) => post(`/sessions/${oid}`, { ogrenci, tur, ...(deger !== undefined ? { deger } : {}) }),

  // eşleştirme ve yapay zekâ
  eslestir: (ogrenci_id) => post('/match', ogrenci_id ? { ogrenci_id } : {}),
  eslesmeKurallari: () => get('/match/rules'),
  tanidikAkranlar: (id, aktif, tanidik_akranlar) => put(`/students/${id}/familiar-peers`, { aktif, tanidik_akranlar }),
  kopruKarti: (ogrenci_a, ogrenci_b) => post('/bridge-card', { ogrenci_a, ogrenci_b }),

  // öğretmen
  ogretmenOzeti: () => get('/teacher/overview'),
  oneriKarari: (oneri_id, karar) => post(`/teacher/suggestions/${oneri_id}`, { karar }),
  ogrenciEkle: (ogrenci) => istek('/teacher/students', { method: 'POST', body: ogrenci, pin: true }),
  ogrenciAdi: (id, ad) => istek(`/teacher/students/${id}`, { method: 'PATCH', body: { ad }, pin: true }),
  ogrenciSil: (id) => istek(`/teacher/students/${id}`, { method: 'DELETE', pin: true }),
}

// İki panel aynı tarayıcıda açıldığında aynı oturuma katılsın diye
// ikilinin son oturum kimliği burada tutulur (backend'de "öğrencinin oturumları" ucu yok).
const anahtar = (a, b) => 'oturum:' + [a, b].sort().join('-')
export const sonOturum = {
  oku: (a, b) => localStorage.getItem(anahtar(a, b)),
  yaz: (a, b, oid) => localStorage.setItem(anahtar(a, b), oid),
  sil: (a, b) => localStorage.removeItem(anahtar(a, b)),
}

// Varsa ikilinin bitmemiş oturumuna katılır, yoksa yenisini açar.
export async function oturumaKatil(ben, es, tip) {
  const eski = sonOturum.oku(ben, es)
  if (eski) {
    try {
      const o = await api.oturum(eski, ben)
      if (!o.bitti && (!tip || o.tip === tip)) return o.id
    } catch {
      /* sunucu sıfırlanmış olabilir, yenisini açarız */
    }
  }
  const yeni = await api.oturumAc(ben, es, tip)
  sonOturum.yaz(ben, es, yeni.id)
  return yeni.id
}
