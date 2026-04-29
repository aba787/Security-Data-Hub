/**
 * Isolation Forest anomaly detection implementation.
 * Detects suspicious users based on DownloadSize and FailedAttempts.
 */

interface DataPoint {
  downloadSize: number;
  failedAttempts: number;
}

interface AnomalyScore {
  score: number;
  prediction: 1 | -1;
  label: "Normal" | "Suspicious";
}

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function buildIsolationTree(
  data: DataPoint[],
  depth: number,
  maxDepth: number,
): (point: DataPoint) => number {
  if (depth >= maxDepth || data.length <= 1) {
    return () => depth;
  }

  const features: (keyof DataPoint)[] = ["downloadSize", "failedAttempts"];
  const feature = features[Math.floor(Math.random() * features.length)];

  const values = data.map((d) => d[feature]);
  const min = Math.min(...values);
  const max = Math.max(...values);

  if (min === max) {
    return () => depth;
  }

  const splitValue = randomBetween(min, max);
  const left = data.filter((d) => d[feature] < splitValue);
  const right = data.filter((d) => d[feature] >= splitValue);

  const leftTree = buildIsolationTree(left, depth + 1, maxDepth);
  const rightTree = buildIsolationTree(right, depth + 1, maxDepth);

  return (point: DataPoint) => {
    if (point[feature] < splitValue) {
      return leftTree(point);
    }
    return rightTree(point);
  };
}

function averagePathLength(n: number): number {
  if (n <= 1) return 0;
  return 2 * (Math.log(n - 1) + 0.5772156649) - (2 * (n - 1)) / n;
}

export function runIsolationForest(
  dataPoints: (DataPoint & { userId: number; username: string })[],
  numTrees = 100,
): (DataPoint & { userId: number; username: string; anomalyScore: number; prediction: 1 | -1; label: "Normal" | "Suspicious" })[] {
  const n = dataPoints.length;
  const maxDepth = Math.ceil(Math.log2(Math.max(n, 2)));
  const trees: ((point: DataPoint) => number)[] = [];

  for (let i = 0; i < numTrees; i++) {
    trees.push(buildIsolationTree(dataPoints, 0, maxDepth));
  }

  return dataPoints.map((point) => {
    const avgPathLen = trees.reduce((sum, tree) => sum + tree(point), 0) / numTrees;
    const score = Math.pow(2, -avgPathLen / averagePathLength(n));

    // Threshold: score > 0.6 is suspicious
    const prediction: 1 | -1 = score > 0.6 ? -1 : 1;
    const label: "Normal" | "Suspicious" = prediction === -1 ? "Suspicious" : "Normal";

    return { ...point, anomalyScore: score, prediction, label };
  });
}

export function computeAnomalyStatus(
  downloadSize: number,
  failedAttempts: number,
  allData: DataPoint[],
): AnomalyScore {
  if (allData.length === 0) {
    return { score: 0, prediction: 1, label: "Normal" };
  }

  const point: DataPoint = { downloadSize, failedAttempts };
  const dataset = [...allData, point];
  const n = dataset.length;
  const maxDepth = Math.ceil(Math.log2(Math.max(n, 2)));
  const numTrees = 100;

  let totalPath = 0;
  for (let i = 0; i < numTrees; i++) {
    const tree = buildIsolationTree(dataset, 0, maxDepth);
    totalPath += tree(point);
  }

  const avgPathLen = totalPath / numTrees;
  const score = Math.pow(2, -avgPathLen / averagePathLength(n));
  const prediction: 1 | -1 = score > 0.6 ? -1 : 1;
  const label: "Normal" | "Suspicious" = prediction === -1 ? "Suspicious" : "Normal";

  return { score, prediction, label };
}
