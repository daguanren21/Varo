import config from '../weapp-vite.config.ts'

// wv accepts --target but does not forward it to the mini-program build.
export default {
  ...config,
  build: {
    ...config.build,
    target: 'es2018',
    // Keep stack frame names and JS line breaks in the smaller device bundle.
    rolldownOptions: {
      output: {
        minify: {
          ...config.build.rolldownOptions.output.minify,
          mangle: { keepNames: true },
        },
      },
    },
  },
}
