import { Avatar } from "../components/Avatar";

const EN_FAZLA = 3;

/** Öğretmenin seçtiği tanıdık arkadaşlar (en çok 3). Boş yerler de görünür: grup sabittir, sürpriz yoktur. */
export function TanidikArkadaslar({ arkadaslar }: { arkadaslar: { id: string; ad: string }[] }) {
  const bos = Math.max(0, EN_FAZLA - arkadaslar.length);
  return (
    <section className="tanidiklar yuzey" aria-labelledby="tanidik-baslik">
      <h2 id="tanidik-baslik">Tanıdık arkadaşlarım</h2>
      <p className="aciklama-metni">Öğretmenin en fazla 3 arkadaş seçer. Isınmada yalnızca onlarla eşleşirsin.</p>
      <ul className="tanidiklar__liste">
        {arkadaslar.map((a) => (
          <li key={a.id}>
            <Avatar id={a.id} ad={a.ad} boyut={56} />
            {a.ad}
          </li>
        ))}
        {Array.from({ length: bos }, (_, i) => (
          <li key={`bos-${i}`} className="tanidiklar__bos">
            <span className="tanidiklar__bos-daire" aria-hidden="true" />
            Boş
          </li>
        ))}
      </ul>
    </section>
  );
}
