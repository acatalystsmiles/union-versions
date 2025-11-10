module.exports = {
  plugins: [
    require('autoprefixer')({
      overrideBrowserslist: [
        '> 1%',
        'last 2 versions',
        'not dead',
        'not ie <= 11'
      ]
    }),
    require('cssnano')({
      preset: ['default', {
        discardComments: { removeAll: true },
        normalizeWhitespace: true,
        colormin: true,
        convertValues: true,
        discardDuplicates: true,
        discardEmpty: true,
        mergeRules: true,
        minifySelectors: true,
        reduceIdents: false,
        mergeLonghand: true,
        mergeAdjacentRules: true,
        minifyParams: true,
        normalizeUrl: true,
        orderedValues: true,
        reduceTransforms: true,
        svgo: {
          plugins: [
            { name: 'removeViewBox', active: false },
            { name: 'removeDimensions', active: true }
          ]
        }
      }]
    }),
    require('postcss-preset-env')({
      stage: 3,
      features: {
        'custom-properties': false,
        'nesting-rules': true
      }
    }),
    ...(process.env.NODE_ENV === 'production' ? [
      require('purgecss')({
        content: [
          './frontend/**/*.html',
          './frontend/**/*.js',
          './frontend/**/*.jsx',
          './frontend/**/*.ts',
          './frontend/**/*.tsx'
        ],
        safelist: {
          standard: [/^hljs/, /^three/, /^chart/, /^animate/],
          deep: [/tooltip/, /modal/, /dropdown/],
          greedy: [/data-/, /aria-/]
        },
        defaultExtractor: content => content.match(/[\w-/:]+(?<!:)/g) || []
      })
    ] : [])
  ]
};