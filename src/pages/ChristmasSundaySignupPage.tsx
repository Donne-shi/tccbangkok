import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LanguageProvider } from '@/i18n/LanguageContext';
import PageLayout from '@/components/PageLayout';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { CalendarCheck, CheckCircle2, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { validateChristmasAttendanceCounts } from '@/lib/christmasRegistration';

export const CHRISTMAS_SUNDAY_EVENT = '曼谷三一社区教会｜2026圣诞主日';

const SCHEDULE = [
  ['09:00—11:00', '圣诞主日敬拜（诗歌、献诗、生命见证、圣诞信息）'],
  ['11:00—12:00', '圣诞欢乐活动（趣味游戏、欢乐互动、礼物赠送）'],
  ['12:00—13:00', '圣诞爱宴（共享美食、自由交流、儿童作品展示）'],
];

const FAITH_OPTIONS = ['是', '不是', '正在了解基督信仰', '暂不方便回答'];

function SignupForm() {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [adults, setAdults] = useState('1');
  const [children, setChildren] = useState('0');
  const [firstVisit, setFirstVisit] = useState('');
  const [faith, setFaith] = useState('');
  const [inviter, setInviter] = useState('');
  const [other, setOther] = useState('');

  const submit = async () => {
    if (!name.trim()) {
      toast({ title: '请填写您的姓名', variant: 'destructive' });
      return;
    }
    if (!contact.trim()) {
      toast({ title: '请填写手机号码或 LINE 账号', variant: 'destructive' });
      return;
    }
    const countError = validateChristmasAttendanceCounts(adults, children);
    if (countError === 'adult-count') {
      toast({ title: '成人总人数至少为 1 人（含本人）', variant: 'destructive' });
      return;
    }
    if (countError === 'child-count') {
      toast({ title: '儿童人数请填写 0 或以上的整数', variant: 'destructive' });
      return;
    }
    if (!firstVisit) {
      toast({ title: '请选择是否第一次来到三一社区教会', variant: 'destructive' });
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('event_registrations').insert({
      event_name: CHRISTMAS_SUNDAY_EVENT,
      student_name_zh: name.trim().slice(0, 100),
      guardian_name: name.trim().slice(0, 100),
      phone: contact.trim().slice(0, 100),
      transport_option: 'not_applicable',
      consents: { privacy_notice: true },
      confirm_name: name.trim().slice(0, 100),
      event_details: {
        adults: Number(adults),
        children: Number(children),
        firstVisit,
        christianity: faith || null,
        inviter: inviter.trim().slice(0, 100) || null,
        other: other.trim().slice(0, 2000) || null,
      },
    });
    setSaving(false);
    if (error) {
      toast({ title: '报名未能提交', description: '请稍后再试，或联系教会同工。', variant: 'destructive' });
      return;
    }
    setDone(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (done) {
    return (
      <section className="py-16 pb-24">
        <div className="container mx-auto max-w-2xl px-4">
          <Card>
            <CardContent className="space-y-4 pb-10 pt-10 text-center">
              <CheckCircle2 className="mx-auto h-14 w-14 text-accent" />
              <h1 className="font-heading text-2xl font-bold text-foreground">报名成功！感谢您的参与。</h1>
              <p className="text-muted-foreground">我们已经为您预留了位置，期待12月13日与您和您的家人相见！</p>
              <p className="font-medium text-accent">愿主赐福您，圣诞喜乐！</p>
              <p className="text-sm text-muted-foreground">曼谷三一社区教会</p>
              <Button asChild variant="outline" className="mt-3"><Link to="/">返回首页</Link></Button>
            </CardContent>
          </Card>
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 pb-20 md:py-14">
      <div className="container mx-auto max-w-3xl px-4">
        <header className="mb-8 border-b border-border pb-7">
          <p className="mb-2 text-sm font-medium text-accent">曼谷三一社区教会</p>
          <div className="mb-4 flex items-center gap-3">
            <CalendarCheck className="h-8 w-8 shrink-0 text-accent" />
            <h1 className="font-heading text-3xl font-bold text-foreground md:text-4xl">2026圣诞主日报名</h1>
          </div>
          <blockquote className="border-l-2 border-accent pl-4 font-heading text-lg leading-relaxed text-foreground">
            “因今天在大卫的城里，为你们生了救主，就是主基督。”
            <cite className="mt-1 block text-sm not-italic text-muted-foreground">——路加福音 2:11</cite>
          </blockquote>
          <p className="mt-5 leading-relaxed text-muted-foreground">
            圣诞节是一个充满爱、盼望与喜乐的节日！我们诚挚邀请您和您的家人、朋友一同参加圣诞主日，共庆救主耶稣基督的降生。
          </p>
        </header>

        <section className="mb-8 space-y-5">
          <div className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            <p><span className="text-muted-foreground">活动日期：</span>2026年12月13日（星期日）</p>
            <p><span className="text-muted-foreground">活动时间：</span>上午9:00—下午13:00</p>
            <p className="sm:col-span-2"><span className="text-muted-foreground">活动地点：</span>曼谷三一社区教会</p>
          </div>
          <div>
            <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">活动安排</h2>
            <ol className="divide-y divide-border border-y border-border">
              {SCHEDULE.map(([time, description]) => (
                <li key={time} className="grid gap-1 py-3 sm:grid-cols-[8rem_1fr] sm:gap-4">
                  <span className="font-medium text-accent">{time}</span>
                  <span className="text-sm leading-relaxed text-foreground/85">{description}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <Card>
          <CardContent className="space-y-7 pt-6">
            <div className="space-y-4">
              <h2 className="font-heading text-lg font-semibold text-foreground">报名信息</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="christmas-name">您的姓名 *</Label><Input id="christmas-name" value={name} onChange={e => setName(e.target.value)} maxLength={100} autoComplete="name" /></div>
                <div><Label htmlFor="christmas-contact">您的联系方式（手机号码或 LINE 账号）*</Label><Input id="christmas-contact" value={contact} onChange={e => setContact(e.target.value)} maxLength={100} /></div>
                <div><Label htmlFor="christmas-adults">参加的成人总人数（含本人）*</Label><Input id="christmas-adults" type="number" min="1" step="1" value={adults} onChange={e => setAdults(e.target.value)} /></div>
                <div><Label htmlFor="christmas-children">参加的儿童人数（没有请填0）*</Label><Input id="christmas-children" type="number" min="0" step="1" value={children} onChange={e => setChildren(e.target.value)} /></div>
              </div>
            </div>

            <div className="space-y-3">
              <Label>您是第一次来到三一社区教会吗？ *</Label>
              <RadioGroup value={firstVisit} onValueChange={setFirstVisit} className="flex gap-6">
                {['是', '否'].map(value => (
                  <label key={value} className="flex cursor-pointer items-center gap-2 text-sm"><RadioGroupItem value={value} />{value}</label>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>您是基督徒吗？（选填）</Label>
              <RadioGroup value={faith} onValueChange={setFaith} className="grid gap-3 sm:grid-cols-2">
                {FAITH_OPTIONS.map(value => (
                  <label key={value} className="flex cursor-pointer items-center gap-2 text-sm"><RadioGroupItem value={value} />{value}</label>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-4">
              <div><Label htmlFor="christmas-inviter">邀请您参加活动的朋友姓名（选填）</Label><Input id="christmas-inviter" value={inviter} onChange={e => setInviter(e.target.value)} maxLength={100} /></div>
              <div><Label htmlFor="christmas-other">其他需要说明的事项（选填）</Label><Textarea id="christmas-other" rows={3} value={other} onChange={e => setOther(e.target.value)} maxLength={2000} /></div>
            </div>

            <div className="space-y-1 border-t border-border pt-4 text-sm text-muted-foreground">
              <p>本次活动免费参加，请提前报名，以便我们更好地预备餐食与礼物。</p>
              <p>报名信息仅用于本次活动的接待与筹备。</p>
            </div>
            <Button className="w-full" onClick={submit} disabled={saving}>
              {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />提交中...</> : '提交报名'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

export default function ChristmasSundaySignupPage() {
  return <LanguageProvider><PageLayout><SignupForm /></PageLayout></LanguageProvider>;
}