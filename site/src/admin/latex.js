// The equation editor has a few commands of its own that the site's renderer (KaTeX)
// does not know. Turn them into standard LaTeX before they are written to a file.
export const standardLatex = (latex) => latex
  .replace(/\\differentialD(?![a-zA-Z])/g, '\\mathrm{d}')
  .replace(/\\capitalDifferentialD(?![a-zA-Z])/g, '\\mathrm{D}')
  .replace(/\\exponentialE(?![a-zA-Z])/g, '\\mathrm{e}')
  .replace(/\\imaginary([IJ])(?![a-zA-Z])/g, (_, c) => `\\mathrm{${c.toLowerCase()}}`)
  .replace(/\\mleft(?![a-zA-Z])/g, '\\left')
  .replace(/\\mright(?![a-zA-Z])/g, '\\right')
  .replace(/\\placeholder(\[[^\]]*\])?\{\}/g, '\\square ')
  .trim();
