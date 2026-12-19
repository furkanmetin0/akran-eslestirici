import type { ReactNode } from "react";
import { Avatar } from "../components/Avatar";
import type { BugunPlani } from "../types";

/** "Bugün ne olacak?" kartı: kiminle, ne yapacağız, kaç dakika, nasıl biter. Geri sayım yoktur. */
export function BugunKarti({ plan }: { plan: BugunPlani }) {
  if (!plan.var) {
    return (
      <section className="bugun yuzey" aria-labelledby="bugun-baslik">
        <h2 id="bugun-baslik">Bugün ne olacak?</h2>
        <p>{plan.mesaj}</p>
      </section>
    );
  }
  const isinma = plan.oturum_tipi === "isinma";
  const satirlar: [string, ReactNode][] = [
    [
      "Kiminle?",
      <span className="bugun__kim" key="kim">
        <Avatar id={plan.es} ad={plan.es_ad} boyut={36} />
        {plan.es_ad} ile çalışacaksın.{plan.yeni_arkadas ? ` ${plan.yeni_arkadas.metin}` : ""}
      </span>,
    ],
    ["Ne yapacağız?", `${plan.baslik}. ${plan.adimlar[1] ?? ""}`],
    ["Kaç dakika?", `Yaklaşık ${plan.sure_dakika} dakika.`],
    [
      "Nasıl biter?",
      isinma
        ? "Doğru istasyonu birlikte bulunca biter."
        : "Kısa soru doğru cevaplanınca köprüye bir taş eklenir.",
    ],
  ];
  return (
    <section className="bugun yuzey" aria-labelledby="bugun-baslik">
      <h2 id="bugun-baslik">Bugün ne olacak?</h2>
      <dl className="bugun__liste">
        {satirlar.map(([s, c]) => (
          <div key={s} className="bugun__satir">
            <dt>{s}</dt>
            <dd>{c}</dd>
          </div>
        ))}
      </dl>
      <div className="bugun__her-zaman">
        <b>Her zaman</b>
        <ul>
          <li>İstediğin an Mola düğmesine basabilirsin. Açıklama yapman gerekmez.</li>
          <li>Yazarak, hazır cümlelerle ya da emojiyle konuşabilirsin.</li>
          <li>Önceki aşamaya dönmek her zaman serbesttir.</li>
        </ul>
      </div>
    </section>
  );
}
