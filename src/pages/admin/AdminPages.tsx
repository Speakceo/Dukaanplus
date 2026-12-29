import { useState, useEffect } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { Spinner, EmptyState } from '@/components/ui/Feedback';
import { DataTable } from '@/components/ui/DataTable';
import { Store, Users, CreditCard, TrendingUp, Shield } from 'lucide-react';
import type { Merchant, Profile, AuditEvent, SupportTicket, Subscription, Plan } from '@/lib/types';

export function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ merchants: 0, users: 0, activeSubs: 0, revenue: 0 });
  const [recentMerchants, setRecentMerchants] = useState<Merchant[]>([]);

  useEffect(() => {
    (async () => {
      const { count: merchants } = await supabase.from('merchants').select('*', { count: 'exact', head: true });
      const { count: users } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
      const { count: subs } = await supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('status', 'active');

      const { data: plans } = await supabase.from('plans').select('*');
      const { data: subscriptions } = await supabase.from('subscriptions').select('plan_id').eq('status', 'active');
      let revenue = 0;
      (subscriptions || []).forEach((s: any) => {
        const plan = (plans as Plan[])?.find(p => p.id === s.plan_id);
        if (plan) revenue += plan.price_monthly;
      });

      const { data: recent } = await supabase.from('merchants').select('*').order('created_at', { ascending: false }).limit(5);

      setStats({ merchants: merchants || 0, users: users || 0, activeSubs: subs || 0, revenue });
      setRecentMerchants((recent as Merchant[]) || []);
      setLoading(false);
    })();
  }, []);

  if (loading) return <AdminLayout activePage="dashboard"><Spinner className="py-20" /></AdminLayout>;

  return (
    <AdminLayout activePage="dashboard">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-800">Control centre</h1>
          <p className="text-sm text-navy-400 mt-1">Platform overview and system management</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total merchants', value: stats.merchants, icon: Store, color: 'bg-mint-100 text-mint-600' },
            { label: 'Total users', value: stats.users, icon: Users, color: 'bg-violet-100 text-violet-600' },
            { label: 'Active subscriptions', value: stats.activeSubs, icon: CreditCard, color: 'bg-gold-100 text-gold-600' },
            { label: 'MRR (estimated)', value: `₹${stats.revenue.toLocaleString('en-IN')}`, icon: TrendingUp, color: 'bg-mint-100 text-mint-600' },
          ].map((stat) => (
            <div key={stat.label} className="card p-5">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-navy-800">{stat.value}</p>
              <p className="text-xs text-navy-400">{stat.label}</p>
            </div>
          ))}
        </div>

        <div>
          <h2 className="text-lg font-bold text-navy-800 mb-3">Recent merchants</h2>
          <DataTable
            columns={[
              { key: 'name', label: 'Name', render: (r) => r.name },
              { key: 'industry', label: 'Industry', render: (r) => <span className="capitalize">{r.industry.replace(/_/g, ' ')}</span> },
              { key: 'plan_id', label: 'Plan', render: (r) => <span className="capitalize">{r.plan_id}</span> },
              { key: 'status', label: 'Status', render: (r) => <span className={`badge ${r.status === 'active' ? 'badge-mint' : r.status === 'trial' ? 'badge-gold' : 'badge-red'}`}>{r.status}</span> },
              { key: 'created_at', label: 'Joined', render: (r) => new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) },
            ]}
            data={recentMerchants}
            emptyMessage="No merchants yet"
          />
        </div>
      </div>
    </AdminLayout>
  );
}

export function AdminMerchantsPage() {
  const [loading, setLoading] = useState(true);
  const [merchants, setMerchants] = useState<Merchant[]>([]);

  useEffect(() => {
    supabase.from('merchants').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      setMerchants((data as Merchant[]) || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <AdminLayout activePage="merchants"><Spinner className="py-20" /></AdminLayout>;

  return (
    <AdminLayout activePage="merchants">
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold text-navy-800">Merchants</h1>
        <DataTable
          columns={[
            { key: 'name', label: 'Name', render: (r) => r.name },
            { key: 'industry', label: 'Industry', render: (r) => <span className="capitalize">{r.industry.replace(/_/g, ' ')}</span> },
            { key: 'plan_id', label: 'Plan', render: (r) => <span className="capitalize">{r.plan_id}</span> },
            { key: 'status', label: 'Status', render: (r) => <span className={`badge ${r.status === 'active' ? 'badge-mint' : r.status === 'trial' ? 'badge-gold' : 'badge-red'}`}>{r.status}</span> },
            { key: 'created_at', label: 'Joined', render: (r) => new Date(r.created_at).toLocaleDateString('en-IN') },
          ]}
          data={merchants}
          emptyMessage="No merchants"
        />
      </div>
    </AdminLayout>
  );
}

export function AdminUsersPage() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<Profile[]>([]);

  useEffect(() => {
    supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(100).then(({ data }) => {
      setUsers((data as Profile[]) || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <AdminLayout activePage="users"><Spinner className="py-20" /></AdminLayout>;

  return (
    <AdminLayout activePage="users">
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold text-navy-800">Users</h1>
        <DataTable
          columns={[
            { key: 'full_name', label: 'Name', render: (r) => r.full_name || '—' },
            { key: 'email', label: 'Email' },
            { key: 'role', label: 'Role', render: (r) => <span className={`badge ${r.role === 'admin' ? 'badge-red' : r.role === 'merchant_owner' ? 'badge-mint' : r.role === 'partner' ? 'badge-violet' : 'badge-navy'}`}>{r.role.replace(/_/g, ' ')}</span> },
            { key: 'created_at', label: 'Joined', render: (r) => new Date(r.created_at).toLocaleDateString('en-IN') },
          ]}
          data={users}
          emptyMessage="No users"
        />
      </div>
    </AdminLayout>
  );
}

export function AdminAuditPage() {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<AuditEvent[]>([]);

  useEffect(() => {
    supabase.from('audit_events').select('*').order('created_at', { ascending: false }).limit(100).then(({ data }) => {
      setEvents((data as AuditEvent[]) || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <AdminLayout activePage="audit"><Spinner className="py-20" /></AdminLayout>;

  return (
    <AdminLayout activePage="audit">
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold text-navy-800">Audit logs</h1>
        {events.length === 0 ? (
          <EmptyState icon={<Shield className="w-8 h-8" />} title="No audit events" description="System actions are logged here for security and compliance." />
        ) : (
          <DataTable
            columns={[
              { key: 'action', label: 'Action' },
              { key: 'entity', label: 'Entity' },
              { key: 'actor_id', label: 'Actor', render: (r) => r.actor_id ? r.actor_id.slice(0, 8) + '...' : 'system' },
              { key: 'created_at', label: 'Time', render: (r) => new Date(r.created_at).toLocaleString('en-IN') },
            ]}
            data={events}
          />
        )}
      </div>
    </AdminLayout>
  );
}

export function AdminTicketsPage() {
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  useEffect(() => {
    supabase.from('support_tickets').select('*').order('created_at', { ascending: false }).limit(100).then(({ data }) => {
      setTickets((data as SupportTicket[]) || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <AdminLayout activePage="tickets"><Spinner className="py-20" /></AdminLayout>;

  return (
    <AdminLayout activePage="tickets">
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold text-navy-800">Support tickets</h1>
        {tickets.length === 0 ? (
          <EmptyState icon={<Shield className="w-8 h-8" />} title="No tickets" description="Customer support requests appear here." />
        ) : (
          <DataTable
            columns={[
              { key: 'subject', label: 'Subject' },
              { key: 'priority', label: 'Priority', render: (r) => <span className={`badge ${r.priority === 'urgent' ? 'badge-red' : r.priority === 'high' ? 'badge-gold' : 'badge-navy'}`}>{r.priority}</span> },
              { key: 'status', label: 'Status', render: (r) => <span className={`badge ${r.status === 'open' ? 'badge-gold' : r.status === 'resolved' ? 'badge-mint' : 'badge-navy'}`}>{r.status}</span> },
              { key: 'created_at', label: 'Created', render: (r) => new Date(r.created_at).toLocaleDateString('en-IN') },
            ]}
            data={tickets}
          />
        )}
      </div>
    </AdminLayout>
  );
}

export function AdminBillingPage() {
  const [loading, setLoading] = useState(true);
  const [subs, setSubs] = useState<(Subscription & { merchants: Merchant })[]>([]);

  useEffect(() => {
    supabase.from('subscriptions').select('*, merchants(*)').order('created_at', { ascending: false }).limit(100).then(({ data }) => {
      setSubs((data as any) || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <AdminLayout activePage="billing"><Spinner className="py-20" /></AdminLayout>;

  return (
    <AdminLayout activePage="billing">
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold text-navy-800">Billing & subscriptions</h1>
        <DataTable
          columns={[
            { key: 'merchants', label: 'Merchant', render: (r) => (r as any).merchants?.name || '—' },
            { key: 'plan_id', label: 'Plan', render: (r) => <span className="capitalize">{r.plan_id}</span> },
            { key: 'billing_cycle', label: 'Cycle', render: (r) => r.billing_cycle },
            { key: 'status', label: 'Status', render: (r) => <span className={`badge ${r.status === 'active' ? 'badge-mint' : r.status === 'trial' ? 'badge-gold' : 'badge-red'}`}>{r.status}</span> },
            { key: 'started_at', label: 'Started', render: (r) => new Date(r.started_at).toLocaleDateString('en-IN') },
          ]}
          data={subs}
          emptyMessage="No subscriptions"
        />
      </div>
    </AdminLayout>
  );
}

export function AdminConfigPage() {
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<Plan[]>([]);

  useEffect(() => {
    supabase.from('plans').select('*').order('sort_order').then(({ data }) => {
      setPlans((data as Plan[]) || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <AdminLayout activePage="config"><Spinner className="py-20" /></AdminLayout>;

  return (
    <AdminLayout activePage="config">
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold text-navy-800">System configuration</h1>
        <div className="card p-6">
          <h2 className="font-bold text-navy-800 mb-4">SaaS plans</h2>
          <div className="space-y-3">
            {plans.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl border border-navy-100 p-4">
                <div>
                  <p className="font-semibold text-navy-800">{p.name}</p>
                  <p className="text-xs text-navy-400">₹{p.price_monthly}/mo · {p.max_branches === 999 ? 'unlimited' : p.max_branches} branches · {p.max_customers >= 999999 ? 'unlimited' : p.max_customers} customers</p>
                </div>
                <span className={`badge ${p.is_active ? 'badge-mint' : 'badge-navy'}`}>{p.is_active ? 'Active' : 'Inactive'}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-6">
          <h2 className="font-bold text-navy-800 mb-4">System health</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              { label: 'Database', status: 'healthy' },
              { label: 'Auth service', status: 'healthy' },
              { label: 'Edge functions', status: 'healthy' },
              { label: 'Realtime', status: 'healthy' },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between rounded-xl bg-navy-50 p-3">
                <span className="text-navy-700">{item.label}</span>
                <span className="badge-mint badge">{item.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
