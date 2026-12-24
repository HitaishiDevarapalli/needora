import { redirect } from 'next/navigation';
import TrAdminConsole from '@/components/tr/TrAdminConsole';
import { ADMIN_MODULE_SLUGS, type AdminModuleSlug } from '@/lib/adminModules';

export default async function AdminModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const valid = (ADMIN_MODULE_SLUGS as readonly string[]).includes(module);
  if (!valid) {
    // An old or mistyped admin address opens the dashboard, not the website's "not found" page.
    redirect('/admin');
  }
  return <TrAdminConsole activeSlug={module as AdminModuleSlug} />;
}
