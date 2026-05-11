"use client";

import * as echarts from "echarts";
import { useEffect, useMemo, useRef } from "react";

type ChartPanelProps = {
  title: string;
  subtitle?: string;
  kind: "bar" | "donut";
  data: Array<{ name: string; value: number }>;
};

export function ChartPanel({ title, subtitle, kind, data }: ChartPanelProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const option = useMemo(() => {
    if (kind === "donut") {
      return {
        tooltip: { trigger: "item" },
        color: ["#0f766e", "#e11d48", "#f59e0b", "#2563eb", "#64748b"],
        series: [
          {
            type: "pie",
            radius: ["48%", "72%"],
            avoidLabelOverlap: true,
            label: { color: "#243042" },
            data,
          },
        ],
      };
    }
    return {
      grid: { left: 130, right: 18, top: 20, bottom: 24 },
      tooltip: { trigger: "axis" },
      xAxis: { type: "value", axisLabel: { color: "#506172" }, splitLine: { lineStyle: { color: "#e6edf2" } } },
      yAxis: {
        type: "category",
        data: data.map((item) => item.name),
        axisLabel: { color: "#263545", width: 120, overflow: "truncate" },
      },
      color: ["#0f766e"],
      series: [{ type: "bar", data: data.map((item) => item.value), barMaxWidth: 16 }],
    };
  }, [data, kind]);

  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current);
    chart.setOption(option);
    const resize = () => chart.resize();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      chart.dispose();
    };
  }, [option]);

  return (
    <section className="panel chart-panel">
      <div className="section-heading">
        <div>
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
      </div>
      <div ref={ref} className="chart-canvas" />
    </section>
  );
}

