// Whatever the equation editor writes must be readable by the site's equation renderer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { standardLatex } from '../src/admin/latex.js';

const render = (latex) => katex.renderToString(latex, { throwOnError: true, strict: 'ignore', displayMode: true });

test('commands only the equation editor knows are translated', () => {
  const from = String.raw`\int_0^1 f\,\differentialD x+\exponentialE^{\imaginaryI\pi}+\mleft(a\mright)+\placeholder{}`;
  const to = standardLatex(from);
  assert.doesNotMatch(to, /differentialD|exponentialE|imaginary|mleft|mright|placeholder/);
  render(to);
});

test('engineering expressions render', () => {
  for (const latex of [
    String.raw`L=\tfrac12\rho V^2SC_L`,
    String.raw`\begin{bmatrix}\dot u\\\dot w\end{bmatrix}=\begin{bmatrix}X_u&X_w\\Z_u&Z_w\end{bmatrix}\begin{bmatrix}u\\w\end{bmatrix}`,
    String.raw`\frac{\partial\vec{v}}{\partial t}+(\vec{v}\cdot\nabla)\vec{v}=-\frac{1}{\rho}\nabla p+\nu\nabla^2\vec{v}`,
    String.raw`\sum_{i=1}^{n}F_i=0,\qquad\oint_C\vec{F}\cdot\mathrm{d}\vec{r}`,
    String.raw`\sigma_{vm}=\sqrt{\sigma_x^2-\sigma_x\sigma_y+\sigma_y^2+3\tau_{xy}^2}\le\frac{\sigma_y}{n}`,
    String.raw`\begin{cases}C_L=2\pi\alpha&\alpha<\alpha_{s}\\C_{L,\max}&\text{otherwise}\end{cases}`,
  ]) render(standardLatex(latex));
});
