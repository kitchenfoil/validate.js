module.exports = function(config) {
  config.set({
    frameworks: ['jasmine'],

    files: [
      'specs/vendor/**/*.js',
      'validate.js',
      'specs/helpers.js',
      'specs/**/*-spec.js'
    ],

    browsers: ['ChromeHeadless'],

    singleRun: true,

    reporters: ['progress'],

    client: {
      jasmine: {
        random: false
      },
      clearContext: false
    }
  });
};
