import React from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { BarChart, PieChart } from 'react-native-chart-kit';
import { formatMoney } from '@/lib/format';
import { colors, font, spacing } from '@/lib/theme';

const chartConfig = {
  backgroundGradientFrom: colors.white,
  backgroundGradientTo: colors.white,
  backgroundGradientFromOpacity: 1,
  backgroundGradientToOpacity: 1,
  color: (opacity = 1) => `rgba(15, 163, 163, ${opacity})`,
  labelColor: () => colors.textMuted,
  fillShadowGradientFrom: colors.teal,
  fillShadowGradientTo: colors.teal,
  fillShadowGradientFromOpacity: 1,
  fillShadowGradientToOpacity: 0.55,
  barPercentage: 0.6,
  barRadius: 6,
  decimalPlaces: 0,
  propsForBackgroundLines: { stroke: colors.border, strokeDasharray: '4 6' },
  propsForLabels: { fontSize: 11 },
};

/** Usable chart width inside a padded card on the current screen (capped for web/tablets). */
export function useChartWidth(horizontalPadding = 66) {
  const { width } = useWindowDimensions();
  return Math.min(width, 520) - horizontalPadding;
}

/** Bar chart of amounts (in cents) per label. Values are plotted in whole currency units. */
export function SpendingBarChart({ labels, values, height = 200 }: { labels: string[]; values: number[]; height?: number }) {
  const width = useChartWidth();
  return (
    <BarChart
      data={{ labels, datasets: [{ data: values.map((v) => Math.round(v / 100)) }] }}
      width={width}
      height={height}
      yAxisLabel=""
      yAxisSuffix=""
      fromZero
      withInnerLines
      showBarTops={false}
      chartConfig={chartConfig}
      style={{ marginLeft: -12, borderRadius: 12 }}
    />
  );
}

export interface PieSlice {
  name: string;
  value: number; // cents
  color: string;
}

/** Donut-style pie with our own legend (amounts + percentages) for readability. */
export function CategoryPieChart({ slices, currency }: { slices: PieSlice[]; currency: string }) {
  const width = useChartWidth();
  const total = slices.reduce((s, x) => s + x.value, 0);
  const size = Math.min(width, 200);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
      <View style={{ width: size, height: size }}>
        <PieChart
          data={slices.map((s) => ({ name: s.name, value: s.value / 100, color: s.color }))}
          width={size}
          height={size}
          accessor="value"
          backgroundColor="transparent"
          paddingLeft={String(size / 4)}
          hasLegend={false}
          chartConfig={chartConfig}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: size * 0.27,
            top: size * 0.27,
            width: size * 0.46,
            height: size * 0.46,
            borderRadius: size,
            backgroundColor: colors.white,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={font.tiny}>Total</Text>
          <Text style={{ fontWeight: '800', color: colors.navy, fontSize: 13 }} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(total, currency)}
          </Text>
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 150, paddingLeft: spacing.md }}>
        {slices.map((s) => (
          <View key={s.name} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 4 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.color, marginRight: 8 }} />
            <Text style={{ flex: 1, color: colors.navy, fontSize: 13 }} numberOfLines={1}>
              {s.name}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {total ? Math.round((s.value / total) * 100) : 0}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Simple horizontal bars, e.g. individual contribution breakdown. */
export function HorizontalBars({
  items,
  currency,
}: {
  items: { label: string; value: number; secondary?: string; color?: string }[];
  currency: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <View>
      {items.map((i) => (
        <View key={i.label} style={{ marginBottom: spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={{ color: colors.navy, fontWeight: '600' }}>{i.label}</Text>
            <Text style={{ color: colors.navy, fontWeight: '700' }}>{formatMoney(i.value, currency)}</Text>
          </View>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.surface, overflow: 'hidden' }}>
            <View
              style={{
                width: `${(i.value / max) * 100}%`,
                height: '100%',
                borderRadius: 5,
                backgroundColor: i.color ?? colors.teal,
              }}
            />
          </View>
          {i.secondary ? <Text style={[font.tiny, { marginTop: 4 }]}>{i.secondary}</Text> : null}
        </View>
      ))}
    </View>
  );
}
