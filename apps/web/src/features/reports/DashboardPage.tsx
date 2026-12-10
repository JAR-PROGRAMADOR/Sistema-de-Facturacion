import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarBlank, MagnifyingGlass, Plus, X } from '@phosphor-icons/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError } from '../../shared/api/error';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { Spinner } from '../../shared/ui/Spinner';
import { useLowStock, useSalesSummary } from './api';
import { useTranslation } from 'react-i18next';

const dateInputValue = (date: Date) => date.toISOString().slice(0, 10);

interface ChartDay {
  day: string;
  label: string;
  total: number;
  cost: number;
  profit: number;
  salesCount: number;
}

// Serie diaria de 30 días (los días sin ventas quedan en cero).
function buildChartDays(
  daily: Array<{ day: string; salesCount: number; total: number; cost: number }>,
  labelFmt: Intl.DateTimeFormat,
): ChartDay[] {
  const end = new Date(`${dateInputValue(new Date())}T00:00:00Z`);
  const values = new Map(daily.map((item) => [item.day, item]));
  return Array.from({ length: 30 }, (_, index) => {
    const date = new Date(end);
    date.setUTCDate(end.getUTCDate() - (29 - index));
    const day = date.toISOString().slice(0, 10);
    const item = values.get(day);
    const total = item?.total ?? 0;
    const cost = item?.cost ?? 0;
    return {
      day,
      label: labelFmt.format(date),
      total,
      cost,
      profit: total - cost,
      salesCount: item?.salesCount ?? 0,
    };
  });
}

interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: ChartDay;
}

function ChartTooltip({ active, payload, format }: {
  active?: boolean;
  payload?: TooltipEntry[];
  format: (amount: number) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  return (
    <div className="dashboard__tooltip">
      <span className="dashboard__tooltip-date">{datum?.day ?? ''}</span>
      {payload.map((entry) => (
        <span key={entry.name} className="dashboard__tooltip-row">
          <i style={{ background: entry.color ?? '#438dff' }} />
          {entry.name}
          <strong>{format(Number(entry.value ?? 0))}</strong>
        </span>
      ))}
    </div>
  );
}

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const { companyId, companies, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const from = dateInputValue(new Date(Date.now() - 29 * 86_400_000));
  const to = dateInputValue(new Date());
  const sales = useSalesSummary(companyId, isPlatform, from, to);
  const lowStock = useLowStock(companyId, isPlatform);
  const [stockQuery, setStockQuery] = useState('');
  const companyName = companies.find((company) => company.id === companyId)?.name;
  const dateFormatter = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const compactCurrency = (amount: number) => amount.toLocaleString(i18n.language, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const compactNumber = (value: number) => value.toLocaleString(i18n.language, {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  const days = buildChartDays(sales.data?.daily ?? [], dateFormatter);
  const lastWeek = days.slice(-7);
  const lastWeekTotal = lastWeek.reduce((acc, day) => acc + day.total, 0);
  const maxDay = days.reduce((best, day) => (day.total > best.total ? day : best), days[0]!);

  // Variación frente a los 15 días anteriores, con los mismos datos cargados.
  const sum = (items: ChartDay[], key: 'total' | 'salesCount') =>
    items.reduce((acc, item) => acc + item[key], 0);
  const deltaPct = (curr: number, prev: number): number | null =>
    prev > 0 ? ((curr - prev) / prev) * 100 : null;
  const formatDelta = (value: number | null) =>
    value === null
      ? '—'
      : `${value.toLocaleString(i18n.language, { maximumFractionDigits: 1, signDisplay: 'exceptZero' })} %`;
  const revenueDelta = deltaPct(sum(days.slice(15), 'total'), sum(days.slice(0, 15), 'total'));
  const countDelta = deltaPct(sum(days.slice(15), 'salesCount'), sum(days.slice(0, 15), 'salesCount'));
  const deltaClass = (value: number | null) =>
    value === null ? 'dashboard__delta--flat' : value >= 0 ? 'dashboard__delta--up' : 'dashboard__delta--down';

  // El buscador del encabezado filtra los productos que necesitan atención.
  const query = stockQuery.trim().toLowerCase();
  const filteredStock = (lowStock.data ?? []).filter(
    (product) => !query || product.name.toLowerCase().includes(query) || product.sku.toLowerCase().includes(query),
  );

  if (companyLoading || sales.isLoading || lowStock.isLoading) {
    return <div className="center"><Spinner /></div>;
  }

  if (!companyId) {
    return (
      <section className="card">
        <h1>{t('dashboard.title')}</h1>
        <p className="muted">{t('dashboard.selectCompany')}</p>
      </section>
    );
  }

  return (
    <div className="dashboard dashboard--dark stack">
      <section className="dashboard__welcome">
        <div>
          <span className="dashboard__eyebrow"><span className="dashboard__live-dot" /> {t('dashboard.eyebrow')}</span>
          <h1>{companyName ? t('dashboard.welcomeCompany', { name: companyName }) : t('dashboard.welcome')}</h1>
          <p>{t('dashboard.subtitle')}</p>
        </div>
        <div className="dashboard__welcome-actions">
          <div className="dashboard__search" role="search">
            <MagnifyingGlass size={18} weight="regular" aria-hidden="true" />
            <input
              type="search"
              value={stockQuery}
              onChange={(event) => setStockQuery(event.target.value)}
              placeholder={t('dashboard.searchPlaceholder')}
              aria-label={t('dashboard.searchLabel')}
            />
            {stockQuery && (
              <button
                type="button"
                className="dashboard__search-clear"
                onClick={() => setStockQuery('')}
                aria-label={t('dashboard.clearSearch')}
              >
                <X size={14} weight="bold" aria-hidden="true" />
              </button>
            )}
          </div>
          <span className="dashboard__date">
            <CalendarBlank size={16} weight="regular" aria-hidden="true" />
            {dateFormatter.format(new Date())}
          </span>
          <Link className="dashboard__action" to="/ventas">
            <Plus size={18} weight="bold" aria-hidden="true" /> {t('dashboard.newSale')}
          </Link>
        </div>
      </section>

      {(sales.isError || lowStock.isError) && (
        <div className="dashboard__notice" role="status">
          {sales.isError && <p className="field__error">{sales.error instanceof ApiError ? sales.error.message : t('dashboard.salesLoadError')}</p>}
          {lowStock.isError && <p className="field__error">{lowStock.error instanceof ApiError ? lowStock.error.message : t('dashboard.inventoryLoadError')}</p>}
        </div>
      )}

      <div className="dashboard__frame">
        <section className="dashboard__metrics">
        <article className="dashboard__metric dashboard__metric--revenue">
          <div className="dashboard__metric-top"><span className="dashboard__metric-icon">↗</span><span className="dashboard__metric-period">{t('dashboard.revenuePeriod')}</span></div>
          <span className="dashboard__metric-label">{t('dashboard.revenueLabel')}</span>
          <strong>{compactCurrency(sales.data?.total ?? 0)}</strong>
          <span className="dashboard__metric-foot">
            <span className={`dashboard__delta ${deltaClass(revenueDelta)}`}>{formatDelta(revenueDelta)}</span>
            <span className="dashboard__metric-note">{t('dashboard.vsPrevious')}</span>
          </span>
        </article>
        <article className="dashboard__metric dashboard__metric--count">
          <div className="dashboard__metric-top"><span className="dashboard__metric-icon">▤</span><span className="dashboard__metric-period">{t('dashboard.activityPeriod')}</span></div>
          <span className="dashboard__metric-label">{t('dashboard.salesCountLabel')}</span>
          <strong>{sales.data?.salesCount ?? 0}</strong>
          <span className="dashboard__metric-foot">
            <span className={`dashboard__delta ${deltaClass(countDelta)}`}>{formatDelta(countDelta)}</span>
            <span className="dashboard__metric-note">{t('dashboard.vsPrevious')}</span>
          </span>
          <div className="dashboard__metric-accent" />
        </article>
        <article className="dashboard__metric dashboard__metric--tax">
          <div className="dashboard__metric-top"><span className="dashboard__metric-icon">◉</span><span className="dashboard__metric-period">{t('dashboard.taxesPeriod')}</span></div>
          <span className="dashboard__metric-label">{t('dashboard.taxesLabel')}</span>
          <strong>{compactCurrency(sales.data?.taxTotal ?? 0)}</strong>
          <span className="dashboard__metric-note">{t('dashboard.taxesNote')}</span>
          <div className="dashboard__metric-accent" />
        </article>
        <article className="dashboard__metric dashboard__metric--stock">
          <div className="dashboard__metric-top"><span className="dashboard__metric-icon">!</span><span className="dashboard__metric-period">{t('dashboard.inventoryPeriod')}</span></div>
          <span className="dashboard__metric-label">{t('dashboard.stockAlertsLabel')}</span>
          <strong>{lowStock.data?.length ?? 0}</strong>
          <span className="dashboard__metric-note">{t('dashboard.stockAlertsNote')}</span>
          <Link className="dashboard__metric-link" to="/inventario">{t('dashboard.reviewInventory')} <span aria-hidden="true">→</span></Link>
        </article>
      </section>

      <div className="dashboard__charts">
        <section className="card dashboard__chart-card">
          <header className="dashboard__section-header">
            <div>
              <span className="dashboard__eyebrow dashboard__eyebrow--light">{t('dashboard.salesPerformance')}</span>
              <h2>{t('dashboard.revenueOverTime')}</h2>
              <p className="muted">{t('dashboard.dailyActivity')}</p>
            </div>
            <div className="dashboard__chart-total"><span>{t('dashboard.periodTotal')}</span><strong>{compactCurrency(sales.data?.total ?? 0)}</strong></div>
          </header>
          <div className="dashboard__chart-legend">
            <span><i className="dashboard__legend-dot dashboard__legend-dot--revenue" /> {t('dashboard.revenue')}</span>
            <span><i className="dashboard__legend-dot dashboard__legend-dot--cost" /> {t('dashboard.costs')}</span>
            <span className="muted">{t('dashboard.last30')}</span>
          </div>
          {sales.isError ? <p className="muted">{t('dashboard.chartLoadError')}</p> : (sales.data?.daily.length ?? 0) === 0 ? (
            <div className="dashboard__chart-empty">
              <span aria-hidden="true">↗</span>
              <p>{t('dashboard.noSalesPeriod')}</p>
              <Link to="/ventas">{t('dashboard.registerFirstSale')}</Link>
            </div>
          ) : (
            <div className="dashboard__chart-wrap">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#438dff" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#438dff" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="costFill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#43d5a5" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#43d5a5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#252d37" strokeDasharray="3 6" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#7c8999', fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    interval={4}
                  />
                  <YAxis
                    tickFormatter={compactNumber}
                    tick={{ fill: '#7c8999', fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={48}
                    domain={[0, (dataMax: number) => dataMax * 1.15]}
                  />
                  <Tooltip content={<ChartTooltip format={compactCurrency} />} cursor={{ stroke: '#3a4552', strokeWidth: 1 }} />
                  <Area type="monotone" dataKey="total" name={t('dashboard.revenue')} stroke="#438dff" strokeWidth={2.5} fill="url(#revenueFill)" dot={false} activeDot={{ r: 4, fill: '#11161d', stroke: '#438dff', strokeWidth: 2 }} />
                  <Area type="monotone" dataKey="cost" name={t('dashboard.costs')} stroke="#43d5a5" strokeWidth={2.5} fill="url(#costFill)" dot={false} activeDot={{ r: 4, fill: '#11161d', stroke: '#43d5a5', strokeWidth: 2 }} />
                  {maxDay.total > 0 && (
                    <ReferenceDot
                      x={maxDay.label}
                      y={maxDay.total}
                      r={4}
                      fill="#11161d"
                      stroke="#438dff"
                      strokeWidth={2}
                      label={{ value: compactCurrency(maxDay.total), fill: '#eaf0f8', fontSize: 12, fontWeight: 700, position: 'top' }}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <div className="dashboard__side">
          <section className="card dashboard__side-card">
            <header className="dashboard__section-header">
              <div>
                <span className="dashboard__eyebrow dashboard__eyebrow--light">{t('dashboard.grossProfit')}</span>
                <h2>{t('dashboard.profitPerDay')}</h2>
              </div>
              <div className="dashboard__side-total"><span>{t('dashboard.periodTotal')}</span><strong>{compactCurrency(sales.data?.grossProfit ?? 0)}</strong></div>
            </header>
            {sales.isError ? <p className="muted">{t('dashboard.chartLoadErrorShort')}</p> : (sales.data?.daily.length ?? 0) === 0 ? (
              <p className="muted">{t('dashboard.noSalesPeriod')}</p>
            ) : (
              <div className="dashboard__chart-wrap">
                <ResponsiveContainer width="100%" height={150}>
                  <BarChart data={days} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="28%">
                    <defs>
                      <linearGradient id="profitFill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#438dff" />
                        <stop offset="100%" stopColor="#438dff" stopOpacity={0.35} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#7c8999', fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      interval={14}
                    />
                    <YAxis hide domain={[0, (dataMax: number) => dataMax * 1.1]} />
                    <Tooltip content={<ChartTooltip format={compactCurrency} />} cursor={{ fill: 'rgba(67, 141, 255, 0.07)' }} />
                    <Bar dataKey="profit" name={t('dashboard.profit')} fill="url(#profitFill)" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className="card dashboard__side-card">
            <header className="dashboard__section-header">
              <div>
                <span className="dashboard__eyebrow dashboard__eyebrow--light">{t('dashboard.last7')}</span>
                <h2>{t('dashboard.recentRevenue')}</h2>
              </div>
              <div className="dashboard__side-total"><span>{t('dashboard.total7')}</span><strong>{compactCurrency(lastWeekTotal)}</strong></div>
            </header>
            {sales.isError ? <p className="muted">{t('dashboard.chartLoadErrorShort')}</p> : (sales.data?.daily.length ?? 0) === 0 ? (
              <p className="muted">{t('dashboard.noSalesPeriod')}</p>
            ) : (
              <div className="dashboard__chart-wrap">
                <ResponsiveContainer width="100%" height={90}>
                  <AreaChart data={lastWeek} margin={{ top: 6, right: 4, bottom: 0, left: 4 }}>
                    <defs>
                      <linearGradient id="sparkFill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#43d5a5" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#43d5a5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#7c8999', fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis hide domain={[0, (dataMax: number) => dataMax * 1.15]} />
                    <Tooltip content={<ChartTooltip format={compactCurrency} />} cursor={{ stroke: '#3a4552', strokeWidth: 1 }} />
                    <Area type="monotone" dataKey="total" name={t('dashboard.revenue')} stroke="#43d5a5" strokeWidth={2.5} fill="url(#sparkFill)" dot={false} activeDot={{ r: 3.5, fill: '#11161d', stroke: '#43d5a5', strokeWidth: 2 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>
      </div>

      <div className="dashboard__details">
        <section className="card">
          <header className="dashboard__section-header">
            <div><span className="dashboard__eyebrow dashboard__eyebrow--light">{t('dashboard.recentActivity')}</span><h2>{t('dashboard.recentActivityTitle')}</h2><p className="muted">{t('dashboard.dailySummary')}</p></div>
            <Link className="dashboard__text-link" to="/ventas">{t('dashboard.all')} <span aria-hidden="true">→</span></Link>
          </header>
          {sales.isError ? <p className="muted">{t('dashboard.noAccessSales')}</p> : (sales.data?.daily.length ?? 0) === 0 ? <p className="muted">{t('dashboard.noSalesPeriod')}</p> : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>{t('dashboard.tableDate')}</th><th>{t('dashboard.tableSales')}</th><th>{t('dashboard.tableTotal')}</th></tr></thead>
                <tbody>
                  {sales.data!.daily.slice(-7).reverse().map((day) => (
                    <tr key={day.day}>
                      <td>{day.day}</td><td>{day.salesCount}</td><td>{day.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card dashboard__stock-card">
          <header className="dashboard__section-header">
            <div><span className="dashboard__eyebrow dashboard__eyebrow--light">{t('dashboard.stockControl')}</span><h2>{t('dashboard.needsAttention')}</h2><p className="muted">{query ? t('dashboard.stockSearchMatches', { count: filteredStock.length, query: stockQuery.trim() }) : t('dashboard.stockSearchHint')}</p></div>
            <Link className="dashboard__text-link" to="/inventario">{t('dashboard.viewAll')} <span aria-hidden="true">→</span></Link>
          </header>
          {lowStock.isError ? <p className="muted">{t('dashboard.noAccessInventory')}</p> : (lowStock.data?.length ?? 0) === 0 ? <p className="muted">{t('dashboard.noLowStock')}</p> : filteredStock.length === 0 ? <p className="muted">{t('dashboard.noMatches', { query: stockQuery.trim() })}</p> : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>{t('dashboard.tableProduct')}</th><th>{t('dashboard.tableStock')}</th><th>{t('dashboard.tableMin')}</th></tr></thead>
                <tbody>
                  {filteredStock.slice(0, 7).map((product) => (
                    <tr key={product.productId}>
                      <td><strong>{product.name}</strong><div className="muted">{product.sku}</div></td>
                      <td>{product.quantity}</td><td>{product.minStock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
      </div>
    </div>
  );
}
