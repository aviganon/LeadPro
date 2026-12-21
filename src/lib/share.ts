// שיתוף תוצאה — Web Share API (פותח וואטסאפ/הודעות בנייד), עם נפילה חזרה לקישור וואטסאפ.
const SITE = 'https://apexleads.vip'

export async function shareScore(score: number, subject?: string): Promise<void> {
  const text = `🎉 השגתי ${score} כוכבים${subject ? ` ב${subject}` : ''} ב-ApexLeads! בואו לשחק וללמוד: ${SITE}`
  try {
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title: 'ApexLeads', text, url: SITE })
      return
    }
  } catch { /* המשתמש ביטל — לא עושים כלום */ return }
  try {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  } catch { /* ignore */ }
}
