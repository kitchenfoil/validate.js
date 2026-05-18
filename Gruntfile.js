module.exports = function(grunt) {
  grunt.initConfig({
    pkg: grunt.file.readJSON('package.json'),
    karma: {
      specs: {
        configFile: 'karma.conf.js',
        singleRun: true
      }
    },
    jshint: {
      gruntfile: {
        src: 'Gruntfile.js'
      },
      specs: {
        src: 'specs/**/*.js',
        options: {
          ignores: ['specs/vendor/**/*.js'],
          laxcomma: true,
          curly: true
        }
      },
      validate: {
        src: '<%= pkg.name %>',
        options: {
          laxcomma: true,
          curly: true
        }
      },
      options: {
        esversion: 6
      }
    },
    watch: {
      jshintGruntfile: {
        files: 'Gruntfile.js',
        tasks: ['jshint:gruntfile'],
        options: {
          atBegin: true
        }
      },
      jshintSrc: {
        files: '<%= pkg.name %>',
        tasks: ['jshint:validate'],
        options: {
          atBegin: true
        }
      },
      jshintSpecs: {
        files: 'specs/**/*.js',
        tasks: ['jshint:specs'],
        options: {
          atBegin: true
        }
      },
      specs: {
        files: ['specs/**/*.js', '<%= pkg.name %>'],
        tasks: ['jasmine:specs', 'jasmine:coverage'],
        options: {
          atBegin: true
        }
      }
    },
    jasmine: {
      specs: {
        src: '<%= pkg.name %>',
        options: {
          keepRunner: true,
          vendor: 'specs/vendor/**/*.js',
          specs: 'specs/**/*-spec.js',
          helpers: 'specs/helpers.js',
          display: 'short',
          summary: true
        }
      },
      coverage: {
        src: '<%= jasmine.specs.src %>',
        options: {
          vendor: '<%= jasmine.specs.options.vendor %>',
          specs: '<%= jasmine.specs.options.specs %>',
          helpers: '<%= jasmine.specs.options.helpers %>',
          display: 'none',
          template: require('grunt-template-jasmine-istanbul'),
          templateOptions: {
            coverage: 'coverage.json',
            report: [
              {
                type: 'text-summary'
              }, {
                type: 'lcovonly'
              }, {
                type: 'html',
                options: {
                  dir: 'coverage'
                }
              }]
          }
        }
      }
    },
    docco: {
      src: '<%= pkg.name %>',
      options: {
        output: 'docs'
      }
    },
    copy: {
      dist: {
        files: {
          'validate.kf.js': 'validate.js'
        }
      }
    },
    terser: {
      dist: {
        options: {
          mangle: true,
          compress: true,
          sourceMap: {
            includeSources: true,
            url: 'validate.min.js.map'
          }
        },
        files: {
          'validate.min.js': ['validate.js']
        }
      },
      kf: {
        options: {
          mangle: true,
          compress: true,
          sourceMap: {
            includeSources: true,
            url: 'validate.kf.min.js.map'
          }
        },
        files: {
          'validate.kf.min.js': ['validate.js']
        }
      }
    }
  });

  grunt.loadNpmTasks('grunt-contrib-jasmine');
  grunt.loadNpmTasks('grunt-contrib-jshint');
  grunt.loadNpmTasks('grunt-contrib-watch');
  grunt.loadNpmTasks('grunt-contrib-copy');
  grunt.loadNpmTasks('grunt-docco');
  grunt.loadNpmTasks('grunt-notify');
  grunt.loadNpmTasks('grunt-karma');
  grunt.loadNpmTasks('grunt-terser');

  grunt.registerTask('default', 'watch');
  grunt.registerTask('build', ['jshint:validate', 'karma:specs', 'copy:dist', 'terser:dist', 'terser:kf']);
  grunt.registerTask('docs', ['docco']);
  grunt.registerTask('test', ['jshint:validate', 'karma:specs']);
};
