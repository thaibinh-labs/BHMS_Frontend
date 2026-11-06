import { expect, type Locator } from '@playwright/test';

export const progressScale = (line: Locator) =>
  line.evaluate((element) =>
    Number(
      (element as HTMLElement).style.transform.match(/scaleX\(([^)]+)\)/)?.[1],
    ),
  );

export const expectContinuousProgress = async (line: Locator) => {
  const samples = await line.evaluate(
    (element) =>
      new Promise<{ scale: number; time: number }[]>((resolve) => {
        const samples: { scale: number; time: number }[] = [];

        const sample = () => {
          samples.push({
            scale: Number(
              (element as HTMLElement).style.transform.match(
                /scaleX\(([^)]+)\)/,
              )?.[1],
            ),
            time: performance.now(),
          });
          if (samples.length === 12) resolve(samples);
          else requestAnimationFrame(sample);
        };

        requestAnimationFrame(sample);
      }),
  );
  expect(samples[0].scale).toBeGreaterThan(0);
  expect(samples[0].scale).toBeLessThan(1);
  expect(samples[11].scale).toBeLessThan(samples[0].scale);

  for (let index = 1; index < samples.length; index++) {
    const previous = samples[index - 1];
    const current = samples[index];
    expect(current.scale).toBeLessThanOrEqual(previous.scale);
    expect(
      Math.abs(
        previous.scale - current.scale - (current.time - previous.time) / 3000,
      ),
    ).toBeLessThan(0.02);
  }
};
