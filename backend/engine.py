"""KöprüAçık eşleştirme motoru. Saf Python, FastAPI'den bağımsız; tek başına test edilebilir."""

from itertools import combinations

GAP = 0.5  # skor < 0.5   -> açık
STRENGTH = 0.75  # skor >= 0.75 -> güçlü
KARSILIKLI_BONUS = 0.5  # iki yönlü çift: ikisi de hem öğrenir hem öğretir
ANLATICI_BONUS = 0.3  # kademeli öğrencinin öğreten olduğu çifti öne al
DONUSUM_CEZASI = 0.25  # kademeli öğrencinin son eşi: eşit güçteki adaylar arasında dönüşüm
ILK_ARKADAS_BONUS = 1.0  # Aşama 3: öğretmenin seçtiği ilk yeni arkadaş önce gelir


def gaps(skorlar):
    return {a for a, s in skorlar.items() if s < GAP}


def strengths(skorlar):
    return {a for a, s in skorlar.items() if s >= STRENGTH}


def diagnose(sorular, cevaplar):
    """Adım skoru = o adımdaki doğru oranı (0.0-1.0). cevaplar: {soru_id: secilen_index}."""
    toplam, dogru = {}, {}
    for q in sorular:
        a = q["adim"]
        toplam[a] = toplam.get(a, 0) + 1
        if cevaplar.get(q["id"]) == q["dogru"]:
            dogru[a] = dogru.get(a, 0) + 1
    return {a: round(dogru.get(a, 0) / n, 2) for a, n in toplam.items()}


def kademeli(o):
    """Aşama 0-2'deki kademeli programdaki öğrenci mi?"""
    kp = o.get("kademeli_program") or {}
    return bool(kp.get("aktif")) and kp.get("asama", 3) <= 2


def kesifte(o):
    """Aşama 0 (Keşif): öğrenci henüz akranla eşleşmez, akışı ve ekranı tanır."""
    kp = o.get("kademeli_program") or {}
    return bool(kp.get("aktif")) and kp.get("asama", 3) == 0


def isinmada(o):
    kp = o.get("kademeli_program") or {}
    return bool(kp.get("aktif")) and kp.get("asama", 3) == 1


def ilk_yeni_arkadas(A, B):
    """Sınıfa açılan (Aşama 3) öğrenci ile öğretmenin onun için seçtiği ilk yeni arkadaş mı?"""
    for K, P in ((A, B), (B, A)):
        kp = K.get("kademeli_program") or {}
        if kp.get("aktif") and kp.get("asama") == 3 and kp.get("ilk_yeni_arkadas") == P["id"]:
            return True
    return False


def izinli(A, B):
    """Tanıdık akran kuralı: kademeli öğrenci yalnızca tanıdık akranlarıyla eşleşir."""
    if kademeli(A) and B["id"] not in A["kademeli_program"]["tanidik_akranlar"]:
        return False
    if kademeli(B) and A["id"] not in B["kademeli_program"]["tanidik_akranlar"]:
        return False
    return True


def cift_skoru(A, B):
    """A'nın açığında B güçlüyse (ve tersi) skor artar. Döner: (skor, a_ogrenir, b_ogrenir)."""
    sa, sb = A["skorlar"], B["skorlar"]
    a_ogrenir = sorted(gaps(sa) & strengths(sb))  # B, A'ya anlatır
    b_ogrenir = sorted(gaps(sb) & strengths(sa))  # A, B'ye anlatır
    skor = sum(sb[x] - sa[x] for x in a_ogrenir) + sum(sa[x] - sb[x] for x in b_ogrenir)
    if a_ogrenir and b_ogrenir:
        skor += KARSILIKLI_BONUS
    if (kademeli(A) and b_ogrenir) or (kademeli(B) and a_ogrenir):
        skor += ANLATICI_BONUS
    return round(skor, 2), a_ogrenir, b_ogrenir


def _odak(A, B, a_ogrenir, b_ogrenir, dinlemek_isteyen=frozenset()):
    """Uzman istasyonunda işlenecek adım.

    Kademeli öğrenci öğretebiliyorsa onun güçlü adımı seçilir.
    Anlatıcılık bir davettir: "önce dinlemek istiyorum" diyen öğrenci, başka yön
    varsa (iki yönlü eşleşme) bu tur öğrenen olur.
    """
    adaylar = [
        {
            "adim": x,
            "anlatan": B["id"],
            "ogrenen": A["id"],
            "fark": B["skorlar"][x] - A["skorlar"][x],
        }
        for x in a_ogrenir
    ]
    adaylar += [
        {
            "adim": x,
            "anlatan": A["id"],
            "ogrenen": B["id"],
            "fark": A["skorlar"][x] - B["skorlar"][x],
        }
        for x in b_ogrenir
    ]
    if not adaylar:
        return None
    dinleyen = [d for d in adaylar if d["anlatan"] not in dinlemek_isteyen]
    adaylar = dinleyen or adaylar
    kademeli_ids = {o["id"] for o in (A, B) if kademeli(o)}
    adaylar.sort(key=lambda d: (d["anlatan"] in kademeli_ids, d["fark"]), reverse=True)
    d = adaylar[0]
    return {"adim": d["adim"], "anlatan": d["anlatan"], "ogrenen": d["ogrenen"]}


def _yonelme(ad):
    """Türkçe yönelme eki: Deniz'e, Ada'ya, Baran'a, Elif'e."""
    sesliler = [h for h in ad.lower() if h in "aıoueiöü"]
    ek = "a" if sesliler and sesliler[-1] in "aıou" else "e"
    return f"{ad}'{'y' if ad[-1].lower() in 'aıoueiöü' else ''}{ek}"


def _da(ad):
    sesliler = [h for h in ad.lower() if h in "aıoueiöü"]
    return "da" if sesliler and sesliler[-1] in "aıou" else "de"


def _adimlar(xs, adim_adlari):
    return ", ".join(adim_adlari[x] for x in xs) + (" adımlarını" if len(xs) > 1 else " adımını")


def _neden(A, B, a_ogrenir, b_ogrenir, adim_adlari):
    p = []
    if a_ogrenir:
        p.append(f"{B['ad']}, {_yonelme(A['ad'])} {_adimlar(a_ogrenir, adim_adlari)} anlatabilir")
    if b_ogrenir:
        p.append(
            f"{A['ad']} {_da(A['ad'])} {_yonelme(B['ad'])} "
            f"{_adimlar(b_ogrenir, adim_adlari)} anlatabilir"
        )
    return "; ".join(p) + "." if p else "Tamamlayıcı açık bulunamadı."


def _oturum_tipi(A, B):
    for o in (A, B):
        if kademeli(o) and o["kademeli_program"]["asama"] == 1:
            return "isinma"
    return "uzman_istasyonu"


def _son_eslesme(x, y, gecmis):
    """x ile y'nin geçmişte en son birlikte çalıştığı sıra (hiç çalışmadılarsa -1)."""
    for i in range(len(gecmis) - 1, -1, -1):
        if set(gecmis[i]) == {x, y}:
            return i
    return -1


def _son_es(x, gecmis):
    for a, b in reversed(gecmis):
        if x in (a, b):
            return b if a == x else a
    return None


def _donusum(A, B, skor, gecmis):
    """Tanıdık akran grubunda dönüşüm (hep aynı yardımsever akran kullanılmasın).

    Aşama 1 (ısınma, akademik yük yok): sıra en uzun süredir birlikte çalışılmayan
    tanıdık akrandadır; skor yalnızca bu sırayı yansıtır.
    Aşama 2: tamamlayıcılık skoru korunur, kademeli öğrencinin son eşine küçük ceza.
    Döner: (skor, not | None)
    """
    if not gecmis:
        return skor, None
    for K, P in ((A, B), (B, A)):
        if isinmada(K):
            son = _son_eslesme(K["id"], P["id"], gecmis)
            uzaklik = len(gecmis) - son if son >= 0 else len(gecmis) + 1
            return round(1 + uzaklik / (len(gecmis) + 1), 2), (
                f"Tanıdık akran grubunda dönüşüm: bu kez {P['ad']}."
            )
        if kademeli(K) and _son_es(K["id"], gecmis) == P["id"]:
            return round(skor - DONUSUM_CEZASI, 2), None
    return skor, None


def tum_ciftler(
    ogrenciler, adim_adlari, ogrenci_id=None, gecmis=None, dinlemek_isteyen=frozenset()
):
    """İzinli bütün çiftler, en iyiden kötüye.

    gecmis: biten oturumların ikilileri (eskiden yeniye); verilirse dönüşüm uygulanır.
    dinlemek_isteyen: anlatıcı davetini bu tur geri çeviren öğrenciler.
    Aşama 0'daki (Keşif) öğrenci eşleşmez.
    """
    sonuc = []
    for A, B in combinations(ogrenciler, 2):
        if ogrenci_id and ogrenci_id not in (A["id"], B["id"]):
            continue
        if kesifte(A) or kesifte(B) or not izinli(A, B):
            continue
        skor, a_og, b_og = cift_skoru(A, B)
        isinma = _oturum_tipi(A, B) == "isinma"
        if skor <= 0 and not isinma:
            continue
        skor, donusum_notu = _donusum(A, B, skor, gecmis or [])
        neden = _neden(A, B, a_og, b_og, adim_adlari)
        if ilk_yeni_arkadas(A, B):
            # Öğretmenin onayıyla seçilen ilk yeni arkadaş öne çıkar.
            skor = round(skor + ILK_ARKADAS_BONUS, 2)
            donusum_notu = "Öğretmenin seçtiği ilk yeni arkadaş."
        sonuc.append(
            {
                "ogrenci_a": A["id"],
                "ogrenci_b": B["id"],
                "skor": skor,
                "a_ogrenir": a_og,
                "b_ogrenir": b_og,
                "karsilikli": bool(a_og and b_og),
                "kademeli": kademeli(A) or kademeli(B),
                "oturum_tipi": _oturum_tipi(A, B),
                "odak": _odak(A, B, a_og, b_og, dinlemek_isteyen),
                "neden": f"{donusum_notu} {neden}" if donusum_notu else neden,
                "kontrol_eden": None,
            }
        )
    return sorted(sonuc, key=lambda m: m["skor"], reverse=True)


def sinif_eslestir(ogrenciler, adim_adlari, gecmis=None, dinlemek_isteyen=frozenset()):
    """Sınıfı bire bir eşleştirir (açgözlü). Kademeli öğrenciler önce eşleşir.
    Tek kalan öğrenci, kademeli olmayan en uygun ikiliye üçüncü kişi
    ('kontrol_eden') olarak eklenir.
    """
    by_id = {o["id"]: o for o in ogrenciler}
    ciftler = tum_ciftler(ogrenciler, adim_adlari, gecmis=gecmis, dinlemek_isteyen=dinlemek_isteyen)
    ciftler.sort(key=lambda m: (m["kademeli"], m["skor"]), reverse=True)
    kullanildi, secilen = set(), []
    for m in ciftler:
        if m["ogrenci_a"] in kullanildi or m["ogrenci_b"] in kullanildi:
            continue
        secilen.append(m)
        kullanildi |= {m["ogrenci_a"], m["ogrenci_b"]}
    kalan = [o for o in ogrenciler if o["id"] not in kullanildi and not kademeli(o)]
    # Keşif aşamasındaki öğrenci bilerek eşleşmez; "eşleşmeyen" listesinde görünür.
    for o in kalan:
        uygun = [m for m in secilen if not m["kademeli"] and m["kontrol_eden"] is None]
        if not uygun:
            break
        en_iyi = max(
            uygun,
            key=lambda m: (
                cift_skoru(o, by_id[m["ogrenci_a"]])[0] + cift_skoru(o, by_id[m["ogrenci_b"]])[0]
            ),
        )
        en_iyi["kontrol_eden"] = o["id"]
        kullanildi.add(o["id"])
    eslesmeyen = [o["id"] for o in ogrenciler if o["id"] not in kullanildi]
    return {"ciftler": secilen, "eslesmeyen": eslesmeyen}
