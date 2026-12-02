import { useCallback, useEffect, useMemo, useState } from 'react';
import { pastoralApi } from '@/lib/pastoral';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, Loader2, RefreshCw, Trash2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type EventDetails = {
  adults?: number;
  children?: number;
  firstVisit?: string;
  christianity?: string | null;
  inviter?: string | null;
  other?: string | null;
};

type Registration = {
  id: string;
  event_name: string;
  student_name_zh: string;
  student_name_en: string | null;
  grade: string | null;
  group_level: string | null;
  age: number | null;
  guardian_name: string;
  guardian_phone: string | null;
  relation: string | null;
  relation_other: string | null;
  phone: string;
  service_roles: unknown;
  event_details: Record<string, unknown> | null;
  backup_contact_name: string | null;
  backup_contact_phone: string | null;
  has_special_notes: boolean;
  special_notes: string | null;
  transport_option: string;
  carpool_parent_name: string | null;
  carpool_parent_child: string | null;
  carpool_parent_phone: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
};

const CHRISTMAS_EVENT = '曼谷三一社区教会｜2026圣诞主日';
const BLESSING_HOME_EVENT = '青少年祝福之家爱心探访活动';
const TRANSPORT_LABELS: Record<string, string> = {
  self: '家长自行接送',
  carpool: '搭乘其他家长车辆',
  undecided: '暂未确定车辆',
  church_bus: '教会统一租车',
  not_applicable: '不适用',
};
const STATUS_LABELS: Record<string, string> = {
  pending: '待确认',
  confirmed: '已确认',
  cancelled: '已取消',
};
const GROUPS = ['小学组', '初中组', '高中组'];
const SERVICE_ROLES = ['游戏组', '礼物与物资组', '现场陪伴组', '接受统一安排'];
const roleList = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
const detailsFor = (r: Registration): EventDetails => (r.event_details ?? {}) as EventDetails;
const countOf = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : 0;

type CsvKey = keyof Registration | 'transport_label' | 'submitted_at' | 'christmas_adults' | 'christmas_children' | 'christmas_first_visit' | 'christmas_faith' | 'christmas_inviter' | 'christmas_other';
const CSV_COLUMNS: [CsvKey, string][] = [
  ['event_name', '活动名称'], ['student_name_zh', '姓名'], ['phone', '联系方式'],
  ['christmas_adults', '成人总人数'], ['christmas_children', '儿童人数'],
  ['christmas_first_visit', '是否首次到访'], ['christmas_faith', '基督信仰情况'],
  ['christmas_inviter', '邀请人'], ['christmas_other', '其他说明'],
  ['student_name_en', '英文名'], ['group_level', '组别'], ['grade', '年级'], ['age', '年龄'],
  ['guardian_name', '家长姓名'], ['guardian_phone', '家长电话'], ['service_roles', '服侍意向'],
  ['relation', '与孩子关系'], ['relation_other', '关系补充'],
  ['backup_contact_name', '紧急联系人姓名'], ['backup_contact_phone', '紧急联系人电话'],
  ['has_special_notes', '有特别注意事项'], ['special_notes', '特别注意事项'],
  ['transport_label', '交通方式'], ['carpool_parent_name', '同行家长'],
  ['carpool_parent_child', '同行家长孩子'], ['carpool_parent_phone', '同行家长电话'],
  ['status', '状态'], ['admin_notes', '同工备注'], ['submitted_at', '提交时间'],
];

export default function EventAdmin() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Registration[]>([]);
  const [eventFilter, setEventFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [transportFilter, setTransportFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await pastoralApi<{ registrations: Registration[] }>('events.list');
      setRows(res.registrations ?? []);
    } catch (e) {
      toast({ title: '加载失败', description: (e as Error).message, variant: 'destructive' });
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const eventNames = useMemo(() => Array.from(new Set(rows.map(r => r.event_name))), [rows]);
  const scoped = useMemo(() => rows.filter(r => eventFilter === 'all' || r.event_name === eventFilter), [rows, eventFilter]);
  const filtered = useMemo(() => scoped.filter(r => {
    const specialEvent = r.event_name === CHRISTMAS_EVENT || r.event_name === BLESSING_HOME_EVENT;
    return (specialEvent || groupFilter === 'all' || r.group_level === groupFilter) &&
      (specialEvent || transportFilter === 'all' || r.transport_option === transportFilter);
  }), [scoped, groupFilter, transportFilter]);

  const christmasStats = useMemo(() => {
    const records = scoped.filter(r => r.event_name === CHRISTMAS_EVENT);
    return {
      registrations: records.length,
      adults: records.reduce((sum, r) => sum + countOf(detailsFor(r).adults), 0),
      children: records.reduce((sum, r) => sum + countOf(detailsFor(r).children), 0),
      firstVisit: records.filter(r => detailsFor(r).firstVisit === '是').length,
    };
  }, [scoped]);

  const youthStats = useMemo(() => ({
    total: scoped.length,
    grades: GROUPS.map(g => ({ g, n: scoped.filter(r => r.group_level === g).length })).filter(x => x.n > 0),
    roles: SERVICE_ROLES.map(role => ({ role, n: scoped.filter(r => roleList(r.service_roles).includes(role)).length })).filter(x => x.n > 0),
    notes: scoped.filter(r => r.has_special_notes).length,
  }), [scoped]);

  const update = async (id: string, patch: Partial<Registration>) => {
    setRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));
    try {
      await pastoralApi('events.update', { id, ...patch });
    } catch (e) {
      toast({ title: '保存失败', description: (e as Error).message, variant: 'destructive' });
      load();
    }
  };

  const remove = async (id: string) => {
    if (!confirm('确定删除这条报名记录？')) return;
    try {
      await pastoralApi('events.delete', { id });
      setRows(prev => prev.filter(r => r.id !== id));
      toast({ title: '已删除' });
    } catch (e) {
      toast({ title: '删除失败', description: (e as Error).message, variant: 'destructive' });
    }
  };

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [CSV_COLUMNS.map(([, label]) => esc(label)).join(',')];
    for (const r of filtered) {
      const eventDetails = detailsFor(r);
      lines.push(CSV_COLUMNS.map(([key]) => {
        if (key === 'transport_label') return esc(TRANSPORT_LABELS[r.transport_option] ?? r.transport_option);
        if (key === 'submitted_at') return esc(new Date(r.created_at).toLocaleString('zh-CN'));
        if (key === 'has_special_notes') return esc(r.has_special_notes ? '是' : '否');
        if (key === 'status') return esc(STATUS_LABELS[r.status] ?? r.status);
        if (key === 'service_roles') return esc(roleList(r.service_roles).join(' / '));
        if (key === 'christmas_adults') return esc(eventDetails.adults);
        if (key === 'christmas_children') return esc(eventDetails.children);
        if (key === 'christmas_first_visit') return esc(eventDetails.firstVisit);
        if (key === 'christmas_faith') return esc(eventDetails.christianity);
        if (key === 'christmas_inviter') return esc(eventDetails.inviter);
        if (key === 'christmas_other') return esc(eventDetails.other);
        return esc(r[key as keyof Registration]);
      }).join(','));
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `活动报名_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedIsChristmas = eventFilter === CHRISTMAS_EVENT;
  const selectedIsBlessingHome = eventFilter === BLESSING_HOME_EVENT;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={eventFilter} onValueChange={v => { setEventFilter(v); setGroupFilter('all'); setTransportFilter('all'); }}>
          <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部活动</SelectItem>
            {eventNames.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
        {!selectedIsChristmas && !selectedIsBlessingHome && (
          <>
            <Select value={groupFilter} onValueChange={setGroupFilter}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">全部组别</SelectItem>{GROUPS.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={transportFilter} onValueChange={setTransportFilter}>
              <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">全部交通方式</SelectItem>{Object.entries(TRANSPORT_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </>
        )}
        <Button variant="outline" onClick={load}><RefreshCw className="mr-2 h-4 w-4" />刷新</Button>
        <Button onClick={exportCsv} disabled={filtered.length === 0}><Download className="mr-2 h-4 w-4" />导出 CSV（{filtered.length}）</Button>
      </div>

      {selectedIsChristmas ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ['报名家庭', christmasStats.registrations], ['成人总人数', christmasStats.adults],
            ['儿童总人数', christmasStats.children], ['首次到访', christmasStats.firstVisit],
          ].map(([label, count]) => <Card key={String(label)}><CardContent className="pt-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-bold">{count}</p></CardContent></Card>)}
        </div>
      ) : selectedIsBlessingHome ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">报名人数</p><p className="mt-1 text-2xl font-bold">{youthStats.total}</p></CardContent></Card>
          <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">需留意健康／安全事项</p><p className="mt-1 text-2xl font-bold">{youthStats.notes}</p></CardContent></Card>
          <Card className="col-span-2 md:col-span-2"><CardContent className="pt-5"><p className="mb-1 text-sm text-muted-foreground">服侍意向人数</p><div className="flex flex-wrap gap-x-5 gap-y-1">{youthStats.roles.map(({ role, n }) => <p key={role} className="text-sm">{role}：<span className="font-semibold">{n}</span></p>)}</div></CardContent></Card>
        </div>
      ) : eventFilter === 'all' ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">报名总数</p><p className="mt-1 text-2xl font-bold">{rows.length}</p></CardContent></Card>
          {eventNames.map(name => <Card key={name}><CardContent className="pt-5"><p className="text-sm text-muted-foreground">{name}</p><p className="mt-1 text-2xl font-bold">{rows.filter(r => r.event_name === name).length}</p><p className="text-xs text-muted-foreground">份报名</p></CardContent></Card>)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">报名人数</p><p className="mt-1 text-2xl font-bold">{youthStats.total}</p></CardContent></Card>
          <Card><CardContent className="pt-5"><p className="text-sm text-muted-foreground">需留意健康／安全事项</p><p className="mt-1 text-2xl font-bold">{youthStats.notes}</p></CardContent></Card>
          <Card className="col-span-2"><CardContent className="pt-5"><p className="mb-1 text-sm text-muted-foreground">分组人数</p>{youthStats.grades.map(({ g, n }) => <p key={g} className="text-sm">{g}：<span className="font-semibold">{n}</span></p>)}</CardContent></Card>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : filtered.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">暂无报名记录</p>
      ) : (
        <div className="space-y-4">
          {filtered.map(r => {
            const details = detailsFor(r);
            const isChristmas = r.event_name === CHRISTMAS_EVENT;
            const isBlessingHome = r.event_name === BLESSING_HOME_EVENT;
            return (
              <Card key={r.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                    {r.student_name_zh}
                    {isChristmas && <span className="rounded bg-secondary px-2 py-0.5 text-xs">{r.event_name}</span>}
                    {isBlessingHome && <span className="rounded bg-secondary px-2 py-0.5 text-xs">{r.grade}</span>}
                    {!isChristmas && !isBlessingHome && r.student_name_en && <span className="font-normal text-muted-foreground">{r.student_name_en}</span>}
                    {!isChristmas && !isBlessingHome && r.group_level && <span className="rounded bg-secondary px-2 py-0.5 text-xs">{r.group_level}</span>}
                    {!isChristmas && !isBlessingHome && r.age && <span className="text-xs text-muted-foreground">{r.age} 岁 · {r.grade}</span>}
                    {!isChristmas && r.has_special_notes && <span className="flex items-center gap-1 rounded bg-destructive/10 px-2 py-0.5 text-xs text-destructive"><AlertTriangle className="h-3 w-3" />需注意</span>}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {isChristmas ? (
                    <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                      <p><span className="text-muted-foreground">联系方式：</span>{r.phone}</p>
                      <p><span className="text-muted-foreground">成人总人数：</span>{countOf(details.adults)}</p>
                      <p><span className="text-muted-foreground">儿童人数：</span>{countOf(details.children)}</p>
                      <p><span className="text-muted-foreground">第一次到访：</span>{details.firstVisit || '未填写'}</p>
                      <p><span className="text-muted-foreground">基督信仰：</span>{details.christianity || '未回答'}</p>
                      {details.inviter && <p><span className="text-muted-foreground">邀请人：</span>{details.inviter}</p>}
                      {details.other && <p className="sm:col-span-2 whitespace-pre-wrap"><span className="text-muted-foreground">其他说明：</span>{details.other}</p>}
                    </div>
                  ) : isBlessingHome ? (
                    <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                      <p><span className="text-muted-foreground">家长／监护人：</span>{r.guardian_name}</p>
                      <p><span className="text-muted-foreground">家长电话：</span>{r.guardian_phone || '—'}</p>
                      <p><span className="text-muted-foreground">青少年电话：</span>{r.phone}</p>
                      <p><span className="text-muted-foreground">紧急联系人：</span>{r.backup_contact_name || '—'} {r.backup_contact_phone || ''}</p>
                      <p className="sm:col-span-2"><span className="text-muted-foreground">服侍意向：</span>{roleList(r.service_roles).join('、') || '—'}</p>
                      <p className="sm:col-span-2"><span className="text-muted-foreground">交通：</span>教会统一租车</p>
                    </div>
                  ) : (
                    <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                      <p><span className="text-muted-foreground">家长：</span>{r.guardian_name}（{r.relation === '其他' ? r.relation_other : r.relation}）</p>
                      <p><span className="text-muted-foreground">电话：</span>{r.phone}</p>
                      <p><span className="text-muted-foreground">紧急联系人：</span>{r.backup_contact_name} {r.backup_contact_phone}</p>
                      <p><span className="text-muted-foreground">交通：</span>{TRANSPORT_LABELS[r.transport_option] ?? r.transport_option}</p>
                      {r.transport_option === 'carpool' && <p className="sm:col-span-2"><span className="text-muted-foreground">同行家长：</span>{r.carpool_parent_name} · 孩子 {r.carpool_parent_child} · {r.carpool_parent_phone}</p>}
                    </div>
                  )}
                  {r.has_special_notes && r.special_notes && <p className="rounded-md bg-secondary p-3 whitespace-pre-wrap"><span className="text-muted-foreground">特别注意：</span>{r.special_notes}</p>}
                  <p className="text-xs text-muted-foreground">提交时间：{new Date(r.created_at).toLocaleString('zh-CN')}</p>
                  <div className="grid items-end gap-3 sm:grid-cols-3">
                    <div><Label className="text-xs">状态</Label><Select value={r.status} onValueChange={v => update(r.id, { status: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(STATUS_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
                    <div className="sm:col-span-2"><Label className="text-xs">同工备注</Label><Textarea rows={2} defaultValue={r.admin_notes ?? ''} onBlur={e => e.target.value !== (r.admin_notes ?? '') && update(r.id, { admin_notes: e.target.value })} /></div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => remove(r.id)}><Trash2 className="mr-2 h-4 w-4" />删除记录</Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}