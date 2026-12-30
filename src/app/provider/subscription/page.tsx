import { redirect } from 'next/navigation';

export default function Page() {
  redirect('/business?tab=gold');
}
