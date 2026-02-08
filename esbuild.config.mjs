const esbuild = require("esbuild");

const isDev = process.argv.includes('--dev');

/**
 * @type {import('esbuild').Plugin}
 */
const esbuildStylesPlugin = {
  name: 'styles',
  setup(build) {
    build.onResolve({ filter: /\.css$/ }, (args) => {
      return { path: args.path, namespace: 'styles' };
    });
    build.onLoad({ filter: /\.css$/, namespace: 'styles' }, async (args) => {
      const fs = require('fs');
      return {
        contents: fs.readFileSync(args.path, 'utf8'),
        loader: 'text',
      };
    });
  },
};

async function compile(watch = false) {
  const ctx = await esbuild.context({
    entryPoints: ['main.ts'],
    bundle: true,
    format: 'cjs',
    minify: !isDev,
    sourcemap: isDev,
    sourcesContent: isDev,
    platform: 'neutral',
    outfile: 'main.js',
    external: ['obsidian'],
    plugins: [
      esbuildStylesPlugin,
    ],
    define: {
      global: 'globalThis',
    },
  });

  if (watch) {
    await ctx.watch();
  } else {
    await ctx.rebuild();
    await ctx.dispose();
  }
}

// If called directly, run the compilation
if (require.main === module) {
  const watch = process.argv.includes('--watch');
  compile(watch).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { compile };