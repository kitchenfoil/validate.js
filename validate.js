/*!
 * validate.js 1.0.0-kitchenfoil
 *
 * Kitchenfoil-maintained fork of validate.js.
 * Modernised for current JavaScript tooling and hardened around object-key
 * handling, keypath traversal, and regex-based validation limits.
 *
 * Based on the original validate.js project.
 */
(function(exports, module, define) {

  'use strict';

  const isUnsafeKey = (key) => key === '__proto__' || key === 'constructor' || key === 'prototype';

  const validate = function(attributes, constraints, options) {

    options = v.extend({}, v.options, options);

    const results = v.runValidations(attributes, constraints, options);

    if (results.some((r) => v.isPromise(r.error))) {
      throw new Error('Use validate.async if you want support for promises');
    }
    return validate.processValidationResults(results, options);
  };

  const v = validate;

  v.extend = function(obj, ...sources) {

    sources.forEach((source) => {
      if (!source) {
        return;
      }

      Object.keys(source).forEach((attr) => {
        if (isUnsafeKey(attr)) {
          return;
        }

        obj[attr] = source[attr];
      });
    });

    return obj;
  };

  v.extend(validate, {

    version: {
      major: 1,
      minor: 0,
      patch: 0,
      metadata: 'development',
      toString() {
        const version = `${this.major}.${this.minor}.${this.patch}`;

        return v.isEmpty(this.metadata) ? version : `${version}+${this.metadata}`;
      }
    },

    Promise,

    EMPTY_STRING_REGEXP: /^\s*$/,

    isNumber(value) {
      return typeof value === 'number' && !Number.isNaN(value);
    },

    isFunction(value) {
      return typeof value === 'function';
    },

    isInteger(value) {
      return Number.isInteger(value);
    },

    isBoolean(value) {
      return typeof value === 'boolean';
    },

    isObject(value) {
      return value !== null && (typeof value === 'object' || typeof value === 'function');
    },

    isPlainObject(value) {
      return Object.prototype.toString.call(value) === '[object Object]';
    },

    isDate(value) {
      return Object.prototype.toString.call(value) === '[object Date]';
    },

    isDefined(value) {
      return value !== null && value !== undefined;
    },

    isPromise(value) {
      return value !== null && value !== undefined && v.isFunction(value.then);
    },

    isJqueryElement(value) {
      return value && v.isString(value.jquery);
    },

    isDomElement(value) {
      if (!value) {
        return false;
      }

      if (typeof document !== 'undefined' && value === document) {
        return true;
      }

      if (typeof HTMLElement === 'undefined') {
        return false;
      }

      return value instanceof HTMLElement;
    },

    isEmpty(value) {

      if (!v.isDefined(value)) {
        return true;
      }

      if (v.isFunction(value)) {
        return false;
      }

      if (v.isString(value)) {
        return v.EMPTY_STRING_REGEXP.test(value);
      }

      if (v.isArray(value)) {
        return value.length === 0;
      }

      if (v.isDate(value)) {
        return false;
      }

      if (v.isObject(value)) {
        return Object.keys(value).length === 0;
      }

      return false;
    },

    isString(value) {
      return typeof value === 'string';
    },

    isArray(value) {
      return Array.isArray(value);
    },

    isHash(value) {
      return v.isObject(value) && !v.isArray(value) && !v.isFunction(value);
    },

    isUnsafeKey,

    isOwnProperty(obj, key) {
      return Object.prototype.hasOwnProperty.call(obj, key);
    },

    runValidations(attributes, constraints, options) {
      const results = [];

      if (v.isDomElement(attributes) || v.isJqueryElement(attributes)) {
        attributes = v.collectFormValues(attributes);
      }

      if (!v.isPlainObject(constraints)) {
        return results;
      }

      Object.keys(constraints).forEach((attr) => {
        if (v.isUnsafeKey(attr)) {
          throw new Error(`Unsafe attribute name ${attr}`);
        }

        const value = v.getDeepObjectValue(attributes, attr);

        const validators = v.result(
          constraints[attr],
          value,
          attributes,
          attr,
          options,
          constraints
        );

        if (!v.isPlainObject(validators)) {
          return;
        }

        Object.keys(validators).forEach((validatorName) => {
          if (v.isUnsafeKey(validatorName)) {
            throw new Error(`Unsafe validator name ${validatorName}`);
          }

          const validator = v.validators[validatorName];

          if (!validator) {
            throw new Error(v.format('Unknown validator %{name}', {
              name: validatorName
            }));
          }

          const validatorOptions = v.result(
            validators[validatorName],
            value,
            attributes,
            attr,
            options,
            constraints
          );

          if (!validatorOptions) {
            return;
          }

          results.push({
            attribute: attr,
            value,
            validator: validatorName,
            globalOptions: options,
            attributes,
            options: validatorOptions,
            error: validator.call(
              validator,
              value,
              validatorOptions,
              attr,
              attributes,
              options
            )
          });
        });
      });

      return results;
    },

    processValidationResults(errors, options) {

      errors = v.pruneEmptyErrors(errors, options);
      errors = v.expandMultipleErrors(errors, options);
      errors = v.convertErrorMessages(errors, options);

      const format = options.format || 'grouped';

      if (v.isOwnProperty(v.formatters, format) && v.isFunction(v.formatters[format])) {
        errors = v.formatters[format](errors);
      } else {
        throw new Error(v.format('Unknown format %{format}', options));
      }

      return v.isEmpty(errors) ? undefined : errors;
    },

    single(value, constraints, options) {
      const singleOptions = v.extend({}, v.single.options, options, {
        format: 'flat',
        fullMessages: false
      });
      return v({single: value}, {single: constraints}, singleOptions);
    },

    result(value, ...args) {
      return v.isFunction(value) ? value.apply(null, args) : value;
    },

    format: v.extend(function(str, values) {

      if (!v.isString(str)) {
        return str;
      }

      values = values || {};

      return str.replace(v.format.FORMAT_REGEXP, (match, escape, key) => {
        if (escape === '%') {
          return '%{' + key + '}';
        }

        if (v.isUnsafeKey(key) || !v.isOwnProperty(values, key)) {
          return 'undefined';
        }

        return String(values[key]);
      });
    }, {
      FORMAT_REGEXP: /(%?)%\{([^}]+)}/g
    }),

    prettify(value) {
      if (v.isNumber(value)) {

        if ((value * 100) % 1 === 0) {
          return '' + value;
        } else {
          return (Math.round(value * 100) / 100).toFixed(2);
        }
      }

      if (v.isArray(value)) {
        return value.map((item) => {
          return v.prettify(item);
        }).join(', ');
      }

      if (v.isDate(value)) {
        return value.toString();
      }

      if (v.isFunction(value)) {
        return '';
      }

      if (v.isObject(value)) {
        try {
          return JSON.stringify(value);
        } catch (e) {
          return Object.prototype.toString.call(value);
        }
      }

      // Ensure the string is actually a string
      value = '' + value;

      return value
        // Splits keys separated by periods
        .replace(/(\S)\.(\S)/g, '$1 $2')
        // Removes backslashes
        .replace(/\\+/g, '')
        // Replaces - and - with space
        .replace(/[_-]/g, ' ')
        // Splits camel cased words
        .replace(/([a-z])([A-Z])/g, (match, first, second) => {
          return '' + first + ' ' + second.toLowerCase();
        }).toLowerCase();
    },

    stringifyValue(value, options) {
      const prettify = options && options.prettify || v.prettify;
      return prettify(value);
    },

    contains(obj, value) {

      if (!v.isDefined(obj)) {
        return false;
      }

      if (v.isArray(obj)) {
        return obj.indexOf(value) !== -1;
      }

      if (!v.isObject(obj)) {
        return false;
      }

      return v.isOwnProperty(obj, value);
    },

    unique(array) {
      if (!v.isArray(array)) {
        return array;
      }

      return array.filter((el, index, array) => {
        return array.indexOf(el) === index;
      });
    },

    forEachKeyInKeypath(obj, keypath, callback) {
      if (!v.isString(keypath)) {
        return undefined;
      }

      let key = '';
      let escape = false;

      for (let i = 0; i < keypath.length; ++i) {
        switch (keypath[i]) {
          case '.':
            if (escape) {
              escape = false;
              key += '.';
            } else {
              if (v.isUnsafeKey(key)) {
                throw new Error(`Unsafe keypath segment ${key}`);
              }

              obj = callback(obj, key, false);
              key = '';
            }
            break;

          case '\\':
            if (escape) {
              escape = false;
              key += '\\';
            } else {
              escape = true;
            }
            break;

          default:
            escape = false;
            key += keypath[i];
            break;
        }
      }

      if (v.isUnsafeKey(key)) {
        throw new Error(`Unsafe keypath segment ${key}`);
      }

      return callback(obj, key, true);
    },

    getDeepObjectValue(obj, keypath) {
      if (!v.isObject(obj)) {
        return undefined;
      }

      return v.forEachKeyInKeypath(obj, keypath, function(obj, key) {
        if (!v.isObject(obj)) {
          return undefined;
        }

        if (!v.isOwnProperty(obj, key)) {
          return undefined;
        }

        return obj[key];
      });
    },

    collectFormValues(form, options) {

      const values = {};

      if (v.isJqueryElement(form)) {
        form = form[0];
      }

      if (!form) {
        return values;
      }

      options = options || {};

      const inputs = form.querySelectorAll('input[name], textarea[name]');

      for (let i = 0; i < inputs.length; ++i) {

        const input = inputs.item(i);

        if (v.isDefined(input.getAttribute('data-ignored'))) {
          continue;
        }

        const name = input.name.replace(/\./g, '\\\\.');

        if (v.isUnsafeKey(name)) {
          continue;
        }

        let value = v.sanitizeFormValue(input.value, options);

        if (input.type === 'number') {
          value = value ? +value : null;
        } else if (input.type === 'checkbox') {
          if (input.attributes.value) {
            if (!input.checked) {
              value = values[name] || null;
            }
          } else {
            value = input.checked;
          }
        } else if (input.type === 'radio') {
          if (!input.checked) {
            value = values[name] || null;
          }
        }
        values[name] = value;
      }

      const selects = form.querySelectorAll('select[name]');

      for (let i = 0; i < selects.length; ++i) {

        const input = selects.item(i);

        if (v.isDefined(input.getAttribute('data-ignored'))) {
          continue;
        }

        const name = input.name.replace(/\./g, '\\\\.');

        if (v.isUnsafeKey(name)) {
          continue;
        }

        let value;

        if (input.multiple) {

          value = [];

          for (let j = 0; j < input.options.length; ++j) {
            const option = input.options[j];

            if (option && option.selected) {
              value.push(v.sanitizeFormValue(option.value, options));
            }
          }
        } else {

          const selected = input.options[input.selectedIndex];
          const selectedValue = selected ? selected.value : '';

          value = v.sanitizeFormValue(selectedValue, options);
        }

        values[name] = value;
      }

      return values;
    },

    sanitizeFormValue(value, options) {
      if (options.trim && v.isString(value)) {
        value = value.trim();
      }

      return options.nullify !== false && value === '' ? null : value;
    },

    capitalize(str) {
      return v.isString(str) ? str[0].toUpperCase() + str.slice(1) : str;
    },

    pruneEmptyErrors(errors) {
      return errors.filter((error) => {
        return !v.isEmpty(error.error);
      });
    },

    expandMultipleErrors(errors) {
      const errorArray = [];

      errors.forEach((error) => {
        // Removes errors without a message
        if (v.isArray(error.error)) {
          error.error.forEach((msg) => {
            errorArray.push(v.extend({}, error, {error: msg}));
          });
        } else {
          errorArray.push(error);
        }
      });
      return errorArray;
    },

    convertErrorMessages(errors, options) {
      options = options || {};

      const errorMessages = [];
      const prettify = options.prettify || v.prettify;

      errors.forEach((errorInfo) => {
        let error = v.result(errorInfo.error, errorInfo.value, errorInfo.attribute, errorInfo.options, errorInfo.attributes, errorInfo.globalOptions);

        if (!v.isString(error)) {
          errorMessages.push(errorInfo);
          return;
        }

        if (error[0] === '^') {
          error = error.slice(1);
        } else if (options.fullMessages !== false) {
          const attribute = !v.isUnsafeKey(errorInfo.attribute) ? prettify(errorInfo.attribute) : '';
          error = attribute ? v.capitalize(attribute) + ' ' + error : error;
        }
        error = error.replace(/\\\^/g, '^');
        error = v.format(error, {
          value: v.stringifyValue(errorInfo.value, options)
        });
        errorMessages.push(v.extend({}, errorInfo, {error: error}));
      });

      return errorMessages;
    },

    groupErrorsByAttribute(errors) {

      const attributeErrors = {};

      errors.forEach((error) => {

        if (v.isUnsafeKey(error.attribute)) {
          throw new Error(`Unsafe attribute name ${error.attribute}`);
        }

        const list = attributeErrors[error.attribute];

        if (list) {
          list.push(error);
        } else {
          attributeErrors[error.attribute] = [error];
        }
      });

      return attributeErrors;
    },

    flattenErrorsToArray(errors) {
      return v.unique(errors.map((error) => {
        return error.error;
      }));
    },

    cleanAttributes(attributes, whitelist) {

      function whitelistCreator(obj, key, last) {
        if (v.isUnsafeKey(key)) {
          throw new Error(`Unsafe keypath segment ${key}`);
        }

        if (v.isObject(obj[key])) {
          return obj[key];
        }

        return (obj[key] = last ? true : {});
      }

      function buildObjectWhitelist(whitelist) {
        const objectWhitelist = {};

        Object.keys(whitelist).forEach(function(attr) {
          if (v.isUnsafeKey(attr)) {
            throw new Error(`Unsafe attribute name ${attr}`);
          }

          if (!whitelist[attr]) {
            return;
          }

          v.forEachKeyInKeypath(objectWhitelist, attr, whitelistCreator);
        });

        return objectWhitelist;
      }

      function cleanRecursive(attributes, whitelist) {

        if (!v.isObject(attributes)) {
          return attributes;
        }

        const cleanedAttributes = v.extend({}, attributes);

        Object.keys(attributes).forEach(function(attribute) {
          if (v.isUnsafeKey(attribute)) {
            delete cleanedAttributes[attribute];
            return;
          }

          const whitelistAttribute = whitelist[attribute];

          if (v.isObject(whitelistAttribute)) {
            cleanedAttributes[attribute] = cleanRecursive(cleanedAttributes[attribute], whitelistAttribute);
          } else if (!whitelistAttribute) {
            delete cleanedAttributes[attribute];
          }
        });

        return cleanedAttributes;
      }

      if (!v.isPlainObject(whitelist) || !v.isObject(attributes)) {
        return {};
      }

      whitelist = buildObjectWhitelist(whitelist);
      return cleanRecursive(attributes, whitelist);
    },

    exposeModule(validate, root, exports, module, define) {
      if (exports) {
        if (module && module.exports) {
          exports = module.exports = validate;
        }
        exports.validate = validate;
      } else {
        root.validate = validate;
        if (validate.isFunction(define) && define.amd) {
          define([], () => validate);
        }
      }
    },

    warn(msg) {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn(`[validate.js] ${msg}`);
      }
    },

    error(msg) {
      if (typeof console !== 'undefined' && console.error) {
        console.error(`[validate.js] ${msg}`);
      }
    },

    async(attributes, constraints, options) {
      options = v.extend({}, v.async.options, options);

      const WrapErrors = options.wrapErrors || function(errors) {
        return errors;
      };

      if (options.cleanAttributes !== false) {
        attributes = v.cleanAttributes(attributes, constraints);
      }

      const results = v.runValidations(attributes, constraints, options);

      return new v.Promise((resolve, reject) => {
        v.waitForResults(results).then(() => {
          const errors = v.processValidationResults(results, options);

          if (errors) {
            reject(new WrapErrors(errors, options, attributes, constraints));
          } else {
            resolve(attributes);
          }
        }, reject);
      });
    },

    waitForResults(results) {
      return results.reduce((memo, result) => {
        if (!v.isPromise(result.error)) {
          return memo;
        }

        return memo.then(() => {
          return result.error.then((error) => {
            result.error = error || null;
          });
        });
      }, new v.Promise((resolve) => {
        resolve();
      }));
    }
  });

  validate.validators = {
    presence(value, options) {
      options = v.extend({}, this.options, options);
      const isMissing = options.allowEmpty !== false ? !v.isDefined(value) : v.isEmpty(value);
      if (isMissing) {
        return options.message || this.message || 'cannot be blank';
      }
    },
    length(value, options) {

      if (!v.isDefined(value)) {
        return;
      }

      options = v.extend({}, this.options, options);

      const is = options.is;
      const maximum = options.maximum;
      const minimum = options.minimum;
      const tokenizer = options.tokenizer || function(val) {
        return val;
      };
      const errors = [];
      let err;

      value = tokenizer(value);

      const length = value.length;

      if (!v.isNumber(length)) {
        return options.message || this.notValid || 'has an incorrect length';
      }

      if (v.isNumber(is) && length !== is) {
        err = options.wrongLength || this.wrongLength || 'is the wrong length (should be %{count} characters)';
        errors.push(v.format(err, {count: is}));
      }

      if (v.isNumber(minimum) && length < minimum) {
        err = options.tooShort || this.tooShort || 'is too short (minimum is %{count} characters)';
        errors.push(v.format(err, {count: minimum}));
      }

      if (v.isNumber(maximum) && length > maximum) {
        err = options.tooLong || this.tooLong || 'is too long (maximum is %{count} characters)';
        errors.push(v.format(err, {count: maximum}));
      }

      if (errors.length > 0) {
        return options.message || errors;
      }
    },
    numericality(value, options, attribute, attributes, globalOptions) {

      if (!v.isDefined(value)) {
        return;
      }

      options = v.extend({}, this.options, options);

      const errors = [];
      const checks = {
        greaterThan(value, count) {
          return value > count;
        },
        greaterThanOrEqualTo(value, count) {
          return value >= count;
        },
        equalTo(value, count) {
          return value === count;
        },
        lessThan(value, count) {
          return value < count;
        },
        lessThanOrEqualTo(value, count) {
          return value <= count;
        },
        divisibleBy(value, count) {
          return value % count === 0;
        }
      };

      const prettify = options.prettify || (globalOptions && globalOptions.prettify) || v.prettify;

      // Strict will check that it is a valid looking number
      if (v.isString(value) && options.strict) {
        let pattern = '^-?(0|[1-9]\\d*)';

        if (!options.onlyInteger) {
          pattern += '(\\.\\d+)?';
        }

        pattern += '$';

        if (!(new RegExp(pattern).test(value))) {
          return options.message || options.notValid || this.notValid || this.message || 'must be a valid number';
        }
      }

      if (options.noStrings !== true && v.isString(value) && !v.isEmpty(value)) {
        value = +value;
      }

      if (!v.isNumber(value)) {
        return options.message || options.notValid || this.notValid || this.message || 'is not a number';
      }

      if (options.onlyInteger && !v.isInteger(value)) {
        return options.message || options.notInteger || this.notInteger || this.message || 'must be an integer';
      }

      Object.keys(checks).forEach((name) => {
        const count = options[name];

        if (v.isNumber(count) && !checks[name](value, count)) {
          const key = 'not' + v.capitalize(name);
          const message = options[key] || this[key] || this.message || 'must be %{type} %{count}';

          errors.push(v.format(message, {
            count,
            type: prettify(name)
          }));
        }
      });

      if (options.odd && value % 2 !== 1) {
        errors.push(options.notOdd || this.notOdd || this.message || 'must be odd');
      }

      if (options.even && value % 2 !== 0) {
        errors.push(options.notEven || this.notEven || this.message || 'must be even');
      }

      if (errors.length) {
        return options.message || errors;
      }
    },
    datetime: v.extend(function(value, options) {
      if (!v.isFunction(this.parse) || !v.isFunction(this.format)) {
        throw new Error('Both the parse and format functions need to be set to use the datetime/date validator');
      }

      if (!v.isDefined(value)) {
        return;
      }

      options = v.extend({}, this.options, options);

      const errors = [];
      const originalValue = value;

      const earliest = options.earliest ?
        this.parse(options.earliest, options) :
        NaN;

      const latest = options.latest ?
        this.parse(options.latest, options) :
        NaN;

      value = this.parse(value, options);

      if (Number.isNaN(value) || (options.dateOnly && value % 86400000 !== 0)) {
        const error = options.notValid ||
          options.message ||
          this.notValid ||
          'must be a valid date';

        return v.format(error, {value: originalValue});
      }

      if (!Number.isNaN(earliest) && value < earliest) {
        const error = options.tooEarly ||
          options.message ||
          this.tooEarly ||
          'must be no earlier than %{date}';

        errors.push(v.format(error, {
          value: this.format(value, options),
          date: this.format(earliest, options)
        }));
      }

      if (!Number.isNaN(latest) && value > latest) {
        const error = options.tooLate ||
          options.message ||
          this.tooLate ||
          'must be no later than %{date}';

        errors.push(v.format(error, {
          date: this.format(latest, options),
          value: this.format(value, options)
        }));
      }

      if (errors.length) {
        return v.unique(errors);
      }
    }, {
      parse: null,
      format: null
    }),
    date(value, options) {
      options = v.extend({}, options, {dateOnly: true});
      return v.validators.datetime.call(v.validators.datetime, value, options);
    },
    format: v.extend(function(value, options) {

      if (v.isString(options) || (options instanceof RegExp)) {
        options = {pattern: options};
      }

      options = v.extend({}, this.options, options);

      const maximumInputLength = options.maximumInputLength || this.maximumInputLength;
      const message = options.message || this.message || 'is invalid';
      let pattern = options.pattern;
      let match;
      let flags;

      if (!v.isDefined(value)) {
        return;
      }

      if (!v.isString(value)) {
        return message;
      }

      if (!pattern) {
        throw new Error('The format validator requires a pattern');
      }

      if (value.length > maximumInputLength) {
        return message;
      }

      if (v.isString(pattern)) {

        flags = options.flags || '';

        // noinspection SpellCheckingInspection
        if (!/^[gimsuy]*$/.test(flags)) {
          throw new Error('Invalid regular expression flags');
        }

        flags = flags.replace(/[gy]/g, '');
        pattern = new RegExp(pattern, flags);
      } else if (pattern instanceof RegExp) {
        pattern = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ''));
      } else {
        throw new Error('The format validator pattern must be a string or RegExp');
      }

      match = pattern.exec(value);

      if (!match || match[0].length !== value.length) {
        return message;
      }
    }, {
      maximumInputLength: 10000
    }),
    inclusion(value, options) {

      if (!v.isDefined(value)) {
        return;
      }

      if (v.isArray(options)) {
        options = {within: options};
      }

      options = v.extend({}, this.options, options);

      if (v.contains(options.within, value)) {
        return;
      }

      const message = options.message || this.message || '^%{value} is not included in the list';

      return v.format(message, {value: value});
    },
    exclusion(value, options) {

      if (!v.isDefined(value)) {
        return;
      }

      if (v.isArray(options)) {
        options = {within: options};
      }

      options = v.extend({}, this.options, options);

      if (!v.contains(options.within, value)) {
        return;
      }

      const message = options.message || this.message || '^%{value} is restricted';

      if (v.isObject(options.within) && v.isOwnProperty(options.within, value) && v.isString(options.within[value])) {
        value = options.within[value];
      }

      return v.format(message, {value: value});
    },
    email: v.extend(function(value, options) {

      options = v.extend({}, this.options, options);

      const maximumInputLength = options.maximumInputLength || this.maximumInputLength;
      const message = options.message || this.message || 'is not a valid email';

      if (!v.isDefined(value)) {
        return;
      }

      if (!v.isString(value)) {
        return message;
      }

      if (value.length > maximumInputLength) {
        return message;
      }

      if (!this.PATTERN.exec(value)) {
        return message;
      }
    }, {
      maximumInputLength: 254,
      // https://emailregex.com/index.html
      PATTERN: /^(?:[a-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+\/=?^_`{|}~-]+)*|"(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21\x23-\x5b\x5d-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])*")@(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?|\[(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?|[a-z0-9-]*[a-z0-9]:(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21-\x5a\x53-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])+)])$/i
    }),
    equality(value, options, attribute, attributes, globalOptions) {

      if (!v.isDefined(value)) {
        return;
      }

      if (v.isString(options)) {
        options = {attribute: options};
      }

      options = v.extend({}, this.options, options);

      const message = options.message || this.message || 'is not equal to %{attribute}';

      if (v.isEmpty(options.attribute) || !v.isString(options.attribute)) {
        throw new Error('The attribute must be a non empty string');
      }

      const otherValue = v.getDeepObjectValue(attributes, options.attribute);
      const comparator = options.comparator || function(v1, v2) {
        return v1 === v2;
      };
      const prettify = options.prettify || (globalOptions && globalOptions.prettify) || v.prettify;

      if (!comparator(value, otherValue, options, attribute, attributes)) {
        return v.format(message, {attribute: prettify(options.attribute)});
      }
    },
    url: v.extend(function(value, options) {
      if (!v.isDefined(value)) {
        return;
      }

      options = v.extend({}, this.options, options);

      const message = options.message || this.message || 'is not a valid url';
      const maximumInputLength = options.maximumInputLength || this.maximumInputLength;

      let schemes = options.schemes || this.schemes || ['http', 'https'];
      const allowLocal = options.allowLocal || this.allowLocal || false;
      const allowDataUrl = options.allowDataUrl || this.allowDataUrl || false;

      if (!v.isString(value)) {
        return message;
      }

      value = value.trim();

      if (value.length > maximumInputLength) {
        return message;
      }

      if (!v.isArray(schemes)) {
        throw new Error('URL schemes must be an array');
      }

      schemes = schemes.map((scheme) => {
        return String(scheme).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      });

      let regex =
        '^' +
        '(?:(?:' + schemes.join('|') + ')://)' +
        '(?:\\S+(?::\\S*)?@)?' +
        '(?:';

      // noinspection SpellCheckingInspection
      let tld = '(?:\\.(?:[a-z\\u00a1-\\uffff]{2,}))';

      if (allowLocal) {
        tld += '?';
      } else {
        regex +=
          '(?!(?:10|127)(?:\\.\\d{1,3}){3})' +
          '(?!(?:169\\.254|192\\.168)(?:\\.\\d{1,3}){2})' +
          '(?!172\\.(?:1[6-9]|2\\d|3[0-1])(?:\\.\\d{1,3}){2})';
      }

      regex +=
        '(?:[1-9]\\d?|1\\d\\d|2[01]\\d|22[0-3])' +
        '(?:\\.(?:1?\\d{1,2}|2[0-4]\\d|25[0-5])){2}' +
        '(?:\\.(?:[1-9]\\d?|1\\d\\d|2[0-4]\\d|25[0-4]))' +
        '|' +
        '(?:(?:[a-z\\u00a1-\\uffff0-9]-*)*[a-z\\u00a1-\\uffff0-9]+)' +
        '(?:\\.(?:[a-z\\u00a1-\\uffff0-9]-*)*[a-z\\u00a1-\\uffff0-9]+)*' +
        tld +
        ')' +
        '(?::\\d{2,5})?' +
        '(?:[/?#]\\S*)?' +
        '$';

      if (allowDataUrl) {
        const mediaType = '\\w+\\/[-+.\\w]+(?:;[\\w=]+)*';
        const urlChar = '[A-Za-z0-9-_.!~\\*\'();\\/?:@&=+$,%]*';
        const dataUrl = 'data:(?:' + mediaType + ')?(?:;base64)?,' + urlChar;
        regex = '(?:' + regex + ')|(?:^' + dataUrl + '$)';
      }

      const pattern = new RegExp(regex, 'i');

      if (!pattern.test(value)) {
        return message;
      }
    }, {
      maximumInputLength: 2048
    }),
    type: v.extend(function(value, originalOptions, attribute, attributes, globalOptions) {
      if (v.isString(originalOptions)) {
        originalOptions = {type: originalOptions};
      }

      if (!v.isDefined(value)) {
        return;
      }

      const options = v.extend({}, this.options, originalOptions);
      const type = options.type;

      if (!v.isDefined(type)) {
        throw new Error('No type was specified');
      }

      if (v.isString(type) && v.isUnsafeKey(type)) {
        throw new Error(`Unsafe type name ${type}`);
      }

      let check;

      if (v.isFunction(type)) {
        check = type;
      } else if (v.isOwnProperty(this.types, type)) {
        check = this.types[type];
      }

      if (!v.isFunction(check)) {
        throw new Error(`validate.validators.type.types.${type} must be a function.`);
      }

      if (!check(value, options, attribute, attributes, globalOptions)) {
        const typeMessage = !v.isFunction(type) && v.isOwnProperty(this.messages, type) ?
          this.messages[type] :
          undefined;

        let message = originalOptions.message || typeMessage || this.message || options.message || (v.isFunction(type) ? 'must be of the correct type' : 'must be of type %{type}');

        if (v.isFunction(message)) {
          message = message(value, originalOptions, attribute, attributes, globalOptions);
        }

        return v.format(message, {
          attribute: v.prettify(attribute),
          type: type
        });
      }
    }, {
      types: {
        object(value) {
          return v.isObject(value) && !v.isArray(value);
        },
        array: v.isArray,
        integer: v.isInteger,
        number: v.isNumber,
        string: v.isString,
        date: v.isDate,
        boolean: v.isBoolean
      },
      messages: {}
    })
  };

  validate.formatters = {
    detailed(errors) {
      return errors;
    },
    flat: v.flattenErrorsToArray,
    grouped(errors) {
      errors = v.groupErrorsByAttribute(errors);

      Object.keys(errors).forEach((attr) => {
        errors[attr] = v.flattenErrorsToArray(errors[attr]);
      });

      return errors;
    },
    constraint(errors) {
      errors = v.groupErrorsByAttribute(errors);

      Object.keys(errors).forEach((attr) => {
        errors[attr] = errors[attr].map((result) => {
          return result.validator;
        }).sort();
      });

      return errors;
    }
  };

  validate.exposeModule(validate, this, exports, module, define);
}).call(this,
  typeof exports !== 'undefined' ? exports : null,
  typeof module !== 'undefined' ? module : null,
  typeof define !== 'undefined' ? define : null
);
