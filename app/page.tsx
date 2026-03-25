"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Papa from "papaparse";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import {
  LayoutDashboard,
  Map,
  Target,
  Network,
  Zap,
  Database,
  AlertTriangle,
  Image as ImageIcon,
  Search,
  Menu,
  X,
} from "lucide-react";

const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

const DATA_PATH = "/cybershelf_analysis_site";

type AnyRow = Record<string, any>;

const COLORS = [
  "#f43f5e",
  "#10b981",
  "#0ea5e9",
  "#8b5cf6",
  "#f59e0b",
  "#14b8a6",
  "#6366f1",
  "#ef4444",
];

const PLOT_IMAGES = [
  "target_positive_rates.png",
  "cluster_sizes.png",
  "cluster_target_heatmap.png",
  "train_test_pca_2d_full.png",
  "train_test_pca_2d_zoom_0_5_99_5.png",
  "train_clusters_pca_2d_full.png",
  "train_clusters_pca_2d_zoom_0_5_99_5.png",
  "top_missing_features.png",
  "top_drift_features.png",
  "top_global_feature_importance.png",
  "top_cluster_features_heatmap.png",
];

export default function CyberShelfEDAFull() {
  const [activeTab, setActiveTab] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedTarget, setSelectedTarget] = useState<string>("");
  const [searchFeature, setSearchFeature] = useState("");

  const [data, setData] = useState({
    summary: null as AnyRow | null,

    clientsMapCompressed: [] as AnyRow[],
    targetMapCompressed: [] as AnyRow[],
    clusterSummary: [] as AnyRow[],
    clusterTargetRatesExport: [] as AnyRow[],
    featureSummaryCards: [] as AnyRow[],
    targetSummaryCards: [] as AnyRow[],
    clusterSummaryCards: [] as AnyRow[],
    targetClusterCards: [] as AnyRow[],
    topFeaturePairs: [] as AnyRow[],
    exportMeta: null as AnyRow | null,

    targetRates: [] as AnyRow[],
    clusterSizes: [] as AnyRow[],
    clusterTargetRates: [] as AnyRow[],
    driftReport: [] as AnyRow[],
    missingReport: [] as AnyRow[],
    featureImportanceGlobal: [] as AnyRow[],
    featureImportanceByTargetTop: [] as AnyRow[],
    featureImportanceByClusterTop: [] as AnyRow[],
  });

  useEffect(() => {
    const fetchCSV = async (url: string) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Не удалось загрузить ${url}`);
      const text = await res.text();
      return new Promise<AnyRow[]>((resolve) => {
        Papa.parse(text, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          complete: (r) => resolve(r.data as AnyRow[]),
        });
      });
    };

    const fetchJSON = async (url: string) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Не удалось загрузить ${url}`);
      return res.json();
    };

    const loadAll = async () => {
      try {
        const [
          summary,

          clientsMapCompressed,
          targetMapCompressed,
          clusterSummary,
          clusterTargetRatesExport,
          featureSummaryCards,
          targetSummaryCards,
          clusterSummaryCards,
          targetClusterCards,
          topFeaturePairs,
          exportMeta,

          targetRates,
          clusterSizes,
          clusterTargetRates,
          driftReport,
          missingReport,
          featureImportanceGlobal,
          featureImportanceByTargetTop,
          featureImportanceByClusterTop,
        ] = await Promise.all([
          fetchJSON(`${DATA_PATH}/summary.json`),

          fetchCSV(`${DATA_PATH}/site_export/clients_map_compressed.csv`),
          fetchCSV(`${DATA_PATH}/site_export/target_map_compressed.csv`),
          fetchCSV(`${DATA_PATH}/site_export/cluster_summary.csv`),
          fetchCSV(`${DATA_PATH}/site_export/cluster_target_rates_export.csv`),
          fetchCSV(`${DATA_PATH}/site_export/feature_summary_cards.csv`),
          fetchCSV(`${DATA_PATH}/site_export/target_summary_cards.csv`),
          fetchCSV(`${DATA_PATH}/site_export/cluster_summary_cards.csv`),
          fetchCSV(`${DATA_PATH}/site_export/target_cluster_cards.csv`),
          fetchCSV(`${DATA_PATH}/site_export/top_feature_pairs.csv`),
          fetchJSON(`${DATA_PATH}/site_export/export_meta.json`),

          fetchCSV(`${DATA_PATH}/tables/target_rates.csv`),
          fetchCSV(`${DATA_PATH}/tables/cluster_sizes.csv`),
          fetchCSV(`${DATA_PATH}/tables/cluster_target_rates.csv`),
          fetchCSV(`${DATA_PATH}/tables/drift_report.csv`),
          fetchCSV(`${DATA_PATH}/tables/missing_report.csv`),
          fetchCSV(`${DATA_PATH}/tables/feature_importance_global.csv`),
          fetchCSV(`${DATA_PATH}/tables/feature_importance_by_target_top.csv`),
          fetchCSV(`${DATA_PATH}/tables/feature_importance_by_cluster_top.csv`),
        ]);

        setData({
          summary,

          clientsMapCompressed,
          targetMapCompressed,
          clusterSummary,
          clusterTargetRatesExport,
          featureSummaryCards,
          targetSummaryCards,
          clusterSummaryCards,
          targetClusterCards,
          topFeaturePairs,
          exportMeta,

          targetRates,
          clusterSizes,
          clusterTargetRates,
          driftReport,
          missingReport,
          featureImportanceGlobal,
          featureImportanceByTargetTop,
          featureImportanceByClusterTop,
        });

        const defaultTarget =
          targetSummaryCards?.[0]?.target || targetRates?.[0]?.target || "";
        setSelectedTarget(defaultTarget);
        setLoading(false);
      } catch (e: any) {
        console.error(e);
        setError(e.message || "Ошибка загрузки данных");
        setLoading(false);
      }
    };

    loadAll();
  }, []);

  const cardClass =
    "bg-[#121216] rounded-3xl border border-slate-800 shadow-sm";
  const sectionTitleClass = "text-lg font-black tracking-tight text-slate-100";

  const filteredFeatureCards = useMemo(() => {
    const q = searchFeature.trim().toLowerCase();
    if (!q) return data.featureSummaryCards;
    return data.featureSummaryCards.filter((f) =>
      String(f.feature || "")
        .toLowerCase()
        .includes(q),
    );
  }, [data.featureSummaryCards, searchFeature]);

  const mapTraces = useMemo(() => {
    if (!data.clientsMapCompressed.length) return [];

    const grouped: Record<string, AnyRow[]> = {};
    for (const row of data.clientsMapCompressed) {
      const cluster = String(row.cluster);
      if (!grouped[cluster]) grouped[cluster] = [];
      grouped[cluster].push(row);
    }

    return Object.entries(grouped).map(([cluster, rows], i) => ({
      x: rows.map((r) => r.x),
      y: rows.map((r) => r.y),
      mode: "markers",
      type: "scattergl",
      name: `Кластер ${cluster}`,
      marker: {
        size: rows.map((r) =>
          Math.max(4, Math.min(24, Math.sqrt(r.count || 1) * 1.8)),
        ),
        color: COLORS[i % COLORS.length],
        opacity: 0.8,
      },
      text: rows.map(
        (r) =>
          `Кластер: ${r.cluster}<br/>Плотность: ${r.count}<br/>Split: ${r.split || "n/a"}`,
      ),
      hoverinfo: "text",
    }));
  }, [data.clientsMapCompressed]);

  const availableTargets = useMemo(() => {
    return data.targetSummaryCards.map((d) => d.target).filter(Boolean);
  }, [data.targetSummaryCards]);

  const targetMapRows = useMemo(() => {
    return data.targetMapCompressed.filter((d) => d.target === selectedTarget);
  }, [data.targetMapCompressed, selectedTarget]);

  const targetMapTrace = useMemo(() => {
    if (!targetMapRows.length) return [];

    return [
      {
        x: targetMapRows.map((r) => r.x),
        y: targetMapRows.map((r) => r.y),
        mode: "markers",
        type: "scattergl",
        marker: {
          size: targetMapRows.map((r) =>
            Math.max(5, Math.min(24, Math.sqrt(r.count || 1) * 2)),
          ),
          color: targetMapRows.map((r) => r.class_rate),
          colorscale: "RdPu",
          cmin: 0,
          cmax: 1,
          opacity: 0.85,
          colorbar: {
            title: "class_rate",
          },
        },
        text: targetMapRows.map(
          (r) =>
            `Target: ${r.target}<br/>Кластер: ${r.cluster}<br/>Class rate: ${(Number(r.class_rate) * 100).toFixed(2)}%<br/>Count: ${r.count}`,
        ),
        hoverinfo: "text",
      },
    ];
  }, [targetMapRows]);

  const heatmapTargets = useMemo(() => {
    if (!data.clusterTargetRatesExport.length) return [];
    return Object.keys(data.clusterTargetRatesExport[0]).filter(
      (k) => k !== "cluster" && !k.startsWith("_"),
    );
  }, [data.clusterTargetRatesExport]);

  const qualityCards = useMemo(() => {
    return {
      driftTop: data.driftReport.slice(0, 10),
      missingTop: data.missingReport.slice(0, 10),
      featureTop: data.featureImportanceGlobal.slice(0, 10),
    };
  }, [data.driftReport, data.missingReport, data.featureImportanceGlobal]);

  if (loading || error) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] text-slate-100 flex items-center justify-center">
        {error ? (
          <div className="text-center">
            <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-4" />
            <p className="font-bold">{error}</p>
            <p className="text-sm text-slate-500 mt-2">
              Проверь, что папка лежит в{" "}
              <code>public/cybershelf_analysis_site</code>
            </p>
          </div>
        ) : (
          <div className="text-center">
            <Database className="w-10 h-10 text-rose-500 mx-auto mb-4 animate-pulse" />
            <p className="font-bold uppercase tracking-widest text-slate-500">
              Загружаем полный EDA...
            </p>
          </div>
        )}
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Обзор", icon: LayoutDashboard },
    { id: "map", label: "Карта клиентов", icon: Map },
    { id: "targets", label: "Продукты", icon: Target },
    { id: "clusters", label: "Сегменты", icon: Network },
    { id: "features", label: "Признаки", icon: Zap },
    { id: "quality", label: "Качество данных", icon: AlertTriangle },
    { id: "gallery", label: "Галерея графиков", icon: ImageIcon },
  ];

  const NavButtons = ({ mobile = false }: { mobile?: boolean }) => (
    <>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => {
            setActiveTab(tab.id);
            setMobileMenuOpen(false);
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition w-full ${
            activeTab === tab.id
              ? "bg-slate-800 text-rose-400 shadow-sm"
              : "text-slate-400 hover:text-slate-100"
          } ${mobile ? "justify-start" : ""}`}
        >
          <tab.icon className="w-4 h-4" />
          {tab.label}
        </button>
      ))}
    </>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-slate-100 transition-colors">
      <nav className="sticky top-0 z-50 bg-[#0a0a0c]/90 backdrop-blur-xl border-b border-slate-800">
        <div className="max-w-[1700px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white flex items-center justify-center shadow-lg">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-black text-xl leading-none">
                CyberShelf EDA
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Аналитический дашборд по Data Fusion 2026
              </p>
            </div>
          </div>

          <div className="hidden xl:flex bg-slate-900 rounded-2xl p-1.5 border border-slate-800">
            <NavButtons />
          </div>

          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="xl:hidden p-2 rounded-xl hover:bg-slate-900 border border-slate-800"
            aria-label="Открыть меню"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-slate-800 bg-[#0a0a0c] px-4 pb-4 pt-3">
            <div className="flex flex-col gap-2">
              <NavButtons mobile />
            </div>
          </div>
        )}
      </nav>

      <main className="max-w-[1700px] mx-auto px-4 md:px-6 py-6 space-y-6">
        {activeTab === "overview" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <StatCard
                title="Train shape"
                value={String(data.summary?.train_shape?.join(" × ") || "-")}
              />
              <StatCard
                title="Test shape"
                value={String(data.summary?.test_shape?.join(" × ") || "-")}
              />
              <StatCard
                title="Число таргетов"
                value={String(data.summary?.n_targets || "-")}
              />
              <StatCard
                title="Главный кластерный столбец"
                value={String(data.summary?.main_cluster_col || "-")}
              />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className={`${cardClass} p-6`}>
                <h2 className={sectionTitleClass}>Доли сегментов</h2>
                <div className="h-80 mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.clusterSummary}
                        dataKey="size"
                        nameKey="cluster"
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={110}
                        paddingAngle={3}
                      >
                        {data.clusterSummary.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={`${cardClass} p-6`}>
                <h2 className={sectionTitleClass}>Топ продуктов по частоте</h2>
                <div className="h-80 mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.targetRates.slice(0, 15)}
                      layout="vertical"
                      margin={{ left: 60, right: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis type="number" />
                      <YAxis dataKey="target" type="category" width={90} />
                      <Tooltip />
                      <Bar dataKey="positive_rate" radius={[0, 8, 8, 0]}>
                        {data.targetRates.slice(0, 15).map((_, i) => (
                          <Cell key={i} fill={i < 5 ? "#f43f5e" : "#94a3b8"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === "map" && (
          <>
            <div className={`${cardClass} p-6`}>
              <h2 className={sectionTitleClass}>
                Карта клиентов в PCA-пространстве
              </h2>
              <p className="text-sm text-slate-500 mt-1 mb-4">
                Файл: <code>clients_map_compressed.csv</code>
              </p>
              <div className="h-[75vh]">
                <Plot
                  data={mapTraces as any}
                  layout={{
                    autosize: true,
                    margin: { l: 0, r: 0, t: 0, b: 0 },
                    plot_bgcolor: "transparent",
                    paper_bgcolor: "transparent",
                    xaxis: { visible: false },
                    yaxis: { visible: false },
                    legend: {
                      bgcolor: "rgba(15,23,42,0.8)",
                    },
                  }}
                  config={{
                    responsive: true,
                    displayModeBar: false,
                    scrollZoom: true,
                  }}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
            </div>

            <div className={`${cardClass} p-6`}>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <h2 className={sectionTitleClass}>Target landscape</h2>
                <select
                  value={selectedTarget}
                  onChange={(e) => setSelectedTarget(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-700 bg-transparent"
                >
                  {availableTargets.map((t) => (
                    <option key={t} value={t} className="bg-slate-900">
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="h-[65vh]">
                <Plot
                  data={targetMapTrace as any}
                  layout={{
                    autosize: true,
                    margin: { l: 0, r: 0, t: 0, b: 0 },
                    plot_bgcolor: "transparent",
                    paper_bgcolor: "transparent",
                    xaxis: { visible: false },
                    yaxis: { visible: false },
                  }}
                  config={{
                    responsive: true,
                    displayModeBar: false,
                    scrollZoom: true,
                  }}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
            </div>
          </>
        )}

        {activeTab === "targets" && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className={`${cardClass} p-6`}>
              <h2 className={sectionTitleClass}>Все target rates</h2>
              <div className="h-[700px] mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.targetRates}
                    layout="vertical"
                    margin={{ left: 70, right: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis type="number" />
                    <YAxis dataKey="target" type="category" width={100} />
                    <Tooltip />
                    <Bar dataKey="positive_rate" radius={[0, 8, 8, 0]}>
                      {data.targetRates.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={`${cardClass} p-6`}>
              <h2 className={sectionTitleClass}>Target × Cluster</h2>
              <p className="text-sm text-slate-500 mt-1 mb-6">
                Файл: <code>target_cluster_cards.csv</code>
              </p>
              <div className="overflow-auto max-h-[760px] rounded-2xl border border-slate-800">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-900">
                    <tr>
                      <th className="text-left px-4 py-3">Кластер</th>
                      <th className="text-left px-4 py-3">Target</th>
                      <th className="text-right px-4 py-3">Positive rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.targetClusterCards.slice(0, 120).map((r, i) => (
                      <tr key={i} className="border-t border-slate-800">
                        <td className="px-4 py-3">{r.cluster}</td>
                        <td className="px-4 py-3 font-mono">{r.target}</td>
                        <td className="px-4 py-3 text-right font-bold text-rose-500">
                          {(Number(r.positive_rate) * 100).toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === "clusters" && (
          <div className="space-y-6">
            <div className={`${cardClass} p-6 overflow-auto`}>
              <h2 className={sectionTitleClass}>Heatmap профилей кластеров</h2>
              <p className="text-sm text-slate-500 mt-1 mb-8">
                Файл: <code>cluster_target_rates_export.csv</code>
              </p>

              <div className="min-w-[1000px]">
                <div className="flex mb-2">
                  <div className="w-28 shrink-0"></div>
                  {heatmapTargets.slice(0, 18).map((target) => (
                    <div
                      key={target}
                      className="flex-1 text-center font-mono text-[10px] text-slate-400 -rotate-45 origin-bottom-left truncate px-2"
                    >
                      {target}
                    </div>
                  ))}
                </div>

                <div className="space-y-1 mt-12">
                  {data.clusterTargetRatesExport.map((row, i) => (
                    <div key={i} className="flex items-center group">
                      <div className="w-28 shrink-0 font-bold text-sm">
                        Кластер {row.cluster}
                      </div>
                      {heatmapTargets.slice(0, 18).map((target) => {
                        const val = Number(row[target]) || 0;
                        const opacity = Math.min(val * 3, 1);
                        return (
                          <div
                            key={target}
                            className="flex-1 aspect-square p-0.5 relative"
                          >
                            <div
                              className="w-full h-full rounded-md transition-all group-hover:scale-105"
                              style={{
                                backgroundColor: `rgba(244,63,94,${opacity})`,
                              }}
                              title={`${target}: ${(val * 100).toFixed(2)}%`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className={`${cardClass} p-6`}>
              <h2 className={sectionTitleClass}>Размеры кластеров</h2>
              <div className="h-80 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.clusterSizes}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="cluster" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {data.clusterSizes.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {activeTab === "features" && (
          <div className="space-y-6">
            <div className={`${cardClass} p-6`}>
              <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                <div>
                  <h2 className={sectionTitleClass}>Исследователь признаков</h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Используются: <code>feature_summary_cards.csv</code>,{" "}
                    <code>feature_importance_global.csv</code>,{" "}
                    <code>feature_importance_by_cluster_top.csv</code>,{" "}
                    <code>top_feature_pairs.csv</code>
                  </p>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    value={searchFeature}
                    onChange={(e) => setSearchFeature(e.target.value)}
                    placeholder="Поиск признака"
                    className="pl-9 pr-3 py-2 rounded-xl border border-slate-700 bg-transparent"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredFeatureCards.slice(0, 24).map((f, i) => {
                  const driftVal = Number(f.abs_mean_diff || f.drift || 0);
                  const globalVal = Number(f.global_score || 0);
                  return (
                    <div
                      key={i}
                      className={`${cardClass} p-5 hover:border-rose-700 transition`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-mono text-sm font-bold">
                          {f.feature}
                        </h3>
                        <span className="text-xs font-bold text-rose-500">
                          #{i + 1}
                        </span>
                      </div>

                      <div className="mt-4 space-y-3 text-sm">
                        <MetricBar
                          label="Global score"
                          value={globalVal}
                          pct={Math.min(globalVal * 100, 100)}
                          color="bg-emerald-500"
                        />
                        <MetricBar
                          label="Cluster eta²"
                          value={Number(f.cluster_eta2 || 0)}
                          pct={Math.min(Number(f.cluster_eta2 || 0) * 100, 100)}
                          color="bg-violet-500"
                        />
                        <MetricBar
                          label="Drift"
                          value={driftVal}
                          pct={Math.min(driftVal * 200, 100)}
                          color="bg-rose-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={`${cardClass} p-6`}>
                <h2 className={sectionTitleClass}>Топ пары признаков</h2>
                <div className="mt-4 space-y-2">
                  {data.topFeaturePairs.slice(0, 14).map((r, i) => (
                    <div key={i} className="rounded-2xl bg-slate-900 px-3 py-3">
                      <div className="font-mono text-xs">{r.feature_1}</div>
                      <div className="font-mono text-xs text-slate-500 mt-1">
                        {r.feature_2}
                      </div>
                      <div className="mt-2 text-sm font-bold text-rose-500">
                        corr = {Number(r.corr).toFixed(4)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "quality" && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <QualityTableCard
              title="Топ drift features"
              rows={qualityCards.driftTop}
              valueKey="abs_mean_diff"
              labelKey="feature"
            />
            <QualityTableCard
              title="Топ missing features"
              rows={qualityCards.missingTop}
              valueKey="train_missing"
              labelKey="feature"
            />
            <QualityTableCard
              title="Топ global features"
              rows={qualityCards.featureTop}
              valueKey="global_score"
              labelKey="feature"
            />
          </div>
        )}

        {activeTab === "gallery" && (
          <div className="space-y-6">
            <div className={`${cardClass} p-6`}>
              <h2 className={sectionTitleClass}>Галерея offline-графиков</h2>
              <p className="text-sm text-slate-500 mt-1">
                Это готовые изображения из папки <code>plots/</code>, которые
                можно использовать на лендинге, в презентации или как fallback
                для мобильной версии.
              </p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {PLOT_IMAGES.map((img) => (
                <div key={img} className={`${cardClass} p-4`}>
                  <div className="text-sm font-bold mb-3">{img}</div>
                  <img
                    src={`${DATA_PATH}/plots/${img}`}
                    alt={img}
                    className="w-full rounded-2xl border border-slate-800"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="bg-[#121216] rounded-3xl border border-slate-800 p-6 shadow-sm">
      <div className="text-xs uppercase tracking-widest text-slate-400 font-bold">
        {title}
      </div>
      <div className="text-3xl font-black mt-3">{value}</div>
    </div>
  );
}

function MetricBar({
  label,
  value,
  pct,
  color,
}: {
  label: string;
  value: number;
  pct: number;
  color: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-bold mb-1">
        <span className="text-slate-400">{label}</span>
        <span>{Number(value).toFixed(4)}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function QualityTableCard({
  title,
  rows,
  labelKey,
  valueKey,
}: {
  title: string;
  rows: AnyRow[];
  labelKey: string;
  valueKey: string;
}) {
  return (
    <div className="bg-[#121216] rounded-3xl border border-slate-800 p-6 shadow-sm">
      <h2 className="text-lg font-black">{title}</h2>
      <div className="mt-4 space-y-2">
        {rows.map((r, i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-2xl bg-slate-900 px-3 py-3"
          >
            <span className="font-mono text-xs">{r[labelKey]}</span>
            <span className="font-bold text-rose-500 text-sm">
              {Number(r[valueKey]).toFixed(4)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
