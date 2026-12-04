// Stack-neutral staged-file baseline. Add repository-specific non-mutating lint and related-test
// commands only after confirming their CLI accepts the file list supplied by lint-staged.
export default {
  '*.{js,jsx,ts,tsx,mjs,cjs,json,jsonc,md,mdx,yml,yaml,css,scss,html}': 'prettier --write',
};
