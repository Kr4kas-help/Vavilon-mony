'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useProfile } from '@/lib/store';
import { analyzeWishes, buildPlan, months, planPercents } from '@/lib/plan';
import WishReview from './WishReview';
import StartHere from './StartHere';
import { ModelCard } from './ModelCards';
import { rub } from '@/lib/types';
import { monthLabel } from '@/lib/month';
import { quoteOfDay } from '@/lib/wisdom';
import { ALLOC_LABEL, activeAllocKeys, type AllocKey } from '@/lib/allocation';

type ShareKey = 'debt' | 'reserve' | 'wishes' | 'growth';

const COLORS: Record<string, string> = {
  mandatory: '#8A978F',
  debtMin: '#B5544A',
  debtExtra: '#C9776D',
  reserve: '#D9A441',
  wishes: '#F0D58A',
  growth: '#5B8FB9',
};

export default function PlanView() {
  const { profile: p, update, ready } = useProfile();
  const [view, setView] = useState<'lines' | 'table'>('lines');
  const [all, setAll] = useState(false);
  const plan = useMemo(() => buildPlan(p), [p]);
  const verdicts = useMemo(() => analyzeWishes(p), [p]);

  if (!ready) return null;

  // Проценты долей — из того же модуля, что и настройки: значения обязаны совпадать.
  const pct = planPercents(p);
  const pctOf = (k: AllocKey) => pct[k];
  // Статьи, которые берутся из долей настроек: у них показываем процент от свободных денег.
  const SHARE_KEYS: string[] = ['debtExtra', 'reserve', 'wishes', 'growth'];
  const sharePct = (k: string) => Math.round(pct[(k === 'debtExtra' ? 'debt' : k) as ShareKey] ?? 0);

  if (!plan.ok) {
    return (
      <div>
        <h1>Пока план не получается</h1>
        <ul className='prose-line mt-4 list-disc space-y-2 pl-6'>
          {plan.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {verdicts.length > 0 && (
          <div className='mt-8'>
            <WishReview verdicts={verdicts} />
          </div>
        )}
        <Link href='/path' className='btn btn-primary mt-6' onClick={() => update({ step: p.income > 0 ? 6 : 5 })}>
          Изменить данные
        </Link>
      </div>
    );
  }

  const shown = all ? plan.rows : plan.rows.slice(0, 12);
  const rule = quoteOfDay();

  return (
    <div className='space-y-10'>
      <StartHere />
      <section>
        <h1>Ваш план на месяц</h1>
        {plan.basisSource === 'mark' && (
          <p className='basis-pill mt-3'>
            Считаем по факту: отмеченная зарплата <strong>{rub(plan.basis)}</strong> за{' '}
            {plan.markMonth ? monthLabel(plan.markMonth).toLowerCase() : ''}.{' '}
            <button type='button' className='basis-link' onClick={() => update({ planBasis: 'income' })}>
              Считать от дохода в анкете
            </button>
          </p>
        )}
        <p className='prose-line mt-3'>
          Свободно после обязательных расходов и платежей: <strong>{rub(plan.free)}</strong>. Эти{' '}
          {rub(plan.free)} распределяются по долям из настроек, а вся сумма{' '}
          {rub(plan.basis)} идёт на жизнь и график по долгам.
        </p>
        <ul className='share-chips' aria-label='Доли из настроек'>
          {activeAllocKeys(p).map((k) => (
            <li key={k} className='share-chip'>
              <span className='share-chip-t'>{ALLOC_LABEL[k]}</span>
              <span className='share-chip-p'>{Math.round(pctOf(k))}%</span>
            </li>
          ))}
        </ul>
        <p className='mt-2 text-ink/70' style={{ fontSize: 'var(--fs-small)' }}>
          Проценты те же, что в настройках. <Link href='/settings' className='underline'>Изменить доли</Link>
        </p>
        <div
          className='mt-5 flex h-5 w-full overflow-hidden rounded-full'
          role='img'
          aria-label='Доли дохода по статьям'
        >
          {plan.shares.map((s) => (
            <div key={s.key} style={{ width: s.pct + '%', background: COLORS[s.key] }} />
          ))}
        </div>
        <div className='mt-5 inline-flex gap-1 rounded-xl border border-[rgba(217,164,65,0.28)] p-1' role='group' aria-label='Вид плана'>
          <button type='button' className={'btn ' + (view === 'lines' ? 'btn-primary' : '')} aria-pressed={view === 'lines'} onClick={() => setView('lines')}>
            Строки
          </button>
          <button type='button' className={'btn ' + (view === 'table' ? 'btn-primary' : '')} aria-pressed={view === 'table'} onClick={() => setView('table')}>
            Таблица
          </button>
        </div>

        {view === 'lines' ? (
          <ul className='mt-5 space-y-3'>
            {plan.shares.map((s) => (
              <li key={s.key} className='card flex items-start gap-3 p-4'>
                <span aria-hidden className='mt-2 h-3 w-3 shrink-0 rounded-full' style={{ background: COLORS[s.key] }} />
                <span>
                  <strong>{s.label}:</strong> {rub(s.rub)} в месяц
                  {SHARE_KEYS.includes(s.key) && <> · {sharePct(s.key as ShareKey)}% свободных</>}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className='card mt-5 overflow-x-auto'>
            <table className='w-full text-left'>
              <caption className='sr-only'>Распределение дохода за месяц</caption>
              <thead>
                <tr className='border-b border-[rgba(217,164,65,0.28)]'>
                  <th scope='col' className='p-3'>Статья</th>
                  <th scope='col' className='p-3'>Сумма</th>
                  <th scope='col' className='p-3'>Доля</th>
                </tr>
              </thead>
              <tbody>
                {plan.shares.map((s) => (
                  <tr key={s.key} className='border-b border-white/10'>
                    <td className='p-3'>{s.label}</td>
                    <td className='whitespace-nowrap p-3'>{rub(s.rub)}</td>
                    <td className='p-3'>{s.pct.toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ModelCard p={p} />

      {plan.wishes.length > 0 && (
        <section>
          <h2>Когда исполнятся желания</h2>
          <ul className='mt-4 space-y-3'>
            {plan.wishes.map((w) => {
              const late = w.reachedIn === null || (w.wanted !== null && w.reachedIn > w.wanted);
              return (
                <li key={w.id} className={'card border-l-4 p-4 ' + (late ? 'border-rose' : 'border-spruce')}>
                  <strong>{w.name || 'Без названия'}</strong>, {rub(w.cost)}
                  <br />
                  {w.reachedIn === null ? 'Накопить не получится за 30 лет при таких данных.' : 'Накопим через ' + months(w.reachedIn) + '.'}
                  {w.wanted !== null && <> Вы хотели через {months(w.wanted)}.</>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {verdicts.length > 0 && <WishReview verdicts={verdicts} />}

      {plan.tips.length > 0 && (
        <section>
          <h2>Рекомендации</h2>
          <ul className='prose-line mt-4 list-disc space-y-2 pl-6'>
            {plan.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>План по месяцам</h2>
        {view === 'lines' ? (
          <ul className='mt-4 space-y-3'>
            {shown.map((r) => (
              <li key={r.month} className='card p-4'>
                <strong>Месяц {r.month}:</strong> в долги {rub(r.debts)}, в накопления {rub(r.reserve)}, на желания {rub(r.wishes)}
                {r.growth > 0 && <>, на рост {rub(r.growth)}</>}. Остаток долгов: {rub(r.debtLeft)}.
              </li>
            ))}
          </ul>
        ) : (
          <div className='card mt-4 overflow-x-auto'>
            <table className='w-full text-left'>
              <caption className='sr-only'>План по месяцам</caption>
              <thead>
                <tr className='border-b border-[rgba(217,164,65,0.28)]'>
                  <th scope='col' className='p-3'>Месяц</th>
                  <th scope='col' className='p-3'>Долги</th>
                  <th scope='col' className='p-3'>Накопления</th>
                  <th scope='col' className='p-3'>Желания</th>
                  <th scope='col' className='p-3'>Рост</th>
                  <th scope='col' className='p-3'>Остаток долгов</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.month} className='border-b border-white/10'>
                    <td className='p-3'>{r.month}</td>
                    <td className='whitespace-nowrap p-3'>{rub(r.debts)}</td>
                    <td className='whitespace-nowrap p-3'>{rub(r.reserve)}</td>
                    <td className='whitespace-nowrap p-3'>{rub(r.wishes)}</td>
                    <td className='whitespace-nowrap p-3'>{rub(r.growth)}</td>
                    <td className='whitespace-nowrap p-3'>{rub(r.debtLeft)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {plan.rows.length > 12 && (
          <button type='button' className='btn btn-ghost mt-4' onClick={() => setAll(!all)}>
            {all ? 'Показать первый год' : 'Показать все ' + plan.rows.length + ' мес.'}
          </button>
        )}
      </section>

      <blockquote className='card p-5 font-serif italic'>«{rule.text}»</blockquote>

      <div className='flex flex-wrap gap-3'>
        <Link href='/path' className='btn btn-primary' onClick={() => update({ step: 5 })}>
          Изменить данные
        </Link>
      </div>
      <p className='text-ink/50' style={{ fontSize: 'var(--fs-small)' }}>
        Расчёты учебные: доходность накоплений условно принята за 8% годовых. Это не финансовая консультация.
      </p>
    </div>
  );
}
