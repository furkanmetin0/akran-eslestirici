import { useEffect, useState } from "react";

// İlk ekran: sunucuya bağlantıyı doğrular.
// Sonraki adımlar (3. hafta): QR ile katılım, ön test, eşleşme ve kart ekranları.
export default function App() {
  const [durum, setDurum] = useState("kontrol ediliyor…");

  useEffect(() => {
    fetch("/api/saglik")
      .then((yanit) => yanit.json())
      .then((veri: { durum: string }) => setDurum(veri.durum))
      .catch(() => setDurum("sunucuya ulaşılamadı"));
  }, []);

  return (
    <main style={{ fontFamily: "system-ui", padding: 24, maxWidth: 480, margin: "0 auto" }}>
      <h1>Akran Eşleştirici</h1>
      <p>Sunucu durumu: {durum}</p>
    </main>
  );
}
