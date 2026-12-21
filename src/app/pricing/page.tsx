import { redirect } from 'next/navigation'

// דף התמחור הישן היה של מערכת הלידים הקודמת. האתר עכשיו חינמי — מפנים לבחירת המשחקים.
export default function PricingRedirect() {
  redirect('/learn')
}
