const { merge } = require('webpack-merge');
const common = require('./webpack.common.js');

module.exports = merge(common, {
  mode: 'development',
  devtool: 'inline-source-map',
  devServer: {
    liveReload: true,
    hot: true,
    open: true,
    static: {
      directory: __dirname,
      watch: {
        // Watch site files, skipping dependencies, build output and hidden folders.
        ignored: ['**/node_modules/**', '**/dist/**', /(^|[/\\])\../],
      },
    },
  },
});
