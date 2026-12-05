import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  if (spec === './google.js' && ctx.parentURL && ctx.parentURL.includes('/workers/pay/src/'))
    return next(new URL('../test/fake-google.js', ctx.parentURL).href, ctx);
  return next(spec, ctx);
}`));
