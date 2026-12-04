import { notFound } from 'next/navigation';
import TrAdminConsole from '@/components/tr/TrAdminConsole';
import { ADMIN_MODULE_SLUGS, type AdminModuleSlug } from '@/lib/adminModules';

export default function AdminModulePage({ params }: { params: { module: string } }) {
  const valid = (ADMIN_MODULE_SLUGS as readonly string[]).includes(params.module);
  if (!valid) {
    notFound();
  }
  return <TrAdminConsole activeSlug={params.module as AdminModuleSlug} />;
}
