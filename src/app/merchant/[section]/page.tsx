import { redirect } from 'next/navigation';

/** /merchant picks the right dashboard for the account. */
export default function Page() {
  redirect('/merchant');
}
