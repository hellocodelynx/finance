const mean = (values) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

export function forecastSeries(values) {
  if (!values.length) return { sma: 0, wma: 0, regression: 0 };
  const last = values.slice(-3);
  const sma = mean(last);
  const weights = last.map((_, index) => index + 1);
  const wma = last.reduce((sum, value, index) => sum + value * weights[index], 0) / weights.reduce((sum, value) => sum + value, 0);
  const n = values.length;
  const xMean = (n - 1) / 2;
  const yMean = mean(values);
  let numerator = 0;
  let denominator = 0;
  values.forEach((value, index) => {
    numerator += (index - xMean) * (value - yMean);
    denominator += (index - xMean) ** 2;
  });
  const slope = denominator ? numerator / denominator : 0;
  return { sma, wma, regression: Math.max(0, yMean + slope * (n - xMean)) };
}

export function forecastAccuracy(values, method) {
  if (values.length < 3) return { mae: 0, rmse: 0 };
  const errors = [];
  // Each test point is forecast using only earlier months to avoid look-ahead bias.
  for (let index = 2; index < values.length; index += 1) {
    const prediction = forecastSeries(values.slice(0, index))[method];
    errors.push(values[index] - prediction);
  }
  return {
    mae: mean(errors.map(Math.abs)),
    rmse: Math.sqrt(mean(errors.map((error) => error ** 2)))
  };
}

export function detectAnomaly(amount, history) {
  if (history.length < 3) return false;
  const average = mean(history);
  const deviation = Math.sqrt(mean(history.map((value) => (value - average) ** 2)));
  return deviation > 0 && Math.abs(amount - average) / deviation > 2.5;
}
