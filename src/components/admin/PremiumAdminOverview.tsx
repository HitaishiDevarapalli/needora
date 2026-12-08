"use client";

import { ArrowUpRight, ArrowRight, Users, Store, Wrench, Package, ShieldCheck, CheckCircle2, Activity } from 'lucide-react';
import { canAccessModule, type AdminModuleId, type AdminRoleKey } from '@/lib/admin/rbac';
import Dashboard3DBanner from '@/components/ui/Dashboard3DBanner';
import Interactive3DCard from '@/components/ui/Interactive3DCard';

export default function PremiumAdminOverview({
  data,
  loading,
  name,
  role,
  onSelectModule,
}: {
  data: any;
  loading: boolean;
  name: string;
  role: AdminRoleKey;
  onSelectModule: (id: AdminModuleId) => void;
}) {
  const kpis = data?.kpis;
  const stats = [
    { label: 'Your community', value: kpis?.totalCustomers, unit: 'registered customers', icon: Users, module: 'customers' },
    { label: 'Local storefronts', value: kpis?.totalRetailers, unit: 'retailer partners', icon: Store, module: 'retailers' },
    { label: 'People with skills', value: kpis?.totalServiceProviders, unit: 'service partners', icon: Wrench, module: 'providers' },
    { label: 'Everyday discoveries', value: kpis?.totalProducts, unit: 'products in the marketplace', icon: Package, module: 'products' },
  ];
  const queue = (data?.pendingApprovalsList || []).filter((row: any) => canAccessModule(role, row.module));
  const todayLabel = new Intl.DateTimeFormat('en-IN', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date());

  return (
    <div className="admin-overview nd-perspective space-y-6">
      <Dashboard3DBanner
        eyebrow="YOUR NEIGHBOURHOOD, AT A GLANCE"
        title={`A good day to grow, ${name.split(' ')[0]}.`}
        subtitle="Unified governance across customers, local retailers, service partners, and live listings."
        badgeText={todayLabel}
        icon={<ShieldCheck className="w-6 h-6" />}
      />

      <div className="admin-stat-grid">
        {stats
          .filter((stat) => canAccessModule(role, stat.module as AdminModuleId))
          .map((stat) => (
            <button key={stat.module} onClick={() => onSelectModule(stat.module as AdminModuleId)}>
              <span className="admin-stat-title">
                {stat.label}
                <stat.icon size={19} strokeWidth={1.6} />
              </span>
              <strong>{loading ? '—' : stat.value === undefined ? '—' : Number(stat.value).toLocaleString('en-IN')}</strong>
              <span>
                {stat.unit}
                <ArrowUpRight size={15} />
              </span>
            </button>
          ))}
      </div>

      <div className="admin-overview-grid">
        <Interactive3DCard intensity={2}>
          <section className="admin-panel admin-review-panel h-full">
            <div className="admin-panel-heading">
              <div>
                <span className="eyebrow">A LITTLE ATTENTION GOES A LONG WAY</span>
                <h2>Ready for your review.</h2>
              </div>
              <span className="admin-queue-count">{loading ? '…' : queue.length}</span>
            </div>
            {loading ? (
              <div className="admin-panel-empty">Loading the latest requests…</div>
            ) : queue.length ? (
              <div className="admin-approval-list">
                {queue.slice(0, 5).map((row: any) => (
                  <button key={row.id} onClick={() => onSelectModule(row.module)}>
                    <span className="admin-approval-icon">
                      <ShieldCheck size={19} />
                    </span>
                    <div>
                      <strong>{row.title}</strong>
                      <small>{row.type}</small>
                    </div>
                    <span>
                      Review <ArrowRight size={14} />
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="admin-panel-empty">
                <CheckCircle2 size={34} strokeWidth={1} />
                <h3>A clear queue. A good feeling.</h3>
                <p>New partner applications and approval requests will appear here.</p>
              </div>
            )}
          </section>
        </Interactive3DCard>

        <Interactive3DCard intensity={2}>
          <section className="admin-panel admin-shortcuts h-full">
            <span className="eyebrow">KEEP THINGS MOVING</span>
            <h2>A few good places to start.</h2>
            {[
              { module: 'kyc', icon: ShieldCheck, title: 'Review KYC Documents', description: 'Inspect and approve uploaded retailer & provider KYC' },
              { module: 'retailer-applications', icon: Store, title: 'Welcome a local business', description: 'Review new retailer partner applications' },
              { module: 'service-applications', icon: Wrench, title: 'Review service partners', description: 'Approve technician & service applications' },
              { module: 'products', icon: Package, title: 'Curate the local edit', description: 'Manage products and moderation' },
              { module: 'orders', icon: Activity, title: 'Check in on orders', description: 'Follow activity across the marketplace' },
            ]
              .filter((row) => canAccessModule(role, row.module as AdminModuleId))
              .map((row) => (
                <button key={row.module} onClick={() => onSelectModule(row.module as AdminModuleId)}>
                  <row.icon size={19} strokeWidth={1.6} />
                  <div>
                    <strong>{row.title}</strong>
                    <small>{row.description}</small>
                  </div>
                  <ArrowUpRight size={16} />
                </button>
              ))}
          </section>
        </Interactive3DCard>
      </div>

      {canAccessModule(role, 'customers') && (
        <section className="admin-panel admin-community-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="eyebrow">THE PEOPLE MAKING IT LOCAL</span>
              <h2>New to the neighbourhood.</h2>
            </div>
            <button className="text-arrow" onClick={() => onSelectModule('customers')}>
              View community <ArrowUpRight size={15} />
            </button>
          </div>
          {loading ? (
            <p className="admin-panel-empty">Loading community…</p>
          ) : data?.recentRegistrations?.length ? (
            <div className="admin-community-list">
              {data.recentRegistrations.slice(0, 5).map((row: any) => (
                <button key={row.id} onClick={() => onSelectModule('customers')}>
                  <span>{(row.name || row.email || 'N')[0].toUpperCase()}</span>
                  <div>
                    <strong>{row.name || 'New neighbour'}</strong>
                    <small>{row.email || row.phone || 'Customer account'}</small>
                  </div>
                  <ArrowUpRight size={15} />
                </button>
              ))}
            </div>
          ) : (
            <div className="admin-panel-empty">
              <Users size={30} strokeWidth={1} />
              <p>Your community’s next chapter starts here. New accounts will appear as people join.</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
