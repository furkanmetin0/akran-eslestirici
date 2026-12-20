import { api } from "../api";
import { OkIkon } from "../components/Icons";
import { Isiltilar } from "../components/Illustrations";
import { useKimlik } from "../giris/kimlik";
import { avatarRengi, type Sayfa } from "../sabitler";
import type { Sinif } from "../types";
import { usePolling } from "../usePolling";

/**
 * Arkadaşlarım: bugünkü eş ve sınıf arkadaşları.
 * Yalnızca güçlü olunan adımlar gösterilir; kimsenin eksiği arkadaşlarına görünmez.
 */
export function FriendsPage({ sinif, git }: { sinif: Sinif; git: (s: Sayfa) => void }) {
  const { ogrenciId: BEN } = useKimlik();
  const eslesme = usePolling(() => api.eslestir(BEN), 4000);
  const ben = sinif.ogrenciler.find((o) => o.id === BEN);
  const adimAdi = Object.fromEntries(sinif.adimlar.map((a) => [a.id, a.ad]));
  const tanidik = new Set(ben?.kademeli_program.tanidik_akranlar ?? []);

  const cift = eslesme.veri?.ciftler[0];
  const esId = cift ? (cift.ogrenci_a === BEN ? cift.ogrenci_b : cift.ogrenci_a) : null;
  const es = sinif.ogrenciler.find((o) => o.id === esId);
  const digerleri = sinif.ogrenciler.filter((o) => o.id !== BEN && o.id !== esId);

  const guclu = (id: string) =>
    (sinif.ogrenciler.find((o) => o.id === id)?.gucluler ?? []).map((a) => adimAdi[a] ?? a);

  return (
    <div className="sayfa">
      <header className="sayfa__baslik">
        <h1>
          <Isiltilar />
          Arkadaşlarım
        </h1>
        <p>Her arkadaşın bir konuda uzman. Birbirinize anlatarak birlikte öğrenirsiniz.</p>
      </header>

      {es && cift && (
        <section className="bugunku-es" aria-label="Bugünkü eşin">
          <span className="avatar avatar--buyuk" style={{ background: avatarRengi(es.id) }} aria-hidden="true">
            {es.ad.slice(0, 1)}
          </span>
          <div className="bugunku-es__metin">
            <p className="bugunku-es__ust">Bugünkü eşin</p>
            <h2>{es.ad}</h2>
            <p>{cift.neden}</p>
          </div>
          <button type="button" className="dugme dugme--ana" onClick={() => git("oyna")}>
            Birlikte oyna
            <OkIkon />
          </button>
        </section>
      )}

      <h2 className="bolum__baslik">
        <Isiltilar />
        Sınıf arkadaşların
      </h2>
      <ul className="arkadas-listesi">
        {digerleri.map((o) => {
          const g = guclu(o.id);
          return (
            <li key={o.id} className="arkadas-karti">
              <span className="avatar" style={{ background: avatarRengi(o.id) }} aria-hidden="true">
                {o.ad.slice(0, 1)}
              </span>
              <div>
                <h3>
                  {o.ad}
                  {tanidik.has(o.id) && <span className="etiket etiket--yesil">Tanıdık</span>}
                </h3>
                <p className="arkadas-karti__uzman">
                  {g.length ? `Anlatabildiği: ${g.join(", ")}` : "Yeni konular keşfediyor"}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
