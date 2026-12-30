import { redirect } from 'next/navigation';

/** Publishing now happens inside the business dashboard. */
export default function Page() {
  redirect('/business?tab=reels');
}
