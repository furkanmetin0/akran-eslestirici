/** Kopma ve duraklatma mesajları: sakin dil, kırmızı yok, yanıp sönme yok. */
export function BaglantiDurumu({
  baglanti,
  duraklatildi,
  arkadasAd,
}: {
  baglanti: "baglaniyor" | "canli" | "yoklama";
  duraklatildi: boolean;
  arkadasAd?: string;
}) {
  return (
    <>
      {duraklatildi && (
        <p className="canli-not" role="status">
          {arkadasAd ? `${arkadasAd} şu an bağlı değil.` : "Arkadaşın şu an bağlı değil."} Bekleyebilir ya da sonra
          devam edebilirsiniz. Oyun kaldığı yerde duruyor.
        </p>
      )}
      {baglanti === "yoklama" && (
        <p className="canli-not canli-not--kucuk" role="status">
          Canlı bağlantı kurulamadı; ekran saniyede bir yenileniyor.
        </p>
      )}
    </>
  );
}
