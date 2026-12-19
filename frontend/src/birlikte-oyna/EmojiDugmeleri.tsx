/**
 * Emojiyle iletişim: tercihinde "Emojiyle" seçen öğrenciye kısa cevap düğmeleri.
 * Her düğme emojiyi ve anlamını birlikte gönderir; arkadaşı ve öğretmen ne denmek istendiğini okur.
 */
const EMOJILER: { emoji: string; anlam: string }[] = [
  { emoji: "👍", anlam: "Anladım" },
  { emoji: "🤔", anlam: "Tekrar anlatır mısın?" },
  { emoji: "✋", anlam: "Biraz bekle" },
  { emoji: "🙂", anlam: "Tamam" },
  { emoji: "👉", anlam: "Senin sıran" },
];

export function EmojiDugmeleri({ pasif, onGonder }: { pasif: boolean; onGonder: (metin: string) => void }) {
  return (
    <div className="emoji-dugmeleri" role="group" aria-label="Emoji ile cevap ver">
      {EMOJILER.map((e) => (
        <button
          key={e.emoji}
          type="button"
          className="emoji-dugmesi"
          disabled={pasif}
          title={e.anlam}
          onClick={() => onGonder(`${e.emoji} ${e.anlam}`)}
        >
          <span aria-hidden="true">{e.emoji}</span>
          <span className="emoji-dugmesi__anlam">{e.anlam}</span>
        </button>
      ))}
    </div>
  );
}
