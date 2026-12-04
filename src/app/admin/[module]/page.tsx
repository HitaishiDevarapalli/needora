import { notFound } from 'next/navigation';
import TrAdminConsole, { ADMIN_MODULES, type AdminModuleSlug } from '@/components/tr/TrAdminConsole';

export default function AdminModulePage({ params }: { params: { module: string } }) {
  const valid = ADMIN_MODULES.some((m) => m.slug === params.module);
  if (!valid) {
    notFound();
  }
  return <TrAdminConsole activeSlug={params.module as AdminModuleSlug} />;
}
